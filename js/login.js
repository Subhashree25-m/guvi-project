function handleLogin() {
  const identifier = $("#identifier").val().trim();
  const password   = $("#password").val().trim();

  $(".invalid-feedback").addClass("d-none").text("");
  $("#alertArea").html("");

  if (!identifier) { $("#identifier-error").removeClass("d-none").text("Email is required."); return; }
  if (!password)   { $("#password-error").removeClass("d-none").text("Password is required."); return; }

  $("#loginBtn").prop("disabled", true);
  $("#loginBtn .btn-text").html("Signing in...");

  $.ajax({
    url: "php/login.php",
    type: "POST",
    contentType: "application/json",
    data: JSON.stringify({ email: identifier, password }),
    dataType: "json",
    success: function (res) {
      if (res.success) {
        localStorage.setItem("sessionToken", res.token);
        localStorage.setItem("userId", res.userId);
        localStorage.setItem("userName", res.name);
        window.location.href = "profile.html";
      } else {
        $("#alertArea").html('<div class="alert alert-danger">' + res.message + '</div>');
        $("#loginBtn").prop("disabled", false);
        $("#loginBtn .btn-text").html('<i class="fa-solid fa-right-to-bracket"></i> &nbsp;Sign In');
      }
    },
    error: function () {
      $("#alertArea").html('<div class="alert alert-danger">Server error. Please try again.</div>');
      $("#loginBtn").prop("disabled", false);
      $("#loginBtn .btn-text").html('<i class="fa-solid fa-right-to-bracket"></i> &nbsp;Sign In');
    }
  });
}

function togglePassword(inputId, iconId) {
  const input = document.getElementById(inputId);
  const icon  = document.getElementById(iconId);
  if (input.type === "password") {
    input.type = "text";
    icon.classList.replace("fa-eye", "fa-eye-slash");
  } else {
    input.type = "password";
    icon.classList.replace("fa-eye-slash", "fa-eye");
  }
}
// ── Init ─────────────────────────────────────────────
$(document).ready(function () {

  // Login button click
  $("#loginBtn").on("click", function () {
    handleLogin();
  });

  // Enter key support
  $("#password, #identifier").on("keypress", function (e) {
    if (e.which === 13) {
      handleLogin();
    }
  });

});