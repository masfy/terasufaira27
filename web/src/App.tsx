import { useCallback, useEffect, useState } from "react"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import {
  ChefHat,
  Download,
  LogIn,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react"
import {
  PACKING_FEE_DEFAULT,
  formatRupiah,
  type CartItem,
  type OrderResult,
  type Produk,
} from "@/data/menu"
import { fetchMenu } from "@/lib/api"
import { TerasUfairaCarousel } from "@/components/TerasUfairaCarousel"
import { MenuSection } from "@/components/MenuSection"
import { CartDrawer } from "@/components/CartDrawer"
import { OrderTrackerBanner } from "@/components/OrderTrackerBanner"
import { MenuLoadingStage } from "@/components/MenuLoadingStage"
import { SearchModal } from "@/components/SearchModal"
import { DapurPage } from "@/pages/DapurPage"
import { AdminPage } from "@/pages/AdminPage"

const ACTIVE_ORDER_KEY = "tu_active_order_v1"

function loadActiveOrder(): OrderResult | null {
  try {
    const raw = localStorage.getItem(ACTIVE_ORDER_KEY)
    if (!raw) return null
    return JSON.parse(raw) as OrderResult
  } catch {
    return null
  }
}

const TICKER_ITEMS = [
  "Makan, Camilan & Minuman Kekinian",
  "Bungkus makanan berat +Rp1.000 per pesanan",
  "Pesan langsung masuk dapur tanpa login",
  "Roti Mariam Spesial • Nasi Goreng • Es Kopi Gula Aren",
]

function detectRoute(): "/" | "/dapur" | "/admin" {
  const host = window.location.hostname.toLowerCase()
  if (host.startsWith("admin-teras.")) return "/admin"
  if (host.startsWith("dapur-teras.")) return "/dapur"
  const path = window.location.pathname.toLowerCase()
  if (path.startsWith("/admin")) return "/admin"
  if (path.startsWith("/dapur")) return "/dapur"
  return "/"
}

export function App() {
  const [route, setRoute] = useState<"/" | "/dapur" | "/admin">(detectRoute)
  const [produk, setProduk] = useState<Produk[]>([])
  const [loadingMenu, setLoadingMenu] = useState(true)
  const [menuError, setMenuError] = useState("")
  const [tokoBuka, setTokoBuka] = useState(true)
  const [jamOperasional, setJamOperasional] = useState("")
  const [biayaPacking, setBiayaPacking] = useState(PACKING_FEE_DEFAULT)
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [staffMenuOpen, setStaffMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<"spesial" | "menu">("spesial")
  const [installPrompt, setInstallPrompt] = useState<
    (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null
  >(null)
  const [lastOrder, setLastOrder] = useState<OrderResult | null>(loadActiveOrder)
  const [toast, setToast] = useState<string | null>(null)

  // Tangkap event install PWA di Android Chrome
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(
        e as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
      )
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstall)
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall)
  }, [])

  // Pantau posisi scroll untuk highlight menu nav aktif
  useEffect(() => {
    if (route !== "/") return
    const onScroll = () => {
      const menuEl = document.getElementById("menu")
      if (!menuEl) return
      const rect = menuEl.getBoundingClientRect()
      setActiveSection(rect.top <= 180 ? "menu" : "spesial")
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [route])

  const scrollToSection = (section: "spesial" | "menu") => {
    setCartOpen(false)
    setSearchOpen(false)
    setStaffMenuOpen(false)
    setActiveSection(section)
    ScrollTrigger.getAll().forEach((st) => st.getTween(true)?.kill())
    if (section === "spesial") {
      window.scrollTo(0, 0)
      return
    }
    const target = document.getElementById("menu")
    if (target) {
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 72)
      window.scrollTo(0, top)
      requestAnimationFrame(() => {
        const y = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 72)
        window.scrollTo(0, y)
      })
    }
  }

  const handleInstallPwa = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice.catch(() => {})
    setInstallPrompt(null)
  }

  const loadLiveMenu = useCallback(async () => {
    setLoadingMenu(true)
    setMenuError("")
    try {
      const res = await fetchMenu()
      setProduk(res.produk || [])
      setTokoBuka(res.toko_buka)
      setJamOperasional(res.jam_operasional || "")
      setBiayaPacking(res.biaya_packing || PACKING_FEE_DEFAULT)
    } catch (err) {
      setMenuError(
        err instanceof Error
          ? err.message
          : "Gagal memuat menu dari Google Apps Script."
      )
    } finally {
      setLoadingMenu(false)
    }
  }, [])

  const persistOrder = (order: OrderResult | null) => {
    setLastOrder(order)
    if (order) localStorage.setItem(ACTIVE_ORDER_KEY, JSON.stringify(order))
    else localStorage.removeItem(ACTIVE_ORDER_KEY)
  }

  const navigate = (path: string) => {
    window.history.pushState({}, "", path)
    setRoute(detectRoute())
    window.scrollTo({ top: 0 })
  }

  useEffect(() => {
    const onPop = () => setRoute(detectRoute())
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])

  useEffect(() => {
    if (route !== "/") return
    loadLiveMenu()
  }, [route, loadLiveMenu])

  if (route === "/dapur") {
    return <DapurPage onNavigate={navigate} />
  }

  if (route === "/admin") {
    return <AdminPage onNavigate={navigate} />
  }

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev))
    }, 2400)
  }

  const handleAdd = (p: Produk, varian = "") => {
    if (!tokoBuka || p.status === "habis") return
    const key = `${p.id}::${varian}`
    setCart((prev) => {
      const idx = prev.findIndex((it) => it.key === key)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = { ...next[idx], jumlah: next[idx].jumlah + 1 }
        return next
      }
      return [...prev, { key, produk: p, varian, jumlah: 1 }]
    })
    const wadah = p.jenis_visual === "gelas" ? "Gelas" : "Piring"
    showToast(`${p.nama}${varian ? ` (${varian})` : ""} masuk ke ${wadah}!`)
  }

  const handleUpdateQty = (produkId: string, varian: string, delta: number) => {
    const key = `${produkId}::${varian}`
    setCart((prev) =>
      prev
        .map((it) =>
          it.key === key ? { ...it, jumlah: it.jumlah + delta } : it
        )
        .filter((it) => it.jumlah > 0)
    )
  }

  const handleClearCart = () => setCart([])

  const totalItems = cart.reduce((sum, it) => sum + it.jumlah, 0)
  const subtotal = cart.reduce((sum, it) => sum + it.produk.harga * it.jumlah, 0)

  return (
    <div className="min-h-svh bg-[#0b1710] text-[#faf5ea]">
      {/* Floating Header */}
      <header className="fixed left-0 right-0 top-0 z-40 border-b border-white/10 bg-[#0b1710]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => scrollToSection("spesial")}
            className="flex cursor-pointer items-center gap-3 text-left"
          >
            <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-[#faf5ea] p-1 shadow">
              <img
                src="/logo-teras-ufaira.png"
                alt="Logo Teras Ufaira"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold tracking-wide text-[#faf5ea]">
                TERAS UFAIRA
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#a7b8ad]">
                <span
                  className={`inline-block h-1.5 w-1.5 rounded-full ${
                    tokoBuka ? "bg-[#3ddc84]" : "bg-[#dc4c3f]"
                  }`}
                />
                <span>
                  {tokoBuka
                    ? jamOperasional
                      ? `Buka • ${jamOperasional}`
                      : "Buka"
                    : "Toko Tutup"}
                </span>
              </div>
            </div>
          </button>

          <nav className="hidden items-center gap-2 text-xs font-semibold uppercase tracking-wider sm:flex">
            <button
              type="button"
              onClick={() => scrollToSection("spesial")}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase transition ${
                activeSection === "spesial"
                  ? "border-[#d4a853] bg-[#d4a853] text-[#0b1710]"
                  : "border-white/15 bg-[#122419] text-[#faf5ea] hover:border-[#d4a853] hover:text-[#d4a853]"
              }`}
            >
              Spesial
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("menu")}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase transition ${
                activeSection === "menu"
                  ? "border-[#d4a853] bg-[#d4a853] text-[#0b1710]"
                  : "border-white/15 bg-[#122419] text-[#faf5ea] hover:border-[#d4a853] hover:text-[#d4a853]"
              }`}
            >
              Daftar Menu
            </button>
          </nav>

          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#3ddc84]/40 bg-[#1e6b45]/30 px-3 py-1.5 text-[11px] font-bold text-[#9cf5c2] transition hover:bg-[#1e6b45]/50"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setStaffMenuOpen(true)}
              aria-label="Login Staf Admin dan Dapur"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-[#122419] px-3 text-xs font-bold text-[#dbe5de] transition hover:border-[#d4a853] hover:text-[#d4a853]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Staf</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Cari menu"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-white/15 bg-[#122419] text-[#faf5ea] transition hover:border-[#d4a853] hover:text-[#d4a853]"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#d4a853]/40 bg-[#122419] px-3.5 py-2 text-xs font-bold text-[#faf5ea] transition hover:border-[#d4a853] hover:bg-[#1a3324]"
            >
              <ShoppingBag className="h-4 w-4 text-[#d4a853]" />
              <span>{totalItems}</span>
              {totalItems > 0 && (
                <span className="hidden text-[#d4a853] sm:inline">
                  • {formatRupiah(subtotal)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Dish Orbit Carousel */}
      <main className="pt-16">
        {loadingMenu && produk.length === 0 ? (
          <MenuLoadingStage />
        ) : menuError && produk.length === 0 ? (
          <div className="flex min-h-[70svh] flex-col items-center justify-center gap-4 px-4 text-center">
            <div className="max-w-md rounded-3xl border border-[#dc4c3f]/40 bg-[#122419] p-6">
              <p className="text-base font-extrabold text-[#faf5ea]">
                Menu belum dapat dimuat
              </p>
              <p className="mt-2 text-xs text-[#ffb4ac]">{menuError}</p>
              <button
                type="button"
                onClick={loadLiveMenu}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#d4a853] px-5 py-2.5 text-xs font-extrabold text-[#0b1710] hover:bg-[#e1ba68]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Coba Lagi
              </button>
            </div>
          </div>
        ) : (
          <>
            <TerasUfairaCarousel
              produk={produk}
              onAddProduk={(p, varian = "") => handleAdd(p, varian)}
              onSearch={() => setSearchOpen(true)}
              onMenu={() => scrollToSection("menu")}
            />

            {/* Emerald & Gold Marquee Ticker */}
            <div
              aria-label="Info Teras Ufaira"
              className="overflow-hidden border-y border-[#d4a853]/30 bg-[#1e6b45] py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#faf5ea]"
            >
              <div className="tu-marquee-track">
                {[...TICKER_ITEMS, ...TICKER_ITEMS].map((text, idx) => (
                  <span key={idx} className="inline-flex items-center gap-4 px-6">
                    <span>{text}</span>
                    <span className="text-[#d4a853]">•</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Full Live Menu */}
            <MenuSection
              produk={produk}
              cart={cart}
              biayaPacking={biayaPacking}
              tokoBuka={tokoBuka}
              onAdd={handleAdd}
              onUpdateQty={handleUpdateQty}
            />
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#08120c] px-4 py-8 pb-24 text-center text-xs text-[#a7b8ad] sm:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="flex items-center gap-2 font-semibold text-[#faf5ea]">
            <UtensilsCrossed className="h-4 w-4 text-[#d4a853]" />
            <span>Teras Ufaira — Makan, Camilan &amp; Minuman Kekinian</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate("/dapur")}
              className="cursor-pointer hover:text-[#d4a853]"
            >
              Layar Dapur
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="cursor-pointer hover:text-[#d4a853]"
            >
              Panel Admin
            </button>
            <span>© {new Date().getFullYear()} MfyTech</span>
          </div>
        </div>
      </footer>

      {/* Sticky Mobile Total Bar (floats above bottom nav) */}
      {totalItems > 0 && (
        <div className="fixed bottom-[68px] left-3 right-3 z-30 sm:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full cursor-pointer items-center justify-between rounded-2xl bg-[#d4a853] px-4 py-3 text-xs font-extrabold text-[#0b1710] shadow-[0_14px_32px_-8px_rgba(0,0,0,0.65)]"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              {totalItems} item di Piring/Gelas
            </span>
            <span>{formatRupiah(subtotal)} →</span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Utama"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/15 bg-[#0b1710]/95 backdrop-blur-md sm:hidden"
      >
        <div className="grid grid-cols-4 px-2 py-1.5">
          <button
            type="button"
            onClick={() => scrollToSection("spesial")}
            className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
              activeSection === "spesial" ? "text-[#d4a853]" : "text-[#a7b8ad]"
            }`}
          >
            <Sparkles className="h-5 w-5" />
            <span>Spesial</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("menu")}
            className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
              activeSection === "menu" ? "text-[#d4a853]" : "text-[#a7b8ad]"
            }`}
          >
            <UtensilsCrossed className="h-5 w-5" />
            <span>Menu</span>
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-[#dbe5de]"
          >
            <Search className="h-5 w-5" />
            <span>Cari</span>
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold text-[#dbe5de]"
          >
            <ShoppingBag className="h-5 w-5" />
            {totalItems > 0 && (
              <span className="absolute right-4 top-0.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-[#d4a853] px-1 text-[9px] font-black text-[#0b1710]">
                {totalItems}
              </span>
            )}
            <span>Keranjang</span>
          </button>
        </div>
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-32 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#d4a853]/40 bg-[#122419]/95 px-5 py-2.5 text-xs font-bold text-[#faf5ea] shadow-xl backdrop-blur-md sm:bottom-6"
        >
          {toast}
        </div>
      )}

      {/* Search Modal */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        produk={produk}
        tokoBuka={tokoBuka}
        onAdd={handleAdd}
      />

      {/* Staff Login Switcher Modal (Admin / Dapur) */}
      {staffMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Pilih Login Staf"
          onClick={() => setStaffMenuOpen(false)}
        >
          <div
            className="relative w-full max-w-xs rounded-3xl border border-white/15 bg-[#0f2017] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setStaffMenuOpen(false)}
              aria-label="Tutup menu staf"
              className="absolute right-4 top-4 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/10 text-[#faf5ea] hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-base font-extrabold text-[#d4a853]">Login Staf</h3>
            <p className="mt-1 text-xs text-[#a7b8ad]">
              Pilih halaman pengelolaan Teras Ufaira.
            </p>
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setStaffMenuOpen(false)
                  navigate("/admin")
                }}
                className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-[#d4a853]/35 bg-[#122419] px-4 py-3 text-left transition hover:border-[#d4a853] hover:bg-[#1a3324]"
              >
                <ShieldCheck className="h-5 w-5 shrink-0 text-[#d4a853]" />
                <div>
                  <div className="text-sm font-bold text-[#faf5ea]">Panel Admin</div>
                  <div className="text-[11px] text-[#a7b8ad]">Menu, foto, toko &amp; laporan</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStaffMenuOpen(false)
                  navigate("/dapur")
                }}
                className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-[#3ddc84]/35 bg-[#122419] px-4 py-3 text-left transition hover:border-[#3ddc84] hover:bg-[#163022]"
              >
                <ChefHat className="h-5 w-5 shrink-0 text-[#72e0a5]" />
                <div>
                  <div className="text-sm font-bold text-[#faf5ea]">Layar Dapur (Koki)</div>
                  <div className="text-[11px] text-[#a7b8ad]">Antrean pesanan &amp; notifikasi</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Active Order Status Tracker */}
      {lastOrder && !cartOpen && (
        <OrderTrackerBanner
          order={lastOrder}
          onStatusUpdate={(status) => {
            setLastOrder((prev) => {
              if (!prev || prev.status === status) return prev
              const updated = { ...prev, status }
              localStorage.setItem(ACTIVE_ORDER_KEY, JSON.stringify(updated))
              return updated
            })
          }}
          onOpenDetail={() => setCartOpen(true)}
          onExpire={() => {
            persistOrder(null)
            showToast("Terima kasih telah memesan di Teras Ufaira!")
          }}
        />
      )}

      {/* Interactive Piring & Gelas Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        biayaPackingSetting={biayaPacking}
        tokoBuka={tokoBuka}
        onUpdateQty={handleUpdateQty}
        onClearCart={handleClearCart}
        onOrderSuccess={(order) => persistOrder(order)}
        lastOrder={lastOrder}
        onDismissOrder={() => persistOrder(null)}
      />
    </div>
  )
}

export default App
