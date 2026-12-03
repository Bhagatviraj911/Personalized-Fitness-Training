/*
 * File: js/planner.js
 * Purpose: Manages the Monday-Sunday workout planner, rule-based plan generation, and adding the week to logs.
 * Used by: planner.html
 */

const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
let plannerExercises = [];
let activeUser = null;

/* ===== Plan Storage Helpers ===== */
// Get the current user's weekly plan object or create an empty 7-day plan.
function getUserPlan() {
  const plans = getStorageItem("plans", []);
  let plan = plans.find((p) => p.userId === activeUser.id);
  if (!plan) {
    const emptyDays = {};
    WEEK_DAYS.forEach((day) => { emptyDays[day] = []; });
    plan = { userId: activeUser.id, days: emptyDays };
    plans.push(plan);
    setStorageItem("plans", plans);
  }
  return plan;
}

// Save updated days object for the current user's weekly plan.
function saveUserPlan(daysObj) {
  const plans = getStorageItem("plans", []);
  const idx = plans.findIndex((p) => p.userId === activeUser.id);
  if (idx !== -1) plans[idx].days = daysObj;
  else plans.push({ userId: activeUser.id, days: daysObj });
  setStorageItem("plans", plans);
}

/* ===== Render Weekly Grid ===== */
// Render all seven day cards with exercise dropdowns, add buttons, and remove buttons.
function renderPlannerGrid() {
  const plan = getUserPlan();
  const optionsHtml = plannerExercises.map((ex) => "<option value='" + ex.name + "'>" + ex.name + "</option>").join("");
  const grid = document.getElementById("planner-grid");
  grid.innerHTML = WEEK_DAYS.map((day) => {
    const items = plan.days[day] || [];
    const listHtml = items.length === 0
      ? "<p class='muted'>Rest Day</p>"
      : "<ul class='plan-list'>" + items.map((name, idx) => {
        return "<li><span>" + name + "</span><button type='button' class='btn btn-danger btn-sm remove-ex-btn' data-day='" +
          day + "' data-index='" + idx + "'>X</button></li>";
      }).join("") + "</ul>";
    return "<article class='card'><h2>" + day + "</h2>" + listHtml +
      "<div class='row-actions' style='margin-top:0.75rem;'>" +
      "<label class='sr-only' for='select-" + day + "'>Choose exercise for " + day + "</label>" +
      "<select id='select-" + day + "' aria-label='Select exercise for " + day + "' style='flex:1;'>" + optionsHtml + "</select>" +
      "<button type='button' class='btn btn-sm add-day-btn' data-day='" + day + "'>Add</button></div></article>";
  }).join("");
  bindPlannerCardEvents();
}

// Attach click handlers for adding and removing exercises in each day box.
function bindPlannerCardEvents() {
  document.querySelectorAll(".add-day-btn").forEach((btn) => {
    btn.addEventListener("click", () => addExerciseToDay(btn.dataset.day));
  });
  document.querySelectorAll(".remove-ex-btn").forEach((btn) => {
    btn.addEventListener("click", () => removeExerciseFromDay(btn.dataset.day, Number(btn.dataset.index)));
  });
}

// Append the selected exercise to a weekday and persist to localStorage.
function addExerciseToDay(dayName) {
  const selected = document.getElementById("select-" + dayName).value;
  if (!selected) return;
  const plan = getUserPlan();
  plan.days[dayName].push(selected);
  saveUserPlan(plan.days);
  renderPlannerGrid();
  showToast("Added " + selected + " to " + dayName + ".", false);
}

// Remove one exercise by index from a weekday and re-render.
function removeExerciseFromDay(dayName, itemIndex) {
  const plan = getUserPlan();
  plan.days[dayName].splice(itemIndex, 1);
  saveUserPlan(plan.days);
  renderPlannerGrid();
}

/* ===== Auto-Generator & Log Export ===== */
// Generate a weekly plan using simple if/else rules for level (days) and goal (exercise types).
function generateRecommendedPlan() {
  // Rule 1: Pick active days by experience level, leaving rest days in between.
  let workoutDays = ["Monday", "Wednesday", "Friday"];
  if (activeUser.level === "intermediate") {
    workoutDays = ["Monday", "Tuesday", "Thursday", "Saturday"];
  } else if (activeUser.level === "advanced") {
    workoutDays = ["Monday", "Tuesday", "Wednesday", "Friday", "Saturday"];
  }
  // Rule 2: Pick exercise pool based on the user's fitness goal.
  let pool = [];
  if (activeUser.goal === "fat loss") {
    pool = plannerExercises.filter((ex) => ex.muscleGroup === "Cardio" || ex.muscleGroup === "Core" || ex.muscleGroup === "Full Body");
  } else if (activeUser.goal === "muscle gain") {
    pool = plannerExercises.filter((ex) => ["Chest", "Legs", "Back", "Shoulders", "Arms"].includes(ex.muscleGroup));
  } else {
    const bodyweightNames = ["Push-Ups", "Bodyweight Squats", "Plank Hold", "Glute Bridges", "Burpees"];
    pool = plannerExercises.filter((ex) => ex.muscleGroup === "Cardio" || bodyweightNames.includes(ex.name));
  }
  if (pool.length < 2) pool = plannerExercises;
  const newDays = {};
  WEEK_DAYS.forEach((day) => { newDays[day] = []; });
  workoutDays.forEach((day, idx) => {
    const first = pool[idx % pool.length].name;
    const second = pool[(idx + 1) % pool.length].name;
    newDays[day] = [first, second];
  });
  saveUserPlan(newDays);
  renderPlannerGrid();
  showToast("Generated " + workoutDays.length + "-day " + activeUser.goal + " plan!", false);
}

// Find the real upcoming YYYY-MM-DD date within the next 7 days matching a weekday name.
function getUpcomingDateForWeekday(dayName) {
  const jsDayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  for (let offset = 0; offset < 7; offset += 1) {
    const dateStr = getRelativeDateISO(offset);
    const checkDate = new Date();
    checkDate.setDate(checkDate.getDate() + offset);
    if (jsDayNames[checkDate.getDay()] === dayName) return dateStr;
  }
  return getRelativeDateISO(0);
}

// Copy all exercises in the current weekly plan into the user's workout log as Planned.
function addWeekToWorkoutLog() {
  const plan = getUserPlan();
  const workouts = getStorageItem("workouts", []);
  let addedCount = 0;
  WEEK_DAYS.forEach((day) => {
    const dateForDay = getUpcomingDateForWeekday(day);
    plan.days[day].forEach((exerciseName, idx) => {
      workouts.push({
        id: "w" + Date.now() + "_" + day.slice(0, 2) + idx,
        userId: activeUser.id,
        exerciseName: exerciseName,
        date: dateForDay,
        sets: 3,
        reps: 12,
        weightKg: 0,
        durationMin: 20,
        status: "Planned"
      });
      addedCount += 1;
    });
  });
  if (addedCount === 0) return showToast("Your plan is empty. Add exercises first.", true);
  setStorageItem("workouts", workouts);
  showToast("Added " + addedCount + " planned workouts to your log!", false);
}

// Initialize planner page after checking member access and loading exercises.
document.addEventListener("DOMContentLoaded", () => {
  activeUser = requireRole(["member"]);
  if (!activeUser) return;
  buildNavbar("planner.html");
  document.getElementById("planner-profile-info").textContent = "Tailored for " + activeUser.level + " level & " + activeUser.goal + " goal";
  document.getElementById("generate-plan-btn").addEventListener("click", generateRecommendedPlan);
  document.getElementById("apply-plan-btn").addEventListener("click", addWeekToWorkoutLog);
  fetchExercises((data) => {
    plannerExercises = data;
    renderPlannerGrid();
  });
});
