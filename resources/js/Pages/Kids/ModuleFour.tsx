"use client"

import React, { useEffect, useState, useMemo, useRef, useCallback } from "react"
import { Check, HelpCircle, Lightbulb, Lock, Unlock } from "lucide-react"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"
import { cn } from "@/lib/utils"
import { AdaptiveQuiz } from "@/Components/AdaptiveQuiz"
import {
  KidsModuleLayout,
  ModuleHero,
  ModuleSectionCard,
  isTruthyFlag,
  type ModuleToastState,
} from "@/Components/Kids/KidsModuleShell"

interface SmokeCardData {
  step: string
  title: string
  image: string
  imageLeft?: boolean
  body: React.ReactNode
  callout?: React.ReactNode
  question: string
  choices: { label: string; isBest: boolean }[]
  answer: string
}

const SMOKE_CARDS: SmokeCardData[] = [
  {
    step: "4.1",
    title: "The Physics of Heat",
    image: "/modules/assets/images/card1_stratification.webp",
    body: (
      <p className="text-[15px] sm:text-[17px] text-slate-600 dark:text-slate-300 font-medium leading-[1.7]">
        Heat creates energy. Because hot air is lighter than cold air, it rises rapidly to the ceiling. This pushes the
        cooler, cleaner air down to the floor.
      </p>
    ),
    callout: (
      <div className="bg-emerald-50/75 dark:bg-emerald-950/25 p-4 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/40">
        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-extrabold uppercase tracking-wider mb-1">
          The Green Zone
        </p>
        <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 font-semibold">
          The safest air is 1-2 feet off the ground.
        </p>
      </div>
    ),
    question: "Why does hot air rise to the ceiling?",
    choices: [
      { label: "Because hot air is lighter than cold air", isBest: true },
      { label: "Because hot air is heavier than cold air", isBest: false },
    ],
    answer:
      "Hot air rises because it is lighter (less dense) than cold air. The heat makes air molecules move faster and spread apart!",
  },
  {
    step: "4.2",
    title: "The Toxic Cloud",
    image: "/modules/assets/images/card2_toxic.webp",
    imageLeft: true,
    body: (
      <p className="text-[15px] sm:text-[17px] text-slate-600 dark:text-slate-300 font-medium leading-[1.7]">
        Smoke isn't just dark air; it is full of toxic chemicals and particles. Breathing it in can make you sleepy,
        confused, or hurt your lungs instantly.
      </p>
    ),
    callout: (
      <p className="text-red-700 dark:text-red-400 font-semibold text-sm sm:text-[15px] bg-red-50/75 dark:bg-red-950/25 p-4 rounded-2xl border border-red-200/80 dark:border-red-900/40">
        “Most injuries in fires come from the smoke, not the flames.”
      </p>
    ),
    question: "What causes more injuries in a fire - flames or smoke?",
    choices: [
      { label: "Smoke", isBest: true },
      { label: "Flames", isBest: false },
    ],
    answer:
      "Smoke causes more injuries! It contains toxic gases like carbon monoxide that can knock you unconscious before flames even reach you.",
  },
  {
    step: "4.3",
    title: "Hands and Knees",
    image: "/modules/assets/images/card3_crawl.webp",
    body: (
      <>
        <p className="text-[15px] sm:text-[17px] text-slate-600 dark:text-slate-300 font-medium leading-[1.7]">
          Don't slither like a snake! Crawl on your hands and knees. This keeps your head in the 'Clean Air Zone' but
          allows you to move fast.
        </p>
        <ul className="space-y-2 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 font-medium">
          <li className="flex items-center gap-2.5">
            <Check className="h-4 w-4 text-emerald-500 shrink-0" /> Keep head slightly up to navigate.
          </li>
          <li className="flex items-center gap-2.5">
            <Check className="h-4 w-4 text-emerald-500 shrink-0" /> Move quickly but calmly.
          </li>
          <li className="flex items-center gap-2.5">
            <Check className="h-4 w-4 text-emerald-500 shrink-0" /> Stay near walls if visibility is zero.
          </li>
        </ul>
      </>
    ),
    question: "Why should you crawl on hands and knees instead of slithering on your belly?",
    choices: [
      { label: "It lets you move faster while staying in clean air", isBest: true },
      { label: "Because crawling makes you taller", isBest: false },
    ],
    answer:
      "Crawling on hands and knees lets you move faster while still keeping your head in the clean air zone near the floor. Slithering is too slow!",
  },
  {
    step: "4.4",
    title: "Pitch Black",
    image: "/modules/assets/images/card4_darkness.webp",
    imageLeft: true,
    body: (
      <>
        <p className="text-[15px] sm:text-[17px] text-slate-600 dark:text-slate-300 font-medium leading-[1.7]">
          In movies, smoke looks grey. In real life, smoke is{" "}
          <strong className="text-slate-900 dark:text-white font-extrabold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
            pitch black
          </strong>
          . You often cannot see your own hand in front of your face.
        </p>
        <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 font-semibold">
          Getting low helps you see the floorboards and exit paths.
        </p>
      </>
    ),
    question: "How is real smoke different from smoke you see in movies?",
    choices: [
      { label: "Real smoke is pitch black, not grey", isBest: true },
      { label: "Real smoke is bright and easy to see through", isBest: false },
    ],
    answer:
      "Real smoke is pitch black, not grey like in movies! You can't see anything - not even your own hand in front of your face.",
  },
  {
    step: "4.5",
    title: "Use a Filter",
    image: "/modules/assets/images/card5_filter.webp",
    body: (
      <p className="text-[15px] sm:text-[17px] text-slate-600 dark:text-slate-300 font-medium leading-[1.7]">
        If you can, pull your shirt up over your nose or use a cloth. This acts as a basic filter against large soot
        particles, helping you breathe a little easier.
      </p>
    ),
    callout: (
      <div className="bg-amber-50/70 dark:bg-amber-950/20 p-4 rounded-2xl border border-amber-200/80 dark:border-amber-900/40">
        <p className="text-xs text-amber-700 dark:text-amber-400 font-extrabold uppercase tracking-wider mb-1">
          Pro Tip
        </p>
        <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 font-semibold">
          Do not waste time looking for a wet towel. Just use your shirt and GO.
        </p>
      </div>
    ),
    question: "What can you use to cover your nose and mouth if you don't have a mask?",
    choices: [
      { label: "Pull your shirt or a cloth up over your nose", isBest: true },
      { label: "Stop to search the house for a wet towel", isBest: false },
    ],
    answer:
      "Your shirt! Just pull it up over your nose. Any cloth works as a basic filter against soot particles. Don't waste time looking for a wet towel - just GO!",
  },
]

const normalizeCardsArray = (raw: any, allDone: boolean): boolean[] => {
  if (Array.isArray(raw) && raw.length === 5) {
    return raw.map((v) => isTruthyFlag(v))
  }
  return allDone ? [true, true, true, true, true] : [false, false, false, false, false]
}

const ModuleFourPage = ({ moduleNum, initialProgress }: { moduleNum?: number; initialProgress?: any }) => {
  const currentModule = moduleNum || 4
  const m4Init = initialProgress?.sectionData?.module4 ?? {}
  const initAllCards = isTruthyFlag(m4Init.allCardsCompleted)

  // ── Persisted Progress State (exact legacy DB keys preserved) ──
  const [cardsCompleted, setCardsCompleted] = useState<boolean[]>(
    normalizeCardsArray(m4Init.cardsCompleted, initAllCards)
  )
  const [pickedChoice, setPickedChoice] = useState<Record<number, number>>({})
  const [quizPassed, setQuizPassed] = useState(
    isTruthyFlag(m4Init.quizPassed) || isTruthyFlag(m4Init.finalCheckPassed)
  )
  const [quizScore, setQuizScore] = useState<number | null>(
    m4Init.quizScore !== undefined && m4Init.quizScore !== null ? Number(m4Init.quizScore) : null
  )
  const [quizAnswers, setQuizAnswers] = useState<(number | null)[]>(m4Init.quizAnswers || [])
  const [quizQuestions, setQuizQuestions] = useState<any[]>(m4Init.quizQuestions || [])

  const [moduleCompleted, setModuleCompleted] = useState(
    initialProgress?.completedModules?.includes(currentModule) || false
  )
  const [completedModules, setCompletedModules] = useState<number[]>(initialProgress?.completedModules || [])
  const [moduleLoading, setModuleLoading] = useState(!initialProgress)
  const [showBadgeModal, setShowBadgeModal] = useState(false)
  const [toast, setToast] = useState<ModuleToastState | null>(null)

  const badgeAwardedRef = useRef(false)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showToast = useCallback((msg: string, type: "success" | "info" = "success") => {
    setToast({ msg, type })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(null), 3000)
  }, [])

  const saveSectionPatch = useCallback(
    async (patch: Record<string, any>, completed = false) => {
      try {
        await axios.post("/api/kids/safescape", {
          moduleNum: currentModule,
          sectionData: patch,
          completed,
        })
      } catch (err: any) {
        console.error("Failed to sync Module 4 progress:", err.response?.data || err.message)
      }
    },
    [currentModule]
  )

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get("/api/kids/safescape")
        const data = res.data
        const m4 = data.sectionData?.module4 ?? {}
        const allDone = isTruthyFlag(m4.allCardsCompleted)
        setCardsCompleted(normalizeCardsArray(m4.cardsCompleted, allDone))
        if (isTruthyFlag(m4.quizPassed) || isTruthyFlag(m4.finalCheckPassed)) setQuizPassed(true)
        if (m4.quizAnswers) setQuizAnswers(m4.quizAnswers)
        if (m4.quizQuestions) setQuizQuestions(m4.quizQuestions)
        if (m4.quizScore !== undefined && m4.quizScore !== null) setQuizScore(Number(m4.quizScore))
        if (data.completedModules) setCompletedModules(data.completedModules)
        if (data.completedModules?.includes(currentModule)) setModuleCompleted(true)
      } catch (err) {
        console.error("Failed to load Module 4 state:", err)
      } finally {
        setModuleLoading(false)
      }
    }
    load()
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [currentModule])

  useEffect(() => {
    if (moduleCompleted && !badgeAwardedRef.current) {
      badgeAwardedRef.current = true
      axios
        .post("/api/badges/award", {
          badge_id: `module_${currentModule}`,
          badge_name: "Low & Go!",
          badge_icon: "/badges/low_hall.webp?v=2",
        })
        .catch((err: any) => {
          console.error("Failed to award Module 4 badge:", err.response?.data || err.message)
        })
    }
  }, [moduleCompleted, currentModule])

  const cardsDoneCount = useMemo(() => cardsCompleted.filter(Boolean).length, [cardsCompleted])
  const allCardsCompleted = cardsDoneCount === 5

  // Matches KidsController (5 cards + quiz = 6 steps)
  const progressPercent = useMemo(() => {
    if (moduleCompleted) return 100
    const quizStep = quizPassed ? 1 : 0
    return Math.round(((cardsDoneCount + quizStep) / 6) * 100)
  }, [cardsDoneCount, quizPassed, moduleCompleted])

  const handleSelectCardChoice = (cardIdx: number, choiceIdx: number) => {
    setPickedChoice((prev) => ({ ...prev, [cardIdx]: choiceIdx }))
    if (cardsCompleted[cardIdx]) return

    const next = [...cardsCompleted]
    next[cardIdx] = true
    const allNowDone = next.every(Boolean)
    setCardsCompleted(next)

    saveSectionPatch({
      cardsCompleted: next,
      allCardsCompleted: allNowDone,
    })
    showToast(allNowDone ? "All 5 cards complete! Final quiz unlocked!" : `Card ${cardIdx + 1} complete!`)
  }

  return (
    <KidsModuleLayout
      moduleNum={currentModule}
      moduleTitle="Get Low and Go!"
      completedModules={completedModules}
      progressPercent={progressPercent}
      loading={moduleLoading}
      badge={{
        name: "Low & Go!",
        image: "/badges/low_hall.webp?v=2",
        description:
          "Congratulations! You've learned the Smoke Crawling technique and earned your Low & Go! badge.",
      }}
      showBadgeModal={showBadgeModal}
      onCloseBadgeModal={() => setShowBadgeModal(false)}
      nextModuleUrl="/kids/safescape/5"
      nextModuleText="Go to Module 5"
      toast={toast}
    >
      {/* ── Hero ── */}
      <ModuleHero
        moduleNum={4}
        title="Get Low and Go!"
        description="Fire creates more than just flames. It creates a dark, toxic enemy called smoke. Learn the physics of why staying low is the only way to survive."
      />

      {/* ── Clean Card Progress Strip ── */}
      <div className="max-w-lg mx-auto bg-[#fffdf9] dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border-[3px] border-[#e6e1d6] dark:border-slate-700/80 shadow-[0_6px_0_#d6cfc2] dark:shadow-[0_6px_0_#1e293b] flex items-center gap-4">
        <div
          className={cn(
            "h-11 w-11 rounded-xl flex items-center justify-center shrink-0 border",
            allCardsCompleted
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/50 text-emerald-600 dark:text-emerald-400"
              : "bg-amber-50 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/50 text-amber-600 dark:text-amber-400"
          )}
        >
          {allCardsCompleted ? <Unlock className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h3 className="text-slate-900 dark:text-white font-extrabold text-sm leading-tight truncate">
              {allCardsCompleted ? "Final Check Unlocked!" : "Unlock the Final Check"}
            </h3>
            <span className="text-slate-700 dark:text-slate-300 font-extrabold text-sm tabular-nums shrink-0">
              <span className={allCardsCompleted ? "text-emerald-600 dark:text-emerald-400" : "text-[#ff4b3e]"}>
                {cardsDoneCount}
              </span>{" "}
              / 5 cards
            </span>
          </div>
          <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                allCardsCompleted ? "bg-emerald-500" : "bg-[#ff4b3e]"
              )}
              style={{ width: `${(cardsDoneCount / 5) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── 5 Smoke Physics Cards (Kid-friendly Tap-to-Guess + BFP Answer Reveal) ── */}
      {SMOKE_CARDS.map((card, idx) => {
        const isDone = cardsCompleted[idx]
        const selectedIdx = pickedChoice[idx]

        return (
          <ModuleSectionCard key={card.step} stepBadge={card.step} title={card.title} completed={isDone}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-10 items-center">
              {/* Illustration Column */}
              <div className={cn("md:col-span-5", card.imageLeft ? "order-2 md:order-1" : "order-2 md:order-2")}>
                <div className="bg-slate-50/70 dark:bg-slate-950/60 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-center">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-full h-auto max-h-72 object-contain rounded-xl"
                  />
                </div>
              </div>

              {/* Lesson + Tap-to-Answer Column */}
              <div className={cn("md:col-span-7 space-y-5", card.imageLeft ? "order-1 md:order-2" : "order-1 md:order-1")}>
                {card.body}
                {card.callout}

                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <p className="text-xs text-amber-700 dark:text-amber-400 font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                    <HelpCircle className="h-3.5 w-3.5" />
                    Think About It
                  </p>
                  <p className="text-slate-900 dark:text-white font-bold text-[15px] sm:text-base">{card.question}</p>

                  {/* Kid-friendly tap choices (no typing barrier!) */}
                  <div className="grid grid-cols-1 gap-2.5">
                    {card.choices.map((choice, cIdx) => {
                      const isPicked = selectedIdx === cIdx
                      const showResult = isDone
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => handleSelectCardChoice(idx, cIdx)}
                          className={cn(
                            "w-full text-left min-h-[46px] px-4 py-3 rounded-xl border-2 font-bold text-sm transition-all flex items-center justify-between gap-3 cursor-pointer",
                            showResult
                              ? choice.isBest
                                ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400 text-emerald-900 dark:text-emerald-200"
                                : isPicked
                                ? "bg-red-50 dark:bg-red-950/30 border-red-300 text-red-800 dark:text-red-300"
                                : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 opacity-60"
                              : "bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-amber-400 hover:bg-amber-50/50 dark:hover:bg-amber-950/20 active:scale-[0.99]"
                          )}
                        >
                          <span>{choice.label}</span>
                          {showResult && choice.isBest && (
                            <Check className="h-4 w-4 stroke-[3] text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                        </button>
                      )
                    })}
                  </div>

                  {/* BFP Answer Reveal */}
                  {isDone && (
                    <div className="bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl p-4 animate-in fade-in slide-in-from-top-1 duration-200">
                      <p className="text-emerald-700 dark:text-emerald-400 text-xs font-extrabold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                        <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                        Answer
                      </p>
                      <p className="text-slate-700 dark:text-slate-300 text-sm font-medium leading-relaxed">
                        {card.answer}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </ModuleSectionCard>
        )
      })}

      {/* ── Adaptive Quiz ── */}
      <AdaptiveQuiz
        moduleNumber={currentModule}
        isLocked={!allCardsCompleted}
        lockMessage="Complete all 5 Smoke Physics cards above first"
        initialQuizPassed={quizPassed}
        initialQuizScore={quizScore ?? undefined}
        initialQuizAnswers={quizAnswers}
        initialQuizQuestions={quizQuestions.length > 0 ? quizQuestions : initialProgress?.sectionData?.module4?.quizQuestions}
        onComplete={(score) => {
          const wasCompleted = moduleCompleted
          setQuizPassed(true)
          setQuizScore(score)
          setModuleCompleted(true)
          setCompletedModules((prev) => (prev.includes(currentModule) ? prev : [...prev, currentModule]))
          if (!wasCompleted) setShowBadgeModal(true)
        }}
        nextModuleUrl="/kids/safescape/5"
        nextModuleText="Go to Module 5"
      />
    </KidsModuleLayout>
  )
}

ModuleFourPage.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>

export default ModuleFourPage
