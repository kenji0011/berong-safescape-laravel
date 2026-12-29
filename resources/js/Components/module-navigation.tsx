import React from "react"
import { Link } from '@inertiajs/react'
import { cn } from "@/lib/utils"

interface ModuleNavigationProps {
  currentModule: number
  completedModules: number[]
}

export const ModuleNavigation = ({ currentModule, completedModules }: ModuleNavigationProps) => {
  return (
    <div className="flex items-center gap-1 sm:gap-1.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const isCurrent = n === currentModule
        const isCompleted = completedModules.includes(n)
        const isUnlocked = n === 1 || completedModules.includes(n - 1)
        
        return (
          <React.Fragment key={n}>
            <Link
              href={isUnlocked ? `/kids/safescape/${n}` : "#"}
              className={cn(
                "h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center text-xs font-black transition-all shrink-0 focus:outline-none",
                isCurrent
                  ? "bg-[#ff4b3e] text-white shadow-[0_3px_0_#b91c1c] -translate-y-0.5 pointer-events-none"
                  : isCompleted
                    ? "bg-emerald-500 text-white shadow-[0_3px_0_#047857] hover:-translate-y-0.5 hover:shadow-[0_4px_0_#047857] active:translate-y-0.5 active:shadow-none"
                    : isUnlocked
                      ? "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-[0_3px_0_#cbd5e1] dark:shadow-[0_3px_0_#0f172a] hover:-translate-y-0.5 hover:shadow-[0_4px_0_#cbd5e1] dark:hover:shadow-[0_4px_0_#0f172a] active:translate-y-0.5 active:shadow-none"
                      : "bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-600 shadow-[0_2px_0_#e2e8f0] dark:shadow-[0_2px_0_#0f172a] cursor-not-allowed opacity-65"
              )}
              onClick={(e) => {
                if (!isUnlocked) e.preventDefault()
              }}
            >
              {n}
            </Link>
            {n < 5 && (
              <div className={cn(
                "h-0.5 w-2.5 sm:w-5 rounded-full shrink-0 transition-colors",
                completedModules.includes(n) ? "bg-emerald-500/40" : "bg-slate-200 dark:bg-slate-800"
              )} />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}
