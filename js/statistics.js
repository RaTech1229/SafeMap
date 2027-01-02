const results = document.querySelector("#results");

function makeTile(number, label) {
  const tile = make("div", "stat-tile");
  tile.append(make("strong", "", number), make("span", "", label));
  return tile;
}

// One row for each category, with a bar that shows how many reports it has
function makeCategoryChart(rows) {
  const most = Math.max(...rows.map((row) => row.total));
  const chart = make("ul", "bar-chart");

  for (const row of rows) {
    const item = make("li");
    const name = make("span", "category", categories[row.category].label);
    name.prepend(makeBadge(row.category));

    const track = make("span", "bar-track");
    const bar = make("span", "bar");
    bar.style.width = `${(row.total / most) * 100}%`;
    track.append(bar, make("strong", "", row.total));

    item.append(name, track);
    chart.append(item);
  }
  return chart;
}

// One column for each of the last six months
function makeMonthChart(rows) {
  const most = Math.max(1, ...rows.map((row) => row.total)); // at least 1, so we never divide by 0
  const chart = make("ul", "month-chart");

  for (const row of rows) {
    const [year, month] = row.month.split("-").map(Number);
    const item = make("li");
    const column = make("span", "month-column");
    column.style.height = `${(row.total / most) * 160}px`;

    const label = new Date(year, month - 1).toLocaleDateString("en-PH", { month: "short", year: "numeric" });
    item.append(make("strong", "", row.total), column, make("span", "month-name", label));
    chart.append(item);
  }
  return chart;
}

async function showStatistics() {
  const { data, error } = await db.rpc("get_report_stats");

  if (error) {
    console.error(error);
    results.replaceChildren(make("p", "", t("Could not load the statistics. Refresh the page to try again.")));
    return;
  }

  if (data.total === 0) {
    results.replaceChildren(make("p", "muted", t("There is nothing to count yet. Verified reports will show here.")));
    return;
  }

  const tiles = make("div", "stat-tiles");
  tiles.append(makeTile(data.total, t("All reports")), makeTile(data.last_30_days, t("Last 30 days")));

  results.replaceChildren(
    tiles,
    make("h2", "", t("Reports by category")),
    makeCategoryChart(data.by_category),
    make("h2", "", t("Reports by month")),
    makeMonthChart(data.by_month),
    make("p", "muted", t("These numbers only count what people reported here. They are not official records."))
  );
}

showStatistics();
