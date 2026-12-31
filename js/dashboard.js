const list = document.querySelector("#report-list");
const summary = document.querySelector("#summary");

async function loadReports() {
  const { data } = await db.auth.getSession();
  if (!data.session) return;

  const { data: reports, error } = await db
    .from("incident_reports")
    .select("title, category, status") // category added
    .eq("user_id", data.session.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    summary.textContent = "Could not load your reports.";
    console.error(error);
    return;
  }

  summary.textContent = `You have ${reports.length} ${reports.length === 1 ? "report" : "reports"}.`;

  for (const report of reports) {
    const card = document.createElement("div");
    card.className = "card";

    const title = document.createElement("h3");
    title.textContent = report.title;

    // New: show the category
    const category = document.createElement("p");
    category.textContent = report.category.replaceAll("_", " ");

    const status = document.createElement("span");
    status.className = `status ${report.status}`;
    status.textContent = report.status.replaceAll("_", " ");

    card.append(title, category, status);
    list.append(card);
  }
}

loadReports();