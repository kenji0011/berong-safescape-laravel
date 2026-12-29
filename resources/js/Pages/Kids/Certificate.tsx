import React, { useRef, useState, useEffect, useMemo } from "react"
import { Head, Link } from "@inertiajs/react"
import DashboardLayout from "@/Layouts/DashboardLayout"
import {
  ChevronLeft,
  Download,
  Award,
  Loader2,
  Image as ImageIcon,
  Printer,
  Check,
  AlertCircle,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { playSound } from "@/lib/audio"
import { useAuth } from "@/lib/auth-context"

const CertificatePage = () => {
  const { user } = useAuth() as { user: { name: string } | null }
  const userName = user?.name || "Future Hero"
  const certificateRef = useRef<HTMLDivElement>(null)
  const [exportingType, setExportingType] = useState<"pdf" | "png" | null>(null)
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null)
  const [downloadError, setDownloadError] = useState<string | null>(null)

  useEffect(() => {
    playSound("/sounds/wingame.mp3", "notification")
  }, [])

  const formattedDate = useMemo(() => {
    const d = new Date()
    const monthNames = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ]
    const day = d.getDate()
    const getOrdinal = (n: number) => {
      const s = ["th", "st", "nd", "rd"]
      const v = n % 100
      return n + (s[(v - 20) % 10] || s[v] || s[0])
    }
    return `Given this ${getOrdinal(day)} day of ${monthNames[d.getMonth()]}, ${d.getFullYear()}`
  }, [])

  const captureCertificatePng = async () => {
    if (!certificateRef.current) throw new Error("Certificate not ready")
    const rect = certificateRef.current.getBoundingClientRect()
    // Ensure crisp high-res export even on narrow mobile screens
    const targetRatio = Math.min(4, Math.max(2, Math.ceil(1600 / Math.max(rect.width, 320))))
    const { toPng } = await import("html-to-image")
    return toPng(certificateRef.current, {
      quality: 1.0,
      pixelRatio: targetRatio,
      backgroundColor: "#ffffff",
      style: {
        transform: "none",
        margin: "0",
        borderRadius: "0",
      },
    })
  }

  const safeFileBase = `SafeScape_Certificate_${userName.trim().replace(/\s+/g, "_")}`

  const handleDownloadPdf = async () => {
    if (!certificateRef.current || exportingType) return
    playSound("/sounds/click.mp3", "general")
    setDownloadError(null)
    setDownloadSuccess(null)
    try {
      setExportingType("pdf")
      const [dataUrl, { default: JsPDF }] = await Promise.all([
        captureCertificatePng(),
        import("jspdf"),
      ])

      const pdf = new JsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      })
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      pdf.addImage(dataUrl, "PNG", 0, 0, pdfWidth, pdfHeight)
      pdf.save(`${safeFileBase}.pdf`)
      setDownloadSuccess("PDF certificate downloaded!")
    } catch (err) {
      console.error("Failed to generate PDF", err)
      setDownloadError("Could not generate the PDF. Please try again.")
    } finally {
      setExportingType(null)
    }
  }

  const handleDownloadPng = async () => {
    if (!certificateRef.current || exportingType) return
    playSound("/sounds/click.mp3", "general")
    setDownloadError(null)
    setDownloadSuccess(null)
    try {
      setExportingType("png")
      const dataUrl = await captureCertificatePng()
      const link = document.createElement("a")
      link.download = `${safeFileBase}.png`
      link.href = dataUrl
      link.click()
      setDownloadSuccess("Certificate image saved!")
    } catch (err) {
      console.error("Failed to save image", err)
      setDownloadError("Could not save the image. Please try again.")
    } finally {
      setExportingType(null)
    }
  }

  const handlePrint = async () => {
    if (!certificateRef.current || exportingType) return
    playSound("/sounds/click.mp3", "general")
    setDownloadError(null)
    try {
      setExportingType("png")
      const dataUrl = await captureCertificatePng()
      const printWindow = window.open("", "_blank")
      if (!printWindow) {
        setDownloadError("Pop-up blocked. Please download the PDF to print.")
        return
      }
      printWindow.document.write(`
        <!doctype html>
        <html>
          <head>
            <title>SafeScape Certificate - ${userName}</title>
            <style>
              @page { size: landscape; margin: 0; }
              body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #fff; }
              img { width: 100vw; height: auto; max-height: 100vh; object-fit: contain; display: block; }
            </style>
          </head>
          <body>
            <img src="${dataUrl}" onload="window.print(); window.close();" />
          </body>
        </html>
      `)
      printWindow.document.close()
    } catch (err) {
      console.error("Failed to print certificate", err)
      setDownloadError("Could not open print preview. Please download the PDF instead.")
    } finally {
      setExportingType(null)
    }
  }

  return (
    <>
      <Head title="Your Certificate | SafeScape" />
      <div className="-mt-[104px] sm:-mt-[120px] pt-[96px] sm:pt-[120px] min-h-[calc(100vh+104px)] sm:min-h-[calc(100vh+120px)] relative flex flex-col font-sans bg-[#f7f5f0] dark:bg-slate-950 bg-[radial-gradient(#e0d9cc_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:18px_18px] text-slate-900 dark:text-slate-100 transition-colors duration-300">
        <div className="relative z-10 w-full flex-1 max-w-5xl mx-auto px-3.5 sm:px-6 pt-2 pb-20 sm:py-6 flex flex-col gap-4 sm:gap-5">
          {/* Compact Warm Paper 3D Header */}
          <div className="bg-[#fffdf9] dark:bg-slate-900 rounded-[1.35rem] sm:rounded-[1.75rem] p-3.5 sm:p-5 border-[3px] border-[#e6e1d6] dark:border-slate-800 shadow-[0_5px_0_#d6cfc2] dark:shadow-[0_5px_0_#020617] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <Link
                href="/kids/safescape"
                aria-label="Back to Modules"
                className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl bg-[#f7f5f0] dark:bg-slate-800 border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#efeae0] dark:hover:bg-slate-700 active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-200"
              >
                <ChevronLeft className="h-5 w-5 stroke-[2.75]" />
              </Link>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="h-7 w-7 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 inline-flex items-center justify-center shrink-0">
                    <Award className="h-4 w-4 stroke-[2.5]" />
                  </span>
                  <h1 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-none truncate">
                    Congratulations, <span className="text-amber-600 dark:text-amber-400">Hero!</span>
                  </h1>
                </div>
                <p className="text-slate-600 dark:text-slate-400 font-semibold text-xs sm:text-sm mt-1 leading-snug">
                  Official Fire Safety Training Certificate awarded to{" "}
                  <span className="font-black text-slate-900 dark:text-white">{userName}</span>.
                </p>
              </div>
            </div>

            {/* Desktop Quick Actions right in header */}
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrint}
                disabled={exportingType !== null}
                title="Print Certificate"
                className="h-11 px-3.5 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800 hover:bg-[#efeae0] dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs uppercase tracking-wider border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] active:translate-y-[2px] active:shadow-none transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Printer className="h-4 w-4" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={exportingType !== null}
                className="h-11 px-4 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800 hover:bg-[#efeae0] dark:hover:bg-slate-700 text-slate-800 dark:text-white font-black text-xs uppercase tracking-wider border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] active:translate-y-[2px] active:shadow-none transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {exportingType === "png" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImageIcon className="h-4 w-4" />
                )}
                <span>Save PNG</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exportingType !== null}
                className="h-11 px-5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-white font-black text-xs uppercase tracking-wider shadow-[0_4px_0_#b45309] active:translate-y-[2px] active:shadow-none transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {exportingType === "pdf" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>{exportingType === "pdf" ? "Generating..." : "Download PDF"}</span>
              </button>
            </div>
          </div>

          {/* Inline Feedback Banners */}
          {downloadSuccess && (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
              <span className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <Check className="h-3 w-3 stroke-[3.5]" />
              </span>
              <span>{downloadSuccess}</span>
            </div>
          )}

          {downloadError && (
            <div className="bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
              <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
              <span>{downloadError}</span>
            </div>
          )}

          {/* Clean Single-Frame Certificate Showcase */}
          <div className="bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-800 rounded-[1.5rem] sm:rounded-[2rem] p-3 sm:p-5 lg:p-6 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617] flex flex-col items-center">
            <div
              ref={certificateRef}
              className="relative w-full max-w-[780px] select-none bg-white rounded-xl sm:rounded-2xl overflow-hidden border-2 border-[#e6e1d6] dark:border-slate-700 shadow-lg"
              style={{ aspectRatio: "1123/794", containerType: "inline-size" }}
            >
              <img
                src="/safescape_certificate.webp"
                alt="Official SafeScape Certificate of Completion"
                className="absolute inset-0 w-full h-full object-cover"
                crossOrigin="anonymous"
              />
              <div
                className="absolute inset-x-0 text-center flex justify-center items-center"
                style={{ top: "50%", transform: "translateY(-50%)" }}
              >
                <h2
                  className="font-bold text-[#1a1a2e] uppercase tracking-widest break-words px-6 sm:px-10"
                  style={{
                    fontFamily: "'Georgia', 'Times New Roman', serif",
                    fontSize: "clamp(0.7rem, 4.6cqw, 3.2rem)",
                  }}
                >
                  {userName}
                </h2>
              </div>
              <div
                className="absolute inset-x-0 text-center flex justify-center items-center"
                style={{ top: "78%", transform: "translateY(-50%)" }}
              >
                <p
                  className="text-[#333] font-medium"
                  style={{
                    fontFamily: "'Alice', 'Georgia', serif",
                    fontSize: "clamp(0.4rem, 1.8cqw, 1.15rem)",
                  }}
                >
                  {formattedDate}
                </p>
              </div>
            </div>

            {/* Mobile Primary & Secondary Actions */}
            <div className="sm:hidden w-full mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exportingType !== null}
                className={cn(
                  "w-full py-3.5 px-5 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:translate-y-[2px] active:shadow-none cursor-pointer",
                  exportingType === "pdf"
                    ? "bg-amber-300 text-amber-900 cursor-wait"
                    : "bg-amber-500 hover:bg-amber-400 text-white shadow-[0_4px_0_#b45309]"
                )}
              >
                {exportingType === "pdf" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>Download PDF</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={exportingType !== null}
                className="w-full py-3 px-5 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800 hover:bg-[#efeae0] dark:hover:bg-slate-700 text-slate-800 dark:text-white font-black text-xs uppercase tracking-wider border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {exportingType === "png" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImageIcon className="h-4 w-4" />
                )}
                <span>Save as Image (PNG)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

CertificatePage.layout = (page: React.ReactNode) => (
  <DashboardLayout>{page}</DashboardLayout>
)

export default CertificatePage
