import { useMemo, useState } from "react"
import { Minus, Plus, Search, Sparkles, UtensilsCrossed, Coffee, Flame, Package, X } from "lucide-react"
import {
  formatRupiah,
  type CartItem,
  type Produk,
} from "@/data/menu"
import { getDishArt } from "@/data/dish-art"
import { cn } from "@/lib/utils"

type FilterTab =
  | "Semua"
  | "Makanan Berat"
  | "Gorengan & Camilan"
  | "Minuman Dingin"
  | "Minuman Panas"

const FILTER_TABS: FilterTab[] = [
  "Semua",
  "Makanan Berat",
  "Gorengan & Camilan",
  "Minuman Dingin",
  "Minuman Panas",
]

interface MenuSectionProps {
  produk: Produk[]
  cart: CartItem[]
  biayaPacking: number
  tokoBuka: boolean
  onAdd: (produk: Produk, varian?: string) => void
  onUpdateQty: (produkId: string, varian: string, delta: number) => void
}

export function MenuSection({
  produk,
  cart,
  biayaPacking,
  tokoBuka,
  onAdd,
  onUpdateQty,
}: MenuSectionProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>("Semua")
  const [query, setQuery] = useState("")
  const [variantTarget, setVariantTarget] = useState<Produk | null>(null)

  const qtyByProdukId = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of cart) {
      map.set(item.produk.id, (map.get(item.produk.id) || 0) + item.jumlah)
    }
    return map
  }, [cart])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return produk.filter((p) => {
      if (activeTab === "Makanan Berat" && p.kategori !== "Makanan Berat") return false
      if (activeTab === "Gorengan & Camilan" && p.kategori !== "Gorengan & Camilan") return false
      if (activeTab === "Minuman Dingin" && !(p.kategori === "Minuman" && p.kelompok === "Dingin")) return false
      if (activeTab === "Minuman Panas" && !(p.kategori === "Minuman" && p.kelompok === "Panas")) return false
      if (q) {
        const hay = `${p.nama} ${p.deskripsi} ${p.kategori} ${p.kelompok}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [produk, activeTab, query])

  const handleAddClick = (p: Produk) => {
    const qty = qtyByProdukId.get(p.id) || 0
    const isHabis = p.status === "habis" || (typeof p.stok === "number" && p.stok <= 0)
    if (!tokoBuka || isHabis) return
    if (typeof p.stok === "number" && qty >= p.stok) return
    if (p.varian.length > 0) {
      setVariantTarget(p)
      return
    }
    onAdd(p, "")
  }

  return (
    <section
      id="menu"
      aria-label="Daftar Menu Teras Ufaira"
      className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
    >
      {/* Section Heading */}
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d4a853]">
            33 Menu Pilihan
          </p>
          <h2 className="mt-1.5 text-3xl font-extrabold uppercase tracking-tight text-[#faf5ea] sm:text-4xl">
            Menu <span className="text-[#d4a853]">Teras Ufaira</span>
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#a7b8ad]">
            Pesan langsung tanpa login. Makanan masuk ke <strong className="text-[#faf5ea]">piring</strong>, minuman masuk ke <strong className="text-[#faf5ea]">gelas</strong>.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a7b8ad]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nasi goreng, kopi, pao..."
            aria-label="Cari menu"
            className="w-full rounded-2xl border border-white/15 bg-[#122419] py-2.5 pl-10 pr-4 text-sm text-[#faf5ea] placeholder:text-[#a7b8ad]/70 focus:border-[#d4a853] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mt-7 flex flex-wrap gap-2 pb-1">
        {FILTER_TABS.map((tab) => {
          const active = activeTab === tab
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm",
                active
                  ? "border-[#d4a853] bg-[#d4a853] text-[#0b1710] shadow-[0_8px_20px_-10px_rgba(212,168,83,0.65)]"
                  : "border-white/15 bg-[#122419] text-[#dbe5de] hover:border-[#d4a853]/50 hover:text-[#faf5ea]"
              )}
            >
              {tab}
            </button>
          )
        })}
      </div>

      {/* Transparent Packing Fee Info */}
      {(activeTab === "Semua" || activeTab === "Makanan Berat") && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#d4a853]/30 bg-[#d4a853]/10 px-4 py-3 text-xs text-[#f0d592] sm:text-sm">
          <Package className="mt-0.5 h-4 w-4 shrink-0 text-[#d4a853]" />
          <p>
            <strong>Info Packing:</strong> Bungkus makanan berat kena biaya packing{" "}
            <strong>{formatRupiah(biayaPacking)}</strong> per pesanan (cup/kotak).
            Camilan &amp; minuman saja <strong>tanpa biaya packing</strong>.
          </p>
        </div>
      )}

      {/* Menu Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-white/10 bg-[#122419] p-10 text-center">
          <p className="text-sm text-[#a7b8ad]">
            Menu tidak ditemukan untuk pencarian &ldquo;{query}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((p) => {
            const qty = qtyByProdukId.get(p.id) || 0
            const hasStok = typeof p.stok === "number"
            const isHabis = p.status === "habis" || (hasStok && p.stok! <= 0)
            const stokPenuh = hasStok && qty >= p.stok!
            const isBerat = p.kategori === "Makanan Berat"

            return (
              <article
                key={p.id}
                className={cn(
                  "group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#122419] p-3 transition hover:border-[#d4a853]/40 sm:rounded-3xl sm:p-4",
                  isHabis && "opacity-60"
                )}
              >
                {/* Badges */}
                <div className="flex flex-wrap items-center gap-1.5 min-h-[22px]">
                  {p.spesial && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#d4a853]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#f0d592]">
                      <Sparkles className="h-2.5 w-2.5" /> Spesial
                    </span>
                  )}
                  {isHabis && (
                    <span className="rounded-full bg-[#dc4c3f]/25 px-2 py-0.5 text-[10px] font-bold uppercase text-[#ffb4ac]">
                      Habis
                    </span>
                  )}
                  {!isHabis && hasStok && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold",
                        p.stok! <= 5
                          ? "bg-[#d4a853]/25 text-[#f0d592]"
                          : "bg-[#1e6b45]/40 text-[#b9ebd0]"
                      )}
                    >
                      {p.stok! <= 5 ? `Sisa ${p.stok}` : `Stok ${p.stok}`}
                    </span>
                  )}
                  {!isHabis && p.varian.length > 0 && (
                    <span className="rounded-full bg-[#c45e34]/25 px-2 py-0.5 text-[10px] font-semibold text-[#ffd1be]">
                      Pilih Varian
                    </span>
                  )}
                  {!isHabis && p.kelompok === "Dingin" && (
                    <span className="rounded-full bg-[#1e6b45]/40 px-2 py-0.5 text-[10px] font-medium text-[#b9ebd0]">
                      Dingin
                    </span>
                  )}
                  {!isHabis && p.kelompok === "Panas" && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#c45e34]/25 px-2 py-0.5 text-[10px] font-medium text-[#ffd1be]">
                      <Flame className="h-2.5 w-2.5" /> Panas
                    </span>
                  )}
                </div>

                {/* Dish Image */}
                <div className="relative mx-auto my-3 flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
                  <img
                    src={getDishArt(p.id, p.jenis_visual, p.foto_url)}
                    alt={p.nama}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.35)] transition duration-300 group-hover:scale-105"
                  />
                </div>

                {/* Info */}
                <div className="flex flex-1 flex-col">
                  <h3 className="text-sm font-bold leading-snug text-[#faf5ea] sm:text-base">
                    {p.nama}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#a7b8ad] sm:text-xs">
                    {p.deskripsi}
                  </p>
                  {isBerat && (
                    <p className="mt-1.5 text-[10px] font-medium text-[#d4a853]/90">
                      Bungkus +{formatRupiah(biayaPacking)}
                    </p>
                  )}

                  {/* Price & Stepper */}
                  <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                    <div>
                      <span className="text-sm font-extrabold text-[#d4a853] sm:text-base">
                        {formatRupiah(p.harga)}
                      </span>
                      {p.satuan && (
                        <span className="text-[10px] text-[#a7b8ad]">/{p.satuan}</span>
                      )}
                    </div>

                    {isHabis ? (
                      <button
                        type="button"
                        disabled
                        className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-[#a7b8ad]"
                      >
                        Habis
                      </button>
                    ) : p.varian.length > 0 ? (
                      <button
                        type="button"
                        disabled={!tokoBuka || stokPenuh}
                        onClick={() => handleAddClick(p)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#1e6b45] px-2.5 py-1.5 text-[11px] font-bold text-[#faf5ea] transition hover:bg-[#278254] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {qty > 0 ? `Varian (${qty})` : "Pilih"}
                      </button>
                    ) : qty > 0 ? (
                      <div className="inline-flex items-center gap-1 rounded-xl border border-[#d4a853]/40 bg-[#0b1710] p-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(p.id, "", -1)}
                          aria-label={`Kurangi ${p.nama}`}
                          className="grid h-6 w-6 cursor-pointer place-items-center rounded-lg text-[#faf5ea] transition hover:bg-white/10"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[18px] text-center text-xs font-bold text-[#faf5ea]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          disabled={!tokoBuka || stokPenuh}
                          onClick={() => onUpdateQty(p.id, "", 1)}
                          aria-label={`Tambah ${p.nama}`}
                          className="grid h-6 w-6 cursor-pointer place-items-center rounded-lg bg-[#d4a853] text-[#0b1710] transition hover:bg-[#e1ba68] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!tokoBuka}
                        onClick={() => handleAddClick(p)}
                        aria-label={`Tambah ${p.nama}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-[#1e6b45] text-[#faf5ea] transition hover:bg-[#d4a853] hover:text-[#0b1710] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Legend */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs text-[#a7b8ad]">
        <span className="inline-flex items-center gap-1.5">
          <UtensilsCrossed className="h-3.5 w-3.5 text-[#d4a853]" /> Makanan &amp; Camilan → Piring
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Coffee className="h-3.5 w-3.5 text-[#1e6b45]" /> Minuman → Gelas
        </span>
      </div>

      {/* Variant Picker Modal (Mini Pao) */}
      {variantTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="variant-modal-title"
          onClick={() => setVariantTarget(null)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl border border-white/15 bg-[#0f2017] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setVariantTarget(null)}
              aria-label="Tutup pilihan varian"
              className="absolute right-4 top-4 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/10 text-[#faf5ea] hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
            <h3
              id="variant-modal-title"
              className="text-lg font-bold text-[#faf5ea]"
            >
              Pilih Varian {variantTarget.nama}
            </h3>
            <p className="mt-1 text-xs text-[#a7b8ad]">
              {formatRupiah(variantTarget.harga)}{variantTarget.satuan ? `/${variantTarget.satuan}` : ""} • {variantTarget.wajib_varian ? "Wajib pilih satu" : "Pilih varian rasa"} sebelum masuk {variantTarget.jenis_visual === "gelas" ? "gelas" : "piring"}.
            </p>
            <div className="mt-4 flex flex-col gap-2.5">
              {variantTarget.varian.map((v) => {
                const current = cart.find(
                  (c) => c.produk.id === variantTarget.id && c.varian === v
                )?.jumlah || 0
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      onAdd(variantTarget, v)
                      setVariantTarget(null)
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/15 bg-[#122419] px-4 py-3 text-sm font-semibold text-[#faf5ea] transition hover:border-[#d4a853] hover:bg-[#1a3324]"
                  >
                    <span>{v}</span>
                    <span className="inline-flex items-center gap-2 text-xs text-[#d4a853]">
                      {current > 0 ? `${current} di piring` : "Tambah +1"}
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
