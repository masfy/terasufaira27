import type { Dish } from "@/components/ui/dish-orbit-carousel"
import { getDishArt } from "./dish-art"

export type KategoriMenu = "Makanan Berat" | "Gorengan & Camilan" | "Minuman"
export type JenisVisual = "piring" | "gelas"
export type OrderType = "makan_di_tempat" | "bungkus"
export type PaymentMethod = "tunai" | "qris" | "dana_ovo_gopay" | "shopeepay"

export interface Produk {
  id: string
  nama: string
  kategori: KategoriMenu
  kelompok: "" | "Dingin" | "Panas"
  harga: number
  satuan: string
  varian: string[]
  wajib_varian: boolean
  jenis_visual: JenisVisual
  spesial: boolean
  status: "ready" | "habis"
  stok?: number | null
  foto_url: string
  deskripsi: string
  urutan: number
}

export interface CartItem {
  key: string
  produk: Produk
  varian: string
  jumlah: number
}

export interface PaymentInfoMap {
  tunai: { label: string; info: string }
  qris: { label: string; qris_url: string }
  dana_ovo_gopay: { label: string; nomor: string }
  shopeepay: { label: string; nomor: string }
}

export interface MenuResponse {
  toko_buka: boolean
  jam_operasional: string
  biaya_packing: number
  pengumuman: string
  produk: Produk[]
}

export interface OrderResult {
  pesanan_id: string
  nomor_antrean: number
  token_lacak: string
  nama_pembeli: string
  jenis: OrderType
  pembayaran: PaymentMethod
  subtotal: number
  biaya_packing: number
  total: number
  status: "diterima" | "diproses" | "selesai" | "dibatalkan"
  dibuat_pada: string
  item: Array<{
    produk_id: string
    nama?: string
    nama_produk?: string
    varian: string
    harga_satuan: number
    jumlah: number
    subtotal_baris: number
  }>
  info_pembayaran?: {
    label?: string
    nomor?: string
    qris_url?: string
    info?: string
  }
}

export const PACKING_FEE_DEFAULT = 1000

export function formatRupiah(amount: number): string {
  return "Rp" + Math.round(amount).toLocaleString("id-ID")
}

export function calculatePackingFee(
  items: CartItem[],
  jenis: OrderType,
  packingFee = PACKING_FEE_DEFAULT
): number {
  if (jenis !== "bungkus") return 0
  const hasMakananBerat = items.some(
    (item) => item.produk.kategori === "Makanan Berat" && item.jumlah > 0
  )
  return hasMakananBerat ? packingFee : 0
}

const ACCENT_PALETTE = [
  "#d4a853",
  "#c45e34",
  "#2d8a5a",
  "#e08e3c",
  "#3d9a8b",
  "#8f6b4a",
]

function splitDishTitle(nama: string): { title: string; subtitle: string } {
  const words = nama.trim().split(/\s+/).filter(Boolean)
  if (words.length <= 1) {
    return { title: "Menu", subtitle: words[0] || nama }
  }
  const mid = Math.ceil(words.length / 2)
  return {
    title: words.slice(0, mid).join(" "),
    subtitle: words.slice(mid).join(" "),
  }
}

export interface OrbitDishEntry {
  dish: Dish
  produk: Produk
}

/**
 * Membangun daftar dish untuk DishOrbitCarousel secara dinamis dari data live
 * Google Spreadsheet (prioritas menu `spesial = TRUE`).
 */
export function buildOrbitDishes(produkList: Produk[]): OrbitDishEntry[] {
  if (produkList.length === 0) return []

  const specials = produkList
    .filter((p) => p.spesial && p.status === "ready")
    .sort((a, b) => a.urutan - b.urutan)

  const featured: Produk[] = [...specials]
  if (featured.length < 4) {
    for (const p of produkList) {
      if (featured.length >= 6) break
      if (p.status !== "ready") continue
      if (featured.some((f) => f.id === p.id)) continue
      featured.push(p)
    }
  }

  return featured.map((p, idx) => {
    const { title, subtitle } = splitDishTitle(p.nama)
    const kitchenLabel =
      p.kategori === "Makanan Berat"
        ? "Dapur Teras Ufaira • Bungkus +Rp1.000"
        : p.kategori === "Minuman"
          ? `Bar Minuman${p.kelompok ? ` • ${p.kelompok}` : ""}`
          : "Camilan Kekinian • Tanpa Biaya Packing"

    return {
      produk: p,
      dish: {
        title,
        subtitle,
        image: getDishArt(p.id, p.jenis_visual, p.foto_url),
        alt: p.nama,
        eyebrow: p.spesial
          ? `#${idx + 1} Menu Spesial Teras Ufaira`
          : `#${idx + 1} ${p.kategori}`,
        label: p.nama,
        rating: p.spesial ? 4.9 : 4.8,
        chef: formatRupiah(p.harga) + (p.satuan ? `/${p.satuan}` : ""),
        kitchen: kitchenLabel,
        description: p.deskripsi || p.nama,
        likes: p.spesial ? 100 : 50,
        ingredients: p.varian.length > 0 ? p.varian : [p.kategori, p.jenis_visual === "gelas" ? "Gelas" : "Piring"],
        accent: ACCENT_PALETTE[idx % ACCENT_PALETTE.length],
      },
    }
  })
}
