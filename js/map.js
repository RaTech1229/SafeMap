const categories = {
  flood: { label: "Flood", color: "#1d6fd1" },
  flash_flood: { label: "Flash Flood", color: "#0b2f6b" },
  road_accident: { label: "Road Accident", color: "#e07a00" },
  landslide: { label: "Landslide", color: "#7a4a1e" },
  fallen_tree: { label: "Fallen Tree", color: "#2e8b3d" },
  fire: { label: "Fire", color: "#d11f1f" },
  infrastructure_damage: { label: "Infrastructure Damage", color: "#7b3fb5" },
  other_emergency: { label: "Other Emergency", color: "#4b5563" },
};

const message = document.querySelector("#message");
const legend = document.querySelector("#legend");

const map = L.map("map").setView([12.88, 121.77], 5); // Philippines

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

// Build the legend from the categories above
for (const category of Object.values(categories)) {
  const item = document.createElement("span");
  item.className = "legend-item";

  const dot = document.createElement("span");
  dot.className = "dot";
  dot.style.background = category.color;

  item.append(dot, category.label);
  legend.append(item);
}

function makePopup(report) {
  const box = document.createElement("div");

  const title = document.createElement("strong");
  title.textContent = report.title;

  const category = document.createElement("p");
  category.textContent = `${categories[report.category].label} (verified)`;

  const description = document.createElement("p");
  description.textContent = report.description;

  const time = document.createElement("p");
  time.textContent = `Happened: ${new Date(report.incident_at).toLocaleString()}`;
  
  box.append(title, category, description, time);
  const hoursOld = (Date.now() - new Date(report.incident_at)) / (1000 * 60 * 60);
if (hoursOld > 24) {
  const warning = document.createElement("strong");
  warning.textContent = "This report is over 24 hours old. Conditions may have changed.";
  box.append(warning);
}
  return box;
}

const pins = L.layerGroup().addTo(map); // holds the pins so we can clear them
let allReports = [];

function showPins() {
  const visible = allReports.filter(matchesFilters);
  message.textContent = `Showing ${visible.length} of ${allReports.length} verified reports`;

  pins.clearLayers();
  for (const report of visible) {
    const popup = makePopup(report);
    const pin = L.circleMarker([report.latitude, report.longitude], {
      radius: 11,
      color: "white",
      weight: 3,
      fillColor: categories[report.category].color,
      fillOpacity: 1,
    })
      .bindPopup(popup)
      .addTo(pins);

    // Load the photo only when someone first opens the popup
    if (report.photo_path) {
      pin.once("popupopen", async function () {
        await addPhoto(popup, report.photo_path);
        pin.getPopup().update();
      });
    }
  }
}

async function loadReports() {
  const { data, error } = await db
    .from("incident_reports")
    .select("photo_path, title, category, description, incident_at, latitude, longitude")
    .eq("status", "verified");

  if (error) {
    message.textContent = "Could not load the reports.";
    console.error(error);
    return;
  }

  allReports = data;
  showPins();
}

onFilterChange(showPins);
loadReports();