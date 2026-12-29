"use client"

import React, { useEffect, useMemo } from "react"
import { Head, Link } from "@inertiajs/react"
import { ChevronLeft, Trophy } from "lucide-react"
import { ContentGrid } from "@/Components/content-grid"
import type { ContentCardData } from "@/Components/content-card"
import DashboardLayout from "@/Layouts/DashboardLayout"

interface ChallengesProps {
  progress?: {
    completedModules: number[]
    earnedBadges: any[]
  }
}

const KidsChallengesPage = ({ progress }: ChallengesProps) => {
  const earnedBadgeIds = useMemo(() => {
    return progress?.earnedBadges?.map((b) => b.badge_id) || []
  }, [progress?.earnedBadges])

  const challenges: ContentCardData[] = useMemo(
    () => [
      {
        id: "activity-1",
        title: "Fire Safety Quiz",
        description: "Test your knowledge with fun questions and earn your Quiz Hero badge!",
        type: "activity",
        imageUrl: "/fire_safety_quiz.webp",
        href: "/kids/quiz",
        difficulty: "medium",
        category: "activities",
        isCompleted: earnedBadgeIds.includes("quiz_hero"),
        badgeImageUrl: "/badges/quiz_hall.webp?v=2",
        badgeName: "Quiz Hero",
        badgeHint: "Score 100% on the Fire Safety Quiz.",
      },
      {
        id: "activity-2",
        title: "Memory Game",
        description: "Match fire safety symbols and tools to sharpen your hero senses!",
        type: "activity",
        imageUrl: "/memory_game.webp",
        href: "/kids/memory-game",
        difficulty: "easy",
        category: "activities",
        isCompleted: earnedBadgeIds.includes("memory_master"),
        badgeImageUrl: "/badges/memory_hall.webp?v=2",
        badgeName: "Memory Master",
        badgeHint: "Finish the Memory Match game to earn this badge.",
      },
      {
        id: "activity-3",
        title: "The Smoke Crawl",
        description: "Stay low and find your way out of the smoke-filled maze!",
        type: "activity",
        imageUrl: "/smoke_crawl.webp",
        href: "/kids/smoke-crawl",
        difficulty: "hard",
        category: "activities",
        isCompleted: earnedBadgeIds.includes("smoke_scout"),
        badgeImageUrl: "/badges/smoke_hall.webp?v=2",
        badgeName: "Smoke Scout",
        badgeHint: "Stay low and escape the smoke-filled maze!",
      },
      {
        id: "activity-7",
        title: "Hot or Not?",
        description: "Can you spot the difference between safe toys and dangerous tools?",
        type: "activity",
        imageUrl: "/hotornot.webp",
        href: "/kids/hot-or-not",
        difficulty: "easy",
        category: "activities",
        isCompleted: earnedBadgeIds.includes("safety_scout"),
        badgeImageUrl: "/badges/safety_hall.webp?v=2",
        badgeName: "Safety Scout",
        badgeHint: "Correctly sort all hot tools and safe toys in Hot or Not?",
      },
      {
        id: "activity-8",
        title: "Hazard Blitz",
        description: "Fast-paced action! Neutralize falling hazards before they hit the floor. Watch out for safety gear!",
        type: "activity",
        imageUrl: "/hazard_blitz.webp",
        href: "/kids/hazard-blitz",
        difficulty: "medium",
        category: "activities",
        isCompleted: earnedBadgeIds.includes("hazard_hero"),
        badgeImageUrl: "/badges/hazard_hall.webp?v=2",
        badgeName: "Hazard Hero",
        badgeHint: "Neutralize hazards and reach 500 points in Hazard Blitz.",
      },
      {
        id: "activity-9",
        title: "3D Hazard Hunt",
        description: "Explore a 3D room, identify dangerous fire hazards, and clear the area before time runs out!",
        type: "activity",
        imageUrl: "/hazard_hunt_pr.webp",
        href: "/game",
        difficulty: "medium",
        category: "activities",
        isCompleted: false,
        badgeLabel: "Early Access",
      },
    ],
    [earnedBadgeIds]
  )

  const badgeGames = useMemo(
    () => challenges.filter((c) => c.badgeLabel !== "Early Access"),
    [challenges]
  )
  const completedCount = useMemo(
    () => badgeGames.filter((c) => c.isCompleted).length,
    [badgeGames]
  )

  // Track and restore scroll position on Challenges page
  useEffect(() => {
    let hasUserInteracted = false

    const markUserInteracted = () => {
      hasUserInteracted = true
    }

    const handleScroll = () => {
      sessionStorage.setItem("safescape_challenges_scroll", window.scrollY.toString())
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    window.addEventListener("wheel", markUserInteracted, { passive: true })
    window.addEventListener("touchstart", markUserInteracted, { passive: true })
    window.addEventListener("pointerdown", markUserInteracted, { passive: true })
    window.addEventListener("keydown", markUserInteracted, { passive: true })

    const savedScroll = sessionStorage.getItem("safescape_challenges_scroll")
    if (savedScroll) {
      const targetY = parseInt(savedScroll, 10)
      if (!isNaN(targetY) && targetY > 0) {
        const restore = () => {
          if (!hasUserInteracted) {
            window.scrollTo({ top: targetY, behavior: "instant" as ScrollBehavior })
          }
        }
        restore()
        requestAnimationFrame(restore)
      }
    }

    return () => {
      window.removeEventListener("scroll", handleScroll)
      window.removeEventListener("wheel", markUserInteracted)
      window.removeEventListener("touchstart", markUserInteracted)
      window.removeEventListener("pointerdown", markUserInteracted)
      window.removeEventListener("keydown", markUserInteracted)
    }
  }, [])

  return (
    <>
      <Head title="Mini Games | SafeScape" />
      <div className="-mt-[104px] sm:-mt-[120px] pt-[96px] sm:pt-[120px] min-h-[calc(100vh+104px)] sm:min-h-[calc(100vh+120px)] relative bg-[#f7f5f0] dark:bg-slate-950 bg-[radial-gradient(#e0d9cc_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:18px_18px] transition-colors duration-300 font-sans flex flex-col">
        <div className="relative z-10 w-full flex-1">
          <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2 pb-24 sm:py-8">
            {/* Warm Paper 3D Header */}
            <div className="relative mb-4 sm:mb-8 bg-[#fffdf9] dark:bg-slate-900 rounded-[1.35rem] sm:rounded-[2rem] p-3.5 sm:p-6 border-[3px] border-[#e6e1d6] dark:border-slate-800 shadow-[0_5px_0_#d6cfc2] sm:shadow-[0_6px_0_#d6cfc2] dark:shadow-[0_5px_0_#020617] overflow-hidden transition-colors">
              <div className="flex items-center justify-between gap-3 relative z-10">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <Link
                    href="/kids"
                    aria-label="Back to Kids Dashboard"
                    className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-[#f7f5f0] dark:bg-slate-800 border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#f0ece3] dark:hover:bg-slate-700 active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-200"
                  >
                    <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.75]" />
                  </Link>

                  <div className="min-w-0">
                    <h1 className="text-xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight uppercase leading-none">
                      Mini <span className="text-blue-600 dark:text-blue-400">Games</span>
                    </h1>
                    <p className="hidden sm:block text-slate-600 dark:text-slate-400 font-semibold text-sm md:text-base mt-1.5 leading-snug max-w-xl">
                      Pick a game below and practice your fire safety skills to earn every badge!
                    </p>
                  </div>
                </div>

                {/* Compact Progress Pill */}
                <div className="flex items-center gap-2 sm:gap-3 bg-[#f7f5f0] dark:bg-slate-800/90 px-2.5 py-1.5 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-700 shrink-0">
                  <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg sm:rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.5]" />
                  </div>
                  <div className="leading-tight">
                    <div className="hidden sm:block text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Badges Earned
                    </div>
                    <div className="text-xs sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
                      {completedCount}/{badgeGames.length}
                    </div>
                  </div>
                </div>
              </div>
              <p className="sm:hidden text-slate-600 dark:text-slate-400 font-semibold text-xs mt-2.5 leading-snug">
                Pick a game below and earn every fire safety badge!
              </p>
            </div>

            {/* Challenges Grid */}
            <ContentGrid
              contents={challenges}
              variant="grid"
              emptyMessage="More challenges coming soon!"
            />
          </main>
        </div>
      </div>
    </>
  )
}

KidsChallengesPage.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>

export default KidsChallengesPage
