// Runs in the background. It saves nothing, so people always get the newest SafeMap.
// Its only job is to show this page when there is no internet.

const offlinePage = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#2d1457">
  <title>No internet | SafeMap</title>
  <style>
    body { display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 16px; box-sizing: border-box; min-height: 100vh; margin: 0; padding: 32px; background: #2d1457; color: #f4ecff; font-family: system-ui, sans-serif; font-size: 1.1rem; line-height: 1.5; }
    h1, p { max-width: 32rem; margin: 0; }
    h1 { color: #ffffff; font-size: 2rem; line-height: 1.15; }
    a { color: #ffc22e; font-weight: 700; }
    button { min-height: 48px; padding: 0 24px; border: 0; border-radius: 8px; background: #ffc22e; color: #2d1457; font: inherit; font-weight: 700; }
  </style>
</head>
<body>
  <h1>You have no internet connection</h1>
  <p>SafeMap needs the internet to show current reports. Check your data or Wi-Fi, then try again.</p>
  <p>In an emergency, <a href="tel:911">call 911</a>.</p>
  <button onclick="location.reload()">Try again</button>
</body>
</html>`;

// Start getting the page while this file is still waking up
self.addEventListener("activate", function (event) {
  if (self.registration.navigationPreload) event.waitUntil(self.registration.navigationPreload.enable());
});

self.addEventListener("fetch", function (event) {
  if (event.request.mode !== "navigate") return; // only whole pages, not images or data

  event.respondWith(getPage(event));
});

async function getPage(event) {
  try {
    return (await event.preloadResponse) || (await fetch(event.request));
  } catch {
    return new Response(offlinePage, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}
