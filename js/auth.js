const form = document.querySelector("form");
const message = document.querySelector("#message");
const nameInput = document.querySelector("#fullname"); // only on the Register page

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  message.textContent = "Please wait...";

  const email = document.querySelector("#email").value;
  const password = document.querySelector("#password").value;
  let result;

  if (nameInput) {
    result = await db.auth.signUp({
      email: email,
      password: password,
      options: { data: { full_name: nameInput.value } },
    });
  } else {
    result = await db.auth.signInWithPassword({ email: email, password: password });
  }

  if (result.error) {
    message.textContent = result.error.message;
    return;
  }

  if (!result.data.session) {
    message.textContent = "Please confirm your email first.";
    return;
  }

  const { data: profile } = await db
  .from("profiles")
  .select("role")
  .eq("id", result.data.user.id)
  .single();

window.location.href = profile?.role === "admin" ? "/admin/dashboard.html" : "/dashboard.html";
});