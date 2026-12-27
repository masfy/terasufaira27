import { useEffect, useRef, useState } from "react"
import { Bell, CheckCircle2, ChefHat, Clock, X } from "lucide-react"
import { lacakPesanan } from "@/lib/api"
import type { OrderResult } from "@/data/menu"

const FIVE_MIN_MS = 5 * 60 * 1000

function playReadyChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    ;[523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "triangle"
      osc.frequency.setValueAtTime(freq, now + i * 0.12)
      gain.gain.setValueAtTime(0.16, now + i * 0.12)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.4)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + i * 0.12)
      osc.stop(now + i * 0.12 + 0.42)
    })
  } catch {
    // abaikan jika autoplay diblokir
  }
}

interface OrderTrackerBannerProps {
  order: OrderResult
  onStatusUpdate: (status: OrderResult["status"]) => void
  onOpenDetail: () => void
  onExpire: () => void
}

export function OrderTrackerBanner({
  order,
  onStatusUpdate,
  onOpenDetail,
  onExpire,
}: OrderTrackerBannerProps) {
  const [notifGranted, setNotifGranted] = useState(
    () => typeof Notification !== "undefined" && Notification.permission === "granted"
  )
  const [selesaiAt, setSelesaiAt] = useState<number | null>(null)
  const [remainingSec, setRemainingSec] = useState<number | null>(null)
  const notifiedStatusRef = useRef<string>(order.status)

  // Poll status pesanan setiap 5 detik (diperlambat 15 detik saat tab latar belakang)
  useEffect(() => {
    let active = true
    let timer = 0

    const poll = async () => {
      try {
        const res = await lacakPesanan(order.pesanan_id, order.token_lacak)
        if (!active || !res) return
        if (res.status !== order.status) {
          onStatusUpdate(res.status)
        }
        if (res.status === "selesai") {
          const ts = res.selesai_pada ? new Date(res.selesai_pada).getTime() : Date.now()
          setSelesaiAt((prev) => prev ?? ts)

          if (notifiedStatusRef.current !== "selesai") {
            notifiedStatusRef.current = "selesai"
            playReadyChime()
            if (navigator.vibrate) navigator.vibrate([200, 100, 200])
            if (
              typeof Notification !== "undefined" &&
              Notification.permission === "granted"
            ) {
              try {
                new Notification(`Pesanan #${res.nomor_antrean} Selesai!`, {
                  body: `Pesanan atas nama ${res.nama_pembeli} siap diambil di Teras Ufaira.`,
                  icon: "/logo-teras-ufaira.png",
                })
              } catch {
                // abaikan
              }
            }
          }
        } else if (res.status === "dibatalkan") {
          notifiedStatusRef.current = "dibatalkan"
        }
      } catch {
        // biarkan retry di polling berikutnya
      } finally {
        if (active) {
          timer = window.setTimeout(poll, document.hidden ? 15000 : 5000)
        }
      }
    }

    poll()
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [order.pesanan_id, order.token_lacak, order.status, onStatusUpdate])

  // Hitung mundur 5 menit setelah selesai (sesuai PRD 3.1 & 10.1)
  useEffect(() => {
    if (!selesaiAt) return
    const tick = () => {
      const leftMs = selesaiAt + FIVE_MIN_MS - Date.now()
      if (leftMs <= 0) {
        onExpire()
        return
      }
      setRemainingSec(Math.ceil(leftMs / 1000))
    }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [selesaiAt, onExpire])

  const handleEnableNotif = async () => {
    if (typeof Notification === "undefined") {
      playReadyChime()
      return
    }
    const perm = await Notification.requestPermission()
    setNotifGranted(perm === "granted")
    if (perm === "granted") playReadyChime()
  }

  const isDone = order.status === "selesai"
  const isCooking = order.status === "diproses"
  const isCanceled = order.status === "dibatalkan"

  const mm = remainingSec !== null ? Math.floor(remainingSec / 60) : 0
  const ss = remainingSec !== null ? String(remainingSec % 60).padStart(2, "0") : "00"

  return (
    <div
      className={`fixed left-3 right-3 top-[72px] z-30 mx-auto max-w-xl rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-md transition sm:left-auto sm:right-6 ${
        isDone
          ? "border-[#3ddc84]/60 bg-[#123322]/95 text-[#faf5ea]"
          : isCanceled
            ? "border-[#dc4c3f]/50 bg-[#2b1414]/95 text-[#ffb4ac]"
            : "border-[#d4a853]/50 bg-[#122419]/95 text-[#faf5ea]"
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={onOpenDetail}
          className="flex flex-1 cursor-pointer items-center gap-3 text-left"
        >
          <div
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl font-black ${
              isDone
                ? "bg-[#3ddc84] text-[#0b1710]"
                : isCooking
                  ? "bg-[#1e6b45] text-[#faf5ea]"
                  : isCanceled
                    ? "bg-[#dc4c3f] text-white"
                    : "bg-[#d4a853] text-[#0b1710]"
            }`}
          >
            #{String(order.nomor_antrean).padStart(2, "0")}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-extrabold">
              {isDone ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#3ddc84]" />
                  <span>Pesanan Selesai — Siap Diambil!</span>
                </>
              ) : isCooking ? (
                <>
                  <ChefHat className="h-3.5 w-3.5 text-[#72e0a5]" />
                  <span>Sedang Dimasak di Dapur</span>
                </>
              ) : isCanceled ? (
                <span>Pesanan Dibatalkan</span>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5 text-[#d4a853]" />
                  <span>Menunggu Diproses Dapur</span>
                </>
              )}
            </div>
            <p className="truncate text-[11px] text-[#dbe5de]/80">
              a.n. {order.nama_pembeli}
              {isDone && remainingSec !== null
                ? ` • Info ini berakhir dalam ${mm}:${ss}`
                : " • Ketuk untuk lihat rincian"}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onExpire}
          aria-label="Tutup status pesanan"
          className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-lg bg-white/10 text-[#faf5ea] hover:bg-white/20"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {!isDone && !isCanceled && !notifGranted && typeof Notification !== "undefined" && (
        <button
          type="button"
          onClick={handleEnableNotif}
          className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#d4a853]/20 px-3 py-1.5 text-[11px] font-bold text-[#f0d592] transition hover:bg-[#d4a853]/30"
        >
          <Bell className="h-3 w-3" /> Ingatkan saya saat pesanan selesai
        </button>
      )}
    </div>
  )
}
