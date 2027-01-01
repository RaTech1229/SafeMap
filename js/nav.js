// Builds the menu on every page. The links depend on who is logged in.

const menus = {
  visitor: [["Map", "/map.html"], ["Log in", "/login.html"], ["Register", "/register.html"]],
  resident: [["Dashboard", "/dashboard.html"], ["Report", "/report.html"], ["My reports", "/my-reports.html"], ["Map", "/map.html"]],
  admin: [["Review", "/admin/dashboard.html"], ["Report", "/report.html"], ["My reports", "/my-reports.html"], ["Map", "/map.html"]],
};

// Gives back the logged-in user, or null for a visitor
async function loadUser() {
  const { data } = await db.auth.getSession();
  if (!data.session) return null;

  const { data: profile, error } = await db
    .from("profiles")
    .select("full_name, role")
    .eq("id", data.session.user.id)
    .single();

  if (error) console.error(error);

  return {
    id: data.session.user.id,
    name: profile?.full_name ?? "",
    role: profile?.role ?? "resident",
  };
}

// "/map.html" and "/map" are the same page, so compare them without ".html"
function cleanPath(path) {
  return path.replace(".html", "");
}

function buildMenu(user) {
  const nav = document.querySelector("#nav");
  nav.replaceChildren();

  for (const [label, path] of menus[user ? user.role : "visitor"]) {
    const link = make("a", "", label);
    link.href = path;
    if (cleanPath(path) === cleanPath(window.location.pathname)) {
      link.setAttribute("aria-current", "page");
    }
    nav.append(link);
  }

  if (user) {
    const logout = make("button", "", "Log out");
    logout.addEventListener("click", async function () {
      await db.auth.signOut();
      window.location.replace("/login.html");
    });
    nav.append(logout);
  }
}

// Other scripts can write "await userReady" to get the user without asking Supabase again
const userReady = loadUser();
userReady.then(buildMenu);

// Adds the same footer to every page
function buildFooter(user) {
  const footer = make("footer", "footer");
  const links = [["About and contact", "/about.html"]];
  if (user) links.push(["My profile", "/profile.html"]);

  for (const [label, path] of links) {
    const link = make("a", "", label);
    link.href = path;
    footer.append(link);
  }

  document.body.append(footer);
}

userReady.then(buildFooter);