/*
 * File: js/profile.js
 * Purpose: Manages viewing/updating user profile details, BMI category badge, and daily calorie estimate.
 * Used by: profile.html
 */

/* ===== BMI & Calorie Calculations ===== */
// Calculate BMI and return its numeric value, category label, and badge class.
function computeBmi(heightCm, weightKg) {
  const heightMeters = heightCm / 100;
  const bmi = Number((weightKg / (heightMeters * heightMeters)).toFixed(1));
  if (bmi < 18.5) return { bmi: bmi, label: "Underweight", badgeClass: "badge-underweight" };
  if (bmi < 25) return { bmi: bmi, label: "Normal", badgeClass: "badge-normal" };
  if (bmi < 30) return { bmi: bmi, label: "Overweight", badgeClass: "badge-overweight" };
  return { bmi: bmi, label: "Obese", badgeClass: "badge-obese" };
}

// Estimate daily calories: base (weight * 24) + activity offset + goal adjustment.
function computeDailyCalories(weightKg, level, goal) {
  const restingCalories = weightKg * 24;
  let activityBonus = 300;
  if (level === "intermediate") activityBonus = 450;
  else if (level === "advanced") activityBonus = 600;
  let goalOffset = 0;
  if (goal === "fat loss") goalOffset = -350;
  else if (goal === "muscle gain") goalOffset = 300;
  else if (goal === "endurance") goalOffset = 150;
  return Math.round(restingCalories + activityBonus + goalOffset);
}

/* ===== Profile Form & Display ===== */
// Fill profile inputs and health summary card from the user object.
function populateProfile(user) {
  document.getElementById("profile-role-label").textContent = "Role: " + user.role.toUpperCase();
  document.getElementById("prof-name").value = user.name;
  document.getElementById("prof-email").value = user.email;
  document.getElementById("prof-age").value = user.age;
  document.getElementById("prof-height").value = user.heightCm;
  document.getElementById("prof-weight").value = user.weightKg;
  document.getElementById("prof-goal").value = user.goal;
  document.getElementById("prof-level").value = user.level;
  updateHealthSummary(user.heightCm, user.weightKg, user.level, user.goal);
}

// Refresh BMI badge and calorie target preview on the right card.
function updateHealthSummary(heightCm, weightKg, level, goal) {
  const bmiInfo = computeBmi(heightCm, weightKg);
  document.getElementById("prof-bmi-value").textContent = bmiInfo.bmi;
  const badge = document.getElementById("prof-bmi-badge");
  badge.textContent = bmiInfo.label;
  badge.className = "badge " + bmiInfo.badgeClass;
  const targetCalories = computeDailyCalories(weightKg, level, goal);
  document.getElementById("prof-calories-value").textContent = targetCalories + " kcal";
  document.getElementById("prof-calories-note").textContent = "Based on " + weightKg + " kg, " + level + " activity, and " + goal + " goal.";
}

// Validate and save updated profile fields to localStorage.
function handleProfileSubmit(event, currentUser) {
  event.preventDefault();
  const checks = [
    validatePattern("prof-name", NAME_REGEX, "Name must be 3-40 letters and spaces."),
    validateRange("prof-age", 13, 90, "Age"),
    validateRange("prof-height", 100, 250, "Height"),
    validateRange("prof-weight", 25, 300, "Weight")
  ];
  if (checks.includes(false)) return showToast("Please fix invalid profile fields.", true);
  const users = getStorageItem("users", []);
  const target = users.find((u) => u.id === currentUser.id);
  if (!target) return;
  const newWeight = Number(document.getElementById("prof-weight").value);
  const weightChanged = target.weightKg !== newWeight;
  target.name = document.getElementById("prof-name").value.trim();
  target.age = Number(document.getElementById("prof-age").value);
  target.heightCm = Number(document.getElementById("prof-height").value);
  target.weightKg = newWeight;
  target.goal = document.getElementById("prof-goal").value;
  target.level = document.getElementById("prof-level").value;
  setStorageItem("users", users);
  if (weightChanged) {
    const weights = getStorageItem("weights", []);
    weights.push({ id: "wt" + Date.now(), userId: target.id, date: getRelativeDateISO(0), weightKg: newWeight });
    setStorageItem("weights", weights);
  }
  updateHealthSummary(target.heightCm, target.weightKg, target.level, target.goal);
  showToast("Profile updated successfully.", false);
}

// Initialize profile page with role check, live validation, and submit listener.
document.addEventListener("DOMContentLoaded", () => {
  const currentUser = requireRole(["member", "staff", "admin"]);
  if (!currentUser) return;
  buildNavbar("profile.html");
  populateProfile(currentUser);
  bindFormValidation({
    "prof-name": () => validatePattern("prof-name", NAME_REGEX, "Name must be 3-40 letters and spaces."),
    "prof-age": () => validateRange("prof-age", 13, 90, "Age"),
    "prof-height": () => validateRange("prof-height", 100, 250, "Height"),
    "prof-weight": () => validateRange("prof-weight", 25, 300, "Weight")
  });
  document.getElementById("profile-form").addEventListener("submit", (e) => handleProfileSubmit(e, currentUser));
});
