const form = document.querySelector("form");
const photo = document.querySelector("#photo");
const preview = document.querySelector("#preview");
const removeButton = document.querySelector("#remove-photo");
const message = document.querySelector("#message");
const locationText = document.querySelector("#location-text");

// ---------- PHOTO ----------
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

// ---------- MAP ----------
const map = L.map("map").setView([12.88, 121.77], 5); // Philippines
let marker = null; // no pin yet

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

function setLocation(lat, lng) {
  if (marker) marker.remove(); // remove the old pin
  marker = L.marker([lat, lng]).addTo(map);
  locationText.textContent = `Location: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

function clearLocation() {
  if (marker) marker.remove();
  marker = null;
  locationText.textContent = "Click the map to mark the location.";
}

map.on("click", function (event) {
  setLocation(event.latlng.lat, event.latlng.lng);
});

document.querySelector("#locate").addEventListener("click", function () {
  navigator.geolocation.getCurrentPosition(
    function (position) {
      const { latitude, longitude } = position.coords;
      setLocation(latitude, longitude);
      map.setView([latitude, longitude], 16);
    },
    function () {
      locationText.textContent = "Could not get your location. Click the map instead.";
    }
  );
});

// ---------- SUBMIT ----------
const submitButton = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async function (event) {
  event.preventDefault();

  if (!marker) {
    message.textContent = "Please mark the location on the map.";
    return;
  }

  submitButton.disabled = true; // prevents double submits
  message.textContent = "Saving...";

  try {
    await saveReport();
    form.reset();
    clearPhoto();
    clearLocation();
    message.textContent = "Report submitted! It is now pending review.";
  } catch (error) {
    message.textContent = error.message;
  }

  submitButton.disabled = false;
});

async function saveReport() {
  const position = marker.getLatLng();
  const file = photo.files[0];
  let photoPath = null;

  // 1. Upload the photo, if there is one
  if (file) {
    const { data } = await db.auth.getSession();
    if (!data.session) throw new Error("Please log in again.");

    const smallPhoto = await shrinkPhoto(file);
    photoPath = `${data.session.user.id}/${crypto.randomUUID()}.jpg`;

    const { error: uploadError } = await db.storage
      .from(PHOTO_BUCKET)
      .upload(photoPath, smallPhoto, { contentType: "image/jpeg" });
    if (uploadError) throw uploadError;
  }

  // 2. Save the report with the photo's path
  const { error } = await db.from("incident_reports").insert({
    title: document.querySelector("#title").value,
    category: document.querySelector("#category").value,
    description: document.querySelector("#description").value,
    incident_at: new Date(document.querySelector("#incident-time").value).toISOString(),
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