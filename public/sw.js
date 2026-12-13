self.addEventListener("push", (event) => {
    let data = {};

    try {
        data = event.data ? event.data.json() : {};
    } catch {
        data = {
            title: "Nouvelle notification",
            body: event.data?.text() || "Une nouvelle annonce est disponible.",
        };
    }

    const title = data.title || "Daïra – DETBN-UAM";

    const options = {
        body: data.body || "Une nouvelle annonce a été publiée.",
        icon: "/images/Cheikh-Sadibou.jpg",
        badge: "/images/Cheikh-Sadibou.jpg",
        tag: data.tag || "daira-announcement",
        renotify: true,
        data: {
            url: data.url || "/annonces",
        },
    };

    event.waitUntil(
        self.registration.showNotification(title, options)
    );
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    const targetUrl = new URL(
        event.notification.data?.url || "/annonces",
        self.location.origin
    ).href;

    event.waitUntil(
        clients.matchAll({
            type: "window",
            includeUncontrolled: true,
        }).then((windowClients) => {
            for (const client of windowClients) {
                if (client.url.startsWith(self.location.origin) && "focus" in client) {
                    client.navigate(targetUrl);
                    return client.focus();
                }
            }

            return clients.openWindow(targetUrl);
        })
    );
});