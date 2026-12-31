async function checkUser() {
  const { data } = await db.auth.getSession();

  if (!data.session) {
    window.location.replace("/login.html");
    return;
  }

  const { data: profile, error } = await db
    .from("profiles")
    .select("full_name, role")
    .eq("id", data.session.user.id)
    .single();

  const isAdminPage = window.location.pathname.startsWith("/admin");

  if (isAdminPage && (error || profile.role !== "admin")) {
    window.location.replace("/dashboard.html");
    return;
  }

  const welcome = document.querySelector("#welcome");
  if (welcome && profile) {
    welcome.textContent = `Welcome, ${profile.full_name}!`;
  }
}

document.querySelector("#logout").addEventListener("click", async function (event) {
  event.preventDefault();
  await db.auth.signOut();
  window.location.replace("/login.html");
});

checkUser();