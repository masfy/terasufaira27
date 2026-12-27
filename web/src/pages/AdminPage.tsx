import { useCallback, useEffect, useMemo, useState } from "react"
import {
  ArrowLeft,
  Ban,
  BarChart3,
  CheckCircle2,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  History,
  ImagePlus,
  KeyRound,
  LogOut,
  Plus,
  Power,
  RefreshCw,
  ScrollText,
  Search,
  Settings,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react"
import {
  adminAturStok,
  adminAturToko,
  adminBatalkanPesanan,
  adminDaftarProduk,
  adminLaporan,
  adminLog,
  adminPengaturan,
  adminRiwayat,
  adminSimpanPengaturan,
  adminSimpanProduk,
  adminUploadFoto,
  fetchAntreanDapur,
  gantiKataSandi,
  getSession,
  logoutStaff,
  type AdminLaporan,
  type AdminPengaturan,
  type AdminProduk,
  type KitchenOrder,
  type LogEntry,
  type StaffSession,
} from "@/lib/api"
import { formatRupiah, type KategoriMenu } from "@/data/menu"
import { getDishArt } from "@/data/dish-art"
import { compressImageToBase64 } from "@/lib/image-compress"
import { StaffLogin } from "@/components/StaffLogin"

type AdminTab = "dashboard" | "menu" | "riwayat" | "pengaturan"

const PER_PAGE = 10

function todayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function isTrue(val: unknown): boolean {
  if (typeof val === "boolean") return val
  return String(val).toUpperCase() === "TRUE"
}

const EMPTY_FORM: Partial<AdminProduk> = {
  id: "",
  nama: "",
  kategori: "Makanan Berat",
  kelompok: "",
  harga: 5000,
  satuan: "",
  varian: [],
  wajib_varian: false,
  spesial: false,
  status: "ready",
  stok: null,
  aktif: true,
  foto_url: "",
  drive_file_id: "",
  deskripsi: "",
  urutan: 99,
}

interface AdminPageProps {
  onNavigate: (path: string) => void
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  const [session, setSession] = useState<StaffSession | null>(() => {
    const s = getSession()
    return s && s.peran === "admin" ? s : null
  })
  const [tab, setTab] = useState<AdminTab>("dashboard")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null)

  const [tokoBuka, setTokoBuka] = useState(true)
  const [tglDari, setTglDari] = useState(todayStr)
  const [tglSampai, setTglSampai] = useState(todayStr)
  const [laporan, setLaporan] = useState<AdminLaporan | null>(null)
  const [antreanAktif, setAntreanAktif] = useState<KitchenOrder[]>([])

  const [produkList, setProdukList] = useState<AdminProduk[]>([])
  const [menuQuery, setMenuQuery] = useState("")
  const [menuCatFilter, setMenuCatFilter] = useState<
    "Semua" | "Makanan Berat" | "Gorengan & Camilan" | "Minuman" | "Perlu Restok"
  >("Semua")
  const [stokSavingId, setStokSavingId] = useState<string | null>(null)
  const [stokDrafts, setStokDrafts] = useState<Record<string, string>>({})
  const [editingProduk, setEditingProduk] = useState<Partial<AdminProduk> | null>(null)
  const [varianText, setVarianText] = useState("")
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  // Riwayat dengan paginasi 10 transaksi/halaman
  const [riwayat, setRiwayat] = useState<KitchenOrder[]>([])
  const [statusFilter, setStatusFilter] = useState("semua")
  const [page, setPage] = useState(1)
  const [totalData, setTotalData] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [ringkasanStatus, setRingkasanStatus] = useState({
    diterima: 0,
    diproses: 0,
    selesai: 0,
    dibatalkan: 0,
  })

  const [pengaturan, setPengaturan] = useState<AdminPengaturan>({
    toko_buka: true,
    jam_operasional: "",
    biaya_packing: 1000,
    info_pembayaran_ewallet: "",
    info_pembayaran_shopeepay: "",
    qris_url: "",
    pengumuman: "",
    push_ke_admin: false,
  })
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [pwLama, setPwLama] = useState("")
  const [pwBaru, setPwBaru] = useState("")

  const flash = (type: "ok" | "err", text: string) => {
    setMessage({ type, text })
    window.setTimeout(() => {
      setMessage((prev) => (prev?.text === text ? null : prev))
    }, 3500)
  }

  const loadAll = useCallback(async () => {
    if (!session) return
    setLoading(true)
    try {
      const [lap, prod, setRes, riw, logRes, antrean] = await Promise.all([
        adminLaporan(session.token, tglDari, tglSampai),
        adminDaftarProduk(session.token),
        adminPengaturan(session.token),
        adminRiwayat(session.token, tglDari, tglSampai, statusFilter, page, PER_PAGE),
        adminLog(session.token, 40),
        fetchAntreanDapur(session.token).catch(() => ({
          tanggal: todayStr(),
          diperbarui_pada: "",
          jumlah_aktif: 0,
          pesanan: [] as KitchenOrder[],
        })),
      ])
      setLaporan(lap)
      setProdukList(prod.produk)
      setPengaturan(setRes.pengaturan)
      setTokoBuka(isTrue(setRes.pengaturan.toko_buka))
      setRiwayat(riw.pesanan)
      setTotalData(riw.total_data)
      setTotalPages(riw.total_halaman)
      setRingkasanStatus(riw.ringkasan_status)
      setLogs(logRes.log)
      setAntreanAktif(antrean.pesanan || [])
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat data admin."
      flash("err", msg)
      const kode = (err as Error & { kode?: string }).kode
      if (kode === "TOKEN_TIDAK_VALID" || kode === "TOKEN_KEDALUWARSA") {
        setSession(null)
      }
    } finally {
      setLoading(false)
    }
  }, [session, tglDari, tglSampai, statusFilter, page])

  useEffect(() => {
    if (session) loadAll()
  }, [session, loadAll])

  const isPerluRestok = (p: AdminProduk) =>
    p.status === "habis" || (typeof p.stok === "number" && p.stok <= 5)

  const menuCatCounts = useMemo(() => {
    return {
      Semua: produkList.length,
      "Makanan Berat": produkList.filter((p) => p.kategori === "Makanan Berat").length,
      "Gorengan & Camilan": produkList.filter((p) => p.kategori === "Gorengan & Camilan").length,
      Minuman: produkList.filter((p) => p.kategori === "Minuman").length,
      "Perlu Restok": produkList.filter(isPerluRestok).length,
    }
  }, [produkList])

  const filteredProduk = useMemo(() => {
    const q = menuQuery.trim().toLowerCase()
    return produkList.filter((p) => {
      if (menuCatFilter === "Perlu Restok" && !isPerluRestok(p)) return false
      if (
        menuCatFilter !== "Semua" &&
        menuCatFilter !== "Perlu Restok" &&
        p.kategori !== menuCatFilter
      ) {
        return false
      }
      if (!q) return true
      return (
        p.nama.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q)
      )
    })
  }, [produkList, menuQuery, menuCatFilter])

  const handleSaveStok = async (p: AdminProduk, nextStok: number | null) => {
    if (!session) return
    const normalized = nextStok === null ? null : Math.max(0, Math.floor(nextStok))
    setStokSavingId(p.id)
    try {
      const res = await adminAturStok(session.token, p.id, normalized)
      setStokDrafts((prev) => {
        const next = { ...prev }
        delete next[p.id]
        return next
      })
      const label =
        res.stok === null ? "Unlimited" : `${res.stok} (${res.status.toUpperCase()})`
      flash("ok", `Stok ${p.nama} → ${label}`)
      await loadAll()
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Gagal memperbarui stok.")
    } finally {
      setStokSavingId(null)
    }
  }

  // Statistik kelengkapan data toko
  const readyCount = useMemo(
    () => produkList.filter((p) => p.aktif && p.status === "ready").length,
    [produkList]
  )
  const photoCount = useMemo(
    () => produkList.filter((p) => p.foto_url && p.foto_url.trim().length > 0).length,
    [produkList]
  )
  const totalStatusCount =
    ringkasanStatus.diterima +
    ringkasanStatus.diproses +
    ringkasanStatus.selesai +
    ringkasanStatus.dibatalkan

  const handleToggleToko = async () => {
    if (!session) return
    const next = !tokoBuka
    try {
      await adminAturToko(session.token, next)
      setTokoBuka(next)
      setPengaturan((s) => ({ ...s, toko_buka: next }))
      flash("ok", next ? "Toko sekarang BUKA untuk pembeli." : "Toko sekarang TUTUP.")
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Gagal mengubah status toko.")
    }
  }

  const handleQuickToggle = async (
    p: AdminProduk,
    patch: Partial<AdminProduk>,
    okMsg: string
  ) => {
    if (!session) return
    try {
      await adminSimpanProduk(session.token, { ...p, ...patch })
      flash("ok", okMsg)
      await loadAll()
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Gagal memperbarui produk.")
    }
  }

  const handleOpenEdit = (p?: AdminProduk) => {
    if (p) {
      setEditingProduk({ ...p })
      setVarianText(p.varian.join(", "))
    } else {
      setEditingProduk({ ...EMPTY_FORM, urutan: produkList.length + 1 })
      setVarianText("")
    }
  }

  const handleUploadMenuPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !session || !editingProduk) return
    setUploadingPhoto(true)
    try {
      const compressed = await compressImageToBase64(file, { maxDim: 800, quality: 0.78 })
      const res = await adminUploadFoto(session.token, {
        tujuan: "menu",
        produk_id: editingProduk.id || "",
        mime_type: compressed.mime_type,
        nama_file: compressed.nama_file,
        base64: compressed.base64,
      })
      setEditingProduk((prev) =>
        prev ? { ...prev, foto_url: res.foto_url, drive_file_id: res.drive_file_id } : prev
      )
      flash("ok", "Foto berhasil diunggah ke Google Drive!")
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Gagal mengunggah foto.")
    } finally {
      setUploadingPhoto(false)
      e.target.value = ""
    }
  }

  const handleUploadQris = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !session) return
    setUploadingPhoto(true)
    try {
      const compressed = await compressImageToBase64(file, { maxDim: 1000, quality: 0.82, keepPng: true })
      const res = await adminUploadFoto(session.token, {
        tujuan: "qris",
        mime_type: compressed.mime_type,
        nama_file: compressed.nama_file,
        base64: compressed.base64,
      })
      setPengaturan((s) => ({ ...s, qris_url: res.foto_url }))
      flash("ok", "QRIS berhasil diunggah ke Google Drive! Klik Simpan Pengaturan.")
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Gagal mengunggah QRIS.")
    } finally {
      setUploadingPhoto(false)
      e.target.value = ""
    }
  }

  const handleSaveProduk = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session || !editingProduk) return
    if (!editingProduk.nama?.trim()) {
      flash("err", "Nama menu wajib diisi.")
      return
    }
    try {
      const varianArr = varianText
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
      await adminSimpanProduk(session.token, {
        ...editingProduk,
        nama: editingProduk.nama.trim(),
        kategori: (editingProduk.kategori || "Makanan Berat") as KategoriMenu,
        harga: Number(editingProduk.harga || 0),
        stok:
          editingProduk.stok === null || editingProduk.stok === undefined
            ? null
            : Math.max(0, Math.floor(Number(editingProduk.stok))),
        varian: varianArr,
      })
      setEditingProduk(null)
      flash("ok", "Menu berhasil disimpan.")
      await loadAll()
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Gagal menyimpan menu.")
    }
  }

  const handleBatalkan = async (order: KitchenOrder) => {
    if (!session) return
    if (!window.confirm(`Batalkan pesanan #${order.nomor_antrean} a.n. ${order.nama_pembeli}?`)) return
    try {
      await adminBatalkanPesanan(session.token, order.pesanan_id)
      flash("ok", `Pesanan #${order.nomor_antrean} dibatalkan.`)
      await loadAll()
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Gagal membatalkan pesanan.")
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session) return
    try {
      await adminSimpanPengaturan(session.token, {
        ...pengaturan,
        toko_buka: tokoBuka,
        push_ke_admin: isTrue(pengaturan.push_ke_admin),
      })
      flash("ok", "Pengaturan toko berhasil disimpan.")
      await loadAll()
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Gagal menyimpan pengaturan.")
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session) return
    if (pwBaru.length < 8) {
      flash("err", "Kata sandi baru minimal 8 karakter.")
      return
    }
    try {
      await gantiKataSandi(session.token, pwLama, pwBaru)
      setPwLama("")
      setPwBaru("")
      flash("ok", "Kata sandi diperbarui. Semua sesi lama di perangkat lain otomatis dicabut.")
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Gagal mengganti kata sandi.")
    }
  }

  const handleLogout = async () => {
    if (session) await logoutStaff(session.token)
    setSession(null)
  }

  if (!session) {
    return (
      <StaffLogin
        title="Panel Admin"
        subtitle="Kelola menu, unggah foto Drive, buka/tutup toko, dan tracking pendataan."
        requiredRole="admin"
        onSuccess={(sess) => setSession(sess)}
        onBackHome={() => onNavigate("/")}
        onSwitchRole={() => onNavigate("/dapur")}
      />
    )
  }

  const rangeStart = totalData === 0 ? 0 : (page - 1) * PER_PAGE + 1
  const rangeEnd = Math.min(page * PER_PAGE, totalData)

  return (
    <div className="min-h-svh bg-[#0b1710] pb-24 text-[#faf5ea] sm:pb-16">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b1710]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-[#faf5ea] p-1">
              <img src="/logo-teras-ufaira.png" alt="Teras Ufaira" className="h-full w-full object-contain" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight">Panel Admin</h1>
              <p className="text-[11px] text-[#a7b8ad]">{session.nama_pengguna}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Big Store Open/Close Toggle */}
            <button
              type="button"
              onClick={handleToggleToko}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                tokoBuka
                  ? "border-[#3ddc84]/50 bg-[#1e6b45] text-[#faf5ea]"
                  : "border-[#dc4c3f]/50 bg-[#dc4c3f]/25 text-[#ffb4ac]"
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              {tokoBuka ? "BUKA" : "TUTUP"}
            </button>

            <button
              type="button"
              onClick={() => onNavigate("/dapur")}
              className="hidden cursor-pointer items-center gap-1.5 rounded-xl border border-[#d4a853]/40 bg-[#d4a853]/15 px-3 py-2 text-xs font-bold text-[#f0d592] transition hover:bg-[#d4a853]/25 sm:inline-flex"
            >
              <ChefHat className="h-3.5 w-3.5" /> Ke Dapur
            </button>

            <button
              type="button"
              onClick={loadAll}
              aria-label="Muat ulang data"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-white/15 bg-[#122419] hover:border-[#d4a853]"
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

      <main className="mx-auto max-w-5xl px-4 pt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#122419] px-3 py-1.5 text-xs font-bold text-[#faf5ea] transition hover:border-[#d4a853] hover:text-[#d4a853]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Lihat Menu Pembeli
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/dapur")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d4a853]/40 bg-[#d4a853]/15 px-3 py-1.5 text-xs font-bold text-[#f0d592] transition hover:bg-[#d4a853]/25 sm:hidden"
          >
            <ChefHat className="h-3.5 w-3.5" /> Ke Dapur
          </button>
        </div>

        {message && (
          <div
            className={`mb-4 rounded-2xl border px-4 py-3 text-xs font-semibold ${
              message.type === "ok"
                ? "border-[#3ddc84]/40 bg-[#1e6b45]/25 text-[#9cf5c2]"
                : "border-[#dc4c3f]/40 bg-[#dc4c3f]/15 text-[#ffb4ac]"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Desktop Tabs (mobile uses fixed bottom nav) */}
        <div className="hidden gap-2 overflow-x-auto pb-2 sm:flex">
          {(
            [
              { id: "dashboard", label: "Dashboard & Tracking", icon: BarChart3 },
              { id: "menu", label: `Kelola Menu (${produkList.length})`, icon: UtensilsCrossed },
              { id: "riwayat", label: `Riwayat (${totalData})`, icon: History },
              { id: "pengaturan", label: "Pengaturan & Log", icon: Settings },
            ] as const
          ).map((t) => {
            const Icon = t.icon
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
                  active
                    ? "border-[#d4a853] bg-[#d4a853] text-[#0b1710]"
                    : "border-white/15 bg-[#122419] text-[#dbe5de] hover:border-[#d4a853]/50"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            )
          })}
        </div>

        {/* Date Range Filter (Dashboard & Riwayat) */}
        {(tab === "dashboard" || tab === "riwayat") && (
          <div className="mt-2 flex flex-wrap items-end gap-3 rounded-2xl border border-white/10 bg-[#122419] p-3.5 sm:mt-4 sm:p-4">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#a7b8ad]">Dari</label>
              <input
                type="date"
                value={tglDari}
                onChange={(e) => {
                  setTglDari(e.target.value)
                  setPage(1)
                }}
                className="mt-1 rounded-xl border border-white/15 bg-[#0b1710] px-3 py-1.5 text-xs text-[#faf5ea]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#a7b8ad]">Sampai</label>
              <input
                type="date"
                value={tglSampai}
                onChange={(e) => {
                  setTglSampai(e.target.value)
                  setPage(1)
                }}
                className="mt-1 rounded-xl border border-white/15 bg-[#0b1710] px-3 py-1.5 text-xs text-[#faf5ea]"
              />
            </div>
            {tab === "riwayat" && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#a7b8ad]">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value)
                    setPage(1)
                  }}
                  className="mt-1 rounded-xl border border-white/15 bg-[#0b1710] px-3 py-1.5 text-xs text-[#faf5ea]"
                >
                  <option value="semua">Semua</option>
                  <option value="diterima">Diterima</option>
                  <option value="diproses">Diproses</option>
                  <option value="selesai">Selesai</option>
                  <option value="dibatalkan">Dibatalkan</option>
                </select>
              </div>
            )}
          </div>
        )}

        {/* TAB: DASHBOARD & TRACKING */}
        {tab === "dashboard" && (
          <div className="mt-4 space-y-4">
            {/* Primary KPI Row */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-2xl border border-[#d4a853]/35 bg-[#122419] p-4">
                <p className="text-[11px] text-[#a7b8ad]">Total Penjualan</p>
                <p className="mt-1 text-xl font-black text-[#d4a853]">
                  {formatRupiah(laporan?.total_penjualan || 0)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#122419] p-4">
                <p className="text-[11px] text-[#a7b8ad]">Pesanan Valid</p>
                <p className="mt-1 text-xl font-black">{laporan?.jumlah_pesanan || 0}</p>
              </div>
              <div className="rounded-2xl border border-[#3ddc84]/30 bg-[#122419] p-4">
                <p className="text-[11px] text-[#a7b8ad]">Antrean Aktif Dapur</p>
                <p className="mt-1 text-xl font-black text-[#72e0a5]">{antreanAktif.length}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#122419] p-4">
                <p className="text-[11px] text-[#a7b8ad]">Menu Ready</p>
                <p className="mt-1 text-xl font-black">
                  {readyCount}
                  <span className="text-xs font-semibold text-[#a7b8ad]">/{produkList.length}</span>
                </p>
              </div>
            </div>

            {/* Tracking Pendataan & Alur Pesanan */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#122419] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#d4a853]">
                    Tracking Alur Pesanan
                  </h3>
                  <span className="text-[11px] text-[#a7b8ad]">
                    Total {totalStatusCount} transaksi
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {(
                    [
                      { key: "diterima", label: "Diterima (Antre)", color: "bg-[#d4a853]", count: ringkasanStatus.diterima, icon: Clock },
                      { key: "diproses", label: "Diproses (Dimasak)", color: "bg-[#3d9a8b]", count: ringkasanStatus.diproses, icon: ChefHat },
                      { key: "selesai", label: "Selesai", color: "bg-[#3ddc84]", count: ringkasanStatus.selesai, icon: CheckCircle2 },
                      { key: "dibatalkan", label: "Dibatalkan", color: "bg-[#dc4c3f]", count: ringkasanStatus.dibatalkan, icon: Ban },
                    ] as const
                  ).map((row) => {
                    const Icon = row.icon
                    const pct = totalStatusCount > 0 ? Math.round((row.count / totalStatusCount) * 100) : 0
                    return (
                      <div key={row.key}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#dbe5de]">
                            <Icon className="h-3.5 w-3.5 text-[#a7b8ad]" />
                            {row.label}
                          </span>
                          <span className="font-bold">
                            {row.count} <span className="font-normal text-[#a7b8ad]">({pct}%)</span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#0b1710]">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${row.color}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Kelengkapan Pendataan Toko */}
              <div className="rounded-2xl border border-white/10 bg-[#122419] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#d4a853]">
                  Tracking Kelengkapan Data
                </h3>
                <ul className="mt-4 space-y-2.5 text-xs">
                  <li className="flex items-center justify-between rounded-xl bg-[#0b1710] px-3 py-2.5">
                    <span>Status Operasional Toko</span>
                    <strong className={tokoBuka ? "text-[#72e0a5]" : "text-[#ffb4ac]"}>
                      {tokoBuka ? "BUKA" : "TUTUP"}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between rounded-xl bg-[#0b1710] px-3 py-2.5">
                    <span>Foto Menu Terunggah</span>
                    <strong className="text-[#d4a853]">
                      {photoCount} / {produkList.length}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between rounded-xl bg-[#0b1710] px-3 py-2.5">
                    <span>QRIS Toko</span>
                    <strong className={pengaturan.qris_url ? "text-[#72e0a5]" : "text-[#f0d592]"}>
                      {pengaturan.qris_url ? "Terpasang" : "Belum Diatur"}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between rounded-xl bg-[#0b1710] px-3 py-2.5">
                    <span>Nomor E-Wallet Checkout</span>
                    <strong
                      className={
                        pengaturan.info_pembayaran_ewallet || pengaturan.info_pembayaran_shopeepay
                          ? "text-[#72e0a5]"
                          : "text-[#f0d592]"
                      }
                    >
                      {pengaturan.info_pembayaran_ewallet || pengaturan.info_pembayaran_shopeepay
                        ? "Terisi"
                        : "Belum Diatur"}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between rounded-xl bg-[#0b1710] px-3 py-2.5">
                    <span>Total Biaya Packing</span>
                    <strong className="text-[#72e0a5]">
                      {formatRupiah(laporan?.total_biaya_packing || 0)}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between rounded-xl bg-[#0b1710] px-3 py-2.5">
                    <span>Pantauan Stok (Habis / ≤5)</span>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuCatFilter("Perlu Restok")
                        setTab("menu")
                      }}
                      className={`cursor-pointer font-bold underline decoration-dotted underline-offset-2 ${
                        menuCatCounts["Perlu Restok"] > 0 ? "text-[#ffb4ac]" : "text-[#72e0a5]"
                      }`}
                    >
                      {menuCatCounts["Perlu Restok"] > 0
                        ? `${menuCatCounts["Perlu Restok"]} perlu restok →`
                        : "Semua aman"}
                    </button>
                  </li>
                </ul>
              </div>
            </div>

            {/* Antrean Dapur Live Preview */}
            <div className="rounded-2xl border border-white/10 bg-[#122419] p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#d4a853]">
                  Pantauan Antrean Dapur Live
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate("/dapur")}
                  className="cursor-pointer text-xs font-bold text-[#72e0a5] hover:underline"
                >
                  Buka Layar Dapur →
                </button>
              </div>
              {antreanAktif.length === 0 ? (
                <p className="mt-3 text-xs text-[#a7b8ad]">
                  Tidak ada antrean aktif di dapur saat ini.
                </p>
              ) : (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {antreanAktif.slice(0, 6).map((o) => (
                    <div
                      key={o.pesanan_id}
                      className="flex items-center justify-between rounded-xl bg-[#0b1710] px-3 py-2.5 text-xs"
                    >
                      <div>
                        <strong className="text-[#d4a853]">
                          #{String(o.nomor_antrean).padStart(2, "0")}
                        </strong>{" "}
                        <span className="font-semibold text-[#faf5ea]">{o.nama_pembeli}</span>
                        <p className="text-[10px] text-[#a7b8ad]">
                          {o.item.length} item • {o.jenis === "bungkus" ? "Bungkus" : "Makan di Tempat"}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          o.status === "diproses"
                            ? "bg-[#1e6b45]/40 text-[#9cf5c2]"
                            : "bg-[#d4a853]/20 text-[#f0d592]"
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Rincian Pembayaran & Menu Terlaris */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#122419] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#d4a853]">
                  Per Cara Pembayaran
                </h3>
                <div className="mt-3 space-y-2 text-sm">
                  {Object.keys(laporan?.per_pembayaran || {}).length === 0 ? (
                    <p className="text-xs text-[#a7b8ad]">Belum ada transaksi.</p>
                  ) : (
                    Object.entries(laporan?.per_pembayaran || {}).map(([k, v]) => (
                      <div key={k} className="flex justify-between rounded-xl bg-[#0b1710] px-3 py-2 text-xs">
                        <span className="capitalize">{k.replace(/_/g, " ")}</span>
                        <strong className="text-[#d4a853]">{formatRupiah(v)}</strong>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#122419] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#d4a853]">
                  Menu Terlaris
                </h3>
                <div className="mt-3 space-y-2 text-sm">
                  {(laporan?.menu_terlaris || []).length === 0 ? (
                    <p className="text-xs text-[#a7b8ad]">Belum ada data penjualan.</p>
                  ) : (
                    (laporan?.menu_terlaris || []).map((m, i) => (
                      <div key={i} className="flex justify-between rounded-xl bg-[#0b1710] px-3 py-2 text-xs">
                        <span>
                          <strong className="text-[#d4a853]">{m.jumlah}×</strong> {m.nama}
                        </span>
                        <span className="font-semibold">{formatRupiah(m.omzet)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: KELOLA MENU */}
        {tab === "menu" && (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a7b8ad]" />
                <input
                  type="search"
                  value={menuQuery}
                  onChange={(e) => setMenuQuery(e.target.value)}
                  placeholder="Cari menu atau ID..."
                  className="w-full rounded-xl border border-white/15 bg-[#122419] py-2 pl-9 pr-3 text-sm text-[#faf5ea]"
                />
              </div>
              <button
                type="button"
                onClick={() => handleOpenEdit()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#d4a853] px-4 py-2 text-xs font-extrabold text-[#0b1710] hover:bg-[#e1ba68]"
              >
                <Plus className="h-4 w-4" /> Tambah Menu
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  "Semua",
                  "Makanan Berat",
                  "Gorengan & Camilan",
                  "Minuman",
                  "Perlu Restok",
                ] as const
              ).map((cat) => {
                const active = menuCatFilter === cat
                const count = menuCatCounts[cat]
                const isWarn = cat === "Perlu Restok" && count > 0
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setMenuCatFilter(cat)}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? "border-[#d4a853] bg-[#d4a853] text-[#0b1710]"
                        : isWarn
                        ? "border-[#dc4c3f]/50 bg-[#dc4c3f]/15 text-[#ffb4ac] hover:border-[#dc4c3f]"
                        : "border-white/15 bg-[#122419] text-[#dbe5de] hover:border-[#d4a853]/60"
                    }`}
                  >
                    {cat === "Perlu Restok" ? "Habis / Menipis" : cat} ({count})
                  </button>
                )
              })}
            </div>

            {filteredProduk.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-xs text-[#a7b8ad]">
                Tidak ada menu pada filter ini.
              </div>
            ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filteredProduk.map((p) => {
                const hasStok = typeof p.stok === "number"
                const isHabis = p.status === "habis" || (hasStok && p.stok! <= 0)
                const isLow = !isHabis && hasStok && p.stok! <= 5
                const isSaving = stokSavingId === p.id
                const draftVal =
                  stokDrafts[p.id] !== undefined
                    ? stokDrafts[p.id]
                    : hasStok
                    ? String(p.stok)
                    : ""
                return (
                <div
                  key={p.id}
                  className="flex flex-col gap-2.5 rounded-2xl border border-white/10 bg-[#122419] p-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={getDishArt(p.id, p.jenis_visual, p.foto_url)}
                      alt={p.nama}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 shrink-0 rounded-xl bg-[#0b1710] object-contain p-1"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-[#a7b8ad]">{p.id}</span>
                        {p.spesial && <Sparkles className="h-3 w-3 text-[#d4a853]" />}
                        {!p.aktif && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-[#a7b8ad]">
                            Nonaktif
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                            isHabis
                              ? "bg-[#dc4c3f]/25 text-[#ffb4ac]"
                              : isLow
                              ? "bg-[#d4a853]/25 text-[#f0d592]"
                              : hasStok
                              ? "bg-[#1e6b45]/40 text-[#9cf5c2]"
                              : "bg-white/10 text-[#dbe5de]"
                          }`}
                        >
                          {isHabis
                            ? hasStok
                              ? `Habis (0)`
                              : "Habis"
                            : isLow
                            ? `Menipis: ${p.stok}`
                            : hasStok
                            ? `Stok: ${p.stok}`
                            : "Unlimited"}
                        </span>
                      </div>
                      <h4 className="truncate text-sm font-bold">{p.nama}</h4>
                      <p className="text-xs font-semibold text-[#d4a853]">
                        {formatRupiah(p.harga)}
                        {p.satuan ? `/${p.satuan}` : ""} •{" "}
                        <span className="text-[#a7b8ad]">{p.kategori}</span>
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickToggle(
                            p,
                            { status: p.status === "ready" ? "habis" : "ready" },
                            `${p.nama} → ${p.status === "ready" ? "HABIS" : "READY"}`
                          )
                        }
                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          p.status === "ready"
                            ? "bg-[#1e6b45]/40 text-[#9cf5c2]"
                            : "bg-[#dc4c3f]/30 text-[#ffb4ac]"
                        }`}
                      >
                        {p.status === "ready" ? "Ready" : "Habis"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(p)}
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#0b1710] px-2.5 py-1 text-[10px] font-semibold hover:border-[#d4a853]"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                    </div>
                  </div>

                  {/* Kontrol Stok Cepat */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a7b8ad]">
                      Atur Stok
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isSaving || !hasStok || p.stok! <= 0}
                        onClick={() => handleSaveStok(p, (p.stok ?? 0) - 1)}
                        className="cursor-pointer rounded-lg border border-white/15 bg-[#0b1710] px-2 py-1 text-[11px] font-bold text-[#faf5ea] hover:border-[#d4a853] disabled:opacity-40"
                      >
                        -1
                      </button>
                      <input
                        type="number"
                        min={0}
                        placeholder="∞"
                        value={draftVal}
                        onChange={(e) =>
                          setStokDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault()
                            const v = draftVal.trim()
                            handleSaveStok(p, v === "" ? null : Number(v))
                          }
                        }}
                        className="w-14 rounded-lg border border-white/15 bg-[#0b1710] px-2 py-1 text-center text-[11px] font-bold text-[#faf5ea] focus:border-[#d4a853] focus:outline-none"
                        aria-label={`Stok ${p.nama}`}
                      />
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => {
                          const v = draftVal.trim()
                          handleSaveStok(p, v === "" ? null : Number(v))
                        }}
                        className="cursor-pointer rounded-lg bg-[#d4a853] px-2 py-1 text-[10px] font-extrabold text-[#0b1710] hover:bg-[#e1ba68] disabled:opacity-50"
                      >
                        {isSaving ? "..." : "Set"}
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveStok(p, (p.stok ?? 0) + 1)}
                        className="cursor-pointer rounded-lg border border-white/15 bg-[#0b1710] px-2 py-1 text-[11px] font-bold text-[#9cf5c2] hover:border-[#9cf5c2] disabled:opacity-40"
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveStok(p, (p.stok ?? 0) + 5)}
                        className="cursor-pointer rounded-lg border border-white/15 bg-[#0b1710] px-2 py-1 text-[11px] font-bold text-[#9cf5c2] hover:border-[#9cf5c2] disabled:opacity-40"
                      >
                        +5
                      </button>
                      <button
                        type="button"
                        disabled={isSaving || !hasStok}
                        title="Set Unlimited (tanpa batas stok)"
                        onClick={() => handleSaveStok(p, null)}
                        className="cursor-pointer rounded-lg border border-white/15 bg-[#0b1710] px-2 py-1 text-[11px] font-bold text-[#dbe5de] hover:border-[#d4a853] disabled:opacity-40"
                      >
                        ∞
                      </button>
                    </div>
                  </div>
                </div>
                )
              })}
            </div>
            )}
          </div>
        )}

        {/* TAB: RIWAYAT (PAGINASI 10 TRANSAKSI/HALAMAN) */}
        {tab === "riwayat" && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#a7b8ad]">
              <span>
                Menampilkan <strong className="text-[#faf5ea]">{rangeStart}–{rangeEnd}</strong> dari{" "}
                <strong className="text-[#faf5ea]">{totalData}</strong> transaksi (maks {PER_PAGE}/halaman)
              </span>
              <span>
                Halaman <strong className="text-[#d4a853]">{page}</strong> / {totalPages}
              </span>
            </div>

            {riwayat.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-xs text-[#a7b8ad]">
                Tidak ada pesanan pada rentang tanggal ini.
              </div>
            ) : (
              riwayat.map((o) => (
                <div
                  key={o.pesanan_id}
                  className="rounded-2xl border border-white/10 bg-[#122419] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-black text-[#d4a853]">
                        #{String(o.nomor_antrean).padStart(2, "0")}
                      </span>{" "}
                      <strong className="ml-1">{o.nama_pembeli}</strong>
                      <span className="ml-2 text-xs text-[#a7b8ad]">
                        • {o.jenis === "bungkus" ? "Bungkus" : "Makan di Tempat"} • {o.pembayaran}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                        {o.status}
                      </span>
                      <strong className="text-sm text-[#d4a853]">{formatRupiah(o.total)}</strong>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#dbe5de]">
                    {o.item
                      .map((it) => `${it.jumlah}× ${it.nama}${it.varian ? ` (${it.varian})` : ""}`)
                      .join(", ")}
                  </p>
                  {o.status !== "dibatalkan" && (
                    <button
                      type="button"
                      onClick={() => handleBatalkan(o)}
                      className="mt-3 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dc4c3f]/40 bg-[#dc4c3f]/15 px-3 py-1 text-[11px] font-semibold text-[#ffb4ac] hover:bg-[#dc4c3f]/25"
                    >
                      <Ban className="h-3 w-3" /> Batalkan Pesanan
                    </button>
                  )}
                </div>
              ))
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#122419] p-3">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/15 bg-[#0b1710] px-3.5 py-2 text-xs font-bold text-[#faf5ea] transition hover:border-[#d4a853] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Sebelumnya
                </button>
                <span className="text-xs font-bold text-[#d4a853]">
                  Hal {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/15 bg-[#0b1710] px-3.5 py-2 text-xs font-bold text-[#faf5ea] transition hover:border-[#d4a853] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Berikutnya <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB: PENGATURAN & LOG */}
        {tab === "pengaturan" && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <form
              onSubmit={handleSaveSettings}
              className="space-y-3 rounded-2xl border border-white/10 bg-[#122419] p-5"
            >
              <h3 className="text-sm font-bold text-[#d4a853]">Pengaturan Toko &amp; Pembayaran</h3>

              <div>
                <label className="block text-[11px] font-semibold text-[#a7b8ad]">Jam Operasional</label>
                <input
                  type="text"
                  value={pengaturan.jam_operasional}
                  onChange={(e) => setPengaturan((s) => ({ ...s, jam_operasional: e.target.value }))}
                  placeholder="Contoh: 10.00 – 22.00 WITA"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#a7b8ad]">Biaya Packing (Rp)</label>
                <input
                  type="number"
                  min={0}
                  value={pengaturan.biaya_packing}
                  onChange={(e) => setPengaturan((s) => ({ ...s, biaya_packing: Number(e.target.value) }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#a7b8ad]">Nomor DANA / OVO / GoPay</label>
                <input
                  type="text"
                  value={pengaturan.info_pembayaran_ewallet}
                  onChange={(e) => setPengaturan((s) => ({ ...s, info_pembayaran_ewallet: e.target.value }))}
                  placeholder="Hanya tampil saat checkout"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#a7b8ad]">Nomor ShopeePay</label>
                <input
                  type="text"
                  value={pengaturan.info_pembayaran_shopeepay}
                  onChange={(e) => setPengaturan((s) => ({ ...s, info_pembayaran_shopeepay: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#a7b8ad]">Gambar QRIS (Google Drive)</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="text"
                    value={pengaturan.qris_url}
                    onChange={(e) => setPengaturan((s) => ({ ...s, qris_url: e.target.value }))}
                    placeholder="https://..."
                    className="flex-1 rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#1e6b45] px-3 py-2 text-xs font-bold hover:bg-[#278254]">
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>{uploadingPhoto ? "..." : "Unggah"}</span>
                    <input type="file" accept="image/*" onChange={handleUploadQris} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#a7b8ad]">Pengumuman Pembeli</label>
                <textarea
                  rows={2}
                  value={pengaturan.pengumuman}
                  onChange={(e) => setPengaturan((s) => ({ ...s, pengumuman: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={isTrue(pengaturan.push_ke_admin)}
                  onChange={(e) => setPengaturan((s) => ({ ...s, push_ke_admin: e.target.checked }))}
                />
                Kirim notifikasi push pesanan baru juga ke HP Admin
              </label>

              <button
                type="submit"
                className="w-full cursor-pointer rounded-xl bg-[#d4a853] py-2.5 text-xs font-extrabold text-[#0b1710] hover:bg-[#e1ba68]"
              >
                Simpan Pengaturan
              </button>
            </form>

            <div className="space-y-4">
              {/* Ganti Kata Sandi */}
              <form
                onSubmit={handleChangePassword}
                className="space-y-3 rounded-2xl border border-white/10 bg-[#122419] p-5"
              >
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#d4a853]">
                  <KeyRound className="h-4 w-4" /> Ganti Kata Sandi
                </h3>
                <input
                  type="password"
                  required
                  placeholder="Kata sandi lama"
                  value={pwLama}
                  onChange={(e) => setPwLama(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Kata sandi baru (min 8 karakter)"
                  value={pwBaru}
                  onChange={(e) => setPwBaru(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                />
                <button
                  type="submit"
                  className="w-full cursor-pointer rounded-xl bg-[#1e6b45] py-2.5 text-xs font-bold text-[#faf5ea] hover:bg-[#278254]"
                >
                  Perbarui Kata Sandi
                </button>
              </form>

              {/* Log Aktivitas */}
              <div className="rounded-2xl border border-white/10 bg-[#122419] p-5">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#d4a853]">
                  <ScrollText className="h-4 w-4" /> Log Aktivitas Terbaru
                </h3>
                <div className="mt-3 max-h-60 space-y-2 overflow-y-auto text-[11px]">
                  {logs.length === 0 ? (
                    <p className="text-[#a7b8ad]">Belum ada log.</p>
                  ) : (
                    logs.map((l, i) => (
                      <div key={i} className="rounded-xl bg-[#0b1710] px-3 py-2">
                        <div className="flex justify-between text-[#a7b8ad]">
                          <strong className="text-[#faf5ea]">{l.aksi}</strong>
                          <span>{l.aktor}</span>
                        </div>
                        <p className="mt-0.5 text-[#dbe5de]">{l.detail}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Panel Admin"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/15 bg-[#0b1710]/95 backdrop-blur-md sm:hidden"
      >
        <div className="grid grid-cols-5 px-1 py-1.5">
          {(
            [
              { id: "dashboard", label: "Dashboard", icon: BarChart3 },
              { id: "menu", label: "Menu", icon: UtensilsCrossed },
              { id: "riwayat", label: "Riwayat", icon: History },
              { id: "pengaturan", label: "Setelan", icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id)
                  window.scrollTo({ top: 0, behavior: "smooth" })
                }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
                  active ? "text-[#d4a853]" : "text-[#a7b8ad]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => onNavigate("/dapur")}
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-[#72e0a5]"
          >
            <ChefHat className="h-5 w-5" />
            <span>Dapur</span>
          </button>
        </div>
      </nav>

      {/* Modal Tambah / Edit Menu */}
      {editingProduk && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingProduk(null)}
        >
          <form
            onSubmit={handleSaveProduk}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90svh] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl border border-white/15 bg-[#0f2017] p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setEditingProduk(null)}
              aria-label="Tutup form"
              className="absolute right-4 top-4 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-extrabold text-[#d4a853]">
              {editingProduk.id ? `Edit Menu (${editingProduk.id})` : "Tambah Menu Baru"}
            </h3>

            <div>
              <label className="block text-[11px] font-semibold text-[#a7b8ad]">Nama Menu</label>
              <input
                type="text"
                required
                value={editingProduk.nama || ""}
                onChange={(e) => setEditingProduk((p) => ({ ...p, nama: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-sm text-[#faf5ea]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#a7b8ad]">Kategori</label>
                <select
                  value={editingProduk.kategori || "Makanan Berat"}
                  onChange={(e) =>
                    setEditingProduk((p) => ({ ...p, kategori: e.target.value as KategoriMenu }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                >
                  <option value="Makanan Berat">Makanan Berat</option>
                  <option value="Gorengan & Camilan">Gorengan &amp; Camilan</option>
                  <option value="Minuman">Minuman</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#a7b8ad]">Harga (Rp)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editingProduk.harga ?? 0}
                  onChange={(e) => setEditingProduk((p) => ({ ...p, harga: Number(e.target.value) }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#a7b8ad]">Subkelompok (Minuman)</label>
                <select
                  value={editingProduk.kelompok || ""}
                  onChange={(e) =>
                    setEditingProduk((p) => ({ ...p, kelompok: e.target.value as "" | "Dingin" | "Panas" }))
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                >
                  <option value="">(Kosong)</option>
                  <option value="Dingin">Dingin</option>
                  <option value="Panas">Panas</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#a7b8ad]">Satuan (opsional)</label>
                <input
                  type="text"
                  placeholder="pcs"
                  value={editingProduk.satuan || ""}
                  onChange={(e) => setEditingProduk((p) => ({ ...p, satuan: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#a7b8ad]">
                Stok Tersedia (kosongkan = Unlimited, 0 = otomatis Habis)
              </label>
              <input
                type="number"
                min={0}
                placeholder="Kosongkan untuk Unlimited"
                value={editingProduk.stok === null || editingProduk.stok === undefined ? "" : editingProduk.stok}
                onChange={(e) =>
                  setEditingProduk((p) => ({
                    ...p,
                    stok: e.target.value === "" ? null : Math.max(0, Math.floor(Number(e.target.value))),
                  }))
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#a7b8ad]">
                Varian (pisah koma, contoh: Ayam, Stroberi, Cokelat)
              </label>
              <input
                type="text"
                value={varianText}
                onChange={(e) => setVarianText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#a7b8ad]">Deskripsi</label>
              <textarea
                rows={2}
                value={editingProduk.deskripsi || ""}
                onChange={(e) => setEditingProduk((p) => ({ ...p, deskripsi: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#a7b8ad]">Foto Menu (Unggah ke Google Drive)</label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="text"
                  value={editingProduk.foto_url || ""}
                  onChange={(e) => setEditingProduk((p) => ({ ...p, foto_url: e.target.value, drive_file_id: "" }))}
                  placeholder="URL HTTPS atau klik Unggah"
                  className="flex-1 rounded-xl border border-white/15 bg-[#0b1710] px-3 py-2 text-xs text-[#faf5ea]"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#1e6b45] px-3 py-2 text-xs font-bold hover:bg-[#278254]">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{uploadingPhoto ? "..." : "Unggah"}</span>
                  <input type="file" accept="image/*" onChange={handleUploadMenuPhoto} className="hidden" />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduk.wajib_varian)}
                  onChange={(e) => setEditingProduk((p) => ({ ...p, wajib_varian: e.target.checked }))}
                />
                Wajib Varian
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(editingProduk.spesial)}
                  onChange={(e) => setEditingProduk((p) => ({ ...p, spesial: e.target.checked }))}
                />
                Spesial (Hero)
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={editingProduk.aktif !== false}
                  onChange={(e) => setEditingProduk((p) => ({ ...p, aktif: e.target.checked }))}
                />
                Aktif
              </label>
            </div>

            <button
              type="submit"
              className="mt-2 w-full cursor-pointer rounded-2xl bg-[#d4a853] py-3 text-sm font-extrabold text-[#0b1710] hover:bg-[#e1ba68]"
            >
              Simpan Menu
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
