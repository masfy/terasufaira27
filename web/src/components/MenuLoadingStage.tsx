export function MenuLoadingStage() {
  return (
    <div
      className="relative flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center overflow-hidden px-4 py-16"
      role="status"
      aria-live="polite"
      aria-label="Memuat menu Teras Ufaira"
    >
      {/* Ambient Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(212,168,83,0.16)_0%,rgba(30,107,69,0.12)_42%,transparent_72%)] blur-2xl" />
      </div>

      {/* Double Orbital Rings + Logo Centerpiece */}
      <div className="relative grid h-48 w-48 place-items-center sm:h-56 sm:w-56">
        {/* Outer Gold Orbit */}
        <div className="tu-orbit-ring absolute inset-0 rounded-full border border-[#d4a853]/30">
          <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-[#d4a853] shadow-[0_0_18px_rgba(212,168,83,0.9)]" />
          <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#faf5ea]/80" />
        </div>

        {/* Inner Emerald Orbit */}
        <div className="tu-orbit-ring-rev absolute inset-5 rounded-full border border-dashed border-[#3ddc84]/35">
          <span className="absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-[#3ddc84] shadow-[0_0_14px_rgba(61,220,132,0.85)]" />
        </div>

        {/* Pulsing Center Logo Badge */}
        <div className="relative grid h-24 w-24 place-items-center overflow-hidden rounded-3xl border border-[#d4a853]/40 bg-[#faf5ea] p-2.5 shadow-[0_18px_45px_-10px_rgba(0,0,0,0.65)] sm:h-28 sm:w-28">
          <img
            src="/logo-teras-ufaira.png"
            alt="Teras Ufaira"
            className="h-full w-full object-contain"
          />
        </div>
      </div>

      {/* Status Copy */}
      <div className="relative mt-8 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#d4a853]">
          Teras Ufaira
        </p>
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#faf5ea] sm:text-3xl">
          Menyiapkan Menu <span className="text-[#d4a853]">Spesial</span>
        </h2>
        <p className="mt-2 text-xs text-[#a7b8ad] sm:text-sm">
          Mengambil daftar menu, harga, dan ketersediaan terbaru dari dapur...
        </p>
      </div>

      {/* Shimmer Skeleton Grid Preview */}
      <div className="relative mt-12 grid w-full max-w-4xl grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-white/10 bg-[#122419]/80 p-3.5"
          >
            <div className="tu-shimmer mx-auto mb-3 h-20 w-20 rounded-full" />
            <div className="tu-shimmer h-3.5 w-3/4 rounded-full" />
            <div className="tu-shimmer mt-2 h-2.5 w-1/2 rounded-full" />
            <div className="mt-4 flex items-center justify-between">
              <div className="tu-shimmer h-4 w-16 rounded-full" />
              <div className="tu-shimmer h-7 w-7 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
