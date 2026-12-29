// Sample data. We'll replace this with Supabase later.
const reports = [
  { title: "Flood on Main Street", category: "Flood", status: "pending" },
  { title: "Fallen tree near school", category: "Fallen Tree", status: "verified" },
  { title: "Broken bridge railing", category: "Infrastructure Damage", status: "pending" },
  { title: "Broken post", category: "Infrastructure Damage", status: "resolved" },
];

const rows = document.querySelector("#report-rows");
const summary = document.querySelector("#summary");

const pending = reports.filter((report) => report.status === "pending");
const verified = reports.filter((report) => report.status === "verified");
const resolved = reports.filter((report) => report.status === "resolved");

summary.textContent = `${pending.length} reports need review. ${verified.length} verified. ${resolved.length} resolved`;
 
for (const report of reports) {
  const row = document.createElement("tr");

  for (const value of [report.title, report.category, report.status]) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.append(cell);
  }

  rows.append(row);
}