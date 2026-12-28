import { useMemo, useState } from "react"
import { Plus, X, ShoppingBag, Sparkles } from "lucide-react"
import DishOrbitCarousel from "@/components/ui/dish-orbit-carousel"
import {
  buildOrbitDishes,
  formatRupiah,
  type OrbitDishEntry,
  type Produk,
} from "@/data/menu"
import { getDishArt } from "@/data/dish-art"

interface TerasUfairaCarouselProps {
  produk: Produk[]
  onAddProduk: (produk: Produk, varian?: string) => void
  onSearch?: () => void
  onMenu?: () => void
}

export function TerasUfairaCarousel({
  produk,
  onAddProduk,
  onSearch,
  onMenu,
}: TerasUfairaCarouselProps) {
  const entries = useMemo(() => buildOrbitDishes(produk), [produk])
  const dishes = useMemo(() => entries.map((e) => e.dish), [entries])
  const [preview, setPreview] = useState<OrbitDishEntry | null>(null)
  const [variantTarget, setVariantTarget] = useState<Produk | null>(null)

  if (dishes.length === 0) return null

  const handleOrderEntry = (p: Produk) => {
    if (p.status === "habis") return
    if (p.varian.length > 0) {
      setPreview(null)
      setVariantTarget(p)
      return
    }
    onAddProduk(p, "")
    setPreview(null)
  }

  return (
    <section id="spesial" aria-label="Menu Spesial Teras Ufaira" className="relative">
      <DishOrbitCarousel
        dishes={dishes}
        height="calc(100svh - 64px)"
        loop={false}
        onPlay={(_dish, idx) => {
          const entry = entries[idx]
          if (entry) setPreview(entry)
        }}
        onOrder={(_dish, idx) => {
          const entry = entries[idx]
          if (entry) handleOrderEntry(entry.produk)
        }}
        onSearch={onSearch}
        onMenu={onMenu}
        playLabel="Lihat Detail"
        orderLabel="Pesan Sekarang"
        overviewLabel="Ringkasan"
        ingredientsLabel="Komposisi"
        likesLabel="suka"
      />

      {/* Dish Detail Preview Modal */}
      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-dish-title"
          onClick={() => setPreview(null)}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#0f2017] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreview(null)}
              aria-label="Tutup detail menu"
              className="absolute right-4 top-4 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-white/10 text-[#faf5ea] transition hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto mb-4 h-40 w-40">
              <img
                src={getDishArt(
                  preview.produk.id,
                  preview.produk.jenis_visual,
                  preview.produk.foto_url
                )}
                alt={preview.produk.nama}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]"
              />
            </div>

            <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#d4a853]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{preview.dish.eyebrow}</span>
            </div>

            <h3
              id="preview-dish-title"
              className="mt-1 text-center text-2xl font-bold tracking-tight text-[#faf5ea]"
            >
              {preview.produk.nama}
            </h3>

            <p className="mt-1 text-center text-lg font-bold text-[#d4a853]">
              {formatRupiah(preview.produk.harga)}
              {preview.produk.satuan ? (
                <span className="text-sm font-medium text-[#a7b8ad]">
                  /{preview.produk.satuan}
                </span>
              ) : null}
            </p>

            <p className="mt-3 text-center text-sm leading-relaxed text-[#dbe5de]">
              {preview.produk.deskripsi}
            </p>

            {preview.dish.ingredients && preview.dish.ingredients.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {preview.dish.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-[#faf5ea]"
                  >
                    {ing}
                  </span>
                ))}
              </div>
            )}

            {preview.produk.kategori === "Makanan Berat" && (
              <p className="mt-4 rounded-xl border border-[#d4a853]/30 bg-[#d4a853]/10 px-3 py-2 text-center text-xs text-[#f0d592]">
                Bungkus makanan berat kena biaya packing Rp1.000 per pesanan (cup/kotak).
              </p>
            )}

            <button
              type="button"
              disabled={preview.produk.status === "habis"}
              onClick={() => handleOrderEntry(preview.produk)}
              className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#d4a853] px-5 py-3 text-sm font-bold text-[#0b1710] transition hover:bg-[#e1ba68] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4" />
              {preview.produk.status === "habis"
                ? "Menu Sedang Habis"
                : preview.produk.varian.length > 0
                  ? "Pilih Varian Rasa"
                  : preview.produk.jenis_visual === "gelas"
                    ? "Tambah ke Gelas"
                    : "Tambah ke Piring"}
            </button>
          </div>
        </div>
      )}

      {/* Variant Picker Modal */}
      {variantTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Pilih Varian ${variantTarget.nama}`}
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
            <h3 className="text-lg font-bold text-[#faf5ea]">
              Pilih Varian {variantTarget.nama}
            </h3>
            <p className="mt-1 text-xs text-[#a7b8ad]">
              {formatRupiah(variantTarget.harga)}
              {variantTarget.satuan ? `/${variantTarget.satuan}` : ""} •{" "}
              {variantTarget.wajib_varian ? "Wajib pilih satu" : "Pilih varian rasa"} sebelum masuk{" "}
              {variantTarget.jenis_visual === "gelas" ? "gelas" : "piring"}.
            </p>
            <div className="mt-4 flex flex-col gap-2.5">
              {variantTarget.varian.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    onAddProduk(variantTarget, v)
                    setVariantTarget(null)
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/15 bg-[#122419] px-4 py-3 text-sm font-semibold text-[#faf5ea] transition hover:border-[#d4a853] hover:bg-[#1a3324]"
                >
                  <span>{v}</span>
                  <Plus className="h-4 w-4 text-[#d4a853]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
