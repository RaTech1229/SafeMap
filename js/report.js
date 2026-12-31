const form = document.querySelector("form");
const photo = document.querySelector("#photo");
const preview = document.querySelector("#preview");
const removeButton = document.querySelector("#remove-photo");
const message = document.querySelector("#message");

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

function clearPhoto() {
  photo.value = "";
  preview.hidden = true;
  removeButton.hidden = true;
}

photo.addEventListener("change", function () {
  const file = photo.files[0];
  message.textContent = "";

  if (!file) {
    clearPhoto();
    return;
  }

  if (!allowedTypes.includes(file.type)) {
    clearPhoto();
    message.textContent = "Please choose a JPG, PNG, or WEBP photo.";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
  clearPhoto();
  message.textContent = "Your photo is too big. Please choose one under 5 MB.";
  return;
}

  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  removeButton.hidden = false;
});

removeButton.addEventListener("click", clearPhoto);

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  message.textContent = "Saving...";

  const { error } = await db.from("incident_reports").insert({
    title: document.querySelector("#title").value,
    category: document.querySelector("#category").value,
    description: document.querySelector("#description").value,
    incident_at: new Date(document.querySelector("#incident-time").value).toISOString(),
  });

  if (error) {
    message.textContent = error.message;
    return;
  }

  form.reset();
  clearPhoto();
  message.textContent = "Report submitted! It is now pending review.";
});