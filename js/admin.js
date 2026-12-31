const rows = document.querySelector("#report-rows");
const summary = document.querySelector("#summary");
const message = document.querySelector("#message");

// Which buttons to show for each status
const actions = {
  pending: ["verified", "needs_correction", "rejected"],
  needs_correction: ["verified", "rejected"],
  verified: ["resolved", "rejected"],
};

const labels = {
  verified: "Verify",
  needs_correction: "Ask for correction",
  rejected: "Reject",
  resolved: "Mark resolved",
};

async function reviewReport(report, action) {
  let remarks = "";

  if (action === "rejected" || action === "needs_correction") {
    remarks = window.prompt("Reason (the resident will be able to see this):");
    if (remarks === null) return; // the admin pressed Cancel
  }

  message.textContent = "Saving...";

  const { error } = await db.rpc("review_report", {
    p_report_id: report.id,
    p_action: action,
    p_remarks: remarks,
  });

  if (error) {
    message.textContent = error.message;
    return;
  }

  message.textContent = `"${report.title}" is now ${action.replaceAll("_", " ")}.`;
  loadReports();
}

function addTextCell(row, text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  row.append(cell);
}

function makeRow(report) {
  const row = document.createElement("tr");
  addTextCell(row, report.title);
  addTextCell(row, report.category.replaceAll("_", " "));
  addTextCell(row, report.description);
  if (report.photo_path) addPhoto(row.lastChild, report.photo_path);
  addTextCell(row, new Date(report.incident_at).toLocaleString());

  const locationCell = document.createElement("td");
  const link = document.createElement("a");
  link.href = `https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=17/${report.latitude}/${report.longitude}`;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "View";
  locationCell.append(link);

  const statusCell = document.createElement("td");
  const status = document.createElement("span");
  status.className = `status ${report.status}`;
  status.textContent = report.status.replaceAll("_", " ");
  statusCell.append(status);

  const actionCell = document.createElement("td");
  for (const action of actions[report.status] ?? []) {
    const button = document.createElement("button");
    button.className = "button button-small";
    button.textContent = labels[action];
    button.addEventListener("click", function () {
      reviewReport(report, action);
    });
    actionCell.append(button);
  }

  row.append(locationCell, statusCell, actionCell);
  return row;
}

let allReports = [];

function showRows() {
  rows.replaceChildren(); // clear the old rows
  for (const report of allReports.filter(matchesFilters)) {
    rows.append(makeRow(report));
  }
}

async function loadReports() {
  const { data, error } = await db
    .from("incident_reports")
    .select("photo_path, id, title, category, description, incident_at, latitude, longitude, status")
    .order("created_at", { ascending: false });

  if (error) {
    message.textContent = "Could not load the reports.";
    console.error(error);
    return;
  }

  allReports = data;

  const count = (status) => allReports.filter((report) => report.status === status).length;
  summary.textContent = `${count("pending")} need review. ${count("verified")} verified. ${count("resolved")} resolved.`;

  showRows();
}

onFilterChange(showRows);
loadReports();