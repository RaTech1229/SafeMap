const searchInput = document.querySelector("#search");
const categoryFilter = document.querySelector("#category-filter");
const statusFilter = document.querySelector("#status-filter"); // only on the admin page

// True if the report matches everything the user picked
function matchesFilters(report) {
  const text = searchInput.value.trim().toLowerCase();
  const reportText = `${report.title} ${report.description}`.toLowerCase();

  const textMatches = reportText.includes(text);
  const categoryMatches = categoryFilter.value === "" || report.category === categoryFilter.value;
  const statusMatches = !statusFilter || statusFilter.value === "" || report.status === statusFilter.value;

  return textMatches && categoryMatches && statusMatches;
}

// Runs a function whenever a filter changes
function onFilterChange(callback) {
  for (const input of [searchInput, categoryFilter, statusFilter]) {
    if (input) input.addEventListener("input", callback);
  }
}
