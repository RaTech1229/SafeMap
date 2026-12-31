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

form.addEventListener("submit", function (event) {
  event.preventDefault();
  message.textContent = "The form works! Nothing has been sent yet.";
});