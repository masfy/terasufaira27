import { useCallback, useEffect, useRef, useState } from "react"
import {
  Bell,
  BellOff,
  CheckCircle2,
  ChefHat,
  Clock,
  LogOut,
  RefreshCw,
  Sun,
  ShieldCheck,
  UtensilsCrossed,
  ShoppingBag,
  ArrowLeft,
} from "lucide-react"
import {
  daftarPerangkat,
  fetchAntreanDapur,
  getSession,
  hapusPerangkat,
  logoutStaff,
  ubahStatusPesanan,
  type KitchenOrder,
  type StaffSession,
} from "@/lib/api"
import { hasVapidKey, requestFcmToken, subscribeForegroundFcm } from "@/lib/fcm"
import { formatRupiah } from "@/data/menu"
import { StaffLogin } from "@/components/StaffLogin"

interface DapurPageProps {
  onNavigate: (path: string) => void
}

const PAYMENT_LABEL: Record<string, string> = {
  tunai: "Tunai",
  qris: "QRIS",
  dana_ovo_gopay: "DANA/OVO/GoPay",
  shopeepay: "ShopeePay",
}

function playKitchenChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    ;[587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(freq, now + i * 0.14)
      gain.gain.setValueAtTime(0.18, now + i * 0.14)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.35)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + i * 0.14)
      osc.stop(now + i * 0.14 + 0.36)
    })
  } catch {
    // Abaikan jika browser memblokir autoplay audio
  }
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    })
  } catch {
    return ""
  }
}

export function DapurPage({ onNavigate }: DapurPageProps) {
  const [session, setSession] = useState<StaffSession | null>(() => getSession())
  const [orders, setOrders] = useState<KitchenOrder[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [lastSync, setLastSync] = useState("")
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notifEnabled, setNotifEnabled] = useState<boolean>(
    () => typeof Notification !== "undefined" && Notification.permission === "granted"
  )
  const [fcmStatus, setFcmStatus] = useState<string>("")
  const [wakeLockActive, setWakeLockActive] = useState(false)
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null)
  const knownIdsRef = useRef<Set<string>>(new Set())
  const firstLoadRef = useRef(true)

  const loadQueue = useCallback(async (manual = false) => {
    if (!session) return
    if (manual) setLoading(true)
    setError("")
    try {
      const res = await fetchAntreanDapur(session.token)
      const incoming = res.pesanan || []

      // Deteksi pesanan baru untuk bunyi, getar, dan notifikasi
      const newOrders = incoming.filter((o) => !knownIdsRef.current.has(o.pesanan_id))
      if (!firstLoadRef.current && newOrders.length > 0) {
        playKitchenChime()
        if (navigator.vibrate) navigator.vibrate([180, 90, 180])
        if (notifEnabled && typeof Notification !== "undefined" && Notification.permission === "granted") {
          const newest = newOrders[0]
          try {
            new Notification(`Pesanan Baru #${newest.nomor_antrean}`, {
              body: `${newest.nama_pembeli} • ${newest.item.length} item (${newest.jenis === "bungkus" ? "Bungkus" : "Makan di Tempat"})`,
              icon: "/logo-teras-ufaira.png",
            })
          } catch {
            // abaikan di browser tanpa dukungan Notification constructor
          }
        }
      }

      knownIdsRef.current = new Set(incoming.map((o) => o.pesanan_id))
      firstLoadRef.current = false
      setOrders(incoming)
      setLastSync(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat antrean."
      setError(msg)
      if ((err as Error & { kode?: string }).kode === "TOKEN_TIDAK_VALID" || (err as Error & { kode?: string }).kode === "TOKEN_KEDALUWARSA") {
        setSession(null)
      }
    } finally {
      if (manual) setLoading(false)
    }
  }, [session, notifEnabled])

  // Auto-polling hemat: 6s saat aktif, 20s saat tab di latar belakang
  useEffect(() => {
    if (!session) return
    loadQueue(true)
    let timer = 0
    const schedule = () => {
      const delay = document.hidden ? 20000 : 6000
      timer = window.setTimeout(async () => {
        await loadQueue(false)
        schedule()
      }, delay)
    }
    schedule()
    const onVis = () => {
      if (!document.hidden) loadQueue(false)
    }
    document.addEventListener("visibilitychange", onVis)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVis)
    }
  }, [session, loadQueue])

  // Listen foreground FCM push messages
  useEffect(() => {
    if (!session) return
    return subscribeForegroundFcm(() => {
      playKitchenChime()
      if (navigator.vibrate) navigator.vibrate([180, 90, 180])
      loadQueue(false)
    })
  }, [session, loadQueue])

  // Toggle Notifikasi, Daftarkan Token FCM ke backend, & Test Sound
  const handleToggleNotif = async () => {
    if (!session) return
    const fcmRes = await requestFcmToken()
    if (fcmRes.ok) {
      sessionStorage.setItem("tu_fcm_token_v1", fcmRes.token)
      try {
        await daftarPerangkat(session.token, fcmRes.token, `HP Dapur (${session.nama_pengguna})`)
        setNotifEnabled(true)
        setFcmStatus("Push FCM aktif (tab tertutup tetap berbunyi).")
        playKitchenChime()
        return
      } catch (err) {
        setFcmStatus(err instanceof Error ? err.message : "Gagal mendaftarkan perangkat FCM.")
      }
    } else {
      setFcmStatus(fcmRes.message)
    }

    // Fallback: notifikasi browser lokal + polling
    if (typeof Notification === "undefined") {
      playKitchenChime()
      return
    }
    if (Notification.permission !== "granted") {
      const perm = await Notification.requestPermission()
      setNotifEnabled(perm === "granted")
      if (perm === "granted") playKitchenChime()
    } else {
      setNotifEnabled((v) => !v)
      playKitchenChime()
    }
  }

  // Wake Lock agar layar HP dapur tidak mati
  const handleToggleWakeLock = async () => {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> }
    }
    if (wakeLockActive && wakeLockRef.current) {
      await wakeLockRef.current.release().catch(() => {})
      wakeLockRef.current = null
      setWakeLockActive(false)
      return
    }
    if (nav.wakeLock) {
      try {
        wakeLockRef.current = await nav.wakeLock.request("screen")
        setWakeLockActive(true)
      } catch {
        setWakeLockActive(false)
      }
    }
  }

  const handleStatusChange = async (order: KitchenOrder, statusBaru: "diproses" | "selesai") => {
    if (!session) return
    setBusyId(order.pesanan_id)
    setError("")
    try {
      await ubahStatusPesanan(session.token, order.pesanan_id, statusBaru)
      await loadQueue(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status pesanan.")
    } finally {
      setBusyId(null)
    }
  }

  const handleLogout = async () => {
    if (session) {
      const savedFcm = sessionStorage.getItem("tu_fcm_token_v1") || ""
      if (savedFcm) {
        await hapusPerangkat(session.token, savedFcm)
        sessionStorage.removeItem("tu_fcm_token_v1")
      }
      await logoutStaff(session.token)
    }
    setSession(null)
  }

  if (!session) {
    return (
      <StaffLogin
        title="Layar Dapur (Koki)"
        subtitle="Pantau antrean pesanan masuk secara langsung dan ubah status memasak."
        requiredRole="dapur"
        onSuccess={(sess) => setSession(sess)}
        onBackHome={() => onNavigate("/")}
        onSwitchRole={() => onNavigate("/admin")}
      />
    )
  }

  const diterimaCount = orders.filter((o) => o.status === "diterima").length
  const diprosesCount = orders.filter((o) => o.status === "diproses").length

  return (
    <div className="min-h-svh bg-[#0b1710] pb-24 text-[#faf5ea] sm:pb-12">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b1710]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-[#faf5ea] p-1">
              <img
                src="/logo-teras-ufaira.png"
                alt="Teras Ufaira"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight">Layar Dapur</h1>
              </div>
              <p className="text-[11px] text-[#a7b8ad]">
                {session.nama_pengguna} • Sinkron {lastSync || "..."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleNotif}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                notifEnabled
                  ? "border-[#3ddc84]/40 bg-[#1e6b45]/30 text-[#9cf5c2]"
                  : "border-[#d4a853]/40 bg-[#d4a853]/15 text-[#f0d592]"
              }`}
              title="Aktifkan notifikasi & bunyi pesanan masuk"
            >
              {notifEnabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">
                {notifEnabled ? "Notif Aktif" : "Aktifkan Notif"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleWakeLock}
              className={`grid h-9 w-9 cursor-pointer place-items-center rounded-xl border transition ${
                wakeLockActive
                  ? "border-[#d4a853] bg-[#d4a853]/20 text-[#d4a853]"
                  : "border-white/15 bg-[#122419] text-[#a7b8ad]"
              }`}
              title="Jaga layar tetap menyala (Wake Lock)"
              aria-label="Jaga layar tetap menyala"
            >
              <Sun className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => loadQueue(true)}
              aria-label="Muat ulang antrean"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-white/15 bg-[#122419] text-[#faf5ea] hover:border-[#d4a853]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-white/15 bg-[#122419] text-[#ffb4ac] hover:border-[#dc4c3f]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-5">
        {/* Nav Quick Links */}
        <div className="mb-4 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#122419] px-3 py-1.5 text-xs font-bold text-[#faf5ea] transition hover:border-[#d4a853] hover:text-[#d4a853]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Menu Pembeli
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/admin")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d4a853]/35 bg-[#d4a853]/15 px-3 py-1.5 font-bold text-[#f0d592] hover:bg-[#d4a853]/25"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Panel Admin
          </button>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#d4a853]/30 bg-[#122419] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#d4a853]">
              <Clock className="h-4 w-4" /> Menunggu Diproses
            </div>
            <div className="mt-1 text-3xl font-black">{diterimaCount}</div>
          </div>
          <div className="rounded-2xl border border-[#1e6b45]/50 bg-[#122419] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#72e0a5]">
              <ChefHat className="h-4 w-4" /> Sedang Dimasak
            </div>
            <div className="mt-1 text-3xl font-black">{diprosesCount}</div>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-2xl border border-[#dc4c3f]/40 bg-[#dc4c3f]/15 px-4 py-3 text-xs text-[#ffb4ac]">
            {error}
          </div>
        )}

        {(fcmStatus || !hasVapidKey()) && (
          <div className="mt-4 rounded-2xl border border-[#d4a853]/30 bg-[#d4a853]/10 px-4 py-2.5 text-[11px] text-[#f0d592]">
            {fcmStatus || (
              <>
                <strong>Info Push FCM:</strong> Config Firebase sudah terpasang, tetapi{" "}
                <code>VITE_FIREBASE_VAPID_KEY</code> belum diisi di <code>.env.local</code>.
                Sementara itu polling &amp; notifikasi browser saat tab terbuka tetap aktif.
              </>
            )}
          </div>
        )}

        {/* Single-column Large Order Cards */}
        <div className="mt-5 space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-[#122419]/60 p-10 text-center">
              <ChefHat className="mx-auto h-10 w-10 text-[#a7b8ad]/50" />
              <p className="mt-3 text-sm font-semibold text-[#faf5ea]">
                Belum ada antrean aktif
              </p>
              <p className="mt-1 text-xs text-[#a7b8ad]">
                Pesanan baru dari pembeli akan otomatis muncul di sini.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const isProcessing = order.status === "diproses"
              const isBusy = busyId === order.pesanan_id
              return (
                <article
                  key={order.pesanan_id}
                  className={`overflow-hidden rounded-3xl border p-5 shadow-lg transition ${
                    isProcessing
                      ? "border-[#3ddc84]/50 bg-[#112a1d]"
                      : "border-[#d4a853]/50 bg-[#16271d]"
                  }`}
                >
                  {/* Card Top */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`grid h-14 min-w-[56px] place-items-center rounded-2xl px-2 text-2xl font-black ${
                          isProcessing
                            ? "bg-[#1e6b45] text-[#faf5ea]"
                            : "bg-[#d4a853] text-[#0b1710]"
                        }`}
                      >
                        #{String(order.nomor_antrean).padStart(2, "0")}
                      </div>
                      <div>
                        <h2 className="text-xl font-extrabold leading-tight">
                          {order.nama_pembeli}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#a7b8ad]">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-[#faf5ea]">
                            {order.jenis === "bungkus" ? (
                              <ShoppingBag className="h-3 w-3 text-[#d4a853]" />
                            ) : (
                              <UtensilsCrossed className="h-3 w-3 text-[#72e0a5]" />
                            )}
                            {order.jenis === "bungkus" ? "Bungkus" : "Makan di Tempat"}
                          </span>
                          <span>{PAYMENT_LABEL[order.pembayaran] || order.pembayaran}</span>
                          <span>• {formatTime(order.dibuat_pada)}</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                        isProcessing
                          ? "bg-[#1e6b45]/40 text-[#9cf5c2]"
                          : "bg-[#d4a853]/20 text-[#f0d592]"
                      }`}
                    >
                      {isProcessing ? "Diproses" : "Diterima"}
                    </span>
                  </div>

                  {/* Items */}
                  <ul className="my-4 space-y-2">
                    {order.item.map((it, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between rounded-xl bg-[#0b1710]/60 px-3.5 py-2.5 text-sm"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#d4a853]/20 text-xs font-black text-[#d4a853]">
                            {it.jumlah}×
                          </span>
                          <div>
                            <span className="font-bold text-[#faf5ea]">{it.nama}</span>
                            {it.varian && (
                              <span className="ml-2 rounded-md bg-[#c45e34]/30 px-2 py-0.5 text-xs font-bold text-[#ffd1be]">
                                {it.varian}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#a7b8ad]">
                          {formatRupiah(it.subtotal_baris)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* Notes */}
                  {order.catatan && (
                    <div className="mb-4 rounded-xl border border-[#d4a853]/35 bg-[#d4a853]/10 px-3.5 py-2.5 text-xs text-[#f0d592]">
                      <strong>Catatan:</strong> {order.catatan}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="text-xs text-[#a7b8ad]">
                      Total:{" "}
                      <strong className="text-base text-[#d4a853]">
                        {formatRupiah(order.total)}
                      </strong>
                    </div>

                    <div className="flex gap-2">
                      {!isProcessing && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(order, "diproses")}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#d4a853] px-5 py-3 text-sm font-extrabold text-[#0b1710] transition hover:bg-[#e1ba68] disabled:opacity-50"
                        >
                          <ChefHat className="h-4 w-4" />
                          Mulai Proses
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(order, "selesai")}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#1e6b45] px-5 py-3 text-sm font-extrabold text-[#faf5ea] transition hover:bg-[#278254] disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Selesai
                      </button>
                    </div>
                  </div>
                </article>
              )
            })
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Layar Dapur"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/15 bg-[#0b1710]/95 backdrop-blur-md sm:hidden"
      >
        <div className="grid grid-cols-4 px-2 py-1.5">
          <button
            type="button"
            onClick={() => loadQueue(true)}
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-[#d4a853]"
          >
            <ChefHat className="h-5 w-5" />
            <span>Antrean</span>
          </button>
          <button
            type="button"
            onClick={handleToggleNotif}
            className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold ${
              notifEnabled ? "text-[#72e0a5]" : "text-[#a7b8ad]"
            }`}
          >
            {notifEnabled ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
            <span>Notif</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/admin")}
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-[#a7b8ad]"
          >
            <ShieldCheck className="h-5 w-5" />
            <span>Admin</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-[#a7b8ad]"
          >
            <UtensilsCrossed className="h-5 w-5" />
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
