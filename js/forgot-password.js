const form = document.querySelector("form");
const message = document.querySelector("#message");
const submitButton = form.querySelector("button");

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  submitButton.disabled = true;
  showMessage(message, "Please wait...");

  const email = document.querySelector("#email").value;
  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/new-password.html`,
  });

  submitButton.disabled = false;

  if (error) {
    showMessage(message, error.message, "error");
    return;
  }

  // Say the same thing for every email, so nobody can check who has an account
  showMessage(message, "If that email has an account, a link is on its way. Check your spam folder too.", "success");
});
