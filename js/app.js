// Makes SafeMap work like an app when it's added to a phone's home screen

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(console.error); // shows a page when there is no internet
}

const isInstalled = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
const installBox = document.querySelector("#install"); // only on the home page

if (installBox && !isInstalled) {
  const installText = document.querySelector("#install-text");
  const installButton = document.querySelector("#install-button");

  installText.textContent = isIphone
    ? "Open this page in Safari, tap Share, then tap Add to Home Screen."
    : "Open this page in Chrome, tap the ⋮ menu, then tap Add to Home screen.";
  installBox.hidden = false;

  // Chrome on Android tells us when it can show its own install window
  let installPrompt = null;

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    installPrompt = event;
    installText.textContent = "Open it from your home screen like an app.";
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
