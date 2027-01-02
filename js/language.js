// Shows SafeMap in English or Hiligaynon. The translations are in js/hiligaynon.js.

// The administrator pages are only in English
const isAdminPage = window.location.pathname.startsWith("/admin");
const language = !isAdminPage && localStorage.getItem("language") === "hil" ? "hil" : "en";

// Translates one text: t("{count} reports", { count: 3 })
function t(text, values = {}) {
  let result = text;

  if (language === "hil") {
    const key = text.replace(/\s+/g, " ").trim();
    if (Object.hasOwn(hiligaynon, key)) {
      // Keep a space at the start or end, so words next to a link don't stick to it
      result = (/^\s/.test(text) ? " " : "") + hiligaynon[key] + (/\s$/.test(text) ? " " : "");
    }
  }

  // The function form keeps symbols like $ in a title unchanged
  return result.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}

// Translates the text that is already written in the HTML
function translatePage() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.tagName !== "SCRIPT" && node.data.trim()) node.data = t(node.data);
  }

  for (const attribute of ["placeholder", "aria-label"]) {
    for (const element of document.querySelectorAll(`[${attribute}]`)) {
      element.setAttribute(attribute, t(element.getAttribute(attribute)));
    }
  }
}

if (language === "hil") {
  document.documentElement.lang = "hil";
  translatePage();
}

// The button in the top bar shows the other language
if (!isAdminPage) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "language-button";
  button.textContent = language === "hil" ? "English" : "Hiligaynon";
  button.lang = language === "hil" ? "en" : "hil";
  button.addEventListener("click", function () {
    localStorage.setItem("language", language === "hil" ? "en" : "hil");
    window.location.reload();
  });
  document.querySelector(".navbar").append(button);
}
