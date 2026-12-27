import { initializeApp, getApps, type FirebaseApp } from "firebase/app"
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type MessagePayload,
  type Messaging,
} from "firebase/messaging"

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() || "",
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() || "",
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim() || "",
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim() || "",
  messagingSenderId:
    (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined)?.trim() || "",
  appId: (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim() || "",
}

const VAPID_KEY = (import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined)?.trim() || ""

let cachedApp: FirebaseApp | null = null
let cachedMessaging: Messaging | null = null

export function isFcmConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.messagingSenderId &&
      firebaseConfig.appId
  )
}

export function hasVapidKey(): boolean {
  return Boolean(VAPID_KEY)
}

async function getMessagingInstance(): Promise<Messaging | null> {
  if (!isFcmConfigured()) return null
  const supported = await isSupported().catch(() => false)
  if (!supported) return null
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig)
  }
  if (!cachedMessaging) {
    cachedMessaging = getMessaging(cachedApp)
  }
  return cachedMessaging
}

export type FcmTokenResult =
  | { ok: true; token: string }
  | {
      ok: false
      reason:
        | "NOT_CONFIGURED"
        | "MISSING_VAPID"
        | "UNSUPPORTED"
        | "PERMISSION_DENIED"
        | "ERROR"
      message: string
    }

export async function requestFcmToken(): Promise<FcmTokenResult> {
  if (!isFcmConfigured()) {
    return {
      ok: false,
      reason: "NOT_CONFIGURED",
      message: "Konfigurasi Firebase Web App belum lengkap di .env.local.",
    }
  }
  if (!hasVapidKey()) {
    return {
      ok: false,
      reason: "MISSING_VAPID",
      message: "VITE_FIREBASE_VAPID_KEY belum diisi (mode polling + notif browser tetap aktif).",
    }
  }
  if (typeof Notification === "undefined" || !("serviceWorker" in navigator)) {
    return {
      ok: false,
      reason: "UNSUPPORTED",
      message: "Browser ini belum mendukung Web Push FCM.",
    }
  }

  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission()
  if (permission !== "granted") {
    return {
      ok: false,
      reason: "PERMISSION_DENIED",
      message: "Izin notifikasi ditolak di browser.",
    }
  }

  try {
    const messaging = await getMessagingInstance()
    if (!messaging) {
      return {
        ok: false,
        reason: "UNSUPPORTED",
        message: "FCM Messaging tidak didukung di browser ini.",
      }
    }
    const swReg = await navigator.serviceWorker.register("/firebase-messaging-sw.js")
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: swReg,
    })
    if (!token) {
      return {
        ok: false,
        reason: "ERROR",
        message: "Token FCM kosong. Pastikan VAPID key sesuai project Firebase.",
      }
    }
    return { ok: true, token }
  } catch (err) {
    return {
      ok: false,
      reason: "ERROR",
      message: err instanceof Error ? err.message : "Gagal mendaftarkan token FCM.",
    }
  }
}

export function subscribeForegroundFcm(
  handler: (payload: MessagePayload) => void
): () => void {
  let unsubscribe: (() => void) | null = null
  let cancelled = false

  getMessagingInstance().then((messaging) => {
    if (!messaging || cancelled) return
    unsubscribe = onMessage(messaging, handler)
  })

  return () => {
    cancelled = true
    if (unsubscribe) unsubscribe()
  }
}
