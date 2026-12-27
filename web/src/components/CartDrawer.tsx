import { useEffect, useState } from "react"
import {
  X,
  Minus,
  Plus,
  UtensilsCrossed,
  Coffee,
  ShoppingBag,
  CheckCircle2,
  Clock,
  ChefHat,
  Trash2,
} from "lucide-react"
import {
  calculatePackingFee,
  formatRupiah,
  type CartItem,
  type OrderResult,
  type OrderType,
  type PaymentInfoMap,
  type PaymentMethod,
} from "@/data/menu"
import { getDishArt } from "@/data/dish-art"
import { submitOrder, fetchPaymentInfo } from "@/lib/api"
import { cn } from "@/lib/utils"

interface CartDrawerProps {
  open: boolean
  onClose: () => void
  cart: CartItem[]
  biayaPackingSetting: number
  tokoBuka: boolean
  onUpdateQty: (produkId: string, varian: string, delta: number) => void
  onClearCart: () => void
  onOrderSuccess: (order: OrderResult) => void
  lastOrder: OrderResult | null
  onDismissOrder: () => void
}

const PAYMENT_OPTIONS: Array<{ value: PaymentMethod; label: string; hint: string }> = [
  { value: "tunai", label: "Tunai", hint: "Bayar di kasir" },
  { value: "qris", label: "QRIS Toko", hint: "Scan kode QRIS" },
  { value: "dana_ovo_gopay", label: "DANA / OVO / GoPay", hint: "Transfer e-wallet" },
  { value: "shopeepay", label: "ShopeePay", hint: "Transfer ShopeePay" },
]

export function CartDrawer({
  open,
  onClose,
  cart,
  biayaPackingSetting,
  tokoBuka,
  onUpdateQty,
  onClearCart,
  onOrderSuccess,
  lastOrder,
  onDismissOrder,
}: CartDrawerProps) {
  const [jenis, setJenis] = useState<OrderType>("makan_di_tempat")
  const [pembayaran, setPembayaran] = useState<PaymentMethod>("tunai")
  const [namaPembeli, setNamaPembeli] = useState("")
  const [catatan, setCatatan] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [paymentInfo, setPaymentInfo] = useState<PaymentInfoMap | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null

  const foodItems = cart.filter((it) => it.produk.jenis_visual === "piring")
  const drinkItems = cart.filter((it) => it.produk.jenis_visual === "gelas")
  const subtotal = cart.reduce((sum, it) => sum + it.produk.harga * it.jumlah, 0)
  const biayaPacking = calculatePackingFee(cart, jenis, biayaPackingSetting)
  const total = subtotal + biayaPacking

  const handleLoadPayment = async (method: PaymentMethod) => {
    setPembayaran(method)
    if (!paymentInfo && method !== "tunai") {
      try {
        const info = await fetchPaymentInfo()
        setPaymentInfo(info)
      } catch {
        // biarkan fallback tampilan sederhana
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!tokoBuka) {
      setError("Toko sedang tutup, belum bisa menerima pesanan.")
      return
    }
    if (cart.length === 0) {
      setError("Piring & gelas masih kosong.")
      return
    }
    if (!namaPembeli.trim()) {
      setError("Mohon isi nama pembeli terlebih dahulu.")
      return
    }

    setSubmitting(true)
    try {
      const result = await submitOrder({
        nama_pembeli: namaPembeli.trim(),
        jenis,
        pembayaran,
        catatan: catatan.trim(),
        items: cart,
        biaya_packing: biayaPackingSetting,
      })
      onOrderSuccess(result)
      onClearCart()
      setNamaPembeli("")
      setCatatan("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim pesanan.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Piring dan Gelas"
      onClick={onClose}
    >
      <aside
        className="relative flex max-h-[90svh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0d1c13] text-[#faf5ea] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#d4a853]" />
            <h2 className="text-lg font-bold tracking-tight">Piring &amp; Gelas</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-white/10 text-[#faf5ea] hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {lastOrder ? (
            <div className="rounded-3xl border border-[#d4a853]/35 bg-[#122419] p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1e6b45]/40 text-[#72e0a5]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-[#d4a853]">
                Pesanan Masuk Dapur
              </p>
              <div className="mt-1 text-5xl font-black tracking-tight text-[#faf5ea]">
                #{String(lastOrder.nomor_antrean).padStart(2, "0")}
              </div>
              <p className="mt-1 text-xs text-[#a7b8ad]">
                Nomor Antrean • a.n. <strong className="text-[#faf5ea]">{lastOrder.nama_pembeli}</strong>
              </p>

              {/* Progress Steps */}
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-[#0b1710] p-3 text-[11px]">
                <div className="flex flex-col items-center gap-1 text-[#d4a853]">
                  <Clock className="h-4 w-4" />
                  <span className="font-bold">Diterima</span>
                </div>
                <div
                  className={`flex flex-col items-center gap-1 ${
                    lastOrder.status === "diproses" || lastOrder.status === "selesai"
                      ? "text-[#d4a853]"
                      : "text-[#a7b8ad]/50"
                  }`}
                >
                  <ChefHat className="h-4 w-4" />
                  <span
                    className={
                      lastOrder.status === "diproses" || lastOrder.status === "selesai"
                        ? "font-bold"
                        : ""
                    }
                  >
                    Diproses
                  </span>
                </div>
                <div
                  className={`flex flex-col items-center gap-1 ${
                    lastOrder.status === "selesai"
                      ? "text-[#3ddc84]"
                      : "text-[#a7b8ad]/50"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span className={lastOrder.status === "selesai" ? "font-bold" : ""}>
                    Selesai
                  </span>
                </div>
              </div>

              {/* Order Summary */}
              <div className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-left text-xs">
                {lastOrder.item.map((it, i) => (
                  <div key={i} className="flex justify-between gap-2 text-[#dbe5de]">
                    <span>
                      {it.jumlah}× {it.nama || it.nama_produk}
                      {it.varian ? ` (${it.varian})` : ""}
                    </span>
                    <span className="font-semibold text-[#faf5ea]">
                      {formatRupiah(it.subtotal_baris)}
                    </span>
                  </div>
                ))}
                {lastOrder.biaya_packing > 0 && (
                  <div className="flex justify-between text-[#f0d592]">
                    <span>Biaya Packing</span>
                    <span>{formatRupiah(lastOrder.biaya_packing)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold text-[#d4a853]">
                  <span>Total</span>
                  <span>{formatRupiah(lastOrder.total)}</span>
                </div>
              </div>

              {lastOrder.info_pembayaran?.nomor && (
                <p className="mt-4 rounded-xl bg-white/5 px-3 py-2 text-xs text-[#dbe5de]">
                  {lastOrder.info_pembayaran.label || "Pembayaran"}:{" "}
                  <strong className="text-[#d4a853]">{lastOrder.info_pembayaran.nomor}</strong>
                </p>
              )}
              {lastOrder.info_pembayaran?.qris_url && (
                <img
                  src={lastOrder.info_pembayaran.qris_url}
                  alt="QRIS Teras Ufaira"
                  className="mx-auto mt-3 w-44 rounded-xl border border-white/15 bg-white p-1"
                />
              )}

              <button
                type="button"
                onClick={onDismissOrder}
                className="mt-5 w-full cursor-pointer rounded-2xl bg-[#1e6b45] py-3 text-sm font-bold text-[#faf5ea] transition hover:bg-[#278254]"
              >
                Pesan Lagi
              </button>
            </div>
          ) : (
            <>
              {/* Prominent Total at TOP (per PRD Teras Ufaira) */}
              <div className="rounded-2xl border border-[#d4a853]/30 bg-gradient-to-br from-[#163020] to-[#0f2017] p-4">
                <div className="flex items-center justify-between text-xs text-[#a7b8ad]">
                  <span>Total Pembayaran</span>
                  <span>{cart.reduce((s, i) => s + i.jumlah, 0)} item</span>
                </div>
                <div className="mt-1 text-3xl font-black tracking-tight text-[#d4a853]">
                  {formatRupiah(total)}
                </div>
                {biayaPacking > 0 && (
                  <p className="mt-1 text-[11px] text-[#f0d592]">
                    Termasuk biaya packing {formatRupiah(biayaPacking)} (bungkus makanan berat).
                  </p>
                )}
              </div>

              {/* Interactive Piring & Gelas Visual Trays */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-[#122419] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#d4a853]">
                    <UtensilsCrossed className="h-3.5 w-3.5" />
                    <span>Piring</span>
                  </div>
                  <div className="mt-2 flex min-h-[52px] flex-wrap items-center gap-1">
                    {foodItems.length === 0 ? (
                      <span className="text-[11px] text-[#a7b8ad]/70">Belum ada makanan</span>
                    ) : (
                      foodItems.map((it) => (
                        <img
                          key={it.key}
                          src={getDishArt(it.produk.id, it.produk.jenis_visual, it.produk.foto_url)}
                          alt={it.produk.nama}
                          title={`${it.jumlah}× ${it.produk.nama}${it.varian ? ` (${it.varian})` : ""}`}
                          className="h-10 w-10 object-contain drop-shadow"
                        />
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#122419] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#72e0a5]">
                    <Coffee className="h-3.5 w-3.5" />
                    <span>Gelas</span>
                  </div>
                  <div className="mt-2 flex min-h-[52px] flex-wrap items-center gap-1">
                    {drinkItems.length === 0 ? (
                      <span className="text-[11px] text-[#a7b8ad]/70">Belum ada minuman</span>
                    ) : (
                      drinkItems.map((it) => (
                        <img
                          key={it.key}
                          src={getDishArt(it.produk.id, it.produk.jenis_visual, it.produk.foto_url)}
                          alt={it.produk.nama}
                          title={`${it.jumlah}× ${it.produk.nama}`}
                          className="h-10 w-10 object-contain drop-shadow"
                        />
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Cart Items List */}
              {cart.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-[#a7b8ad]">
                  Belum ada pesanan di piring atau gelas. Yuk pilih menu favoritmu!
                </div>
              ) : (
                <div className="mt-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#a7b8ad]">
                      Rincian Pesanan
                    </h3>
                    <button
                      type="button"
                      onClick={onClearCart}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-[#a7b8ad] hover:text-[#ffb4ac]"
                    >
                      <Trash2 className="h-3 w-3" /> Kosongkan
                    </button>
                  </div>

                  {cart.map((it) => (
                    <div
                      key={it.key}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#122419] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#faf5ea]">
                          {it.produk.nama}
                        </p>
                        {it.varian && (
                          <p className="text-[11px] text-[#d4a853]">Varian: {it.varian}</p>
                        )}
                        <p className="text-xs text-[#a7b8ad]">
                          {formatRupiah(it.produk.harga)} × {it.jumlah} ={" "}
                          <strong className="text-[#faf5ea]">
                            {formatRupiah(it.produk.harga * it.jumlah)}
                          </strong>
                        </p>
                      </div>

                      <div className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#0b1710] p-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(it.produk.id, it.varian, -1)}
                          aria-label={`Kurangi ${it.produk.nama}`}
                          className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg hover:bg-white/10"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[20px] text-center text-xs font-bold">
                          {it.jumlah}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(it.produk.id, it.varian, 1)}
                          aria-label={`Tambah ${it.produk.nama}`}
                          className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg bg-[#d4a853] text-[#0b1710] hover:bg-[#e1ba68]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Checkout Form */}
              {cart.length > 0 && (
                <form id="tu-checkout-form" onSubmit={handleSubmit} className="mt-6 space-y-4 border-t border-white/10 pt-5">
                  {/* Jenis Pesanan */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#a7b8ad]">
                      Jenis Pesanan
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: "makan_di_tempat", label: "Makan di Tempat" },
                          { id: "bungkus", label: "Bungkus" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setJenis(opt.id)}
                          className={cn(
                            "cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-bold transition",
                            jenis === opt.id
                              ? "border-[#d4a853] bg-[#d4a853]/20 text-[#f0d592]"
                              : "border-white/15 bg-[#122419] text-[#a7b8ad] hover:text-[#faf5ea]"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {jenis === "bungkus" && (
                      <p className="mt-1.5 text-[11px] text-[#a7b8ad]">
                        {biayaPacking > 0
                          ? `Biaya packing ${formatRupiah(biayaPacking)} ditambahkan 1× untuk makanan berat.`
                          : "Tidak ada makanan berat di piring — gratis biaya packing."}
                      </p>
                    )}
                  </div>

                  {/* Nama Pembeli */}
                  <div>
                    <label
                      htmlFor="nama-pembeli"
                      className="block text-xs font-bold uppercase tracking-wider text-[#a7b8ad]"
                    >
                      Nama Pembeli
                    </label>
                    <input
                      id="nama-pembeli"
                      type="text"
                      required
                      maxLength={50}
                      value={namaPembeli}
                      onChange={(e) => setNamaPembeli(e.target.value)}
                      placeholder="Contoh: Budi"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#122419] px-3.5 py-2.5 text-sm text-[#faf5ea] placeholder:text-[#a7b8ad]/60 focus:border-[#d4a853] focus:outline-none"
                    />
                  </div>

                  {/* Metode Pembayaran */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#a7b8ad]">
                      Cara Pembayaran
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {PAYMENT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleLoadPayment(opt.value)}
                          className={cn(
                            "cursor-pointer rounded-xl border px-3 py-2 text-left transition",
                            pembayaran === opt.value
                              ? "border-[#d4a853] bg-[#d4a853]/15 text-[#faf5ea]"
                              : "border-white/15 bg-[#122419] text-[#a7b8ad] hover:text-[#faf5ea]"
                          )}
                        >
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div className="text-[10px] opacity-80">{opt.hint}</div>
                        </button>
                      ))}
                    </div>
                    {paymentInfo && pembayaran === "dana_ovo_gopay" && paymentInfo.dana_ovo_gopay.nomor && (
                      <p className="mt-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] text-[#dbe5de]">
                        DANA/OVO/GoPay: <strong>{paymentInfo.dana_ovo_gopay.nomor}</strong>
                      </p>
                    )}
                    {paymentInfo && pembayaran === "shopeepay" && paymentInfo.shopeepay.nomor && (
                      <p className="mt-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] text-[#dbe5de]">
                        ShopeePay: <strong>{paymentInfo.shopeepay.nomor}</strong>
                      </p>
                    )}
                    {paymentInfo && pembayaran === "qris" && paymentInfo.qris.qris_url && (
                      <img
                        src={paymentInfo.qris.qris_url}
                        alt="QRIS Teras Ufaira"
                        className="mt-2 w-40 rounded-xl border border-white/15 bg-white p-1"
                      />
                    )}
                  </div>

                  {/* Catatan */}
                  <div>
                    <label
                      htmlFor="catatan-pesanan"
                      className="block text-xs font-bold uppercase tracking-wider text-[#a7b8ad]"
                    >
                      Catatan (Opsional)
                    </label>
                    <input
                      id="catatan-pesanan"
                      type="text"
                      maxLength={120}
                      value={catatan}
                      onChange={(e) => setCatatan(e.target.value)}
                      placeholder="Misal: Indomie goreng pedas, es dikurangi"
                      className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#122419] px-3.5 py-2.5 text-sm text-[#faf5ea] placeholder:text-[#a7b8ad]/60 focus:border-[#d4a853] focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p className="rounded-xl border border-[#dc4c3f]/40 bg-[#dc4c3f]/15 px-3 py-2 text-xs text-[#ffb4ac]">
                      {error}
                    </p>
                  )}
                </form>
              )}
            </>
          )}
        </div>

        {/* Sticky Footer Submit */}
        {!lastOrder && cart.length > 0 && (
          <div className="border-t border-white/10 bg-[#0b1710] p-4">
            <button
              type="submit"
              form="tu-checkout-form"
              disabled={submitting || !tokoBuka}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#d4a853] px-5 py-3.5 text-sm font-extrabold text-[#0b1710] shadow-lg transition hover:bg-[#e1ba68] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Mengirim ke Dapur..."
                : `Kirim Pesanan • ${formatRupiah(total)}`}
            </button>
            <p className="mt-2 text-center text-[10px] text-[#a7b8ad]">
              Pesanan langsung masuk dapur tanpa menunggu konfirmasi admin.
            </p>
          </div>
        )}
      </aside>
    </div>
  )
}
