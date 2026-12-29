import React from "react"
import { Link } from "@inertiajs/react"
import { motion } from "motion/react"
import { ChevronLeft, RotateCw, Smartphone } from "lucide-react"

interface OrientationPromptProps {
  /** Target orientation to recommend to the user */
  target?: "landscape" | "portrait"
  /** Optional custom description override */
  description?: string
  /** Optional Inertia link to go back/exit */
  backHref?: string
  /** Optional click handler to go back/exit (takes precedence over backHref) */
  onBack?: () => void
  /** Label for the back button */
  backLabel?: string
  /** Optional dismiss handler (shows "Continue Anyway" button when provided) */
  onDismiss?: () => void
  /** Label for the dismiss button */
  dismissLabel?: string
  /** Optional z-index class override */
  zIndexClass?: string
}

export function OrientationPrompt({
  target = "landscape",
  description,
  backHref,
  onBack,
  backLabel = "Back",
  onDismiss,
  dismissLabel = "Play Anyway",
  zIndexClass = "z-[10001]",
}: OrientationPromptProps) {
  const isLandscapeTarget = target === "landscape"
  const message =
    description ||
    (isLandscapeTarget
      ? "Use your device in landscape mode for the best experience."
      : "Use your device in portrait mode for the best experience.")

  const backButtonClasses =
    "inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-900/90 hover:bg-slate-800 backdrop-blur-md text-white font-bold rounded-2xl border-2 border-slate-700/80 shadow-[0_3px_0_#020617] active:translate-y-[2px] active:shadow-none transition-all text-xs sm:text-sm cursor-pointer"

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-white select-none overflow-hidden overscroll-none`}
    >
      {/* Top-Left Back / Exit Action */}
      {(onBack || backHref) && (
        <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-[max(0.75rem,env(safe-area-inset-left))] z-10">
          {onBack ? (
            <button type="button" onClick={onBack} className={backButtonClasses}>
              <ChevronLeft className="h-4 w-4 stroke-[2.75]" />
              <span>{backLabel}</span>
            </button>
          ) : (
            <Link href={backHref!} className={backButtonClasses}>
              <ChevronLeft className="h-4 w-4 stroke-[2.75]" />
              <span>{backLabel}</span>
            </Link>
          )}
        </div>
      )}

      {/* Unified Animated Orientation Card */}
      <div className="w-full max-w-sm bg-slate-900/90 border-[3px] border-slate-800 rounded-[2rem] p-7 sm:p-8 shadow-[0_8px_0_#020617] flex flex-col items-center">
        <div className="relative w-20 h-20 rounded-3xl bg-orange-500/15 border-2 border-orange-500/30 flex items-center justify-center mb-5">
          <motion.div
            animate={{
              rotate: isLandscapeTarget ? [0, -90, -90, 0] : [-90, 0, 0, -90],
            }}
            transition={{
              duration: 2.4,
              repeat: Infinity,
              ease: "easeInOut",
              repeatDelay: 0.4,
            }}
            className="text-orange-400"
          >
            <Smartphone className="h-10 w-10 stroke-[1.75]" />
          </motion.div>
          <span className="absolute -top-2 -right-2 h-7 w-7 rounded-full bg-slate-900 border-2 border-orange-500/50 text-amber-400 flex items-center justify-center shadow-md">
            <RotateCw className="h-3.5 w-3.5" />
          </span>
        </div>

        <h2 className="text-2xl font-black uppercase tracking-tight text-white mb-2">
          Rotate Your Device
        </h2>

        <p className="text-slate-300 font-semibold text-sm sm:text-base leading-relaxed max-w-[260px]">
          {message}
        </p>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="mt-6 w-full py-3.5 px-6 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-black text-xs sm:text-sm uppercase tracking-wider border-2 border-slate-700 shadow-[0_4px_0_#020617] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
          >
            {dismissLabel}
          </button>
        )}
      </div>
    </div>
  )
}
