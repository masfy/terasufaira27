import { useEffect, useMemo, useRef, useState } from "react"
import { Plus, Search, Sparkles, X } from "lucide-react"
import { formatRupiah, type Produk } from "@/data/menu"
import { getDishArt } from "@/data/dish-art"

interface SearchModalProps {
  open: boolean
  onClose: () => void
  produk: Produk[]
  tokoBuka: boolean
  onAdd: (produk: Produk, varian?: string) => void
}

const QUICK_CATS = ["Semua", "Makanan Berat", "Gorengan & Camilan", "Minuman"]

export function SearchModal({
  open,
  onClose,
  produk,
  tokoBuka,
  onAdd,
}: SearchModalProps) {
  const [query, setQuery] = useState("")
  const [cat, setCat] = useState("Semua")
  const [variantTarget, setVariantTarget] = useState<Produk | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60)
    } else {
      setQuery("")
      setCat("Semua")
      setVariantTarget(null)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return produk.filter((p) => {
      if (cat !== "Semua" && p.kategori !== cat) return false
      if (!q) return true
      const hay = `${p.nama} ${p.kategori} ${p.kelompok} ${p.deskripsi} ${p.varian.join(" ")}`.toLowerCase()
      return hay.includes(q)
    })
  }, [produk, query, cat])

  if (!open) return null

  const handleSelectAdd = (p: Produk) => {
    const isHabis = p.status === "habis" || (typeof p.stok === "number" && p.stok <= 0)
    if (!tokoBuka || isHabis) return
    if (p.wajib_varian && p.varian.length > 0) {
      setVariantTarget(p)
      return
    }
    onAdd(p, "")
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-12 backdrop-blur-sm sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Cari Menu Teras Ufaira"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82svh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0f2017] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Bar */}
        <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-[#d4a853]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nasi goreng, roti mariam, mini pao, kopi..."
            className="flex-1 bg-transparent text-sm text-[#faf5ea] placeholder:text-[#a7b8ad]/70 focus:outline-none sm:text-base"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian"
            className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full bg-white/10 text-[#faf5ea] hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Quick Filters */}
        <div className="shrink-0 border-b border-white/10 bg-[#0c1a12] px-4 py-3">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#a7b8ad]">
            Pilih Jenis Menu
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_CATS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  cat === c
                    ? "border-[#d4a853] bg-[#d4a853] text-[#0b1710] shadow-sm"
                    : "border-white/20 bg-[#152a1e] text-[#faf5ea] hover:border-[#d4a853]/60"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Variant Picker Inside Search */}
        {variantTarget ? (
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <p className="text-sm font-bold text-[#faf5ea]">
              Pilih Varian {variantTarget.nama}
            </p>
            <p className="mt-1 text-xs text-[#a7b8ad]">
              {formatRupiah(variantTarget.harga)}/{variantTarget.satuan || "pcs"} • Wajib pilih satu.
            </p>
            <div className="mt-4 space-y-2">
              {variantTarget.varian.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    onAdd(variantTarget, v)
                    setVariantTarget(null)
                  }}
                  className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-white/15 bg-[#122419] px-4 py-3 text-sm font-semibold text-[#faf5ea] hover:border-[#d4a853]"
                >
                  <span>{v}</span>
                  <Plus className="h-4 w-4 text-[#d4a853]" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setVariantTarget(null)}
              className="mt-4 w-full cursor-pointer rounded-xl bg-white/10 py-2 text-xs font-semibold text-[#dbe5de]"
            >
              Kembali ke hasil pencarian
            </button>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
            <p className="mb-2 px-1 text-[11px] font-semibold text-[#a7b8ad]">
              {results.length} menu ditemukan
            </p>
            {results.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-[#a7b8ad]">
                Tidak ada menu yang cocok dengan &ldquo;{query}&rdquo;.
              </div>
            ) : (
              <ul className="space-y-2">
                {results.map((p) => {
                  const hasStok = typeof p.stok === "number"
                  const isHabis = p.status === "habis" || (hasStok && p.stok! <= 0)
                  return (
                    <li
                      key={p.id}
                      className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#122419] p-2.5 transition hover:border-[#d4a853]/40"
                    >
                      <img
                        src={getDishArt(p.id, p.jenis_visual, p.foto_url)}
                        alt={p.nama}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 shrink-0 rounded-xl bg-[#0b1710] object-contain p-1"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-[#faf5ea]">
                            {p.nama}
                          </span>
                          {p.spesial && <Sparkles className="h-3 w-3 shrink-0 text-[#d4a853]" />}
                        </div>
                        <p className="truncate text-[11px] text-[#a7b8ad]">
                          {p.kategori}
                          {p.kelompok ? ` • ${p.kelompok}` : ""}
                          {!isHabis && hasStok ? (
                            <span
                              className={`ml-1.5 font-bold ${
                                p.stok! <= 5 ? "text-[#f0d592]" : "text-[#9cf5c2]"
                              }`}
                            >
                              • {p.stok! <= 5 ? `Sisa ${p.stok}` : `Stok ${p.stok}`}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs font-extrabold text-[#d4a853]">
                          {formatRupiah(p.harga)}
                          {p.satuan ? `/${p.satuan}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!tokoBuka || isHabis}
                        onClick={() => handleSelectAdd(p)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#1e6b45] px-3 py-2 text-xs font-bold text-[#faf5ea] transition hover:bg-[#d4a853] hover:text-[#0b1710] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {isHabis ? "Habis" : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            {p.wajib_varian ? "Varian" : "Tambah"}
                          </>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
