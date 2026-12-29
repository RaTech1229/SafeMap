// Sample data. We'll replace this with Supabase later.
const reports = [
  { title: "Flood on Main Street", status: "pending" },
  { title: "Fallen tree near school", status: "verified" },
  { title: "Fallen rocks on sidewalk", status: "resolved" },
];

const list = document.querySelector("#report-list");
const summary = document.querySelector("#summary");

summary.textContent = `You have ${reports.length} reports.`;

for (const report of reports) {
  const card = document.createElement("div");
  card.className = "card";

  const title = document.createElement("h3");
  title.textContent = report.title;

  const status = document.createElement("span");
  status.className = `status ${report.status}`;
  status.textContent = report.status;

  card.append(title, status);
  list.append(card);
}