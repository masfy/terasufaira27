import type {
  CartItem,
  KategoriMenu,
  MenuResponse,
  OrderResult,
  OrderType,
  PaymentInfoMap,
  PaymentMethod,
  Produk,
} from "@/data/menu"

const GAS_API_URL = (import.meta.env.VITE_GAS_API_URL as string | undefined)?.trim() || ""
const SESSION_KEY = "tu_staff_session_v1"

export type StaffRole = "admin" | "dapur"

export interface StaffSession {
  token: string
  peran: StaffRole
  nama_pengguna: string
  exp: number
}

export interface KitchenOrderItem {
  produk_id: string
  nama: string
  varian: string
  harga_satuan: number
  jumlah: number
  subtotal_baris: number
}

export interface KitchenOrder {
  pesanan_id: string
  nomor_antrean: number
  tanggal?: string
  nama_pembeli: string
  jenis: OrderType
  pembayaran: PaymentMethod
  catatan: string
  subtotal: number
  biaya_packing: number
  total: number
  status: "diterima" | "diproses" | "selesai" | "dibatalkan"
  dibuat_pada: string
  diproses_pada?: string
  selesai_pada?: string
  dibatalkan_pada?: string
  dibatalkan_oleh?: string
  item: KitchenOrderItem[]
}

export interface AdminProduk extends Produk {
  aktif: boolean
  drive_file_id?: string
  diubah_pada?: string
  diubah_oleh?: string
}

export interface AdminLaporan {
  tanggal_dari: string
  tanggal_sampai: string
  total_penjualan: number
  total_biaya_packing: number
  jumlah_pesanan: number
  jumlah_dibatalkan: number
  per_pembayaran: Record<string, number>
  per_kategori: Record<string, number>
  menu_terlaris: Array<{ nama: string; jumlah: number; omzet: number }>
}

export interface AdminPengaturan {
  toko_buka: string | boolean
  jam_operasional: string
  biaya_packing: number | string
  info_pembayaran_ewallet: string
  info_pembayaran_shopeepay: string
  qris_url: string
  pengumuman: string
  push_ke_admin: string | boolean
}

export interface LogEntry {
  waktu: string
  level: string
  aktor: string
  aksi: string
  detail: string
  pesanan_id: string
}

export interface TrackOrderResponse {
  pesanan_id: string
  nomor_antrean: number
  nama_pembeli: string
  jenis: OrderType
  pembayaran: PaymentMethod
  catatan: string
  subtotal: number
  biaya_packing: number
  total: number
  status: "diterima" | "diproses" | "selesai" | "dibatalkan"
  dibuat_pada: string
  diproses_pada?: string
  selesai_pada?: string
}

interface GasEnvelope<T> {
  ok: boolean
  data?: T
  error?: { kode: string; pesan: string }
}

// ----------------------------------------------------------------------------
// SESSION HELPERS (sessionStorage per PRD 9.3)
// ----------------------------------------------------------------------------
export function getSession(): StaffSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StaffSession
    if (!parsed.token || !parsed.peran) return null
    if (parsed.exp && Date.now() > parsed.exp) {
      sessionStorage.removeItem(SESSION_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function saveSession(session: StaffSession): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY)
}

function isBoolTrue(val: unknown): boolean {
  if (typeof val === "boolean") return val
  return String(val).toUpperCase() === "TRUE"
}

// ----------------------------------------------------------------------------
// CORE GAS FETCHER
// ----------------------------------------------------------------------------
async function callGas<T>(
  aksi: string,
  data: Record<string, unknown> = {},
  token?: string
): Promise<T> {
  if (!GAS_API_URL) {
    throw new Error("VITE_GAS_API_URL belum diisi di file .env.local.")
  }
  const body: Record<string, unknown> = { aksi, data }
  if (token) body.token = token

  const res = await fetch(GAS_API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    throw new Error(`Server mengembalikan HTTP ${res.status}.`)
  }
  const json = (await res.json()) as GasEnvelope<T>
  if (!json.ok || json.data === undefined) {
    const err = new Error(json.error?.pesan || "Gagal menghubungi server Teras Ufaira.")
    ;(err as Error & { kode?: string }).kode = json.error?.kode
    throw err
  }
  return json.data
}

// ----------------------------------------------------------------------------
// PUBLIC APIs
// ----------------------------------------------------------------------------
export async function fetchMenu(): Promise<MenuResponse> {
  const res = await callGas<MenuResponse>("ambil_menu")
  return {
    ...res,
    produk: (res.produk || []).map((p) => {
      const varianRaw = (p as unknown as { varian?: unknown }).varian
      const varianArr = Array.isArray(varianRaw)
        ? varianRaw.map((v) => String(v).trim()).filter(Boolean)
        : String(varianRaw || "")
            .split(/[,;]/)
            .map((v) => v.trim())
            .filter(Boolean)
      return {
        ...p,
        varian: varianArr,
        stok: typeof p.stok === "number" ? p.stok : null,
      }
    }),
  }
}

export async function fetchPaymentInfo(): Promise<PaymentInfoMap> {
  return callGas<PaymentInfoMap>("info_pembayaran")
}

export async function submitOrder(payload: {
  nama_pembeli: string
  jenis: OrderType
  pembayaran: PaymentMethod
  catatan?: string
  items: CartItem[]
  biaya_packing: number
}): Promise<OrderResult> {
  return callGas<OrderResult>("buat_pesanan", {
    nama_pembeli: payload.nama_pembeli,
    jenis: payload.jenis,
    pembayaran: payload.pembayaran,
    catatan: payload.catatan || "",
    item: payload.items.map((it) => ({
      produk_id: it.produk.id,
      varian: it.varian,
      jumlah: it.jumlah,
    })),
  })
}

export async function lacakPesanan(
  pesananId: string,
  tokenLacak: string
): Promise<TrackOrderResponse> {
  return callGas<TrackOrderResponse>("lacak_pesanan", {
    pesanan_id: pesananId,
    token_lacak: tokenLacak,
  })
}

// ----------------------------------------------------------------------------
// AUTH APIs
// ----------------------------------------------------------------------------
export async function loginStaff(namaPengguna: string, kataSandi: string): Promise<StaffSession> {
  const res = await callGas<{
    token: string
    peran: StaffRole
    nama_pengguna: string
    kedaluwarsa?: string
    exp?: number
  }>("login", {
    nama_pengguna: namaPengguna.trim(),
    kata_sandi: kataSandi,
  })
  const exp = res.exp
    ? res.exp * (res.exp < 1e12 ? 1000 : 1)
    : res.kedaluwarsa
      ? new Date(res.kedaluwarsa).getTime()
      : Date.now() + 12 * 60 * 60 * 1000
  const sess: StaffSession = {
    token: res.token,
    peran: res.peran,
    nama_pengguna: res.nama_pengguna,
    exp,
  }
  saveSession(sess)
  return sess
}

export async function logoutStaff(token: string): Promise<void> {
  if (token) {
    try {
      await callGas("logout", {}, token)
    } catch {
      // tetap hapus sesi lokal
    }
  }
  clearSession()
}

export async function gantiKataSandi(
  token: string,
  kataSandiLama: string,
  kataSandiBaru: string
): Promise<void> {
  await callGas(
    "ganti_kata_sandi",
    { kata_sandi_lama: kataSandiLama, kata_sandi_baru: kataSandiBaru },
    token
  )
}

// ----------------------------------------------------------------------------
// PERANGKAT STAF (FCM)
// ----------------------------------------------------------------------------
export async function daftarPerangkat(
  token: string,
  tokenFcm: string,
  namaPerangkat?: string
): Promise<void> {
  await callGas(
    "daftar_perangkat",
    {
      token_fcm: tokenFcm,
      nama_perangkat: namaPerangkat || "HP Dapur",
    },
    token
  )
}

export async function hapusPerangkat(token: string, tokenFcm: string): Promise<void> {
  if (!token || !tokenFcm) return
  try {
    await callGas("hapus_perangkat", { token_fcm: tokenFcm }, token)
  } catch {
    // abaikan error saat logout
  }
}

// ----------------------------------------------------------------------------
// DAPUR (KOKI) APIs
// ----------------------------------------------------------------------------
export async function fetchAntreanDapur(token: string): Promise<{
  tanggal: string
  diperbarui_pada: string
  jumlah_aktif: number
  pesanan: KitchenOrder[]
}> {
  return callGas("antrean_dapur", {}, token)
}

export async function ubahStatusPesanan(
  token: string,
  pesananId: string,
  statusBaru: "diproses" | "selesai"
): Promise<void> {
  await callGas("ubah_status_pesanan", { pesanan_id: pesananId, status_baru: statusBaru }, token)
}

// ----------------------------------------------------------------------------
// ADMIN APIs
// ----------------------------------------------------------------------------
export async function adminDaftarProduk(token: string): Promise<{ produk: AdminProduk[] }> {
  const res = await callGas<{ produk: Array<Record<string, unknown>> }>("admin_daftar_produk", {}, token)
  const produk: AdminProduk[] = (res.produk || []).map((p) => {
    const varianRaw = p.varian
    const varianArr = Array.isArray(varianRaw)
      ? varianRaw.map(String)
      : String(varianRaw || "")
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean)
    return {
      id: String(p.id),
      nama: String(p.nama),
      kategori: String(p.kategori) as KategoriMenu,
      kelompok: String(p.kelompok || "") as "" | "Dingin" | "Panas",
      harga: Number(p.harga || 0),
      satuan: String(p.satuan || ""),
      varian: varianArr,
      wajib_varian: isBoolTrue(p.wajib_varian),
      jenis_visual: String(p.jenis_visual || "piring") === "gelas" ? "gelas" : "piring",
      spesial: isBoolTrue(p.spesial),
      status: String(p.status || "ready") === "habis" ? "habis" : "ready",
      stok: typeof p.stok === "number" ? p.stok : p.stok !== null && p.stok !== undefined && p.stok !== "" && Number.isFinite(Number(p.stok)) ? Number(p.stok) : null,
      aktif: isBoolTrue(p.aktif),
      foto_url: String(p.foto_url || ""),
      drive_file_id: String(p.drive_file_id || ""),
      deskripsi: String(p.deskripsi || ""),
      urutan: Number(p.urutan || 0),
      diubah_pada: String(p.diubah_pada || ""),
      diubah_oleh: String(p.diubah_oleh || ""),
    }
  })
  return { produk }
}

export async function adminSimpanProduk(
  token: string,
  produk: Partial<AdminProduk> & { nama: string; kategori: KategoriMenu; harga: number }
): Promise<void> {
  const varianStr = Array.isArray(produk.varian)
    ? produk.varian.join(",")
    : String(produk.varian || "")

  await callGas(
    "admin_simpan_produk",
    {
      ...produk,
      varian: varianStr,
      jenis_visual: produk.kategori === "Minuman" ? "gelas" : "piring",
    },
    token
  )
}

export async function adminAturStok(
  token: string,
  produkId: string,
  stok: number | null
): Promise<{ produk_id: string; stok: number | null; status: "ready" | "habis" }> {
  return callGas(
    "admin_atur_stok",
    {
      produk_id: produkId,
      stok,
    },
    token
  )
}

export async function adminUploadFoto(
  token: string,
  payload: {
    tujuan: "menu" | "qris"
    produk_id?: string
    mime_type: string
    nama_file: string
    base64: string
  }
): Promise<{ foto_url: string; drive_file_id: string }> {
  return callGas(
    "admin_upload_foto",
    {
      tujuan: payload.tujuan,
      produk_id: payload.produk_id || "",
      mime_type: payload.mime_type,
      nama_file: payload.nama_file,
      base64: payload.base64,
    },
    token
  )
}

export async function adminAturToko(token: string, tokoBuka: boolean): Promise<void> {
  await callGas("admin_atur_toko", { toko_buka: tokoBuka }, token)
}

export interface AdminRiwayatResponse {
  pesanan: KitchenOrder[]
  halaman: number
  per_halaman: number
  total_data: number
  total_halaman: number
  ringkasan_status: {
    diterima: number
    diproses: number
    selesai: number
    dibatalkan: number
  }
}

export async function adminRiwayat(
  token: string,
  tanggalDari: string,
  tanggalSampai: string,
  status?: string,
  halaman = 1,
  perHalaman = 10
): Promise<AdminRiwayatResponse> {
  const raw = await callGas<Partial<AdminRiwayatResponse> & { pesanan: KitchenOrder[] }>(
    "admin_riwayat",
    {
      tanggal_dari: tanggalDari,
      tanggal_sampai: tanggalSampai,
      halaman,
      per_halaman: perHalaman,
      ...(status && status !== "semua" ? { status } : {}),
    },
    token
  )

  const allOrders = raw.pesanan || []
  const hasServerPagination = typeof raw.total_data === "number"

  const computedSummary = { diterima: 0, diproses: 0, selesai: 0, dibatalkan: 0 }
  for (const o of allOrders) {
    if (o.status in computedSummary) {
      computedSummary[o.status]++
    }
  }

  if (hasServerPagination) {
    return {
      pesanan: allOrders,
      halaman: raw.halaman || halaman,
      per_halaman: raw.per_halaman || perHalaman,
      total_data: raw.total_data || 0,
      total_halaman: raw.total_halaman || 1,
      ringkasan_status: raw.ringkasan_status || computedSummary,
    }
  }

  // Fallback client-side pagination jika deployment Apps Script belum diperbarui
  const totalData = allOrders.length
  const totalHalaman = Math.max(1, Math.ceil(totalData / perHalaman))
  const safePage = Math.min(Math.max(1, halaman), totalHalaman)
  const start = (safePage - 1) * perHalaman
  return {
    pesanan: allOrders.slice(start, start + perHalaman),
    halaman: safePage,
    per_halaman: perHalaman,
    total_data: totalData,
    total_halaman: totalHalaman,
    ringkasan_status: computedSummary,
  }
}

export async function adminBatalkanPesanan(token: string, pesananId: string): Promise<void> {
  await callGas("admin_batalkan_pesanan", { pesanan_id: pesananId }, token)
}

export async function adminLaporan(
  token: string,
  tanggalDari: string,
  tanggalSampai: string
): Promise<AdminLaporan> {
  return callGas("admin_laporan", { tanggal_dari: tanggalDari, tanggal_sampai: tanggalSampai }, token)
}

export async function adminPengaturan(token: string): Promise<{ pengaturan: AdminPengaturan }> {
  return callGas("admin_pengaturan", {}, token)
}

export async function adminSimpanPengaturan(
  token: string,
  patch: Partial<AdminPengaturan>
): Promise<void> {
  await callGas("admin_simpan_pengaturan", patch as Record<string, unknown>, token)
}

export async function adminLog(token: string, batas = 50): Promise<{ log: LogEntry[] }> {
  return callGas("admin_log", { batas }, token)
}
