const PHOTO_BUCKET = "report-photos";

// Makes the photo smaller and removes hidden data such as GPS location
async function shrinkPhoto(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);

  const context = canvas.getContext("2d");
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  return new Promise(function (resolve, reject) {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not prepare the photo."))),
      "image/jpeg",
      0.8
    );
  });
}

// Gets a temporary link to a private photo and shows it inside an element
async function addPhoto(parent, path) {
  const { data, error } = await db.storage.from(PHOTO_BUCKET).createSignedUrl(path, 3600);

  if (error) {
    console.error(error);
    return;
  }

  const image = document.createElement("img");
  image.src = data.signedUrl;
  image.alt = "Photo of the incident";
  image.className = "report-photo";
  parent.append(image);
}