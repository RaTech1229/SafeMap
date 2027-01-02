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
    list.replaceChildren(make("p", "empty", "Could not load your reports. Refresh the page to try again."));
    return;
  }

  const count = (status) => reports.filter((report) => report.status === status).length;
  summary.textContent = `${count("pending")} waiting for review, ${count("verified")} on the map.`;

  const toCorrect = count("needs_correction");
  if (toCorrect > 0) {
    const notice = document.querySelector("#notice");
    notice.textContent = toCorrect === 1 ? "1 report needs a correction. See what to fix." : `${toCorrect} reports need a correction. See what to fix.`;
    notice.hidden = false;
  }

  list.replaceChildren();
  if (reports.length === 0) {
    list.append(make("p", "empty muted", "You haven't reported anything yet. When you see a flood or another incident, report it here."));
  }

  for (const report of reports.slice(0, 5)) {
    const item = makeReportItem(report);
    item.append(makeStatus(report.status));
    list.append(item);
  }
}

loadReports();
