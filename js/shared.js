// Things that more than one page needs. Change them here once, and every page updates.

// "icon" is the drawing inside each map pin
const categories = {
  flood: {
    label: "Flood", color: "#1d63b8",
    icon: '<path d="M2 9c3-3 5-3 7 0s5 3 7 0 4-3 6-1M2 16c3-3 5-3 7 0s5 3 7 0 4-3 6-1"/>',
  },
  flash_flood: {
    label: "Flash flood", color: "#0b2f6b",
    icon: '<path d="M13 2 7 10h5l-2 6 7-9h-5zM2 20c3-2 5-2 7 0s5 2 7 0 4-2 6 0"/>',
  },
  lahar: {
    label: "Lahar", color: "#8a1f5c",
    icon: '<path d="M2 12 9 3l3 2 3-2 7 9M8 21c0-3 3-3 3-6s-2-3-1-5M14 21c0-3 3-3 3-6"/>',
  },
  ashfall: {
    label: "Ashfall", color: "#5d6872",
    icon: '<path d="M7 13a4 4 0 0 1 0-8 5 5 0 0 1 9 0 4 4 0 0 1 1 8zM7 17v.5M12 17v.5M17 17v.5M9.5 21v.5M14.5 21v.5"/>',
  },
  road_accident: {
    label: "Road accident", color: "#a85400",
    icon: '<path d="M3 16v-4l3-6h12l3 6v4zM3 12h18M6 16v3M18 16v3"/>',
  },
  landslide: {
    label: "Landslide", color: "#704214",
    icon: '<path d="M3 20 11 4l10 16zM11 4l-2 8 4 2-2 6"/>',
  },
  fallen_tree: {
    label: "Fallen tree", color: "#1f6f31",
    icon: '<path d="M12 22v-8M12 2l6 7h-3l4 5H5l4-5H6z"/>',
  },
  fire: {
    label: "Fire", color: "#c01f1f",
    icon: '<path d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 3-7 2 1 3 2 3 4 1-3 1-6 0-10z"/>',
  },
  infrastructure_damage: {
    label: "Infrastructure damage", color: "#0b6f77",
    icon: '<path d="M2 9h20M5 9v11M19 9v11M10 9l3 4-3 3 2 4"/>',
  },
  other_emergency: {
    label: "Other emergency", color: "#22303c",
    icon: '<path d="M12 3v11M12 19v1"/>',
  },
};

const statusLabels = {
  pending: "Waiting for review",
  needs_correction: "Needs correction",
  verified: "Verified",
  rejected: "Rejected",
  resolved: "Resolved",
  withdrawn: "Withdrawn",
};

// Show the names above in the chosen language (see js/language.js)
for (const category of Object.values(categories)) category.label = t(category.label);
for (const key of Object.keys(statusLabels)) statusLabels[key] = t(statusLabels[key]);

// Makes an element in one line: make("p", "muted", "Hello")
// It uses textContent, so text typed by users can never run as code.
function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// The icon drawings come from the list above, never from users, so innerHTML is safe here
function iconSvg(categoryKey) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${categories[categoryKey].icon}</svg>`;
}

function makeBadge(categoryKey) {
  const badge = make("span", "badge");
  badge.style.background = categories[categoryKey].color;
  badge.innerHTML = iconSvg(categoryKey);
  return badge;
}

function makeStatus(status) {
  return make("span", `status ${status}`, statusLabels[status]);
}

function formatDate(date) {
  return new Date(date).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

// One report in a list: icon, title, and details
function makeReportItem(report, tag = "div") {
  const item = make(tag, "report-item");
  const text = make("span", "report-item-text");
  text.append(
    make("strong", "", report.title),
    make("span", "muted", `${categories[report.category].label}, ${formatDate(report.incident_at)}`)
  );
  item.append(makeBadge(report.category), text);
  return item;
}

// type is "error", "success", or nothing
function showMessage(element, text, type = "") {
  element.textContent = t(text);
  element.className = `message ${type}`;
}

// Adds the categories to every <select data-categories>
for (const select of document.querySelectorAll("select[data-categories]")) {
  for (const [key, category] of Object.entries(categories)) {
    select.append(new Option(category.label, key));
  }
}
