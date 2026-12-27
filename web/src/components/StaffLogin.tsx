import { useState } from "react"
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, ChefHat } from "lucide-react"
import { loginStaff, type StaffRole, type StaffSession } from "@/lib/api"

interface StaffLoginProps {
  title: string
  subtitle: string
  requiredRole: StaffRole
  onSuccess: (session: StaffSession) => void
  onBackHome: () => void
  onSwitchRole?: () => void
}

export function StaffLogin({
  title,
  subtitle,
  requiredRole,
  onSuccess,
  onBackHome,
  onSwitchRole,
}: StaffLoginProps) {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const sess = await loginStaff(username, password)
      if (requiredRole === "admin" && sess.peran !== "admin") {
        setError("Akun ini bukan akun Admin. Gunakan akun Admin untuk membuka Panel Admin.")
        setLoading(false)
        return
      }
      onSuccess(sess)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nama pengguna atau kata sandi salah.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-[#0b1710] px-4 py-10 text-[#faf5ea]">
      <div className="w-full max-w-sm">
        <button
          type="button"
          onClick={onBackHome}
          className="mb-6 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#a7b8ad] transition hover:text-[#d4a853]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Menu Pembeli
        </button>

        <div className="rounded-3xl border border-white/15 bg-[#122419] p-6 shadow-2xl sm:p-7">
          <div className="flex flex-col items-center text-center">
            <div className="grid h-14 w-14 place-items-center overflow-hidden rounded-2xl bg-[#faf5ea] p-1.5 shadow">
              <img
                src="/logo-teras-ufaira.png"
                alt="Logo Teras Ufaira"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#d4a853]/30 bg-[#d4a853]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#d4a853]">
              {requiredRole === "admin" ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <ChefHat className="h-3.5 w-3.5" />
              )}
              <span>{requiredRole === "admin" ? "Akses Admin" : "Akses Dapur"}</span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight">{title}</h1>
            <p className="mt-1 text-xs text-[#a7b8ad]">{subtitle}</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="staff-username"
                className="block text-xs font-bold uppercase tracking-wider text-[#a7b8ad]"
              >
                Nama Pengguna
              </label>
              <input
                id="staff-username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={requiredRole === "admin" ? "admin" : "dapur"}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1710] px-3.5 py-2.5 text-sm text-[#faf5ea] placeholder:text-[#a7b8ad]/50 focus:border-[#d4a853] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="block text-xs font-bold uppercase tracking-wider text-[#a7b8ad]"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1.5">
                <input
                  id="staff-password"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/15 bg-[#0b1710] px-3.5 py-2.5 pr-10 text-sm text-[#faf5ea] placeholder:text-[#a7b8ad]/50 focus:border-[#d4a853] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Tampilkan kata sandi"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#a7b8ad] hover:text-[#faf5ea]"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-[#dc4c3f]/40 bg-[#dc4c3f]/15 px-3 py-2 text-xs text-[#ffb4ac]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#d4a853] px-4 py-3 text-sm font-extrabold text-[#0b1710] transition hover:bg-[#e1ba68] disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {loading ? "Memverifikasi..." : "Masuk"}
            </button>
          </form>

          {onSwitchRole && (
            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="mb-2 text-center text-[11px] text-[#a7b8ad]">
                Salah halaman login?
              </p>
              <button
                type="button"
                onClick={onSwitchRole}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#1e6b45] bg-[#1e6b45]/25 px-4 py-2.5 text-xs font-bold text-[#9cf5c2] transition hover:bg-[#1e6b45]/45"
              >
                {requiredRole === "admin" ? (
                  <>
                    <ChefHat className="h-4 w-4" />
                    Beralih ke Login Dapur (Koki) →
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Beralih ke Login Panel Admin →
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
