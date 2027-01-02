const list = document.querySelector("#report-list");
const message = document.querySelector("#message");
const editDialog = document.querySelector("#edit-dialog");
const editForm = document.querySelector("#edit-form");
const editMessage = document.querySelector("#edit-message");
const titleInput = document.querySelector("#title");
const categoryInput = document.querySelector("#category");
const descriptionInput = document.querySelector("#description");

let editingId = null; // the report being edited

function openEditForm(report) {
  editingId = report.id;
  titleInput.value = report.title;
  categoryInput.value = report.category;
  descriptionInput.value = report.description;
  showMessage(editMessage, "");
  editDialog.showModal();
}

async function withdrawReport(report) {
  if (!window.confirm(t('Withdraw "{title}"? You can\'t undo this.', { title: report.title }))) return;

  const { error } = await db.rpc("withdraw_my_report", { p_report_id: report.id });
  if (error) showMessage(message, error.message, "error");
  else showMessage(message, "Report withdrawn.", "success");
  loadReports();
}

function makeButton(text, className, onClick) {
  const button = make("button", `button button-small ${className}`, text);
  button.type = "button";
  button.addEventListener("click", onClick);
  return button;
}

function makeCard(report) {
  const card = make("article", "my-report");
  const text = make("div", "my-report-text");
  const photo = make("div", "my-report-photo");

  const category = make("span", "category", categories[report.category].label);
  category.prepend(makeBadge(report.category));

  const labels = make("div", "labels");
  if (!report.update_seen) labels.append(make("span", "status new", t("New")));
  labels.append(makeStatus(report.status));

  text.append(
    labels,
    make("h2", "", report.title),
    category,
    make("p", "", report.description),
    make("p", "muted", t("Happened {date}", { date: formatDate(report.incident_at) }))
  );

  // Show the admin's latest remark if it explains the current status
  const review = report.report_reviews[0];
  if (review && review.remarks && review.action === report.status) {
    text.append(make("p", "remark", t("Administrator: {remarks}", { remarks: review.remarks })));
  }

  if (report.status === "pending" || report.status === "needs_correction") {
    const buttons = make("div", "button-row");
    buttons.append(
      makeButton(t("Edit"), "button-light", () => openEditForm(report)),
      makeButton(t("Withdraw"), "button-danger", () => withdrawReport(report))
    );
    text.append(buttons);
  }

  if (report.photo_path) addPhoto(photo, report.photo_path);

  card.append(text, photo);
  return card;
}

async function loadReports() {
  const session = await sessionReady;
  if (!session) return; // guard.js sends them to the login page

  const { data: reports, error } = await db
    .from("incident_reports")
    .select("photo_path, id, title, category, description, incident_at, status, update_seen, report_reviews(action, remarks, reviewed_at)")
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false })
    .order("reviewed_at", { referencedTable: "report_reviews", ascending: false });

  if (error) {
    console.error(error);
    list.replaceChildren(make("p", "empty", t("Could not load your reports. Refresh the page to try again.")));
    return;
  }

  list.replaceChildren();
  if (reports.length === 0) {
    list.append(make("p", "empty muted", t("You haven't reported anything yet.")));
  }
  for (const report of reports) list.append(makeCard(report));

  // They have now seen the updates, so the red number goes away on the next page
  if (reports.some((report) => !report.update_seen)) {
    const { error: seenError } = await db.rpc("mark_my_updates_seen");
    if (seenError) console.error(seenError);
  }
}

editForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  showMessage(editMessage, "Saving...");

  const { error } = await db.rpc("edit_my_report", {
    p_report_id: editingId,
    p_title: titleInput.value.trim(),
    p_category: categoryInput.value,
    p_description: descriptionInput.value.trim(),
  });

  if (error) {
    showMessage(editMessage, error.message, "error");
    return;
  }

  editDialog.close();
  showMessage(message, "Changes saved. Your report is waiting for review again.", "success");
  loadReports();
});

document.querySelector("#cancel-edit").addEventListener("click", () => editDialog.close());

loadReports();
