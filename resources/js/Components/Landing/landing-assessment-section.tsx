import { useState, useEffect, useRef, useCallback } from "react"
import { motion, useInView } from "motion/react"
import { router } from '@inertiajs/react'
import axios from 'axios'
import { Progress } from "@/Components/ui/progress"
import {
  ChevronRight,
  Check,
  Lock,
  Trophy,
  Loader2,
  X,
  Download,
  Shield,
  Award,
} from "lucide-react"
import { Dialog, DialogContent, DialogClose, DialogTitle } from "@/Components/ui/dialog"
import { useAuth } from "@/lib/auth-context"
import { AssessmentCardSkeleton } from "@/Components/dashboard-skeletons"

interface EligibilityData {
  eligible: boolean
  alreadyCompleted?: boolean
  reason: string
  requirements?: {
    minEngagementPoints: number
    minModulesCompleted: number
    minQuizzesCompleted: number
  }
  current?: {
    engagementPoints: number
    modulesCompleted: number
    quizzesCompleted: number
  }
  progress?: {
    engagementPoints: number
    modulesCompleted: number
    quizzesCompleted: number
  }
  preTestScore?: number
  postTestScore?: number
  completedAt?: string
  isAdult?: boolean
}

interface ServerUser {
  id: number
  name: string
  age?: number
  role: string
}

interface LandingAssessmentProps {
  serverUser?: ServerUser | null
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

function formatCertificateDate(dateString?: string): string {
  if (!dateString) return ""
  const d = new Date(dateString)
  if (Number.isNaN(d.getTime())) return ""
  const day = d.getDate()
  const suffixes = ["th", "st", "nd", "rd"]
  const v = day % 100
  const ordinal = day + (suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0])
  return `Given this ${ordinal} day of ${MONTH_NAMES[d.getMonth()]}, ${d.getFullYear()}`
}

function formatShortDate(dateString?: string): string {
  if (!dateString) return ""
  const d = new Date(dateString)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

export function LandingAssessmentSection({ serverUser }: LandingAssessmentProps = {}) {
  const { user: clientUser, isAuthenticated: clientIsAuthenticated, isLoading } = useAuth()

  const user = clientUser || (serverUser ? {
    ...serverUser,
    username: '',
    permissions: { accessKids: false, accessAdult: false, accessProfessional: false, isAdmin: false },
    isActive: true,
    createdAt: '',
  } as any : null)
  const isAuthenticated = clientIsAuthenticated || !!serverUser

  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [eligibility, setEligibility] = useState<EligibilityData | null>(null)
  const [showCertificate, setShowCertificate] = useState(false)
  const certificateRef = useRef<HTMLDivElement>(null)
  const sectionRef = useRef<HTMLDivElement>(null)
  const hasFetchedRef = useRef(false)
  const isInView = useInView(sectionRef, { once: true, margin: "-80px" })

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    if (!isInView || hasFetchedRef.current) return

    hasFetchedRef.current = true
    const controller = new AbortController()

    const fetchEligibility = async () => {
      try {
        setLoading(true)
        const response = await axios.get("/api/assessments/post-test-eligibility", {
          signal: controller.signal,
        })
        setEligibility(response.data)
      } catch (err: any) {
        if (axios.isCancel(err) || err?.response?.status === 401) return
        console.error("Failed to check eligibility", err)
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchEligibility()
    return () => controller.abort()
  }, [isAuthenticated, isInView])

  const downloadPDF = useCallback(async () => {
    if (!certificateRef.current) return

    try {
      setDownloading(true)
      const [{ toPng }, { default: JsPDF }] = await Promise.all([
        import("html-to-image"),
        import("jspdf"),
      ])

      const dataUrl = await toPng(certificateRef.current, {
        quality: 1.0,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        style: { transform: 'none', margin: '0' },
      })

      const pdf = new JsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      })

      pdf.addImage(
        dataUrl,
        'PNG',
        0,
        0,
        pdf.internal.pageSize.getWidth(),
        pdf.internal.pageSize.getHeight()
      )
      pdf.save(`SafeScape_Certificate_${user?.name?.replace(/\s+/g, '_') || 'Hero'}.pdf`)
    } catch (error) {
      console.error("Error generating PDF", error)
    } finally {
      setDownloading(false)
    }
  }, [user?.name])

  const handleStartClick = useCallback(() => {
    router.visit(isAuthenticated ? "/assessment/post-test" : "/login")
  }, [isAuthenticated])

  if (isLoading) {
    return (
      <div className="py-12 bg-transparent flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      </div>
    )
  }

  const completedDateShort = formatShortDate(eligibility?.completedAt)
  const hasPreTest = typeof eligibility?.preTestScore === "number"
  const modulesDone = eligibility?.current?.modulesCompleted ?? 0
  const modulesReq = eligibility?.requirements?.minModulesCompleted ?? 0
  const modulesComplete = modulesDone >= modulesReq && modulesReq > 0

  return (
    <motion.div
      ref={sectionRef}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="w-full bg-[#fffdf9] dark:bg-slate-900 rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-8 lg:p-10 border-[3px] border-[#e6e1d6] dark:border-slate-700/80 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] relative overflow-hidden transition-colors duration-300"
    >
      {/* Subtle Ambient Warm Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,75,62,0.07),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(245,158,11,0.06),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(255,75,62,0.09),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(245,158,11,0.06),transparent_55%)] pointer-events-none" />

      <div className="max-w-3xl mx-auto relative z-10">
        {/* Section Heading */}
        <div className="text-center mb-6 sm:mb-8">
          <p className="text-[#d60000] dark:text-rose-400 font-extrabold text-xs uppercase tracking-[0.2em] mb-2 select-none">
            Certification
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight text-balance">
            Become a SafeScape Hero
          </h2>
          <p className="text-sm sm:text-lg text-slate-600 dark:text-slate-400 font-medium max-w-xl mx-auto mt-2.5 leading-relaxed">
            Take the official post-test to validate your fire safety knowledge and earn your verified certificate.
          </p>
        </div>

        {/* Clean Split Assessment Card */}
        <div className="rounded-[1.5rem] sm:rounded-[1.75rem] border-2 border-[#e6e1d6] dark:border-slate-700/80 bg-[#f7f5f0]/70 dark:bg-slate-800/80 shadow-md overflow-hidden md:grid md:grid-cols-12">
          {/* Left Accent Column */}
          <div className="md:col-span-5 bg-gradient-to-br from-[#ff4b3e] to-[#d60000] p-6 sm:p-8 text-white flex flex-col justify-center items-center text-center relative overflow-hidden">
            <div className="w-14 h-14 bg-white/18 rounded-2xl flex items-center justify-center mb-3.5 border border-white/25 shadow-sm">
              <Trophy className="w-7 h-7 text-white" strokeWidth={2.5} />
            </div>
            <h3 className="text-2xl sm:text-[1.65rem] font-black tracking-tight leading-tight">
              Final Assessment
            </h3>
            <p className="text-white/85 text-xs sm:text-sm font-semibold mt-1.5 max-w-[200px] leading-snug">
              {eligibility?.alreadyCompleted
                ? completedDateShort
                  ? `Earned on ${completedDateShort}`
                  : "Verified BFP Certificate Unlocked"
                : "Post-Test & Verified Certificate"}
            </p>
          </div>

          {/* Right Action Column */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center bg-[#fffdf9] dark:bg-slate-800/95">
            {!isAuthenticated ? (
              <div className="space-y-4">
                <div>
                  <h4 className="text-xl font-black text-slate-900 dark:text-white">
                    Ready for the challenge?
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                    Sign in to track your progress and unlock the final certification exam.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleStartClick}
                  className="w-full h-12 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-extrabold rounded-xl shadow-[0_4px_0_#020617] dark:shadow-[0_4px_0_#0f172a] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
                >
                  <Shield className="h-4 w-4" strokeWidth={2.5} />
                  Sign In to Start
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ) : loading ? (
              <AssessmentCardSkeleton />
            ) : eligibility?.alreadyCompleted ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <h4 className="text-xl font-black text-slate-900 dark:text-white">
                    You&apos;re Certified!
                  </h4>
                  {typeof eligibility.postTestScore === "number" && (
                    <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 tabular-nums">
                      Score: {eligibility.postTestScore} / 15
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-emerald-50 dark:bg-emerald-500/12 rounded-xl border border-emerald-200/80 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-400">
                  <Check className="h-4 w-4 shrink-0" strokeWidth={3} />
                  <span className="text-sm font-bold">Assessment Completed</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleStartClick}
                    className="h-11 px-4 bg-[#f7f5f0] dark:bg-slate-700 hover:bg-[#efeae0] dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-extrabold rounded-xl border border-[#e6e1d6] dark:border-slate-600 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#0f172a] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
                  >
                    View Results
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCertificate(true)}
                    className="h-11 px-4 text-white bg-[#e11d48] hover:bg-rose-600 font-extrabold rounded-xl shadow-[0_3px_0_#9f1239] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-1.5 text-xs sm:text-sm cursor-pointer"
                  >
                    <Award className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                    View Certificate
                  </button>
                </div>
              </div>
            ) : eligibility?.eligible ? (
              <div className="space-y-4">
                <div>
                  <h4 className="text-xl font-black text-slate-900 dark:text-white">
                    Ready for Your Final Test
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                    You&apos;ve completed all prerequisites and can now take the post-test to earn your certificate.
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-extrabold">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  All requirements met
                </div>

                <button
                  type="button"
                  onClick={handleStartClick}
                  className="w-full h-12 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl shadow-[0_4px_0_#047857] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-1.5 text-sm cursor-pointer"
                >
                  Start Assessment
                  <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <h4 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Lock className="h-4 w-4 text-amber-500 shrink-0" strokeWidth={2.5} />
                  Unlock Requirements
                </h4>

                <div className="bg-[#f7f5f0] dark:bg-slate-900/60 p-4 rounded-xl border border-[#e6e1d6] dark:border-slate-700/70 space-y-3 text-sm">
                  {/* Pre-Test Requirement */}
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 h-5 w-5 rounded-full flex items-center justify-center shrink-0 ${
                        hasPreTest
                          ? "bg-emerald-500 text-white"
                          : "bg-[#e6e1d6] dark:bg-slate-800 text-slate-400"
                      }`}
                    >
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={`font-bold ${hasPreTest ? "text-slate-800 dark:text-slate-200" : "text-slate-500 dark:text-slate-400"}`}>
                        Complete Pre-Test Assessment
                      </p>
                      {!hasPreTest && (
                        <button
                          type="button"
                          onClick={() => router.visit('/assessment/pre-test')}
                          className="inline-flex items-center gap-0.5 text-orange-600 hover:text-orange-700 dark:text-orange-400 text-xs font-extrabold mt-0.5 cursor-pointer"
                        >
                          Take Pre-Test
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Modules Requirement (Kids Only) */}
                  {!eligibility?.isAdult && eligibility?.requirements && (
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 h-5 w-5 rounded-full flex items-center justify-center shrink-0 ${
                          modulesComplete
                            ? "bg-emerald-500 text-white"
                            : "bg-[#e6e1d6] dark:bg-slate-800 text-slate-400"
                        }`}
                      >
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className={`font-bold ${modulesComplete ? "text-slate-800 dark:text-slate-200" : "text-slate-500 dark:text-slate-400"}`}>
                          Complete Learning Modules
                        </p>
                        <div className="flex items-center gap-2.5 mt-1.5">
                          <Progress value={eligibility.progress?.modulesCompleted || 0} className="h-1.5 flex-1 max-w-[140px] bg-[#e6e1d6] dark:bg-slate-700" />
                          <span className="text-xs font-bold text-slate-400 tabular-nums">
                            {modulesDone} / {modulesReq}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => router.visit(user?.age && user.age < 18 ? "/kids" : "/adult")}
                  className="w-full h-11 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-extrabold rounded-xl shadow-[0_3px_0_#020617] dark:shadow-[0_3px_0_#0f172a] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-1.5 text-sm cursor-pointer"
                >
                  Continue Learning
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Certificate Modal — only mounts inner DOM when open */}
      <Dialog open={showCertificate} onOpenChange={setShowCertificate}>
        <DialogContent aria-describedby={undefined} className="max-w-[95vw] sm:max-w-4xl md:max-w-5xl w-full p-0 overflow-hidden bg-transparent border-none shadow-none">
          <DialogTitle className="sr-only">Certificate of Completion</DialogTitle>
          {showCertificate && (
            <div className="relative w-full bg-[#fffdf9] dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col items-center border-2 border-[#e6e1d6] dark:border-slate-700">
              <DialogClose asChild>
                <button
                  type="button"
                  aria-label="Close certificate"
                  disabled={downloading}
                  className="absolute top-3.5 right-3.5 z-20 bg-[#e11d48] hover:bg-rose-600 text-white rounded-full w-9 h-9 flex items-center justify-center transition-colors shadow-lg disabled:opacity-50 cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={2.5} />
                </button>
              </DialogClose>

              <div ref={certificateRef} className="relative w-full select-none bg-white" style={{ aspectRatio: '1123/794' }}>
                <img
                  src="/safescape_certificate.webp"
                  alt="Certificate Template"
                  className="absolute inset-0 w-full h-full object-contain"
                  crossOrigin="anonymous"
                />

                <div className="absolute inset-x-0 text-center flex justify-center items-center" style={{ top: '50%', transform: 'translateY(-50%)' }}>
                  <h2
                    className="text-[clamp(1rem,3vw,2.5rem)] font-bold text-[#1a1a2e] uppercase tracking-widest"
                    style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                  >
                    {user?.name || "Future Hero"}
                  </h2>
                </div>

                <div className="absolute inset-x-0 text-center flex justify-center items-center" style={{ top: '78%', transform: 'translateY(-50%)' }}>
                  <p
                    className="text-[clamp(0.6rem,1.5vw,1rem)] text-[#333]"
                    style={{ fontFamily: "'Alice', 'Georgia', serif" }}
                  >
                    {formatCertificateDate(eligibility?.completedAt)}
                  </p>
                </div>
              </div>

              <div className="bg-[#f7f5f0] dark:bg-slate-900 w-full p-4 border-t border-[#e6e1d6] dark:border-slate-800 flex justify-center items-center">
                <button
                  type="button"
                  onClick={downloadPDF}
                  disabled={downloading}
                  className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white px-6 h-11 rounded-xl font-extrabold text-sm shadow-[0_3px_0_#c2410c] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                >
                  {downloading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" strokeWidth={2.5} />
                      Download Certificate (PDF)
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
