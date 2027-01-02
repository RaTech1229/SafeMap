const form = document.querySelector("form");
const photo = document.querySelector("#photo");
const preview = document.querySelector("#preview");
const removeButton = document.querySelector("#remove-photo");
const photoMessage = document.querySelector("#photo-message");
const message = document.querySelector("#message");
const locationText = document.querySelector("#location-text");
const timeInput = document.querySelector("#incident-time");
const submitButton = form.querySelector('button[type="submit"]');

// ---------- TIME ----------
// Most people report right away, so start with the current time
function setTimeToNow() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  timeInput.value = now.toISOString().slice(0, 16);
}

setTimeToNow();

// ---------- PHOTO ----------
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

function clearPhoto() {
  photo.value = "";
  preview.hidden = true;
  removeButton.hidden = true;
}

photo.addEventListener("change", function () {
  const file = photo.files[0];
  showMessage(photoMessage, "");

  if (!file) {
    clearPhoto();
    return;
  }

  if (!allowedTypes.includes(file.type)) {
    clearPhoto();
    showMessage(photoMessage, "Please choose a JPG, PNG, or WEBP photo.", "error");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    clearPhoto();
    showMessage(photoMessage, "Your photo is too big. Please choose one under 5 MB.", "error");
    return;
  }

  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  removeButton.hidden = false;
});

removeButton.addEventListener("click", clearPhoto);

// ---------- MAP ----------
const map = createMap("map");
map.scrollWheelZoom.disable(); // so scrolling the page doesn't zoom the map
let marker = null; // no pin yet

function setLocation(lat, lng) {
  if (marker) marker.remove(); // remove the old pin
  marker = L.marker([lat, lng], { draggable: true }).addTo(map);
  marker.on("dragend", describeLocation);
  showMessage(message, ""); // clear any old "mark the location" error
  describeLocation();
}

function describeLocation() {
  const { lat, lng } = marker.getLatLng();
  const kilometers = map.distance([lat, lng], TOWN_CENTER) / 1000;

  locationText.textContent = t("Pinned at {place}. Drag the pin to adjust it.", { place: `${lat.toFixed(5)}, ${lng.toFixed(5)}` });
  if (kilometers > 25) {
    locationText.textContent += " " + t("This is {distance} km from La Castellana, so please check it.", { distance: Math.round(kilometers) });
  }
}

function clearLocation() {
  if (marker) marker.remove();
  marker = null;
  locationText.textContent = t("Tap the map where it happened.");
}

map.on("click", function (event) {
  setLocation(event.latlng.lat, event.latlng.lng);
});

document.querySelector("#locate").addEventListener("click", function () {
  locationText.textContent = t("Finding your location...");
  findMe(
    function (lat, lng) {
      setLocation(lat, lng);
      map.setView([lat, lng], 17);
    },
    function () {
      locationText.textContent = t("Could not get your location. Tap the map instead.");
    }
  );
});

// ---------- SUBMIT ----------
form.addEventListener("submit", async function (event) {
  event.preventDefault();

  if (!marker) {
    showMessage(message, "Mark the location on the map first.", "error");
    return;
  }

  submitButton.disabled = true; // prevents double submits
  showMessage(message, "Sending your report...");

  try {
    await saveReport();
    form.reset();
    setTimeToNow();
    clearPhoto();
    clearLocation();
    showMessage(message, "Report sent. An administrator will review it before it appears on the map. ", "success");
    const link = make("a", "", t("See my reports"));
    link.href = "/my-reports.html";
    message.append(link);
  } catch (error) {
    showMessage(message, error.message, "error");
  }

  submitButton.disabled = false;
});

async function saveReport() {
  const position = marker.getLatLng();
  const file = photo.files[0];
  let photoPath = null;

  // 1. Upload the photo, if there is one
  if (file) {
    const user = await userReady;
    if (!user) throw new Error("Please log in again.");

    const smallPhoto = await shrinkPhoto(file);
    photoPath = `${user.id}/${crypto.randomUUID()}.jpg`;

    const { error: uploadError } = await db.storage
      .from(PHOTO_BUCKET)
      .upload(photoPath, smallPhoto, { contentType: "image/jpeg" });
    if (uploadError) throw uploadError;
  }

  // 2. Save the report with the photo's path
  const { error } = await db.from("incident_reports").insert({
    title: document.querySelector("#title").value.trim(),
    category: document.querySelector("#category").value,
    description: document.querySelector("#description").value.trim(),
    incident_at: new Date(timeInput.value).toISOString(),
    latitude: position.lat,
    longitude: position.lng,
    photo_path: photoPath,
  });

  if (error) {
    // The report failed, so don't leave an unused photo behind
    if (photoPath) await db.storage.from(PHOTO_BUCKET).remove([photoPath]);
    throw error;
  }
}
