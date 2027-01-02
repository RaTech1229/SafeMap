const rows = document.querySelector("#report-rows");
const counts = document.querySelector("#counts");
const message = document.querySelector("#message");
const reasonDialog = document.querySelector("#reason-dialog");
const reasonForm = document.querySelector("#reason-form");
const reasonInput = document.querySelector("#reason");
const reasonMessage = document.querySelector("#reason-message");

let allReports = [];
let waitingFor = null; // the report and action that need a reason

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

const buttonStyles = {
  verified: "",
  needs_correction: "button-light",
  rejected: "button-danger",
  resolved: "",
};

// ---------- STATUS FILTER ----------
for (const [key, label] of Object.entries(statusLabels)) {
  statusFilter.append(new Option(label, key));
}

// ---------- REVIEWING ----------
function startReview(report, action) {
  if (action === "rejected" || action === "needs_correction") {
    waitingFor = { report, action };
    document.querySelector("#reason-title").textContent = `${labels[action]}: ${report.title}`;
    reasonInput.value = "";
    showMessage(reasonMessage, "");
    reasonDialog.showModal();
  } else {
    saveReview(report, action, "");
  }
}

// Returns an error message, or nothing if it worked
async function saveReview(report, action, remarks) {
  showMessage(message, "Saving...");

  const { error } = await db.rpc("review_report", {
    p_report_id: report.id,
    p_action: action,
    p_remarks: remarks,
  });

  if (error) {
    showMessage(message, error.message, "error");
    return error.message;
  }

  showMessage(message, `"${report.title}" is now: ${statusLabels[action]}.`, "success");
  loadReports();
}

reasonForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  const problem = await saveReview(waitingFor.report, waitingFor.action, reasonInput.value);
  if (problem) showMessage(reasonMessage, problem, "error");
  else reasonDialog.close();
});

document.querySelector("#cancel-reason").addEventListener("click", () => reasonDialog.close());

// ---------- DELETING ----------
async function deleteReport(report) {
  if (!window.confirm(`Delete "${report.title}" forever? Its photo is deleted too. You can't undo this.`)) return;
  showMessage(message, "Deleting...");

  // The database checks that this person is an admin
  const { data: photoPath, error } = await db.rpc("delete_report", { p_report_id: report.id });

  if (error) {
    showMessage(message, error.message, "error");
    return;
  }

  let photoError = null;
  if (photoPath) ({ error: photoError } = await db.storage.from(PHOTO_BUCKET).remove([photoPath]));

  if (photoError) {
    console.error(photoError);
    showMessage(message, `"${report.title}" was deleted, but its photo was not.`, "error");
  } else {
    showMessage(message, `"${report.title}" was deleted.`, "success");
  }
  loadReports();
}

// ---------- TABLE ----------
function makeCell(...content) {
  const cell = make("td");
  cell.append(...content);
  return cell;
}

function makeRow(report) {
  const category = make("span", "category", categories[report.category].label);
  category.prepend(makeBadge(report.category));

  const reportCell = makeCell(make("strong", "", report.title), make("p", "", report.description));
  if (report.photo_path) addPhoto(reportCell, report.photo_path);

  const link = make("a", "", "Open map");
  link.href = `https://www.openstreetmap.org/?mlat=${report.latitude}&mlon=${report.longitude}#map=17/${report.latitude}/${report.longitude}`;
  link.target = "_blank";
  link.rel = "noopener";

  const buttons = make("div", "button-row");
  for (const action of actions[report.status] ?? []) {
    const button = make("button", `button button-small ${buttonStyles[action]}`, labels[action]);
    button.type = "button";
    button.addEventListener("click", () => startReview(report, action));
    buttons.append(button);
  }

  const deleteButton = make("button", "button button-small button-delete", "Delete");
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Delete ${report.title}`);
  deleteButton.addEventListener("click", () => deleteReport(report));
  buttons.append(deleteButton);

  const row = make("tr");
  row.append(
    reportCell,
    makeCell(category),
    makeCell(make("p", "", formatDate(report.incident_at)), link),
    makeCell(makeStatus(report.status)),
    makeCell(buttons)
  );
  return row;
}

// The big numbers are also buttons that filter the table
function showCounts() {
  counts.replaceChildren();
  for (const status of ["pending", "needs_correction", "verified", "resolved", "rejected"]) {
    const total = allReports.filter((report) => report.status === status).length;
    const button = make("button", "count");
    button.type = "button";
    button.setAttribute("aria-pressed", statusFilter.value === status);
    button.append(make("strong", "", total), statusLabels[status]);
    button.addEventListener("click", function () {
      statusFilter.value = statusFilter.value === status ? "" : status; // click again to clear
      showReports();
    });
    counts.append(button);
  }
}

function showReports() {
  showCounts();
  const visible = allReports.filter(matchesFilters);

  rows.replaceChildren();
  for (const report of visible) rows.append(makeRow(report));

  if (visible.length === 0) {
    const cell = makeCell(make("p", "muted", "No reports match these filters."));
    cell.colSpan = 5;
    const row = make("tr");
    row.append(cell);
    rows.append(row);
  }
}

async function loadReports() {
  if (!(await sessionReady)) return; // guard.js sends them to the login page

  // Get the user and the reports at the same time, which is faster
  const [user, { data, error }] = await Promise.all([
    userReady,
    db
      .from("incident_reports")
      .select("photo_path, id, title, category, description, incident_at, latitude, longitude, status")
      .order("created_at", { ascending: false }),
  ]);
  if (!user || user.role !== "admin") return; // guard.js sends them away

  if (error) {
    console.error(error);
    showMessage(message, "Could not load the reports. Refresh the page to try again.", "error");
    return;
  }

  // Reports waiting for review come first
  allReports = data.sort((a, b) => (b.status === "pending") - (a.status === "pending"));
  showReports();
}

onFilterChange(showReports);
loadReports();
