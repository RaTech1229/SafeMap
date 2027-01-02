const form = document.querySelector("form");
const nameInput = document.querySelector("#fullname");
const message = document.querySelector("#message");

async function loadProfile() {
  const user = await userReady;
  if (!user) return; // guard.js sends them to the login page

  const { data } = await db.auth.getSession();
  nameInput.value = user.name;
  document.querySelector("#email").textContent = data.session.user.email;
  document.querySelector("#role").textContent = user.role === "admin" ? t("Administrator") : t("Resident");
}

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  showMessage(message, "Saving...");

  const user = await userReady;
  const { error } = await db
    .from("profiles")
    .update({ full_name: nameInput.value.trim() })
    .eq("id", user.id);

  if (error) showMessage(message, error.message, "error");
  else showMessage(message, "Your name was updated.", "success");
});

document.querySelector("#profile-logout").addEventListener("click", logOut);

loadProfile();
