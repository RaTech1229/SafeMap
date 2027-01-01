const form = document.querySelector("form");
const message = document.querySelector("#message");
const nameInput = document.querySelector("#fullname"); // only on the Register page
const submitButton = form.querySelector("button");

function goToDashboard(role) {
  if (sessionStorage.getItem("wantsToReport")) {
    sessionStorage.removeItem("wantsToReport");
    window.location.replace("/report.html");
    return;
  }

  window.location.replace(role === "admin" ? "/admin/dashboard.html" : "/dashboard.html");
}

// Someone who is already logged in doesn't need this page
userReady.then(function (user) {
  if (user) goToDashboard(user.role);
});

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  showMessage(message, "Please wait...");
  submitButton.disabled = true;

  const email = document.querySelector("#email").value;
  const password = document.querySelector("#password").value;
  let result;

  if (nameInput) {
    result = await db.auth.signUp({
      email: email,
      password: password,
      options: { data: { full_name: nameInput.value.trim() } },
    });
  } else {
    result = await db.auth.signInWithPassword({ email: email, password: password });
  }

  submitButton.disabled = false;

  if (result.error) {
    showMessage(message, result.error.message, "error");
    return;
  }

  if (!result.data.session) {
    showMessage(message, "Check your email and open the link to confirm your account.", "success");
    return;
  }

  const user = await loadUser();
  goToDashboard(user.role);
});
