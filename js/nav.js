// Builds the menu on every page. The links depend on who is logged in.

// "icon" is only shown on phones, where the menu is a tab bar
const pages = {
  home: { label: "Home", path: "/index.html", icon: "M3 11 12 3l9 8v10h-6v-6H9v6H3z" },
  map: { label: "Map", path: "/map.html", icon: "M12 22c-5-6-7-9-7-12a7 7 0 0 1 14 0c0 3-2 6-7 12zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" },
  login: { label: "Log in", path: "/login.html", icon: "M14 4h6v16h-6M3 12h12M11 8l4 4-4 4" },
  register: { label: "Register", path: "/register.html", icon: "M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-5 3-7 8-7 2 0 4 .4 5 1M19 15v6M16 18h6" },
  dashboard: { label: "Dashboard", path: "/dashboard.html", icon: "M3 3h8v8H3zM13 3h8v5h-8zM13 11h8v10h-8zM3 14h8v7H3z" },
  review: { label: "Review", path: "/admin/dashboard.html", icon: "M9 12l2 2 4-5M5 3h14v18H5z" },
  report: { label: "Report", className: "report-tab", path: "/report.html", icon: "M12 5v14M5 12h14" },
  myReports: { label: "My reports", className: "my-reports-tab", path: "/my-reports.html", icon: "M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1" },
  profile: { label: "Profile", path: "/profile.html", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 3-7 8-7s8 2 8 7" },
};

const menus = {
  visitor: [pages.home, pages.map, pages.login, pages.register],
  resident: [pages.dashboard, pages.map, pages.report, pages.myReports, pages.profile],
  admin: [pages.review, pages.map, pages.report, pages.myReports, pages.profile],
};

// The login saved in this browser, or null. Pages that only need the user's ID can use this.
async function getSession() {
  const { data } = await db.auth.getSession();
  return data.session;
}

const sessionReady = getSession();

// Gives back the logged-in user with their name and role, or null for a visitor
async function loadUser() {
  const session = await getSession();
  if (!session) return null;

  const { data: profile, error } = await db
    .from("profiles")
    .select("full_name, role")
    .eq("id", session.user.id)
    .single();

  if (error) console.error(error);

  return {
    id: session.user.id,
    name: profile?.full_name ?? "",
    role: profile?.role ?? "resident",
  };
}

// "/map.html" and "/map" are the same page, and "/" is the home page
function cleanPath(path) {
  return path === "/" ? "/index" : path.replace(".html", "");
}

async function logOut() {
  await db.auth.signOut();
  window.location.replace("/login.html");
}

// menuName is "visitor", "resident", or "admin"
function buildMenu(menuName) {
  const nav = document.querySelector("#nav");
  nav.replaceChildren();

  for (const page of menus[menuName]) {
    const link = make("a", page.className ?? "", t(page.label));
    link.href = page.path;
    // The icon drawings come from the list above, never from users, so this is safe
    link.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${page.icon}"/></svg>`);

    if (cleanPath(page.path) === cleanPath(window.location.pathname)) {
      link.setAttribute("aria-current", "page");
    }
    nav.append(link);
  }
}

// On phones this is hidden, and the Profile page has its own button
function addLogoutButton() {
  const logout = make("button", "logout", t("Log out"));
  logout.type = "button";
  logout.addEventListener("click", logOut);
  document.querySelector(".navbar").append(logout);
}

// Other scripts can write "await userReady" to get the user without asking Supabase again
const userReady = loadUser();

// Show the same menu as last time right away, so it doesn't blink on every page
const lastMenu = localStorage.getItem("lastMenu");
if (menus[lastMenu]) buildMenu(lastMenu);

userReady.then(function (user) {
  const menuName = user ? user.role : "visitor";
  if (menuName !== lastMenu) buildMenu(menuName);
  localStorage.setItem("lastMenu", menuName);
  if (user) addLogoutButton();
  showUpdateCount();
});

// How many of this person's reports were reviewed since they last opened My reports
async function countUpdates() {
  const session = await sessionReady;
  if (!session) return 0;

  const { count, error } = await db
    .from("incident_reports")
    .select("id", { count: "exact", head: true }) // only the number, not the reports
    .eq("user_id", session.user.id)
    .eq("update_seen", false);

  if (error) console.error(error);
  return count ?? 0;
}

const updatesReady = countUpdates();

// The red number on My reports in the menu
async function showUpdateCount() {
  const count = await updatesReady;
  const link = document.querySelector("#nav .my-reports-tab");
  if (!link || count === 0 || link.hasAttribute("aria-current")) return; // opening My reports clears it

  link.append(make("span", "update-count", count > 9 ? "9+" : count));
}

// Adds the same footer to every page
function buildFooter() {
  const footer = make("footer", "footer");
  footer.append(make("p", "", t("SafeMap is a student project for La Castellana, Negros Occidental.")));

  for (const [label, path] of [["Home", "/index.html"], ["Map", "/map.html"], ["Statistics", "/statistics.html"], ["About and contact", "/about.html"]]) {
    const link = make("a", "", t(label));
    link.href = path;
    footer.append(link);
  }

  document.body.append(footer);
}

buildFooter();
