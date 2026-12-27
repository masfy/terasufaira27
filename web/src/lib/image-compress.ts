export interface CompressedImagePayload {
  base64: string
  mime_type: "image/jpeg" | "image/png" | "image/webp"
  nama_file: string
  preview_url: string
}

/**
 * Mengompres foto dari HP/galeri di browser menggunakan HTML5 Canvas
 * sebelum dikirim ke Apps Script (`admin_upload_foto`), sesuai PRD v1.2:
 * - Foto menu: maks 800×800 px, JPEG kualitas 0.78 (<250 KB)
 * - QRIS: maks 1000×1000 px, PNG/JPEG
 */
export function compressImageToBase64(
  file: File,
  options?: { maxDim?: number; quality?: number; keepPng?: boolean }
): Promise<CompressedImagePayload> {
  const maxDim = options?.maxDim ?? 800
  const quality = options?.quality ?? 0.78
  const usePng = Boolean(options?.keepPng && file.type === "image/png")

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error("File bukan gambar yang valid."))
      img.onload = () => {
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width)
            width = maxDim
          } else {
            width = Math.round((width * maxDim) / height)
            height = maxDim
          }
        }

        const canvas = document.createElement("canvas")
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          reject(new Error("Canvas tidak didukung di browser ini."))
          return
        }

        if (!usePng) {
          ctx.fillStyle = "#ffffff"
          ctx.fillRect(0, 0, width, height)
        }
        ctx.drawImage(img, 0, 0, width, height)

        const mimeType: "image/jpeg" | "image/png" = usePng ? "image/png" : "image/jpeg"
        const dataUrl = canvas.toDataURL(mimeType, usePng ? undefined : quality)
        const base64 = dataUrl.split(",")[1] || ""
        const ext = usePng ? "png" : "jpg"
        const safeBase = (file.name || "foto")
          .replace(/\.[^/.]+$/, "")
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .slice(0, 32)

        resolve({
          base64,
          mime_type: mimeType,
          nama_file: `${safeBase}_${Date.now()}.${ext}`,
          preview_url: dataUrl,
        })
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}
