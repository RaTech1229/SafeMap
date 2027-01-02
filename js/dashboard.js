const list = document.querySelector("#report-list");
const summary = document.querySelector("#summary");

async function loadReports() {
  const session = await sessionReady;
  if (!session) return; // guard.js sends them to the login page

  userReady.then(function (user) {
    if (user.name) document.querySelector("#welcome").textContent = `Maayong adlaw, ${user.name}!`;
  });

  const { data: reports, error } = await db
    .from("incident_reports")
    .select("title, category, status, incident_at")
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    list.replaceChildren(make("p", "empty", t("Could not load your reports. Refresh the page to try again.")));
    return;
  }

  const count = (status) => reports.filter((report) => report.status === status).length;
  summary.textContent = t("{waiting} waiting for review, {verified} verified.", { waiting: count("pending"), verified: count("verified") });

  // Corrections matter most, so they come before other updates
  const toCorrect = count("needs_correction");
  const updates = await updatesReady;
  let notice = "";
  if (toCorrect === 1) notice = t("1 report needs a correction. See what to fix.");
  else if (toCorrect > 1) notice = t("{count} reports need a correction. See what to fix.", { count: toCorrect });
  else if (updates === 1) notice = t("1 report has an update. See what changed.");
  else if (updates > 1) notice = t("{count} reports have updates. See what changed.", { count: updates });

  const noticeBox = document.querySelector("#notice");
  noticeBox.textContent = notice;
  noticeBox.hidden = notice === "";

  list.replaceChildren();
  if (reports.length === 0) {
    list.append(make("p", "empty muted", t("You haven't reported anything yet. When you see a flood or another incident, report it here.")));
  }

  for (const report of reports.slice(0, 5)) {
    const item = makeReportItem(report);
    item.append(makeStatus(report.status));
    list.append(item);
  }
}

loadReports();
