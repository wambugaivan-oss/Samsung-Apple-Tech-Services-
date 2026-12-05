self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; }
  catch { payload = { title: "Samsung Apple Tech Services", body: event.data?.text() || "You have a new customer request." }; }
  const title = payload.title || "Samsung Apple Tech Services";
  const options = {
    body: payload.body || "A new customer request has arrived.",
    icon: "/logo.png",
    badge: "/favicon.ico",
    tag: payload.tag || "satsu-admin-request",
    renotify: true,
    data: { url: payload.url || "/admin" },
    vibrate: [180, 80, 180]
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/admin", self.location.origin).href;
  event.waitUntil((async () => {
    const clientsList = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clientsList) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        await client.focus();
        if ("navigate" in client) await client.navigate(target);
        return;
      }
    }
    await clients.openWindow(target);
  })());
});
