/*
 * File: js/manage.js
 * Purpose: Powers staff member-workout oversight and admin-only user management controls.
 * Used by: manage.html
 */

let managerUser = null;
let selectedMemberId = null;

/* ===== Staff & Admin: Member Directory & Workouts ===== */
// Render clickable list of members filtered by search input.
function renderMembersList() {
  const query = document.getElementById("member-search").value.trim().toLowerCase();
  const members = getStorageItem("users", []).filter((u) => {
    return u.role === "member" && u.name.toLowerCase().includes(query);
  });
  const container = document.getElementById("member-list");
  if (members.length === 0) {
    container.innerHTML = "<p class='muted'>No members found.</p>";
    return;
  }
  container.innerHTML = members.map((m) => {
    const activeBadge = m.status === "active" ? "badge-active" : "badge-blocked";
    return "<div class='row-actions' style='justify-content:space-between; padding:0.55rem 0; border-bottom:1px solid var(--border-color);'>" +
      "<div><strong>" + m.name + "</strong><br><span class='muted'>" + m.goal + " &bull; " + m.level + "</span></div>" +
      "<div class='row-actions'><span class='badge " + activeBadge + "'>" + m.status + "</span>" +
      "<button type='button' class='btn btn-sm view-member-btn' data-id='" + m.id + "'>View</button></div></div>";
  }).join("");
  container.querySelectorAll(".view-member-btn").forEach((btn) => {
    btn.addEventListener("click", () => selectMember(btn.dataset.id));
  });
}

// Select a member and display their recent workouts with status dropdowns.
function selectMember(memberId) {
  selectedMemberId = memberId;
  const users = getStorageItem("users", []);
  const member = users.find((u) => u.id === memberId);
  if (!member) return;
  document.getElementById("selected-member-title").textContent = member.name + "'s Workouts";
  document.getElementById("selected-member-hint").textContent = "Email: " + member.email;
  const workouts = getStorageItem("workouts", [])
    .filter((w) => w.userId === memberId)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const tbody = document.getElementById("member-workouts-body");
  if (workouts.length === 0) {
    tbody.innerHTML = "<tr><td colspan='4' class='muted'>No workouts recorded for this member.</td></tr>";
    return;
  }
  const statuses = ["Planned", "In Progress", "Completed", "Skipped"];
  tbody.innerHTML = workouts.map((w) => {
    const opts = statuses.map((s) => "<option value='" + s + "'" + (s === w.status ? " selected" : "") + ">" + s + "</option>").join("");
    return "<tr><td>" + w.date + "</td><td>" + w.exerciseName + "</td><td>" + w.durationMin + " min</td>" +
      "<td><select class='staff-status-select' data-id='" + w.id + "' aria-label='Update status'>" + opts + "</select></td></tr>";
  }).join("");
  tbody.querySelectorAll(".staff-status-select").forEach((sel) => {
    sel.addEventListener("change", () => updateMemberWorkoutStatus(sel.dataset.id, sel.value));
  });
}

// Save a member's updated workout status to localStorage.
function updateMemberWorkoutStatus(workoutId, newStatus) {
  const workouts = getStorageItem("workouts", []);
  const target = workouts.find((w) => w.id === workoutId);
  if (!target) return;
  target.status = newStatus;
  setStorageItem("workouts", workouts);
  showToast("Workout status updated to " + newStatus + ".", false);
}

/* ===== Admin-Only Controls ===== */
// Render summary counts and users table exclusively when logged in as admin.
function renderAdminSection() {
  if (managerUser.role !== "admin") return;
  document.getElementById("admin-only-section").classList.remove("hidden");
  const users = getStorageItem("users", []);
  const workouts = getStorageItem("workouts", []);
  document.getElementById("admin-total-users").textContent = users.length;
  document.getElementById("admin-total-workouts").textContent = workouts.length;
  const tbody = document.getElementById("admin-users-body");
  tbody.innerHTML = users.map((u) => buildAdminUserRow(u)).join("");
  bindAdminTableEvents();
}

// Build HTML for one row of the admin users table, locking self-destructive actions.
function buildAdminUserRow(u) {
  const isSelf = u.id === managerUser.id;
  const roles = ["member", "staff", "admin"];
  const roleOpts = roles.map((r) => "<option value='" + r + "'" + (r === u.role ? " selected" : "") + ">" + r + "</option>").join("");
  const statusCls = u.status === "active" ? "badge-active" : "badge-blocked";
  const blockLabel = u.status === "active" ? "Block" : "Unblock";
  const disabledAttr = isSelf ? " disabled" : "";
  return "<tr><td>" + u.name + (isSelf ? " (You)" : "") + "</td><td>" + u.email + "</td>" +
    "<td><select class='role-select' data-id='" + u.id + "'" + disabledAttr + " aria-label='Role for " + u.name + "'>" + roleOpts + "</select></td>" +
    "<td><span class='badge " + statusCls + "'>" + u.status + "</span></td>" +
    "<td class='row-actions'><button type='button' class='btn btn-secondary btn-sm block-btn' data-id='" + u.id + "'" + disabledAttr + ">" + blockLabel + "</button>" +
    "<button type='button' class='btn btn-danger btn-sm del-user-btn' data-id='" + u.id + "'" + disabledAttr + ">Delete</button></td></tr>";
}

// Attach admin table listeners for role change, block/unblock, and delete.
function bindAdminTableEvents() {
  document.querySelectorAll(".role-select").forEach((sel) => {
    sel.addEventListener("change", () => changeUserRole(sel.dataset.id, sel.value));
  });
  document.querySelectorAll(".block-btn").forEach((btn) => {
    btn.addEventListener("click", () => toggleBlockUser(btn.dataset.id));
  });
  document.querySelectorAll(".del-user-btn").forEach((btn) => {
    btn.addEventListener("click", () => deleteUserAccount(btn.dataset.id));
  });
}

// Change a user's role (admin-only guard prevents unauthorized or self edits).
function changeUserRole(targetId, newRole) {
  if (managerUser.role !== "admin" || targetId === managerUser.id) return;
  const users = getStorageItem("users", []);
  const target = users.find((u) => u.id === targetId);
  if (!target) return;
  target.role = newRole;
  setStorageItem("users", users);
  renderAdminSection();
  renderMembersList();
  showToast("Updated role for " + target.name + ".", false);
}

// Toggle a user's active/blocked status (admin cannot block themselves).
function toggleBlockUser(targetId) {
  if (managerUser.role !== "admin" || targetId === managerUser.id) return;
  const users = getStorageItem("users", []);
  const target = users.find((u) => u.id === targetId);
  if (!target) return;
  target.status = target.status === "active" ? "blocked" : "active";
  setStorageItem("users", users);
  renderAdminSection();
  renderMembersList();
  showToast(target.name + " is now " + target.status + ".", false);
}

// Delete a user and their workouts/plans after confirmation (admin cannot delete self).
function deleteUserAccount(targetId) {
  if (managerUser.role !== "admin" || targetId === managerUser.id) return;
  if (!window.confirm("Delete this user and all their workout data?")) return;
  setStorageItem("users", getStorageItem("users", []).filter((u) => u.id !== targetId));
  setStorageItem("workouts", getStorageItem("workouts", []).filter((w) => w.userId !== targetId));
  setStorageItem("weights", getStorageItem("weights", []).filter((wt) => wt.userId !== targetId));
  setStorageItem("plans", getStorageItem("plans", []).filter((p) => p.userId !== targetId));
  if (selectedMemberId === targetId) {
    selectedMemberId = null;
    document.getElementById("member-workouts-body").innerHTML = "";
  }
  renderAdminSection();
  renderMembersList();
  showToast("User deleted.", false);
}

// Initialize management panel with staff/admin role guard.
document.addEventListener("DOMContentLoaded", () => {
  managerUser = requireRole(["staff", "admin"]);
  if (!managerUser) return;
  buildNavbar("manage.html");
  document.getElementById("manage-role-subtitle").textContent = "Signed in as " + managerUser.name + " (" + managerUser.role + ")";
  document.getElementById("member-search").addEventListener("input", renderMembersList);
  renderAdminSection();
  renderMembersList();
});
