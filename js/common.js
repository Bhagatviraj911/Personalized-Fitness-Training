/*
 * File: js/common.js
 * Purpose: Shared storage helpers, demo data seeding, validation, authentication, role guard, navbar, and theme toggle.
 * Used by: All pages (index.html, auth.html, dashboard.html, profile.html, workouts.html, planner.html, manage.html).
 */

/* ===== Storage & Session Helpers ===== */
// Read and parse a JSON value from localStorage safely.
function getStorageItem(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

// Save a JavaScript value as JSON in localStorage.
function setStorageItem(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Get the logged-in user object using sessionStorage id, or null if missing.
function getCurrentUser() {
  try {
    const raw = sessionStorage.getItem("fittrack_session");
    if (!raw) return null;
    const session = JSON.parse(raw);
    return getStorageItem("users", []).find((user) => user.id === session.id) || null;
  } catch (error) {
    return null;
  }
}

// Save logged-in user id and role in sessionStorage, or clear and go to auth.html.
function setSessionUser(user) {
  sessionStorage.setItem("fittrack_session", JSON.stringify({ id: user.id, role: user.role }));
}

// Clear active session and redirect user to login page.
function logoutUser() {
  sessionStorage.removeItem("fittrack_session");
  window.location.href = "auth.html";
}

/* ===== Demo Data Seeding ===== */
// Return local YYYY-MM-DD date shifted by offsetDays from today.
function getRelativeDateISO(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + m + "-" + d;
}

// Create default accounts, sample workouts, and weights on first load.
// Note: Passwords are stored as plain text ONLY because this is a classroom demo with no server.
function seedDemoData() {
  if (getStorageItem("users", []).length > 0) return;
  setStorageItem("users", [
    { id: "u1", name: "Alex Admin", email: "admin@fittrack.com", password: "Admin@123", role: "admin", age: 30, heightCm: 178, weightKg: 78, goal: "muscle gain", level: "advanced", status: "active" },
    { id: "u2", name: "Sam Staff", email: "staff@fittrack.com", password: "Staff@123", role: "staff", age: 27, heightCm: 172, weightKg: 70, goal: "endurance", level: "intermediate", status: "active" },
    { id: "u3", name: "Maya Member", email: "member@fittrack.com", password: "Member@123", role: "member", age: 22, heightCm: 168, weightKg: 68, goal: "fat loss", level: "intermediate", status: "active" }
  ]);
  setStorageItem("workouts", [
    { id: "w1", userId: "u3", exerciseName: "Brisk Walking", date: getRelativeDateISO(0), sets: 1, reps: 1, weightKg: 0, durationMin: 30, status: "Planned" },
    { id: "w2", userId: "u3", exerciseName: "Push-Ups", date: getRelativeDateISO(0), sets: 3, reps: 15, weightKg: 0, durationMin: 15, status: "Completed" },
    { id: "w3", userId: "u3", exerciseName: "Jump Rope", date: getRelativeDateISO(-1), sets: 4, reps: 50, weightKg: 0, durationMin: 20, status: "Completed" },
    { id: "w4", userId: "u3", exerciseName: "Bodyweight Squats", date: getRelativeDateISO(-2), sets: 3, reps: 20, weightKg: 0, durationMin: 20, status: "Completed" },
    { id: "w5", userId: "u3", exerciseName: "Plank Hold", date: getRelativeDateISO(-7), sets: 3, reps: 1, weightKg: 0, durationMin: 10, status: "Completed" },
    { id: "w6", userId: "u3", exerciseName: "Running", date: getRelativeDateISO(-14), sets: 1, reps: 1, weightKg: 0, durationMin: 35, status: "Completed" },
    { id: "w7", userId: "u3", exerciseName: "Dumbbell Lunges", date: getRelativeDateISO(-21), sets: 3, reps: 12, weightKg: 10, durationMin: 25, status: "Completed" },
    { id: "w8", userId: "u3", exerciseName: "Cycling", date: getRelativeDateISO(-30), sets: 1, reps: 1, weightKg: 0, durationMin: 40, status: "Completed" }
  ]);
  setStorageItem("weights", [
    { id: "wt1", userId: "u3", date: getRelativeDateISO(-21), weightKg: 70 },
    { id: "wt2", userId: "u3", date: getRelativeDateISO(-14), weightKg: 69.2 },
    { id: "wt3", userId: "u3", date: getRelativeDateISO(-7), weightKg: 68.5 },
    { id: "wt4", userId: "u3", date: getRelativeDateISO(0), weightKg: 68 }
  ]);
}

/* ===== Validation Rules & Helpers ===== */
// Regex: 3 to 40 characters containing only letters and spaces.
const NAME_REGEX = /^[A-Za-z ]{3,40}$/;
// Regex: standard email format with local part, @, domain, and extension.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Regex: min 8 chars with 1 lowercase, 1 uppercase, 1 digit, and 1 special character.
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

// Show or clear a red validation message below a field.
function setFieldError(inputId, message) {
  const input = document.getElementById(inputId);
  const errorBox = document.getElementById(inputId + "-error");
  if (input) input.classList.toggle("input-error", Boolean(message));
  if (errorBox) errorBox.textContent = message || "";
  return !message;
}

// Validate a text input against a regular expression.
function validatePattern(inputId, regex, message) {
  const value = document.getElementById(inputId).value.trim();
  return setFieldError(inputId, regex.test(value) ? "" : message);
}

// Validate that a numeric input falls inside [min, max].
function validateRange(inputId, min, max, label) {
  const num = Number(document.getElementById(inputId).value);
  const valid = !Number.isNaN(num) && num >= min && num <= max;
  return setFieldError(inputId, valid ? "" : label + " must be between " + min + " and " + max + ".");
}

// Attach input and blur validation listeners for a map of fieldId -> function.
function bindFormValidation(rulesMap) {
  Object.keys(rulesMap).forEach((fieldId) => {
    const el = document.getElementById(fieldId);
    if (!el) return;
    el.addEventListener("input", () => rulesMap[fieldId]());
    el.addEventListener("blur", () => rulesMap[fieldId]());
  });
}

/* ===== Toast, Theme, Badges & Navbar ===== */
// Return the CSS badge class matching a workout status string.
function getStatusBadgeClass(status) {
  if (status === "Completed") return "badge-completed";
  if (status === "In Progress") return "badge-progress";
  if (status === "Skipped") return "badge-skipped";
  return "badge-planned";
}

// Display a brief feedback toast at the bottom-right corner.
function showToast(message, isError) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = isError ? "toast error show" : "toast show";
  setTimeout(() => toast.classList.remove("show"), 2600);
}

// Apply saved theme from localStorage on page load.
function applySavedTheme() {
  document.body.classList.toggle("light-theme", localStorage.getItem("fittrack_theme") === "light");
}

// Toggle light/dark theme and save choice in localStorage.
function toggleTheme() {
  const isLight = document.body.classList.toggle("light-theme");
  localStorage.setItem("fittrack_theme", isLight ? "light" : "dark");
}

// Build role-based navigation bar into #navbar-container.
function buildNavbar(activePage) {
  const container = document.getElementById("navbar-container");
  if (!container) return;
  const user = getCurrentUser();
  let links = [{ href: "index.html", text: "Home" }, { href: "auth.html", text: "Login / Register" }];
  if (user && user.role === "member") {
    links = [{ href: "dashboard.html", text: "Dashboard" }, { href: "workouts.html", text: "Workouts" }, { href: "planner.html", text: "Planner" }, { href: "profile.html", text: "Profile" }];
  } else if (user) {
    links = [{ href: "manage.html", text: "Manage" }, { href: "profile.html", text: "Profile" }];
  }
  const navItems = links.map((l) => "<li><a href='" + l.href + "' class='" + (l.href === activePage ? "active" : "") + "'>" + l.text + "</a></li>").join("");
  const logoutBtn = user ? "<button type='button' id='logout-btn' class='btn btn-secondary btn-sm'>Logout</button>" : "";
  container.innerHTML = "<header class='site-header'><nav class='navbar' aria-label='Main navigation'><a href='index.html' class='brand'>FitTrack</a>" +
    "<div class='nav-actions'><button type='button' id='theme-btn' class='btn btn-secondary btn-sm'>Theme</button>" + logoutBtn +
    "<button type='button' id='menu-btn' class='menu-toggle' aria-label='Toggle menu'>Menu</button></div><ul id='nav-links' class='nav-links'>" + navItems + "</ul></nav></header>";
  document.getElementById("theme-btn").addEventListener("click", toggleTheme);
  document.getElementById("menu-btn").addEventListener("click", () => document.getElementById("nav-links").classList.toggle("open"));
  if (user) document.getElementById("logout-btn").addEventListener("click", logoutUser);
}

/* ===== Role Guard & Shared Exercise Fetch ===== */
// Return default home page for a given user role.
function getHomeForRole(role) {
  return role === "member" ? "dashboard.html" : "manage.html";
}

// Redirect away if user is logged out, blocked, or lacks an allowed role.
function requireRole(allowedRoles) {
  const user = getCurrentUser();
  if (!user || user.status === "blocked") {
    sessionStorage.removeItem("fittrack_session");
    window.location.href = "auth.html";
    return null;
  }
  if (!allowedRoles.includes(user.role)) {
    window.location.href = getHomeForRole(user.role);
    return null;
  }
  return user;
}

// Fetch exercises JSON with .then() and fall back in .catch() if offline.
function fetchExercises(onSuccess) {
  const fallback = [
    { id: "e1", name: "Push-Ups", muscleGroup: "Chest", difficulty: "beginner", caloriesPerMinute: 7 },
    { id: "e2", name: "Bodyweight Squats", muscleGroup: "Legs", difficulty: "beginner", caloriesPerMinute: 8 },
    { id: "e3", name: "Plank Hold", muscleGroup: "Core", difficulty: "beginner", caloriesPerMinute: 5 },
    { id: "e4", name: "Brisk Walking", muscleGroup: "Cardio", difficulty: "beginner", caloriesPerMinute: 5 },
    { id: "e5", name: "Running", muscleGroup: "Cardio", difficulty: "intermediate", caloriesPerMinute: 11 },
    { id: "e6", name: "Dumbbell Lunges", muscleGroup: "Legs", difficulty: "intermediate", caloriesPerMinute: 8 }
  ];
  fetch("data/exercises.json")
    .then((res) => { if (!res.ok) throw new Error("Failed"); return res.json(); })
    .then((data) => onSuccess(data))
    .catch(() => onSuccess(fallback));
}

/* ===== Auth Page (auth.html) ===== */
// Toggle between Login and Register tabs and bind validation on auth.html.
function initAuthPage() {
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  if (!loginForm || !registerForm) return;
  const loginTab = document.getElementById("tab-login");
  const registerTab = document.getElementById("tab-register");
  loginTab.addEventListener("click", () => {
    loginForm.classList.remove("hidden"); registerForm.classList.add("hidden");
    loginTab.classList.remove("btn-secondary"); registerTab.classList.add("btn-secondary");
  });
  registerTab.addEventListener("click", () => {
    registerForm.classList.remove("hidden"); loginForm.classList.add("hidden");
    registerTab.classList.remove("btn-secondary"); loginTab.classList.add("btn-secondary");
  });
  bindFormValidation({
    "login-email": () => validatePattern("login-email", EMAIL_REGEX, "Enter a valid email address."),
    "login-password": () => setFieldError("login-password", document.getElementById("login-password").value ? "" : "Password is required."),
    "reg-name": () => validatePattern("reg-name", NAME_REGEX, "Name must be 3-40 letters and spaces."),
    "reg-email": () => validatePattern("reg-email", EMAIL_REGEX, "Enter a valid email address."),
    "reg-password": () => validatePattern("reg-password", PASSWORD_REGEX, "Min 8 chars with upper, lower, digit, special char."),
    "reg-confirm": () => setFieldError("reg-confirm", document.getElementById("reg-confirm").value === document.getElementById("reg-password").value ? "" : "Passwords do not match."),
    "reg-age": () => validateRange("reg-age", 13, 90, "Age"),
    "reg-height": () => validateRange("reg-height", 100, 250, "Height"),
    "reg-weight": () => validateRange("reg-weight", 25, 300, "Weight")
  });
  loginForm.addEventListener("submit", handleLoginSubmit);
  registerForm.addEventListener("submit", handleRegisterSubmit);
}

// Validate login credentials, block suspended accounts, and redirect by role.
function handleLoginSubmit(event) {
  event.preventDefault();
  const okEmail = validatePattern("login-email", EMAIL_REGEX, "Enter a valid email address.");
  const pass = document.getElementById("login-password").value;
  if (!okEmail || !setFieldError("login-password", pass ? "" : "Password is required.")) return;
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const user = getStorageItem("users", []).find((u) => u.email.toLowerCase() === email && u.password === pass);
  if (!user) return showToast("Invalid email or password.", true);
  if (user.status === "blocked") return showToast("Your account is blocked.", true);
  setSessionUser(user);
  window.location.href = getHomeForRole(user.role);
}

// Validate registration inputs, prevent duplicate emails, and save new member.
function handleRegisterSubmit(event) {
  event.preventDefault();
  const checks = [
    validatePattern("reg-name", NAME_REGEX, "Name must be 3-40 letters and spaces."),
    validatePattern("reg-email", EMAIL_REGEX, "Enter a valid email address."),
    validatePattern("reg-password", PASSWORD_REGEX, "Min 8 chars with upper, lower, digit, special char."),
    setFieldError("reg-confirm", document.getElementById("reg-confirm").value === document.getElementById("reg-password").value ? "" : "Passwords do not match."),
    validateRange("reg-age", 13, 90, "Age"),
    validateRange("reg-height", 100, 250, "Height"),
    validateRange("reg-weight", 25, 300, "Weight")
  ];
  if (checks.includes(false)) return showToast("Please fix highlighted errors.", true);
  const email = document.getElementById("reg-email").value.trim().toLowerCase();
  const users = getStorageItem("users", []);
  if (users.some((u) => u.email.toLowerCase() === email)) {
    setFieldError("reg-email", "Email is already registered.");
    return showToast("Duplicate email not allowed.", true);
  }
  const newUser = {
    id: "u" + Date.now(), name: document.getElementById("reg-name").value.trim(), email: email,
    password: document.getElementById("reg-password").value, role: "member",
    age: Number(document.getElementById("reg-age").value), heightCm: Number(document.getElementById("reg-height").value),
    weightKg: Number(document.getElementById("reg-weight").value), goal: document.getElementById("reg-goal").value,
    level: document.getElementById("reg-level").value, status: "active"
  };
  users.push(newUser);
  setStorageItem("users", users);
  const weights = getStorageItem("weights", []);
  weights.push({ id: "wt" + Date.now(), userId: newUser.id, date: getRelativeDateISO(0), weightKg: newUser.weightKg });
  setStorageItem("weights", weights);
  setSessionUser(newUser);
  window.location.href = "dashboard.html";
}

// Initialize theme, demo data, and auth listeners when DOM loads.
document.addEventListener("DOMContentLoaded", () => {
  applySavedTheme();
  seedDemoData();
  initAuthPage();
});
