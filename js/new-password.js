const form = document.querySelector("form");
const message = document.querySelector("#message");
const submitButton = form.querySelector("button");

// The email link logs the person in. With no login, the link was old or already used.
userReady.then(function (user) {
  if (user) return;

  submitButton.disabled = true;
  showMessage(message, "This link is old or was already used. ", "error");
  const link = make("a", "", t("Get a new one"));
  link.href = "/forgot-password.html";
  message.append(link);
});

form.addEventListener("submit", async function (event) {
  event.preventDefault();

  const password = document.querySelector("#password").value;
  if (password !== document.querySelector("#repeat").value) {
    showMessage(message, "The two passwords don't match.", "error");
    return;
  }

  submitButton.disabled = true;
  showMessage(message, "Saving...");
  const { error } = await db.auth.updateUser({ password: password });

  if (error) {
    submitButton.disabled = false;
    showMessage(message, error.message, "error");
    return;
  }

  showMessage(message, "Your password was changed. ", "success");
  const link = make("a", "", t("Continue to SafeMap"));
  link.href = "/dashboard.html";
  message.append(link);
});
