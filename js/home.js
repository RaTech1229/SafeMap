const homeMap = createMap("map");
homeMap.scrollWheelZoom.disable(); // so scrolling the page doesn't zoom the map
if (L.Browser.mobile) homeMap.dragging.disable(); // same for swiping on phones

// Show every category from shared.js
for (const [key, category] of Object.entries(categories)) {
  const item = make("span", "category", category.label);
  item.prepend(makeBadge(key));
  document.querySelector("#category-list").append(item);
}

const latest = document.querySelector("#latest");

async function showLatest() {
  try {
    const reports = await getVerifiedReports();
    for (const report of reports) makePin(report).addTo(homeMap);

    latest.replaceChildren();
    if (reports.length === 0) {
      latest.append(make("p", "empty muted", t("No verified reports right now.")));
    }
    for (const report of reports.slice(0, 5)) {
      const item = makeReportItem(report, "a");
      item.href = `/map.html?report=${report.id}`; // map.js opens this report
      latest.append(item);
    }
  } catch (error) {
    console.error(error);
    latest.replaceChildren(make("p", "empty", t("Could not load the reports. Refresh the page to try again.")));
  }
}

showLatest();
