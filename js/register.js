function handleRegister() {
  const name     = $("#fullname").val().trim();
  const email    = $("#email").val().trim();
  const password = $("#password").val().trim();
  const confirm  = $("#confirmPassword").val().trim();

  $(".invalid-feedback").addClass("d-none").text("");
  $("#alertArea").html("");

  let valid = true;
  if (!name) { $("#fullname-error").removeClass("d-none").text("Full name is required."); valid = false; }
  if (!email) { $("#email-error").removeClass("d-none").text("Email is required."); valid = false; }
  if (!password || password.length < 6) { $("#password-error").removeClass("d-none").text("Min 6 characters."); valid = false; }
  if (password !== confirm) { $("#confirm-error").removeClass("d-none").text("Passwords do not match."); valid = false; }
  if (!valid) return;

  $("#registerBtn").prop("disabled", true);
  $("#registerBtn .btn-text").html("Registering...");

  $.ajax({
    url: "php/register.php",
    type: "POST",
    contentType: "application/json",
    data: JSON.stringify({ name, email, password }),
    dataType: "json",
    success: function (res) {
      if (res.success) {
        $("#alertArea").html('<div class="alert alert-success">Registration successful! Redirecting...</div>');
        setTimeout(() => { window.location.href = "login.html"; }, 1500);
      } else {
        $("#alertArea").html('<div class="alert alert-danger">' + res.message + '</div>');
        $("#registerBtn").prop("disabled", false);
        $("#registerBtn .btn-text").html('<i class="fa-solid fa-user-plus"></i> &nbsp;Create Account');
      }
    },
    error: function () {
      $("#alertArea").html('<div class="alert alert-danger">Server error. Please try again.</div>');
      $("#registerBtn").prop("disabled", false);
      $("#registerBtn .btn-text").html('<i class="fa-solid fa-user-plus"></i> &nbsp;Create Account');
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

$(document).ready(function () {
  $("#password").on("input", function () {
    const val = $(this).val();
    let strength = 0;
    if (val.length >= 8) strength++;
    if (/[A-Z]/.test(val)) strength++;
    if (/[0-9]/.test(val)) strength++;
    if (/[^A-Za-z0-9]/.test(val)) strength++;
    const colors = ["#ff4444","#ffaa00","#88cc00","#00cc44"];
    const labels = ["","Weak","Fair","Good","Strong"];
    ["#bar1","#bar2","#bar3","#bar4"].forEach((bar, i) => {
      $(bar).css("background", i < strength ? colors[strength-1] : "");
    });
    $("#pwStrengthLabel").text(labels[strength]);
  });
});
$(document).ready(function () {

  $("#registerBtn").click(function () {
    handleRegister();
  });

});