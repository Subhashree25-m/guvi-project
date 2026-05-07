// ── Auth Guard ────────────────────────────────────────────────
const token  = localStorage.getItem("sessionToken");
const userId = localStorage.getItem("userId");

if (!token || !userId) {
  window.location.href = "login.html";
}

// ── Toast Notifications ───────────────────────────────────────
function showToast(type, msg) {
  const icons = { success: "✅", error: "❌", info: "ℹ️" };
  const toast = $(`
    <div class="toast ${type}">
      <span class="toast-icon">${icons[type] || "ℹ️"}</span>
      <span class="toast-msg">${msg}</span>
    </div>
  `);
  $("#toastContainer").append(toast);
  setTimeout(() => {
    toast.addClass("removing");
    setTimeout(() => toast.remove(), 350);
  }, 3500);
}

function showAlert(type, msg) {
  const icons = { success: "✅", danger: "❌", info: "ℹ️" };
  $("#alertArea").html(`<div class="alert alert-${type}">${icons[type] || ""} ${msg}</div>`);
  setTimeout(() => $("#alertArea").html(""), 4000);
}

// ── Avatar Initials ───────────────────────────────────────────
function setAvatar(name) {
  const initials = name
    ? name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2)
    : "?";
  $("#avatarInitials").text(initials);
}

// ── Format Date ───────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric", month: "long", year: "numeric"
    });
  } catch { return dateStr; }
}

// ── Calculate age from DOB ────────────────────────────────────
function calculateAge(dob) {
  if (!dob) return "";
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

// ── Toggle edit/view mode ─────────────────────────────────────
function toggleEdit(section) {
  $("#" + section + "-view").addClass("d-none");
  $("#" + section + "-edit").removeClass("d-none");
}

function cancelEdit(section) {
  $("#" + section + "-edit").addClass("d-none");
  $("#" + section + "-view").removeClass("d-none");
}

// ── Render profile data to DOM ────────────────────────────────
function renderProfile(p) {
  const name = p.name || "";
  $("#profileName").text(name || "Your Name");
  $("#profileEmail").text(p.email || "—");
  $("#profileUsername").text(p.username || name || "—");
  $("#memberSince").text(p.memberSince || "—");
  setAvatar(name);

  const age = p.age || (p.dob ? calculateAge(p.dob) : "");
  $("#statAge").text(age || "—");
  $("#statContact").text(p.phone || "—");
  $("#statCity").text(p.city || "—");

  $("#view-fullname").text(name || "—");
  $("#view-dob").text(formatDate(p.dob));
  $("#view-age").text(age || "—");
  $("#view-gender").text(p.gender || "—");

  $("#edit-fullname").val(name);
  $("#edit-dob").val(p.dob || "");
  $("#edit-gender").val(p.gender || "");

  $("#view-phone").text(p.phone   || "—");
  $("#view-city").text(p.city     || "—");
  $("#view-state").text(p.state   || "—");
  $("#view-country").text(p.country || "—");

  $("#edit-phone").val(p.phone   || "");
  $("#edit-city").val(p.city     || "");
  $("#edit-state").val(p.state   || "");
  $("#edit-country").val(p.country || "");

  if (p.bio) {
    let bioHTML = `<p style="color:var(--text-secondary);font-size:.9rem;line-height:1.7;">${p.bio}</p>`;
    if (p.occupation) {
      bioHTML += `<div class="meta-chip" style="display:inline-flex;margin-top:.75rem;">💼 <span style="color:var(--accent-light)">${p.occupation}</span></div>`;
    }
    $("#view-bio").html(bioHTML);
  } else {
    $("#view-bio").html(`<p style="color:var(--text-muted);font-size:.9rem;line-height:1.7;font-style:italic;">No bio added yet. Click Edit to add one.</p>`);
  }

  $("#edit-bio").val(p.bio || "");
  $("#edit-occupation").val(p.occupation || "");
}

// ── Load profile from server ──────────────────────────────────
function loadProfile() {
  $.ajax({
    url: "php/profile.php",
    type: "GET",
    data: { userId: userId, token: token },
    dataType: "json",
    success: function (res) {
      if (res.success) {
        renderProfile(res.profile);
        localStorage.setItem("nexauth_profile", JSON.stringify(res.profile));
        localStorage.setItem("userName", res.profile.name || "");
      } else {
        showAlert("danger", res.message || "Failed to load profile.");
      }
    },
    error: function (xhr) {
      showAlert("danger", "Server error while loading profile.");
      console.error("Profile load error:", xhr.responseText);
    }
  });
}

// ── Save section ──────────────────────────────────────────────
function saveSection(section) {
  let data = { userId: userId, token: token };

  if (section === "personal") {
    const dob = $("#edit-dob").val().trim();
    data.name   = $("#edit-fullname").val().trim();
    data.dob    = dob;
    data.gender = $("#edit-gender").val().trim();
    data.age    = dob ? String(calculateAge(dob)) : "";
    if (!data.name) { showToast("error", "Name cannot be empty."); return; }
  } else if (section === "contact") {
    data.phone   = $("#edit-phone").val().trim();
    data.city    = $("#edit-city").val().trim();
    data.state   = $("#edit-state").val().trim();
    data.country = $("#edit-country").val().trim();
  } else if (section === "bio") {
    data.bio        = $("#edit-bio").val().trim();
    data.occupation = $("#edit-occupation").val().trim();
  }

  const saveBtn = $(`#${section}-edit .btn-success`);
  saveBtn.prop("disabled", true).html('<i class="fa-solid fa-spinner fa-spin"></i> Saving...');

  $.ajax({
    url: "php/profile.php",
    type: "POST",
    contentType: "application/json",
    data: JSON.stringify(data),
    dataType: "json",
    success: function (res) {
      if (res.success) {
        showToast("success", "Profile updated successfully!");
        cancelEdit(section);
        loadProfile();
      } else {
        showToast("error", res.message || "Save failed.");
      }
    },
    error: function (xhr) {
      showToast("error", "Server error. Please try again.");
      console.error("Save error:", xhr.responseText);
    },
    complete: function () {
      saveBtn.prop("disabled", false).html('<i class="fa-solid fa-check"></i> Save');
    }
  });
}

// ── Logout ────────────────────────────────────────────────────
function handleLogout() {
  if (!confirm("Are you sure you want to log out?")) return;
  $.ajax({
    url: "php/login.php",
    type: "DELETE",
    contentType: "application/json",
    data: JSON.stringify({ token: token }),
    complete: function () {
      localStorage.clear();
      setTimeout(() => window.location.href = "login.html", 400);
    }
  });
}

// ── Delete account ────────────────────────────────────────────
function confirmDeleteAccount() {
  if (!confirm("Are you SURE you want to permanently delete your account? This cannot be undone!")) return;
  $.ajax({
    url: "php/register.php",
    type: "DELETE",
    contentType: "application/json",
    data: JSON.stringify({ userId: userId, token: token }),
    dataType: "json",
    success: function (res) {
      if (res.success) {
        localStorage.clear();
        setTimeout(() => window.location.href = "index.html", 1000);
      } else {
        showToast("error", res.message || "Could not delete account.");
      }
    },
    error: function () {
      showToast("error", "Server error. Please try again.");
    }
  });
}

// ── Init ──────────────────────────────────────────────────────
$(document).ready(function () {

  loadProfile();

  // Personal
  $("#editPersonalBtn").click(() => toggleEdit("personal"));
  $("#cancelPersonalBtn").click(() => cancelEdit("personal"));
  $("#savePersonalBtn").click(() => saveSection("personal"));

  // Contact
  $("#editContactBtn").click(() => toggleEdit("contact"));
  $("#cancelContactBtn").click(() => cancelEdit("contact"));
  $("#saveContactBtn").click(() => saveSection("contact"));

  // Bio
  $("#editBioBtn").click(() => toggleEdit("bio"));
  $("#cancelBioBtn").click(() => cancelEdit("bio"));
  $("#saveBioBtn").click(() => saveSection("bio"));

  // Logout
  $("#logoutBtn").click(handleLogout);

  // Delete Account
  $("#deleteAccountBtn").click(confirmDeleteAccount);

});