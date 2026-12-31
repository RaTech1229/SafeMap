const list = document.querySelector("#report-list");
const message = document.querySelector("#message");
const editForm = document.querySelector("#edit-form");
const titleInput = document.querySelector("#title");
const categoryInput = document.querySelector("#category");
const descriptionInput = document.querySelector("#description");

let editingId = null; // the report being edited

function openEditForm(report) {
  editingId = report.id;
  titleInput.value = report.title;
  categoryInput.value = report.category;
  descriptionInput.value = report.description;
  editForm.hidden = false;
  titleInput.focus();
}

function closeEditForm() {
  editingId = null;
  editForm.hidden = true;
}

async function withdrawReport(report) {
  if (!window.confirm(`Withdraw "${report.title}"? You can't undo this.`)) return;

  const { error } = await db.rpc("withdraw_my_report", { p_report_id: report.id });
  message.textContent = error ? error.message : "Report withdrawn.";
  closeEditForm();
  loadReports();
}

function makeButton(text, onClick) {
  const button = document.createElement("button");
  button.className = "button button-small";
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function makeCard(report) {
  const card = document.createElement("div");
  card.className = "card";

  const title = document.createElement("h3");
  title.textContent = report.title;

  const details = document.createElement("p");
  details.textContent = `${report.category.replaceAll("_", " ")}, ${new Date(report.incident_at).toLocaleString()}`;

  const description = document.createElement("p");
  description.textContent = report.description;
  if (report.photo_path) addPhoto(description, report.photo_path);

  const status = document.createElement("span");
  status.className = `status ${report.status}`;
  status.textContent = report.status.replaceAll("_", " ");

  card.append(title, details, description, status);

  // Show the admin's latest remark if it explains the current status
  const review = report.report_reviews[0];
  if (review && review.remarks && review.action === report.status) {
    const remarks = document.createElement("p");
    remarks.textContent = `Admin: ${review.remarks}`;
    card.append(remarks);
  }

  if (report.status === "pending" || report.status === "needs_correction") {
    const buttons = document.createElement("div");
    buttons.className = "card-buttons";
    buttons.append(
      makeButton("Edit", () => openEditForm(report)),
      makeButton("Withdraw", () => withdrawReport(report))
    );
    card.append(buttons);
  }

  return card;
}

async function loadReports() {
  const { data } = await db.auth.getSession();
  if (!data.session) return;

  const { data: reports, error } = await db
    .from("incident_reports")
   .select("photo_path, id, title, category, description, incident_at, status, report_reviews(action, remarks, reviewed_at)")
    .eq("user_id", data.session.user.id)
    .order("created_at", { ascending: false })
    .order("reviewed_at", { referencedTable: "report_reviews", ascending: false });

  if (error) {
    message.textContent = "Could not load your reports.";
    console.error(error);
    return;
  }

  list.replaceChildren();
  if (reports.length === 0) list.textContent = "You have no reports yet.";
  for (const report of reports) list.append(makeCard(report));
}

editForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  message.textContent = "Saving...";

  const { error } = await db.rpc("edit_my_report", {
    p_report_id: editingId,
    p_title: titleInput.value,
    p_category: categoryInput.value,
    p_description: descriptionInput.value,
  });

  if (error) {
    message.textContent = error.message;
    return;
  }

  message.textContent = "Saved. Your report is pending review again.";
  closeEditForm();
  loadReports();
});

document.querySelector("#cancel-edit").addEventListener("click", closeEditForm);

loadReports();