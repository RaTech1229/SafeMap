const message = document.querySelector("#message");
const list = document.querySelector("#report-list");
const legend = document.querySelector("#legend");

const map = createMap("map");
const pins = L.layerGroup().addTo(map); // holds the pins so we can clear them
let allReports = [];
const pinById = {}; // finds a pin from its report ID
let myDot = null;

// On phones, the list covers the map and this button switches between them
const layout = document.querySelector(".map-layout");
const listButton = document.querySelector("#list-button");

function showList(open) {
  layout.classList.toggle("show-list", open);
  listButton.textContent = open ? t("Show map") : t("Show list");
  listButton.setAttribute("aria-expanded", open);
}

listButton.addEventListener("click", () => showList(!layout.classList.contains("show-list")));

function openReport(report, pin) {
  map.setView([report.latitude, report.longitude], 17, { animate: false });
  pin.openPopup();
}

// Build the legend from the categories in shared.js
for (const [key, category] of Object.entries(categories)) {
  const item = make("span", "category", category.label);
  item.prepend(makeBadge(key));
  legend.append(item);
}

function showReports() {
  const visible = allReports.filter(matchesFilters);
  message.textContent = t("{count} of {total} verified reports, last {days} days", {
    count: visible.length,
    total: allReports.length,
    days: DAYS_ON_MAP,
  });

  pins.clearLayers();
  list.replaceChildren();

  if (visible.length === 0) {
    const text = allReports.length === 0 ? t("No verified reports right now.") : t("No reports match. Try another search or category.");
    list.append(make("p", "empty muted", text));
  }

  for (const report of visible) {
    const pin = makePin(report).addTo(pins);
    pinById[report.id] = pin;

    // Clicking a report in the list shows it on the map
    const item = makeReportItem(report, "button");
    item.type = "button";
    item.addEventListener("click", function () {
      showList(false); // on phones, go back to the map
      openReport(report, pin);
      document.querySelector("#map").scrollIntoView({ block: "nearest" });
    });
    list.append(item);
  }
}

document.querySelector("#town").addEventListener("click", function () {
  map.setView(TOWN_CENTER, TOWN_ZOOM);
});

document.querySelector("#near-me").addEventListener("click", function () {
  findMe(
    function (lat, lng) {
      if (myDot) myDot.remove();
      myDot = L.circleMarker([lat, lng], { radius: 9, color: "white", weight: 3, fillColor: "#1a73e8", fillOpacity: 1 })
        .bindPopup(t("You are about here"))
        .addTo(map);
      map.setView([lat, lng], 16);
    },
    function () {
      message.textContent = t("Could not get your location. Allow location access in your browser, then try again.");
    }
  );
});

async function start() {
  try {
    allReports = await getVerifiedReports();
    showReports();

    // A link like /map.html?report=5 opens that report
    const wantedId = new URLSearchParams(window.location.search).get("report");
    const wanted = allReports.find((report) => String(report.id) === wantedId);
    if (wanted) openReport(wanted, pinById[wanted.id]);
  } catch (error) {
    console.error(error);
    message.textContent = t("Could not load the reports. Refresh the page to try again.");
  }
}

onFilterChange(showReports);
start();
