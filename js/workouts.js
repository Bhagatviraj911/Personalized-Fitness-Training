/*
 * File: js/workouts.js
 * Purpose: Handles exercise library search/filter, adding/editing/deleting workout logs, status updates, and totals.
 * Used by: workouts.html
 */

let allExercises = [];
let activeMember = null;

/* ===== Exercise Library ===== */
// Populate exercise select dropdowns and muscle group filter options.
function populateExerciseOptions(exercises) {
  const select = document.getElementById("wo-exercise");
  const muscleFilter = document.getElementById("ex-muscle");
  select.innerHTML = exercises.map((ex) => "<option value='" + ex.name + "'>" + ex.name + "</option>").join("");
  const muscles = [];
  exercises.forEach((ex) => {
    if (!muscles.includes(ex.muscleGroup)) muscles.push(ex.muscleGroup);
  });
  muscles.sort();
  muscleFilter.innerHTML = "<option value='all'>All Muscle Groups</option>" +
    muscles.map((m) => "<option value='" + m + "'>" + m + "</option>").join("");
}

// Filter and render exercise cards based on name, muscle group, and difficulty.
function renderExerciseCards() {
  const query = document.getElementById("ex-search").value.trim().toLowerCase();
  const muscle = document.getElementById("ex-muscle").value;
  const difficulty = document.getElementById("ex-difficulty").value;
  const filtered = allExercises.filter((ex) => {
    const matchName = ex.name.toLowerCase().includes(query);
    const matchMuscle = muscle === "all" || ex.muscleGroup === muscle;
    const matchDiff = difficulty === "all" || ex.difficulty === difficulty;
    return matchName && matchMuscle && matchDiff;
  });
  const container = document.getElementById("exercise-cards");
  if (filtered.length === 0) {
    container.innerHTML = "<p class='muted'>No results</p>";
    return;
  }
  container.innerHTML = filtered.map((ex) => {
    return "<article class='card'><h3>" + ex.name + "</h3>" +
      "<p class='muted'>" + ex.muscleGroup + " &bull; " + ex.difficulty + "</p>" +
      "<p class='muted' style='margin:0.4rem 0;'>" + ex.caloriesPerMinute + " kcal/min</p>" +
      "<button type='button' class='btn btn-sm add-ex-btn' data-name='" + ex.name + "'>Add to log</button></article>";
  }).join("");
  container.querySelectorAll(".add-ex-btn").forEach((btn) => {
    btn.addEventListener("click", () => selectExerciseForForm(btn.dataset.name));
  });
}

// Pre-select an exercise in the workout form and scroll up to it.
function selectExerciseForForm(exerciseName) {
  resetWorkoutForm();
  document.getElementById("wo-exercise").value = exerciseName;
  document.getElementById("workout-form").scrollIntoView({ behavior: "smooth" });
  document.getElementById("wo-sets").focus();
}

/* ===== Workout Log CRUD & Totals ===== */
// Calculate and display completed workouts, total minutes, and calories burned.
function renderWorkoutTotals(userWorkouts) {
  const completed = userWorkouts.filter((w) => w.status === "Completed");
  const totalMinutes = completed.reduce((sum, w) => sum + Number(w.durationMin), 0);
  const totalCalories = completed.reduce((sum, w) => {
    const ex = allExercises.find((item) => item.name === w.exerciseName);
    const rate = ex ? ex.caloriesPerMinute : 6;
    return sum + Number(w.durationMin) * rate;
  }, 0);
  document.getElementById("total-completed").textContent = completed.length;
  document.getElementById("total-minutes").textContent = totalMinutes;
  document.getElementById("total-calories").textContent = Math.round(totalCalories) + " kcal";
}

// Render the filtered workout log table with status dropdown, edit, and delete buttons.
function renderWorkoutTable() {
  const allWorkouts = getStorageItem("workouts", []).filter((w) => w.userId === activeMember.id);
  renderWorkoutTotals(allWorkouts);
  const query = document.getElementById("log-search").value.trim().toLowerCase();
  const statusFilter = document.getElementById("log-status-filter").value;
  const rows = allWorkouts
    .filter((w) => w.exerciseName.toLowerCase().includes(query) && (statusFilter === "all" || w.status === statusFilter))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const tbody = document.getElementById("workout-log-body");
  if (rows.length === 0) {
    tbody.innerHTML = "<tr><td colspan='7' class='muted'>No matching workouts found.</td></tr>";
    return;
  }
  tbody.innerHTML = rows.map((w) => buildWorkoutRowHtml(w)).join("");
  bindTableRowEvents();
}

// Create HTML markup for one workout table row.
function buildWorkoutRowHtml(w) {
  const statuses = ["Planned", "In Progress", "Completed", "Skipped"];
  const options = statuses.map((st) => "<option value='" + st + "'" + (st === w.status ? " selected" : "") + ">" + st + "</option>").join("");
  const badgeHtml = "<span class='badge " + getStatusBadgeClass(w.status) + "'>" + w.status + "</span>";
  return "<tr><td>" + w.date + "</td><td>" + w.exerciseName + "</td><td>" + w.sets + " x " + w.reps + "</td>" +
    "<td>" + w.weightKg + " kg</td><td>" + w.durationMin + " min</td>" +
    "<td><div class='row-actions'>" + badgeHtml + "<select class='status-select' data-id='" + w.id + "' aria-label='Status for " + w.exerciseName + "'>" + options + "</select></div></td>" +
    "<td class='row-actions'><button type='button' class='btn btn-secondary btn-sm edit-wo-btn' data-id='" + w.id + "'>Edit</button>" +
    "<button type='button' class='btn btn-danger btn-sm del-wo-btn' data-id='" + w.id + "'>Delete</button></td></tr>";
}

// Attach change and click listeners to table row controls.
function bindTableRowEvents() {
  document.querySelectorAll(".status-select").forEach((sel) => {
    sel.addEventListener("change", () => updateWorkoutStatus(sel.dataset.id, sel.value));
  });
  document.querySelectorAll(".edit-wo-btn").forEach((btn) => {
    btn.addEventListener("click", () => startEditWorkout(btn.dataset.id));
  });
  document.querySelectorAll(".del-wo-btn").forEach((btn) => {
    btn.addEventListener("click", () => deleteWorkout(btn.dataset.id));
  });
}

// Validate workout form inputs and create or update a workout record.
function handleWorkoutSubmit(event) {
  event.preventDefault();
  const dateVal = document.getElementById("wo-date").value;
  const checks = [
    setFieldError("wo-date", dateVal ? "" : "Please pick a date."),
    validateRange("wo-sets", 1, 20, "Sets"),
    validateRange("wo-reps", 1, 100, "Reps"),
    validateRange("wo-weight", 0, 300, "Weight"),
    validateRange("wo-duration", 1, 300, "Duration")
  ];
  if (checks.includes(false)) return showToast("Please fix invalid workout fields.", true);
  const workouts = getStorageItem("workouts", []);
  const editId = document.getElementById("edit-workout-id").value;
  const record = {
    id: editId || "w" + Date.now(),
    userId: activeMember.id,
    exerciseName: document.getElementById("wo-exercise").value,
    date: dateVal,
    sets: Number(document.getElementById("wo-sets").value),
    reps: Number(document.getElementById("wo-reps").value),
    weightKg: Number(document.getElementById("wo-weight").value),
    durationMin: Number(document.getElementById("wo-duration").value),
    status: document.getElementById("wo-status").value
  };
  if (editId) {
    const idx = workouts.findIndex((w) => w.id === editId && w.userId === activeMember.id);
    if (idx !== -1) workouts[idx] = record;
  } else {
    workouts.push(record);
  }
  setStorageItem("workouts", workouts);
  resetWorkoutForm();
  renderWorkoutTable();
  showToast(editId ? "Workout updated." : "Workout added.", false);
}

// Load an existing workout into the form for editing.
function startEditWorkout(workoutId) {
  const w = getStorageItem("workouts", []).find((item) => item.id === workoutId && item.userId === activeMember.id);
  if (!w) return;
  document.getElementById("edit-workout-id").value = w.id;
  document.getElementById("wo-exercise").value = w.exerciseName;
  document.getElementById("wo-date").value = w.date;
  document.getElementById("wo-status").value = w.status;
  document.getElementById("wo-sets").value = w.sets;
  document.getElementById("wo-reps").value = w.reps;
  document.getElementById("wo-weight").value = w.weightKg;
  document.getElementById("wo-duration").value = w.durationMin;
  document.getElementById("workout-form-title").textContent = "Edit Workout";
  document.getElementById("wo-cancel-btn").classList.remove("hidden");
  document.getElementById("workout-form").scrollIntoView({ behavior: "smooth" });
}

// Clear edit mode and reset the workout form back to defaults.
function resetWorkoutForm() {
  document.getElementById("edit-workout-id").value = "";
  document.getElementById("wo-date").value = getRelativeDateISO(0);
  document.getElementById("wo-sets").value = 3;
  document.getElementById("wo-reps").value = 12;
  document.getElementById("wo-weight").value = 0;
  document.getElementById("wo-duration").value = 20;
  document.getElementById("wo-status").value = "Planned";
  document.getElementById("workout-form-title").textContent = "Add Workout to Log";
  document.getElementById("wo-cancel-btn").classList.add("hidden");
}

// Change the status of a logged workout directly from the table dropdown.
function updateWorkoutStatus(workoutId, newStatus) {
  const workouts = getStorageItem("workouts", []);
  const target = workouts.find((w) => w.id === workoutId && w.userId === activeMember.id);
  if (!target) return;
  target.status = newStatus;
  setStorageItem("workouts", workouts);
  renderWorkoutTable();
  showToast("Status updated to " + newStatus + ".", false);
}

// Confirm with the user and delete a workout record from localStorage.
function deleteWorkout(workoutId) {
  if (!window.confirm("Delete this workout from your log?")) return;
  const remaining = getStorageItem("workouts", []).filter((w) => !(w.id === workoutId && w.userId === activeMember.id));
  setStorageItem("workouts", remaining);
  renderWorkoutTable();
  showToast("Workout deleted.", false);
}

// Initialize workouts page: role check, fetch exercises, bind filters and form.
document.addEventListener("DOMContentLoaded", () => {
  activeMember = requireRole(["member"]);
  if (!activeMember) return;
  buildNavbar("workouts.html");
  document.getElementById("wo-date").value = getRelativeDateISO(0);
  bindFormValidation({
    "wo-date": () => setFieldError("wo-date", document.getElementById("wo-date").value ? "" : "Please pick a date."),
    "wo-sets": () => validateRange("wo-sets", 1, 20, "Sets"),
    "wo-reps": () => validateRange("wo-reps", 1, 100, "Reps"),
    "wo-weight": () => validateRange("wo-weight", 0, 300, "Weight"),
    "wo-duration": () => validateRange("wo-duration", 1, 300, "Duration")
  });
  document.getElementById("workout-form").addEventListener("submit", handleWorkoutSubmit);
  document.getElementById("wo-cancel-btn").addEventListener("click", resetWorkoutForm);
  document.getElementById("ex-search").addEventListener("input", renderExerciseCards);
  document.getElementById("ex-muscle").addEventListener("change", renderExerciseCards);
  document.getElementById("ex-difficulty").addEventListener("change", renderExerciseCards);
  document.getElementById("log-search").addEventListener("input", renderWorkoutTable);
  document.getElementById("log-status-filter").addEventListener("change", renderWorkoutTable);
  fetchExercises((data) => {
    allExercises = data;
    populateExerciseOptions(allExercises);
    renderExerciseCards();
    renderWorkoutTable();
  });
});
