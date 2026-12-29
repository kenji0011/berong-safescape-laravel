import React, { useEffect } from "react"
import { Head, Link } from "@inertiajs/react"
import { ChevronLeft, ChevronRight, Check, Info, Lock, Trophy } from "lucide-react"
import { cn } from "@/lib/utils"
import { ModuleNavigation } from "@/Components/module-navigation"
import { KidsModuleSkeleton } from "@/Components/dashboard-skeletons"
import { playSound } from "@/lib/audio"
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock"

/**
 * Safely normalizes boolean/string/number completion flags from legacy DB rows.
 */
export function isTruthyFlag(val: unknown): boolean {
  return val === true || val === "true" || val === 1 || val === "1"
}

export interface ModuleBadgeConfig {
  name: string
  image: string
  description: string
}

export interface ModuleToastState {
  msg: string
  type: "success" | "info"
}

interface KidsModuleLayoutProps {
  moduleNum: number
  moduleTitle: string
  completedModules: number[]
  progressPercent: number
  loading?: boolean
  badge: ModuleBadgeConfig
  showBadgeModal: boolean
  onCloseBadgeModal: () => void
  nextModuleUrl?: string
  nextModuleText?: string
  toast: ModuleToastState | null
  children: React.ReactNode
}

export function KidsModuleLayout({
  moduleNum,
  moduleTitle,
  completedModules,
  progressPercent,
  loading = false,
  badge,
  showBadgeModal,
  onCloseBadgeModal,
  nextModuleUrl,
  nextModuleText = "Next Module",
  toast,
  children,
}: KidsModuleLayoutProps) {
  useBodyScrollLock(showBadgeModal)

  useEffect(() => {
    if (showBadgeModal) {
      try {
        playSound("/sounds/finish.mp3", "notification")
      } catch {}
    }
  }, [showBadgeModal])

  const clampedProgress = Math.max(0, Math.min(100, Math.round(progressPercent)))

  return (
    <div className="module-page-wrapper -mt-[104px] sm:-mt-[120px] pt-[104px] sm:pt-[120px] min-h-[calc(100vh+104px)] sm:min-h-[calc(100vh+120px)] bg-[#f7f5f0] dark:bg-slate-950 bg-[radial-gradient(#e5e0d6_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] font-sans flex flex-col transition-colors duration-500">
      <Head title={`Module ${moduleNum}: ${moduleTitle} | SafeScape`} />

      {/* ── Minimal Sticky Sub-Header ── */}
      <div className="z-[50] sticky top-[92px] sm:top-[108px] ss-sub-header transition-all duration-300 w-full flex justify-center px-3 -mt-2 mb-4 sm:mb-6 pointer-events-none">
        <div className="bg-[#fffdf9]/92 dark:bg-slate-900/90 backdrop-blur-md border border-[#e6e1d6] dark:border-slate-800 py-2.5 sm:py-2 px-3 sm:px-3.5 shadow-md shadow-stone-900/5 dark:shadow-black/30 rounded-full w-max max-w-[95vw] flex flex-row items-center justify-between gap-2.5 sm:gap-4 transition-colors pointer-events-auto">
          <Link
            href="/kids/safescape"
            aria-label="Back to Course Hub"
            className="ss-back-button inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:h-auto sm:w-auto sm:px-3 sm:py-1.5 rounded-full text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-[#f2efe9] dark:hover:bg-slate-800/80 font-bold transition-colors text-xs sm:text-sm whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="h-5 w-5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Course Hub</span>
          </Link>

          <div className="h-5 sm:h-4 w-px bg-[#e6e1d6] dark:bg-slate-800 shrink-0" />

          <ModuleNavigation currentModule={moduleNum} completedModules={completedModules} />

          <div className="h-4 w-px bg-[#e6e1d6] dark:bg-slate-800 shrink-0 hidden sm:block" />

          <div className="hidden sm:flex items-center shrink-0">
            {clampedProgress === 100 ? (
              <DoneBadge label="Complete" />
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-[#f2efe9] dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-extrabold tabular-nums">
                {clampedProgress}%
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Main Module Content ── */}
      <div className="flex-1 relative">
        {loading && <KidsModuleSkeleton />}

        <div
          className={cn(
            "max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 md:py-10 space-y-8 sm:space-y-12 transition-opacity duration-500",
            loading ? "opacity-0" : "opacity-100"
          )}
        >
          {children}

          {/* Unified Footer */}
          <footer className="text-center py-8 border-t border-[#e6e1d6] dark:border-slate-800 transition-colors">
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-extrabold uppercase tracking-widest">
              SafeScape Intelligent Systems Project
            </p>
            <p className="text-slate-400 dark:text-slate-500 text-xs mt-1 font-semibold">
              Module {moduleNum}: {moduleTitle}
            </p>
          </footer>
        </div>
      </div>

      {/* ── Unified Badge Earned Modal (with direct Next Module CTA) ── */}
      {showBadgeModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm px-4 animate-in fade-in duration-300">
          <div className="bg-[#fffdf9] dark:bg-slate-900 rounded-[2rem] max-w-sm w-full p-7 sm:p-8 flex flex-col items-center text-center shadow-2xl border-[3px] border-amber-200 dark:border-amber-900/50 animate-in zoom-in-95 duration-300">
            <div className="h-24 w-24 bg-amber-50 dark:bg-amber-900/20 rounded-full border-4 border-amber-100 dark:border-amber-800 flex items-center justify-center mb-5 shadow-inner relative overflow-hidden">
              <img src={badge.image} alt={`${badge.name} Badge`} className="h-16 w-16 object-contain relative z-10 drop-shadow-md" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1.5">Badge Unlocked!</h2>
            <p className="text-amber-600 dark:text-amber-400 font-extrabold uppercase tracking-widest text-xs mb-3">
              {badge.name}
            </p>
            <p className="text-slate-600 dark:text-slate-300 text-sm font-medium mb-6 leading-relaxed">
              {badge.description}
            </p>

            <div className="w-full flex flex-col gap-2.5">
              {nextModuleUrl ? (
                <>
                  <Link
                    href={nextModuleUrl}
                    onClick={onCloseBadgeModal}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-white font-black px-6 py-3.5 rounded-2xl border-b-[4px] border-amber-700 active:border-b-0 active:translate-y-1 transition-all uppercase tracking-wider text-sm flex items-center justify-center gap-2"
                  >
                    {nextModuleText}
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={onCloseBadgeModal}
                    className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-extrabold px-5 py-3 rounded-xl text-xs uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Stay &amp; Review
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onCloseBadgeModal}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-white font-black px-6 py-3.5 rounded-2xl border-b-[4px] border-amber-700 active:border-b-0 active:translate-y-1 transition-all uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  Obtain Badge
                  <Trophy className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Unified Toast Notification ── */}
      {toast && (
        <div
          className={cn(
            "fixed top-20 left-1/2 -translate-x-1/2 right-auto bottom-auto md:top-28 md:right-8 md:left-auto md:translate-x-0 z-[200] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl text-slate-800 dark:text-white font-extrabold text-xs sm:text-sm transition-all animate-in fade-in slide-in-from-top-4 duration-300 bg-[#fffdf9] dark:bg-slate-900 border-[3px] w-max max-w-[90vw] md:max-w-md",
            toast.type === "success" ? "border-emerald-500" : "border-blue-500"
          )}
        >
          {toast.type === "success" ? (
            <Check className="h-5 w-5 stroke-[3] text-emerald-500 dark:text-emerald-400 shrink-0" />
          ) : (
            <Info className="h-5 w-5 text-blue-500 dark:text-blue-400 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  )
}

interface ModuleHeroProps {
  moduleNum: number
  title: string
  description: string
}

export function ModuleHero({ moduleNum: _moduleNum, title, description }: ModuleHeroProps) {
  return (
    <div className="text-center max-w-2xl mx-auto space-y-3 sm:space-y-4">
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white leading-[1.1] tracking-tight text-balance">
        {title}
      </h1>
      <p className="text-[15px] sm:text-[17px] text-slate-600 dark:text-slate-300 font-medium leading-[1.7] transition-colors">
        {description}
      </p>
    </div>
  )
}

export function DoneBadge({ className, label = "Done" }: { className?: string; label?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-extrabold shrink-0 select-none",
        className
      )}
    >
      <Check className="h-3.5 w-3.5 stroke-[3]" />
      {label}
    </span>
  )
}

interface ModuleSectionCardProps {
  stepBadge?: React.ReactNode
  badgeTone?: "amber" | "red"
  title?: string
  completed?: boolean
  locked?: boolean
  lockMessage?: string
  className?: string
  children: React.ReactNode
}

export function ModuleSectionCard({
  stepBadge,
  badgeTone = "amber",
  title,
  completed = false,
  locked = false,
  lockMessage = "Complete the previous section first",
  className,
  children,
}: ModuleSectionCardProps) {
  return (
    <section
      className={cn(
        "relative bg-[#fffdf9] dark:bg-slate-900 rounded-3xl border-[3px] border-[#e6e1d6] dark:border-slate-700/80 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] p-5 sm:p-6 md:p-8 transition-all duration-300 overflow-hidden",
        locked && "pointer-events-none select-none",
        className
      )}
    >
      {locked && (
        <div className="absolute inset-0 rounded-3xl bg-slate-950/35 dark:bg-slate-950/60 backdrop-blur-[3px] flex items-center justify-center z-20 p-4">
          <p className="inline-flex items-center gap-2 text-amber-700 dark:text-amber-300 font-extrabold text-sm sm:text-base bg-white dark:bg-slate-800 px-5 py-3 rounded-2xl border-2 border-amber-400 shadow-xl text-center max-w-[92%]">
            <Lock className="h-4 w-4 shrink-0" />
            <span>{lockMessage}</span>
          </p>
        </div>
      )}

      <div className={cn("transition-all duration-300", locked && "opacity-25 blur-[1px]")}>
        {(title || stepBadge || completed) && (
          <div className="flex items-center justify-between gap-3 mb-5 sm:mb-6">
            <div className="flex items-center gap-3 min-w-0">
              {stepBadge && (
                <span
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 border",
                    badgeTone === "red"
                      ? "bg-red-50 dark:bg-red-950/40 text-[#ff4b3e] border-red-200/70 dark:border-red-900/40 uppercase tracking-wider"
                      : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/80 dark:border-amber-800/60"
                  )}
                >
                  {stepBadge}
                </span>
              )}
              {title && (
                <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                  {title}
                </h2>
              )}
            </div>
            {completed && <DoneBadge />}
          </div>
        )}

        {children}
      </div>
    </section>
  )
}

interface ModuleVideoCardProps {
  videoSrc: string
  subtitleSrc: string
  watched: boolean
  onPlay: () => void
  caption?: string
}

export function ModuleVideoCard({
  videoSrc,
  subtitleSrc,
  watched,
  onPlay,
  caption = "Watch the video to continue",
}: ModuleVideoCardProps) {
  return (
    <ModuleSectionCard
      title="Watch the Intro Video"
      completed={watched}
    >
      <div className="w-full aspect-video bg-slate-950 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 relative">
        <video
          controls
          playsInline
          className="w-full h-full object-cover"
          onPlay={onPlay}
        >
          <source src={videoSrc} type="video/mp4" />
          <track kind="subtitles" src={subtitleSrc} srcLang="en" label="English" default />
          Your browser doesn't support HTML5 video.
        </video>
      </div>
      <p className="text-center text-slate-500 dark:text-slate-400 font-semibold text-xs sm:text-sm mt-4">
        {caption}
      </p>
    </ModuleSectionCard>
  )
}

interface SectionCompleteButtonProps {
  completed: boolean
  label: string
  onClick: () => void
  className?: string
}

export function SectionCompleteButton({
  completed,
  label,
  onClick,
  className,
}: SectionCompleteButtonProps) {
  if (completed) {
    return (
      <button
        type="button"
        disabled
        className={cn(
          "inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-full bg-emerald-500 text-white text-sm font-extrabold shadow-[0_4px_0_#047857] cursor-default select-none",
          className
        )}
      >
        <Check className="h-4 w-4 stroke-[3]" />
        Completed
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-full text-sm font-extrabold transition-all bg-[#ff4b3e] hover:bg-[#e83c30] text-white shadow-[0_4px_0_#b91c1c] active:translate-y-0.5 active:shadow-none cursor-pointer",
        className
      )}
    >
      {label}
    </button>
  )
}
