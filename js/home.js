const homeMap = createMap("map");
homeMap.scrollWheelZoom.disable(); // so scrolling the page doesn't zoom the map
if (L.Browser.mobile) homeMap.dragging.disable(); // same for swiping on phones
const latest = document.querySelector("#latest");

async function showLatest() {
  try {
    const reports = await getVerifiedReports();
    for (const report of reports) makePin(report).addTo(homeMap);

    latest.replaceChildren();
    if (reports.length === 0) {
      latest.append(make("p", "empty muted", "No verified reports right now."));
    }
    for (const report of reports.slice(0, 4)) latest.append(makeReportItem(report));
  } catch (error) {
    console.error(error);
    latest.replaceChildren(make("p", "empty", "Could not load the reports. Refresh the page to try again."));
  }
}

showLatest();
