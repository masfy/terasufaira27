/* eslint-disable no-undef */
// Service Worker untuk Firebase Cloud Messaging (FCM) — Layar Dapur Teras Ufaira
// Menggunakan konfigurasi web publik project: teras-ufaira-push-2f597
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js")
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js")

firebase.initializeApp({
  apiKey: "AIzaSyAxja1krsVdQhq8C-d-TSUvY3Sbw3Dn2PE",
  authDomain: "teras-ufaira-push-2f597.firebaseapp.com",
  projectId: "teras-ufaira-push-2f597",
  storageBucket: "teras-ufaira-push-2f597.firebasestorage.app",
  messagingSenderId: "368909773491",
  appId: "1:368909773491:web:2213e80704e104caf15ec6",
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const title =
    (payload.notification && payload.notification.title) ||
    (payload.data && payload.data.title) ||
    "Pesanan Baru — Teras Ufaira"
  const body =
    (payload.notification && payload.notification.body) ||
    (payload.data && payload.data.body) ||
    "Ada pesanan baru masuk ke antrean dapur."

  self.registration.showNotification(title, {
    body,
    icon: "/logo-teras-ufaira.png",
    badge: "/logo-teras-ufaira.png",
    vibrate: [200, 100, 200],
    tag: (payload.data && payload.data.pesanan_id) || "teras-ufaira-order",
    renotify: true,
    data: {
      url: (payload.data && payload.data.url) || "/dapur",
    },
  })
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const targetUrl =
    (event.notification.data && event.notification.data.url) || "/dapur"

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes("/dapur") && "focus" in client) {
          return client.focus()
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl)
      }
      return undefined
    })
  )
})
