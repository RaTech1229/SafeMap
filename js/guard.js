// Only for pages that need a login. It keeps people on the right page,
// but the real protection is Row Level Security in the database.

userReady.then(function (user) {
  if (!user) {
    window.location.replace("/login.html");
    return;
  }

  if (window.location.pathname.startsWith("/admin") && user.role !== "admin") {
    window.location.replace("/dashboard.html");
  }
});
