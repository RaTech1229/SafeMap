// Makes SafeMap work like an app when it's added to a phone's home screen

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(console.error); // shows a page when there is no internet
}

// ---------- FASTER PAGES ----------
// Cloudflare sends /map.html to /map, which is an extra trip. This skips that trip on the live site.
const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);

// Gives back the link if it opens another SafeMap page
function getPageLink(event) {
  const link = event.target.closest?.("a[href]");
  if (!link || link.target || link.origin !== window.location.origin) return null;
  if (link.getAttribute("href").startsWith("#")) return null; // the map's zoom buttons
  return link;
}

// Runs when a mouse or finger first touches a link, just before the click
function prepareLink(event) {
  const link = getPageLink(event);
  if (!link || link.dataset.ready) return;
  link.dataset.ready = "yes";

  if (!isLocal) link.pathname = link.pathname.replace(/(index)?\.html$/, "") || "/";

  const hint = make("link");
  hint.rel = "prefetch"; // start getting the page early, in browsers that can
  hint.href = link.href;
  document.head.append(hint);
}

document.addEventListener("pointerover", prepareLink);
document.addEventListener("pointerdown", prepareLink);

// Show a loading bar right away, until the next page appears
document.addEventListener("click", function (event) {
  const link = getPageLink(event);
  const opensNewTab = event.ctrlKey || event.metaKey || event.shiftKey;
  if (!link || opensNewTab || event.defaultPrevented) return;

  document.querySelector(".loading-bar")?.remove();
  document.body.append(make("div", "loading-bar"));
});

// Going back can bring an old page back with its bar still showing
window.addEventListener("pageshow", function () {
  document.querySelector(".loading-bar")?.remove();
});

// ---------- ADD TO HOME SCREEN ----------
const isInstalled = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
const installBox = document.querySelector("#install"); // only on the home page

if (installBox && !isInstalled) {
  const installText = document.querySelector("#install-text");
  const installButton = document.querySelector("#install-button");

  installText.textContent = isIphone
    ? t("Open this page in Safari, tap Share, then tap Add to Home Screen.")
    : t("Open this page in Chrome, tap the ⋮ menu, then tap Add to Home screen.");
  installBox.hidden = false;

  // Chrome on Android tells us when it can show its own install window
  let installPrompt = null;

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    installPrompt = event;
    installText.textContent = t("Open it from your home screen like an app.");
    installButton.hidden = false;
  });

  installButton.addEventListener("click", function () {
    installPrompt.prompt();
    installButton.hidden = true; // the window can only be shown once
  });

  window.addEventListener("appinstalled", function () {
    installBox.hidden = true;
  });
}
