/*
 * File: js/dashboard.js
 * Purpose: Powers the member dashboard: greeting, stats, today's workouts, streak, SVG chart, and weight history.
 * Used by: dashboard.html
 */

/* ===== Greeting & Metrics ===== */
// Display a time-of-day greeting using the Date object and user name.
function renderGreeting(user) {
  const hour = new Date().getHours();
  let period = "Good evening";
  if (hour < 12) period = "Good morning";
  else if (hour < 17) period = "Good afternoon";
  document.getElementById("greeting-text").textContent = period + ", " + user.name;
  document.getElementById("goal-summary").textContent = "Goal: " + user.goal + " | Level: " + user.level;
}

// Compute consecutive days ending today (or yesterday) with at least one Completed workout.
function calculateStreak(userWorkouts) {
  const completedDates = [];
  userWorkouts.forEach((w) => {
    if (w.status === "Completed" && !completedDates.includes(w.date)) {
      completedDates.push(w.date);
    }
  });
  let streak = 0;
  let offset = completedDates.includes(getRelativeDateISO(0)) ? 0 : -1;
  while (completedDates.includes(getRelativeDateISO(offset))) {
    streak += 1;
    offset -= 1;
  }
  return streak;
}

// Count workouts completed within the current Monday-to-Sunday week.
function countCompletedThisWeek(userWorkouts) {
  const now = new Date();
  const dayIndex = (now.getDay() + 6) % 7;
  const mondayISO = getRelativeDateISO(-dayIndex);
  const sundayISO = getRelativeDateISO(6 - dayIndex);
  return userWorkouts.filter((w) => w.status === "Completed" && w.date >= mondayISO && w.date <= sundayISO).length;
}

// Return BMI value and category badge class from height (cm) and weight (kg).
function getBmiDetails(heightCm, weightKg) {
  const meters = heightCm / 100;
  const bmi = Number((weightKg / (meters * meters)).toFixed(1));
  if (bmi < 18.5) return { bmi: bmi, label: "Underweight", badgeClass: "badge-underweight" };
  if (bmi < 25) return { bmi: bmi, label: "Normal", badgeClass: "badge-normal" };
  if (bmi < 30) return { bmi: bmi, label: "Overweight", badgeClass: "badge-overweight" };
  return { bmi: bmi, label: "Obese", badgeClass: "badge-obese" };
}

// Populate the 4 dashboard summary cards using workouts and weight entries.
function renderSummaryStats(user, userWorkouts, userWeights) {
  const latestWeight = userWeights.length > 0 ? userWeights[0].weightKg : user.weightKg;
  const bmiInfo = getBmiDetails(user.heightCm, latestWeight);
  document.getElementById("stat-streak").textContent = calculateStreak(userWorkouts) + " days";
  document.getElementById("stat-week").textContent = countCompletedThisWeek(userWorkouts);
  document.getElementById("stat-weight").textContent = latestWeight + " kg";
  document.getElementById("stat-bmi").textContent = bmiInfo.bmi;
  const badge = document.getElementById("stat-bmi-badge");
  badge.textContent = bmiInfo.label;
  badge.className = "badge " + bmiInfo.badgeClass;
}

/* ===== Today's Workouts & SVG Chart ===== */
// Render today's workouts list with a quick Mark Completed action button.
function renderTodayWorkouts(userWorkouts, currentUser) {
  const container = document.getElementById("today-workouts-list");
  const todayISO = getRelativeDateISO(0);
  const todayList = userWorkouts.filter((w) => w.date === todayISO);
  if (todayList.length === 0) {
    container.innerHTML = "<p class='muted'>No workouts scheduled for today.</p>";
    return;
  }
  container.innerHTML = todayList.map((w) => {
    const actionEl = w.status === "Completed"
      ? "<span class='badge badge-completed'>Completed</span>"
      : "<span class='badge " + getStatusBadgeClass(w.status) + "'>" + w.status + "</span>" +
        "<button type='button' class='btn btn-sm complete-btn' data-id='" + w.id + "'>Mark completed</button>";
    return "<div class='row-actions' style='justify-content:space-between; padding:0.5rem 0; border-bottom:1px solid var(--border-color);'>" +
      "<span><strong>" + w.exerciseName + "</strong> (" + w.durationMin + " min)</span><div class='row-actions'>" + actionEl + "</div></div>";
  }).join("");
  container.querySelectorAll(".complete-btn").forEach((btn) => {
    btn.addEventListener("click", () => markWorkoutCompleted(btn.dataset.id, currentUser));
  });
}

// Update a workout status to Completed and refresh the dashboard view.
function markWorkoutCompleted(workoutId, currentUser) {
  const workouts = getStorageItem("workouts", []);
  const target = workouts.find((w) => w.id === workoutId && w.userId === currentUser.id);
  if (!target) return;
  target.status = "Completed";
  setStorageItem("workouts", workouts);
  showToast("Workout marked as completed!", false);
  refreshDashboard(currentUser);
}

// Draw a 6-week completed workouts bar chart using inline SVG elements.
function renderWeeklySvgChart(userWorkouts) {
  const counts = [0, 0, 0, 0, 0, 0];
  const labels = ["W-5", "W-4", "W-3", "W-2", "Last", "This"];
  const now = new Date();
  const dayIndex = (now.getDay() + 6) % 7;
  for (let i = 0; i < 6; i += 1) {
    const weekOffset = (5 - i) * 7;
    const startISO = getRelativeDateISO(-dayIndex - weekOffset);
    const endISO = getRelativeDateISO(6 - dayIndex - weekOffset);
    counts[i] = userWorkouts.filter((w) => w.status === "Completed" && w.date >= startISO && w.date <= endISO).length;
  }
  const maxVal = Math.max(1, ...counts);
  const bars = counts.map((val, idx) => {
    const barHeight = Math.round((val / maxVal) * 120);
    const x = 30 + idx * 65;
    const y = 145 - barHeight;
    return "<rect x='" + x + "' y='" + y + "' width='36' height='" + barHeight + "' rx='5' fill='#b6ff3b' />" +
      "<text x='" + (x + 18) + "' y='" + (y - 6) + "' text-anchor='middle' fill='currentColor' font-size='12'>" + val + "</text>" +
      "<text x='" + (x + 18) + "' y='168' text-anchor='middle' fill='#9aa3b2' font-size='12'>" + labels[idx] + "</text>";
  }).join("");
  document.getElementById("weekly-chart").innerHTML = "<svg viewBox='0 0 430 185'>" + bars + "</svg>";
}

/* ===== Weight History ===== */
// Render the sorted table of past weight entries for the logged-in user.
function renderWeightHistory(userWeights) {
  const tbody = document.getElementById("weight-history-body");
  if (userWeights.length === 0) {
    tbody.innerHTML = "<tr><td colspan='2' class='muted'>No weight entries yet.</td></tr>";
    return;
  }
  tbody.innerHTML = userWeights.map((entry) => {
    return "<tr><td>" + entry.date + "</td><td>" + entry.weightKg + " kg</td></tr>";
  }).join("");
}

// Validate and save a new weight entry, updating user profile weight if newest.
function handleWeightSubmit(event, currentUser) {
  event.preventDefault();
  const dateVal = document.getElementById("weight-date").value;
  const okDate = setFieldError("weight-date", dateVal ? "" : "Please pick a date.");
  const okWeight = validateRange("weight-value", 25, 300, "Weight");
  if (!okDate || !okWeight) return;
  const newWeight = Number(document.getElementById("weight-value").value);
  const weights = getStorageItem("weights", []);
  weights.push({ id: "wt" + Date.now(), userId: currentUser.id, date: dateVal, weightKg: newWeight });
  setStorageItem("weights", weights);
  const newest = weights
    .filter((wt) => wt.userId === currentUser.id)
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const users = getStorageItem("users", []);
  const userObj = users.find((u) => u.id === currentUser.id);
  if (userObj && newest) {
    userObj.weightKg = newest.weightKg;
    setStorageItem("users", users);
  }
  showToast("Weight entry saved.", false);
  refreshDashboard(getCurrentUser());
}

// Load latest user data and redraw all dashboard sections.
function refreshDashboard(user) {
  const workouts = getStorageItem("workouts", []).filter((w) => w.userId === user.id);
  const weights = getStorageItem("weights", [])
    .filter((wt) => wt.userId === user.id)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  renderGreeting(user);
  renderSummaryStats(user, workouts, weights);
  renderTodayWorkouts(workouts, user);
  renderWeeklySvgChart(workouts);
  renderWeightHistory(weights);
}

// Initialize dashboard page on DOM ready with member role protection.
document.addEventListener("DOMContentLoaded", () => {
  const currentUser = requireRole(["member"]);
  if (!currentUser) return;
  buildNavbar("dashboard.html");
  document.getElementById("weight-date").value = getRelativeDateISO(0);
  document.getElementById("weight-value").value = currentUser.weightKg;
  bindFormValidation({
    "weight-date": () => setFieldError("weight-date", document.getElementById("weight-date").value ? "" : "Please pick a date."),
    "weight-value": () => validateRange("weight-value", 25, 300, "Weight")
  });
  document.getElementById("weight-form").addEventListener("submit", (e) => handleWeightSubmit(e, currentUser));
  refreshDashboard(currentUser);
});
