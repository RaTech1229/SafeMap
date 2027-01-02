// Map code shared by the home page, the map page, and the report form

// La Castellana, Negros Occidental. Every map starts here.
const TOWN_CENTER = [10.323, 123.0187];
const TOWN_ZOOM = 15;
const DAYS_ON_MAP = 14; // older reports are hidden from the public maps

function createMap(elementId) {
  const map = L.map(elementId).setView(TOWN_CENTER, TOWN_ZOOM);

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  return map;
}

function makePin(report) {
  const icon = L.divIcon({
    className: "",
    html: `<div class="pin" style="background: ${categories[report.category].color}">${iconSvg(report.category)}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 43], // the tip of the pin touches the exact location
    popupAnchor: [0, -40],
  });

  const popup = makePopup(report);
  const pin = L.marker([report.latitude, report.longitude], {
    icon: icon,
    title: report.title,
    alt: `${categories[report.category].label}: ${report.title}`,
  }).bindPopup(popup, { maxHeight: 340 });

  // Load the photo only when someone first opens the popup
  if (report.photo_path) {
    const photoBox = make("div", "popup-photo");
    popup.append(photoBox);
    pin.once("popupopen", () => addPhoto(photoBox, report.photo_path));
  }

  return pin;
}

function makePopup(report) {
  const box = make("div", "popup");
  const category = make("span", "category", categories[report.category].label);
  category.prepend(makeBadge(report.category));

  box.append(
    make("h3", "", report.title),
    category,
    make("p", "", report.description),
    make("p", "muted", t("Happened {date}", { date: formatDate(report.incident_at) })),
    make("p", "muted", t("Location: {place}", { place: `${report.latitude.toFixed(5)}, ${report.longitude.toFixed(5)}` })),
    makeStatus("verified")
  );

  // A recent confirmation counts as news, so the warning isn't needed
  const lastNews = new Date(report.last_confirmed_at ?? report.incident_at);
  const hoursOld = (Date.now() - lastNews) / (1000 * 60 * 60);
  if (hoursOld > 24) {
    box.append(make("p", "old-report", t("Over 24 hours old. Conditions may have changed.")));
  }

  addConfirmButton(box, report);
  return box;
}

function describeConfirmations(report) {
  const date = formatDate(report.last_confirmed_at);
  return report.confirm_count === 1
    ? t("1 person says it's still happening. Last confirmed {date}.", { date })
    : t("{count} people say it's still happening. Last confirmed {date}.", { count: report.confirm_count, date });
}

// Lets people say that a verified incident isn't over yet
function addConfirmButton(box, report) {
  const info = make("p", "confirm-info");
  info.setAttribute("role", "status");
  if (report.confirm_count > 0) info.textContent = describeConfirmations(report);

  const button = make("button", "button button-small button-light", t("Still happening"));
  button.type = "button";
  button.addEventListener("click", async function () {
    if (!(await sessionReady)) {
      const link = make("a", "", t("Log in first to confirm this."));
      link.href = "/login.html";
      info.replaceChildren(link);
      return;
    }

    button.disabled = true;

    // The database allows one confirmation per person, and not on their own report
    const { data: total, error } = await db.rpc("confirm_report", { p_report_id: report.id });
    if (error) {
      info.textContent = t(error.message);
      return;
    }

    report.confirm_count = total;
    report.last_confirmed_at = new Date().toISOString();
    info.textContent = describeConfirmations(report);
    button.hidden = true;
    box.querySelector(".old-report")?.remove();
  });

  box.append(info, button);
}

// Gets the recent verified reports, newest first
async function getVerifiedReports() {
  const oldest = new Date(Date.now() - DAYS_ON_MAP * 24 * 60 * 60 * 1000);

  const { data, error } = await db
    .from("incident_reports")
    .select("photo_path, id, title, category, description, incident_at, latitude, longitude, confirm_count, last_confirmed_at")
    .eq("status", "verified")
    .gte("incident_at", oldest.toISOString())
    .order("incident_at", { ascending: false });

  if (error) throw error;
  return data;
}

// Asks the browser for the user's location
function findMe(onFound, onError) {
  navigator.geolocation.getCurrentPosition(
    (position) => onFound(position.coords.latitude, position.coords.longitude),
    onError,
    { enableHighAccuracy: true, timeout: 10000 }
  );
}
