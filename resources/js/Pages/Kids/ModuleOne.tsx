"use client"

import React, { useState, useEffect, useMemo, useRef } from "react"
import { Flame, Trees, Wind, Hand, Siren, RotateCcw, Info } from "lucide-react"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"
import { cn } from "@/lib/utils"
import { playSound } from "@/lib/audio"
import { AdaptiveQuiz } from "@/Components/AdaptiveQuiz"
import { PassSimulator } from "@/Components/PassSimulator"
import {
  KidsModuleLayout,
  ModuleHero,
  ModuleSectionCard,
  ModuleVideoCard,
  SectionCompleteButton,
  isTruthyFlag,
  type ModuleToastState,
} from "@/Components/Kids/KidsModuleShell"

type LabItem = {
  id: string
  label: string
  role: string
  hint: string
  accentBorder: string
  accentBg: string
  accentIconBg: string
  accentText: string
  image: string
  correct: boolean
}

const LAB_ITEMS: LabItem[] = [
  {
    id: "wood",
    label: "Wood",
    role: "Fuel",
    hint: "Something that burns",
    accentBorder: "border-amber-300 dark:border-amber-700/80 hover:border-amber-500",
    accentBg: "bg-amber-50/70 dark:bg-amber-950/25",
    accentIconBg: "bg-amber-100 dark:bg-amber-900/50",
    accentText: "text-amber-700 dark:text-amber-400",
    image: "/modules/assets/images/wood.webp",
    correct: true,
  },
  {
    id: "spark",
    label: "Spark",
    role: "Heat",
    hint: "Starts the flame",
    accentBorder: "border-red-300 dark:border-red-700/80 hover:border-red-500",
    accentBg: "bg-red-50/70 dark:bg-red-950/25",
    accentIconBg: "bg-red-100 dark:bg-red-900/50",
    accentText: "text-red-700 dark:text-red-400",
    image: "/modules/assets/images/spark.webp",
    correct: true,
  },
  {
    id: "fan",
    label: "Fan",
    role: "Oxygen",
    hint: "Helps fire breathe",
    accentBorder: "border-sky-300 dark:border-sky-700/80 hover:border-sky-500",
    accentBg: "bg-sky-50/70 dark:bg-sky-950/25",
    accentIconBg: "bg-sky-100 dark:bg-sky-900/50",
    accentText: "text-sky-700 dark:text-sky-400",
    image: "/modules/assets/images/fan.webp",
    correct: true,
  },
  {
    id: "water",
    label: "Water",
    role: "Removes Heat",
    hint: "Cools down the spark",
    accentBorder: "border-cyan-300 dark:border-cyan-700/80 hover:border-cyan-400",
    accentBg: "bg-cyan-50/70 dark:bg-cyan-950/25",
    accentIconBg: "bg-cyan-100 dark:bg-cyan-900/50",
    accentText: "text-cyan-700 dark:text-cyan-400",
    image: "/modules/assets/images/water.webp",
    correct: false,
  },
]

const CORRECT_IDS = ["wood", "spark", "fan"]

const ModuleOnePage = ({ initialProgress }: { initialProgress?: any }) => {
  const m1Init = initialProgress?.sectionData?.module1 ?? {}

  // ── Progress state (exact legacy DB keys preserved) ──
  const [videoStarted, setVideoStarted] = useState(isTruthyFlag(m1Init.videoWatched))
  const [section1Done, setSection1Done] = useState(isTruthyFlag(m1Init.section1Read))
  const [section2Done, setSection2Done] = useState(isTruthyFlag(m1Init.section2Read))
  const [section3Done, setSection3Done] = useState(isTruthyFlag(m1Init.section3Read))
  const [section4Done, setSection4Done] = useState(isTruthyFlag(m1Init.section4Read))
  const [labCompleted, setLabCompleted] = useState(isTruthyFlag(m1Init.elementMixerCompleted))
  const [mixerEverCompleted, setMixerEverCompleted] = useState(isTruthyFlag(m1Init.elementMixerCompleted))
  const [moduleCompleted, setModuleCompleted] = useState(initialProgress?.completedModules?.includes(1) || false)
  const [completedModules, setCompletedModules] = useState<number[]>(initialProgress?.completedModules || [])

  // Quiz state
  const [quizPassed, setQuizPassed] = useState(isTruthyFlag(m1Init.quizPassed))
  const [quizScore, setQuizScore] = useState<number | null>(
    m1Init.quizScore !== undefined && m1Init.quizScore !== null ? Number(m1Init.quizScore) : null
  )
  const [quizAnswers, setQuizAnswers] = useState<(number | null)[]>(m1Init.quizAnswers || [])
  const [quizQuestions, setQuizQuestions] = useState<any[]>(m1Init.quizQuestions || [])

  // Element Mixer UI state
  const [pitItems, setPitItems] = useState<string[]>(isTruthyFlag(m1Init.elementMixerCompleted) ? CORRECT_IDS : [])
  const [pitMessage, setPitMessage] = useState("The pit is empty.")
  const [pitWater, setPitWater] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)

  // Shell UI state
  const [toast, setToast] = useState<ModuleToastState | null>(null)
  const [moduleLoading, setModuleLoading] = useState(!initialProgress)
  const [showBadgeModal, setShowBadgeModal] = useState(false)
  const badgeAwardedRef = useRef(false)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showToast = (msg: string, type: "success" | "info" = "success") => {
    setToast({ msg, type })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(null), 3000)
  }

  // Persist badge automatically when module is completed
  useEffect(() => {
    if (moduleCompleted && !badgeAwardedRef.current) {
      badgeAwardedRef.current = true
      axios
        .post("/api/badges/award", {
          badge_id: "module_1",
          badge_name: "Fire Triangle",
          badge_icon: "/badges/fire_hall.webp?v=2",
        })
        .catch((err: any) => {
          console.error("Failed to award badge automatically:", err.response?.data || err.message)
        })
    }
  }, [moduleCompleted])

  // Load latest progress from backend on mount
  useEffect(() => {
    const load = async () => {
      try {
        const response = await axios.get("/api/kids/safescape")
        const data = response.data
        const m1 = data.sectionData?.module1 ?? {}
        if (isTruthyFlag(m1.videoWatched)) setVideoStarted(true)
        if (isTruthyFlag(m1.section1Read)) setSection1Done(true)
        if (isTruthyFlag(m1.section2Read)) setSection2Done(true)
        if (isTruthyFlag(m1.section3Read)) setSection3Done(true)
        if (isTruthyFlag(m1.section4Read)) setSection4Done(true)
        if (isTruthyFlag(m1.elementMixerCompleted)) {
          setLabCompleted(true)
          setMixerEverCompleted(true)
          setPitItems(CORRECT_IDS)
        }
        if (isTruthyFlag(m1.quizPassed)) setQuizPassed(true)
        if (m1.quizAnswers) setQuizAnswers(m1.quizAnswers)
        if (m1.quizQuestions) setQuizQuestions(m1.quizQuestions)
        if (m1.quizScore !== undefined && m1.quizScore !== null) setQuizScore(Number(m1.quizScore))
        if (data.completedModules) setCompletedModules(data.completedModules)
        if (data.completedModules?.includes(1)) setModuleCompleted(true)
      } catch (error) {
        console.error("Failed to load progress:", error)
      } finally {
        setModuleLoading(false)
      }
    }
    load()
  }, [])

  // Progress bar (exact 7 steps matching KidsController)
  const progress = useMemo(() => {
    if (moduleCompleted) return 100
    const states = [
      videoStarted,
      section1Done,
      section2Done,
      section3Done,
      section4Done,
      mixerEverCompleted,
      quizPassed,
    ]
    return Math.round((states.filter(Boolean).length / states.length) * 100)
  }, [videoStarted, section1Done, section2Done, section3Done, section4Done, mixerEverCompleted, quizPassed, moduleCompleted])

  // Safe partial merge save (never clobbers existing keys like quizScore/quizQuestions)
  const saveSectionPatch = async (patch: Record<string, any>, completed = false) => {
    try {
      await axios.post("/api/kids/safescape", {
        moduleNum: 1,
        sectionData: patch,
        completed,
      })
    } catch (error: any) {
      console.error("Failed to save section:", error.response?.data || error.message)
    }
  }

  // ── Section Handlers ──
  const handleVideoPlay = () => {
    if (!videoStarted) {
      setVideoStarted(true)
      saveSectionPatch({ videoWatched: true })
      showToast("Video started! Keep watching.", "info")
    }
  }

  const handleSection1 = () => {
    if (section1Done) return
    setSection1Done(true)
    saveSectionPatch({ section1Read: true })
    showToast("Great! Fire Triangle mastered!")
  }

  const handleSection2 = () => {
    if (section2Done) return
    setSection2Done(true)
    saveSectionPatch({ section2Read: true })
    showToast("You know the rules! Stay safe!")
  }

  const handleSection3 = () => {
    if (section3Done) return
    setSection3Done(true)
    saveSectionPatch({ section3Read: true })
    showToast("You understand how fire travels!")
  }

  const handleSection4 = () => {
    if (section4Done) return
    setSection4Done(true)
    saveSectionPatch({ section4Read: true })
    showToast("Excellent! You've mastered the PASS method!")
  }

  // ── Element Mixer Drag-and-Drop ──
  const handleDragStart = (e: React.DragEvent, item: LabItem) => {
    e.dataTransfer.setData("itemId", item.id)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    setIsDragOver(true)
  }

  const handleDragLeave = () => setIsDragOver(false)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const itemId = e.dataTransfer.getData("itemId")
    const item = LAB_ITEMS.find((i) => i.id === itemId)
    if (item) handleItemDrop(item)
  }

  const handleItemDrop = (item: LabItem) => {
    const soundMap: Record<string, string> = {
      wood: "/sounds/wood.mp3",
      spark: "/sounds/spark.mp3",
      fan: "/sounds/fan.mp3",
      water: "/sounds/water.mp3",
    }
    if (soundMap[item.id]) playSound(soundMap[item.id], "general")

    if (item.id === "water") {
      if (pitItems.includes("spark")) {
        setPitItems(pitItems.filter((id) => id !== "spark"))
        setLabCompleted(false)
        setPitWater(true)
        setPitMessage("Sizzle! Water cooled the Heat — the fire went out!")
        setTimeout(() => setPitWater(false), 1200)
      } else {
        setPitWater(true)
        setPitMessage("Water splashed in, but there's no Heat (Spark) to cool.")
        setTimeout(() => setPitWater(false), 900)
      }
      return
    }

    if (pitItems.includes(item.id)) {
      const next = pitItems.filter((id) => id !== item.id)
      setPitItems(next)
      setLabCompleted(false)
      setPitMessage(`Removed ${item.role} (${item.label}) — take one leg away and fire can't burn!`)
      return
    }

    const next = [...pitItems, item.id]
    setPitItems(next)

    const missing = CORRECT_IDS.filter((id) => !next.includes(id))
    if (missing.length === 0) {
      setLabCompleted(true)
      setMixerEverCompleted(true)
      setPitMessage("FIRE STARTED! All 3 legs of the Fire Triangle are connected!")
      saveSectionPatch({ elementMixerCompleted: true })
    } else {
      const missingLabels = missing.map((id) => LAB_ITEMS.find((i) => i.id === id)?.role ?? id)
      setPitMessage(`Added ${item.role}! Still needed: ${missingLabels.join(" & ")}.`)
    }
  }

  const resetPit = () => {
    setPitItems([])
    setLabCompleted(false)
    setPitMessage("Pit cleared. Start over!")
  }

  return (
    <KidsModuleLayout
      moduleNum={1}
      moduleTitle="Fire is a Tool, Not a Toy"
      completedModules={completedModules}
      progressPercent={progress}
      loading={moduleLoading}
      badge={{
        name: "Fire Triangle",
        image: "/badges/fire_hall.webp?v=2",
        description:
          "Congratulations! You've mastered the Fire Triangle and earned your first official SafeScape badge.",
      }}
      showBadgeModal={showBadgeModal}
      onCloseBadgeModal={() => setShowBadgeModal(false)}
      nextModuleUrl="/kids/safescape/2"
      nextModuleText="Go to Module 2"
      toast={toast}
    >
      {/* ── Intro ── */}
      <ModuleHero
        moduleNum={1}
        title="Fire is a Tool, Not a Toy"
        description="To be a fire safety hero, the first thing you need to do is understand what fire is and respect its power. Just like some tools are only for grown-ups to use, fire is also something that needs to be handled with great care. This module will help you understand why fire is a tool for adults and not a toy for kids."
      />

      {/* ── Video Section ── */}
      <ModuleVideoCard
        videoSrc="/modules/assets/videos/m1.mp4"
        subtitleSrc="/modules/assets/subtitles/m1.vtt"
        watched={videoStarted}
        onPlay={handleVideoPlay}
      />

      {/* ── Section 1.1 — What Makes a Fire? ── */}
      <ModuleSectionCard
        stepBadge="1.1"
        title="What Makes a Fire?"
        completed={section1Done}
        locked={!videoStarted}
        lockMessage="Watch the intro video first"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center">
          <div className="md:col-span-7 space-y-6 order-2 md:order-1">
            <p className="text-slate-600 dark:text-slate-300 leading-[1.7] text-[15px] sm:text-[17px] font-medium">
              Have you ever seen a stool with three legs? If you take one leg away, the stool falls over.{" "}
              <strong className="text-slate-900 dark:text-white font-extrabold">Fire is just like that!</strong> It
              needs three things to exist, and we call this the "fire triangle." If you take any one of them away, the
              fire goes out.
            </p>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800">
              <li className="flex gap-3.5 items-start py-3.5">
                <span className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900/40 text-red-500 dark:text-red-400 flex items-center justify-center shrink-0">
                  <Flame className="h-5 w-5" />
                </span>
                <div>
                  <strong className="text-slate-900 dark:text-white block text-[15px] sm:text-base font-extrabold">
                    Heat
                  </strong>
                  <span className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    This is something hot, like a spark or a flame, that gets the fire started.
                  </span>
                </div>
              </li>
              <li className="flex gap-3.5 items-start py-3.5">
                <span className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Trees className="h-5 w-5" />
                </span>
                <div>
                  <strong className="text-slate-900 dark:text-white block text-[15px] sm:text-base font-extrabold">
                    Fuel
                  </strong>
                  <span className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    This is anything that can burn, like paper, wood, or cloth.
                  </span>
                </div>
              </li>
              <li className="flex gap-3.5 items-start py-3.5">
                <span className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/40 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Wind className="h-5 w-5" />
                </span>
                <div>
                  <strong className="text-slate-900 dark:text-white block text-[15px] sm:text-base font-extrabold">
                    Air (Oxygen)
                  </strong>
                  <span className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    Fire needs to breathe, just like we do! It uses a part of the air called oxygen to stay alive.
                  </span>
                </div>
              </li>
            </ul>

            <SectionCompleteButton
              completed={section1Done}
              label="I understand the Fire Triangle"
              onClick={handleSection1}
            />
          </div>

          <div className="md:col-span-5 order-1 md:order-2">
            <div className="bg-amber-50/50 dark:bg-slate-800/40 rounded-2xl border border-amber-100/80 dark:border-slate-800 flex items-center justify-center p-5 sm:p-7">
              <img
                src="/modules/assets/images/m1.webp"
                alt="The Fire Triangle — Heat, Fuel, Oxygen"
                className="w-full h-auto max-h-56 sm:max-h-64 object-contain mix-blend-multiply dark:mix-blend-normal"
              />
            </div>
          </div>
        </div>
      </ModuleSectionCard>

      {/* ── Section 1.2 — Grown-Up Tools ── */}
      <ModuleSectionCard
        stepBadge="1.2"
        title="Grown-Up Tools"
        completed={section2Done}
        locked={!section1Done}
        lockMessage="Complete Section 1.1 first"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start">
          <div className="md:col-span-7 text-slate-600 dark:text-slate-300 space-y-4 leading-[1.7] text-[15px] sm:text-[17px] font-medium">
            <p>
              You know that grown-ups use special tools for their jobs, like power saws or even cars. These tools are
              very helpful, but they can be very dangerous if they aren't used correctly, which is why only trained
              adults are allowed to use them.
            </p>
            <p>
              Matches and lighters are the same. They are tools that grown-ups use to light candles or start a
              barbecue. They are <span className="text-red-600 dark:text-red-400 font-extrabold">not toys</span>.
              Because they create heat, they can easily start a dangerous fire if they fall into the wrong hands.
            </p>
            <div className="pt-2">
              <SectionCompleteButton
                completed={section2Done}
                label="I understand the rules"
                onClick={handleSection2}
              />
            </div>
          </div>

          <div className="md:col-span-5 bg-red-50/75 dark:bg-red-950/25 border border-red-200/80 dark:border-red-900/40 rounded-2xl p-6 flex flex-col items-start text-left gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-red-500 text-white flex items-center justify-center shrink-0">
                <Hand className="h-5 w-5" />
              </span>
              <h3 className="text-red-700 dark:text-red-400 font-extrabold uppercase tracking-wider text-xs">
                Powerful Rule
              </h3>
            </div>
            <p className="text-slate-800 dark:text-slate-200 font-semibold text-[15px] sm:text-base leading-relaxed">
              “If you find matches or a lighter,{" "}
              <span className="text-red-600 dark:text-red-400 font-extrabold">do not touch them</span>. Go and tell a
              grown-up right away.”
            </p>
          </div>
        </div>
      </ModuleSectionCard>

      {/* ── Section 1.3 — How a Fire Grows & Travels ── */}
      <ModuleSectionCard
        stepBadge="1.3"
        title="How a Fire Grows & Travels"
        completed={section3Done}
        locked={!section2Done}
        lockMessage="Complete Section 1.2 first"
      >
        <div className="space-y-6">
          <p className="text-slate-600 dark:text-slate-300 font-medium text-[15px] sm:text-[17px] leading-[1.7] max-w-2xl">
            Fire is fast! See how a tiny spark uses household items to grow and fill a room with smoke.
          </p>

          <div className="bg-slate-50/80 dark:bg-slate-950 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 flex items-center justify-center p-3 sm:p-5 max-w-3xl mx-auto w-full">
            <img
              src="/modules/assets/images/module_1.3.webp"
              alt="How a Fire Grows and Travels Diagram"
              className="w-full h-auto object-contain rounded-xl dark:brightness-95"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-stretch">
            <div className="bg-red-50/75 dark:bg-red-950/25 border border-red-200/80 dark:border-red-900/40 rounded-2xl p-5 flex flex-col justify-center">
              <h3 className="text-red-700 dark:text-red-400 font-extrabold mb-1.5 text-xs uppercase tracking-wider flex items-center gap-2">
                <Siren className="h-4 w-4 text-red-500 shrink-0" />
                DON'T FIGHT IT!
              </h3>
              <p className="text-sm sm:text-[15px] font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                Fire grows too fast for kids to fight! If you see fire or smell smoke, don't try to hide. Get out! and
                tell a grown-up right away!
              </p>
            </div>

            <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 rounded-2xl p-5 flex flex-col justify-center">
              <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                “Fire is like a hungry little monster. It doesn't stay in one place—it eats wood, paper, and curtains
                to grow bigger, hotter, and faster every single second!”
              </p>
            </div>
          </div>

          <div className="pt-1">
            <SectionCompleteButton
              completed={section3Done}
              label="I understand how fire grows & travels"
              onClick={handleSection3}
            />
          </div>
        </div>
      </ModuleSectionCard>

      {/* ── Section 1.4 — The PASS Method ── */}
      <ModuleSectionCard
        stepBadge="1.4"
        title="The PASS Method"
        completed={section4Done}
        locked={!section3Done}
        lockMessage="Complete Section 1.3 first"
      >
        <div className="space-y-6">
          <p className="text-slate-600 dark:text-slate-300 font-medium text-[15px] sm:text-[17px] leading-[1.7] max-w-3xl">
            Fire extinguishers are special tools. Kids should{" "}
            <strong className="text-red-600 dark:text-red-400 font-extrabold">always get to safety first</strong> and
            let adults handle fires. However, learning how they work is a super hero skill! Remember the word{" "}
            <strong className="text-amber-600 dark:text-amber-400 font-extrabold">P-A-S-S</strong> to master the fire
            extinguisher!
          </p>

          <PassSimulator onComplete={handleSection4} alreadyCompleted={section4Done} />
        </div>
      </ModuleSectionCard>

      {/* ── Element Mixer Lab ── */}
      <ModuleSectionCard
        title="The Element Mixer Lab"
        completed={mixerEverCompleted}
        locked={!section4Done}
        lockMessage="Complete Section 1.4 first"
      >
        <div className="mb-6 space-y-4">
          <p className="text-slate-600 dark:text-slate-300 font-medium leading-[1.7] text-[15px] sm:text-[17px] max-w-2xl">
            By understanding what fire needs to start, you are already taking a huge step in preventing fires. Prove
            your knowledge by building the Fire Triangle below!
          </p>

          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 text-left space-y-1.5 text-sm">
            <p className="font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-2 text-xs uppercase tracking-wider">
              <Info className="h-4 w-4 text-[#ff4b3e]" />
              How to Play
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-300 font-medium">
              <li>
                <strong>Tap</strong> or <strong>Drag &amp; Drop</strong> the items into the Fire Pit.
              </li>
              <li>
                Mix the <strong>3 correct elements</strong> to complete the Fire Triangle and light the fire!
              </li>
              <li>
                Use <strong>Water</strong> anytime to douse the Heat (Spark) and experiment!
              </li>
            </ul>
          </div>
        </div>

        {(() => {
          const hasHeat = pitItems.includes("spark")
          const hasFuel = pitItems.includes("wood")
          const hasOxygen = pitItems.includes("fan")
          const fireActive = labCompleted && !pitWater

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch select-none">
              {/* Left: Tactile Element Cards */}
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                {LAB_ITEMS.map((item) => {
                  const inPit = pitItems.includes(item.id)
                  const isWater = item.id === "water"
                  return (
                    <button
                      key={item.id}
                      type="button"
                      draggable
                      onDragStart={(e) => handleDragStart(e, item)}
                      onClick={() => handleItemDrop(item)}
                      className={cn(
                        "relative flex flex-col items-center justify-center text-center p-4 rounded-2xl border-2 transition-all cursor-pointer active:scale-[0.97] hover:-translate-y-0.5",
                        inPit && item.correct
                          ? "bg-emerald-50/80 dark:bg-emerald-500/10 border-emerald-400 dark:border-emerald-500/60 shadow-sm"
                          : cn("bg-white dark:bg-slate-800/50", item.accentBorder, isWater && "border-dashed")
                      )}
                    >
                      <div
                        className={cn(
                          "w-14 h-14 rounded-2xl flex items-center justify-center mb-2.5 pointer-events-none transition-transform",
                          inPit && item.correct ? "bg-emerald-500/15 scale-95" : item.accentIconBg
                        )}
                      >
                        <img src={item.image} alt={item.label} className="w-10 h-10 object-contain drop-shadow-sm" />
                      </div>

                      <p className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base leading-tight pointer-events-none">
                        {item.label}
                      </p>
                      <p className={cn("text-xs font-extrabold mt-0.5 pointer-events-none", item.accentText)}>
                        {item.role}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1 leading-tight pointer-events-none">
                        {inPit && item.correct ? "Tap to remove" : item.hint}
                      </p>
                    </button>
                  )
                })}
              </div>

              {/* Right: Interactive Fire Triangle Lab Stage */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "lg:col-span-7 flex flex-col justify-between rounded-2xl border-2 overflow-hidden transition-all duration-300 bg-slate-950",
                  fireActive
                    ? "border-orange-500/80 shadow-[0_0_32px_rgba(249,115,22,0.22)]"
                    : isDragOver
                    ? "border-amber-400 ring-2 ring-amber-400/30"
                    : pitWater
                    ? "border-cyan-400/80 shadow-[0_0_24px_rgba(34,211,238,0.2)]"
                    : "border-slate-800"
                )}
              >
                {/* Interactive Fire Triangle Canvas */}
                <div className="relative flex-1 min-h-[260px] sm:min-h-[290px] flex items-center justify-center p-4 overflow-hidden">
                  {/* Ambient radial glow */}
                  <div
                    className={cn(
                      "absolute inset-0 transition-opacity duration-500 pointer-events-none",
                      fireActive ? "opacity-100" : pitWater ? "opacity-90" : "opacity-30"
                    )}
                    style={{
                      background: fireActive
                        ? "radial-gradient(circle at 50% 56%, rgba(249,115,22,0.34) 0%, rgba(239,68,68,0.12) 45%, transparent 72%)"
                        : pitWater
                        ? "radial-gradient(circle at 50% 56%, rgba(34,211,238,0.3) 0%, transparent 68%)"
                        : "radial-gradient(circle at 50% 56%, rgba(148,163,184,0.12) 0%, transparent 65%)",
                    }}
                  />

                  {/* Live SVG Fire Triangle + Animated Campfire */}
                  <svg
                    viewBox="0 0 360 250"
                    className="w-full max-w-[360px] h-auto relative z-10 overflow-visible"
                    role="img"
                    aria-label="Interactive Fire Triangle Pit"
                  >
                    <defs>
                      <radialGradient id="mixerFlameOuter" cx="50%" cy="75%" r="60%">
                        <stop offset="0%" stopColor="#fde047" />
                        <stop offset="50%" stopColor="#f97316" />
                        <stop offset="90%" stopColor="#dc2626" />
                        <stop offset="100%" stopColor="#991b1b" stopOpacity="0" />
                      </radialGradient>
                      <radialGradient id="mixerFlameInner" cx="50%" cy="80%" r="55%">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="55%" stopColor="#fef08a" />
                        <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
                      </radialGradient>
                    </defs>

                    {/* Triangle Edges (Light up when both endpoints are in the pit) */}
                    {/* Left Edge: Heat (180,46) <-> Fuel (82,202) */}
                    <line
                      x1="180"
                      y1="46"
                      x2="82"
                      y2="202"
                      stroke={hasHeat && hasFuel ? "#f97316" : "#334155"}
                      strokeWidth={hasHeat && hasFuel ? 4 : 2.5}
                      strokeDasharray={hasHeat && hasFuel ? "none" : "6 6"}
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />
                    {/* Right Edge: Heat (180,46) <-> Oxygen (278,202) */}
                    <line
                      x1="180"
                      y1="46"
                      x2="278"
                      y2="202"
                      stroke={hasHeat && hasOxygen ? "#38bdf8" : "#334155"}
                      strokeWidth={hasHeat && hasOxygen ? 4 : 2.5}
                      strokeDasharray={hasHeat && hasOxygen ? "none" : "6 6"}
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />
                    {/* Bottom Edge: Fuel (82,202) <-> Oxygen (278,202) */}
                    <line
                      x1="82"
                      y1="202"
                      x2="278"
                      y2="202"
                      stroke={hasFuel && hasOxygen ? "#f59e0b" : "#334155"}
                      strokeWidth={hasFuel && hasOxygen ? 4 : 2.5}
                      strokeDasharray={hasFuel && hasOxygen ? "none" : "6 6"}
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />

                    {/* Center Campfire Pit Hearth */}
                    <ellipse
                      cx="180"
                      cy="176"
                      rx="42"
                      ry="11"
                      fill={fireActive ? "#451a03" : "#1e293b"}
                      stroke={fireActive ? "#ea580c" : "#334155"}
                      strokeWidth="1.5"
                    />

                    {/* Logs appear when Fuel (Wood) is added */}
                    {hasFuel && (
                      <g className="transition-opacity duration-300">
                        <rect
                          x="150"
                          y="165"
                          width="60"
                          height="10"
                          rx="5"
                          fill="#92400e"
                          stroke="#451a03"
                          strokeWidth="1.5"
                          transform="rotate(-12 180 170)"
                        />
                        <rect
                          x="150"
                          y="165"
                          width="60"
                          height="10"
                          rx="5"
                          fill="#b45309"
                          stroke="#451a03"
                          strokeWidth="1.5"
                          transform="rotate(14 180 170)"
                        />
                      </g>
                    )}

                    {/* Animated Campfire when all 3 elements are connected! */}
                    {fireActive && (
                      <g>
                        <path
                          className="mixer-flame-main"
                          d="M180 96 C206 122 214 148 202 168 C196 177 164 177 158 168 C146 148 154 122 180 96 Z"
                          fill="url(#mixerFlameOuter)"
                        />
                        <path
                          className="mixer-flame-inner"
                          d="M180 116 C195 134 198 152 190 166 C185 172 175 172 170 166 C162 152 165 134 180 116 Z"
                          fill="url(#mixerFlameInner)"
                        />
                        <circle className="mixer-ember-1" cx="170" cy="112" r="2.5" fill="#fde047" />
                        <circle className="mixer-ember-2" cx="191" cy="118" r="2" fill="#fb923c" />
                        <circle className="mixer-ember-3" cx="180" cy="102" r="2.2" fill="#fef08a" />
                      </g>
                    )}

                    {/* Water Splash + Steam animation when Water is used */}
                    {pitWater && (
                      <g className="animate-pulse">
                        <circle cx="180" cy="146" r="26" fill="rgba(34,211,238,0.22)" />
                        <image href="/water_drop.webp" x="156" y="118" width="48" height="48" />
                      </g>
                    )}

                    {/* Empty Center Hint */}
                    {!fireActive && !pitWater && (
                      <text
                        x="180"
                        y="144"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="800"
                        fill="#64748b"
                        letterSpacing="0.08em"
                      >
                        {pitItems.length === 0 ? "DROP OR TAP ELEMENTS" : `${pitItems.length} OF 3 CONNECTED`}
                      </text>
                    )}

                    {/* ── Vertex 1: HEAT (Top) ── */}
                    <g>
                      <circle
                        cx="180"
                        cy="46"
                        r="26"
                        fill={hasHeat ? "rgba(239,68,68,0.22)" : "#0f172a"}
                        stroke={hasHeat ? "#ef4444" : "#334155"}
                        strokeWidth={hasHeat ? 2.5 : 2}
                        strokeDasharray={hasHeat ? "none" : "4 4"}
                      />
                      {hasHeat ? (
                        <image href="/modules/assets/images/spark.webp" x="163" y="29" width="34" height="34" />
                      ) : (
                        <text x="180" y="50" textAnchor="middle" fontSize="10" fontWeight="800" fill="#64748b">
                          HEAT
                        </text>
                      )}
                      {hasHeat && (
                        <text x="180" y="12" textAnchor="middle" fontSize="10" fontWeight="800" fill="#f87171">
                          HEAT
                        </text>
                      )}
                    </g>

                    {/* ── Vertex 2: FUEL (Bottom-Left) ── */}
                    <g>
                      <circle
                        cx="82"
                        cy="202"
                        r="26"
                        fill={hasFuel ? "rgba(245,158,11,0.22)" : "#0f172a"}
                        stroke={hasFuel ? "#f59e0b" : "#334155"}
                        strokeWidth={hasFuel ? 2.5 : 2}
                        strokeDasharray={hasFuel ? "none" : "4 4"}
                      />
                      {hasFuel ? (
                        <image href="/modules/assets/images/wood.webp" x="65" y="185" width="34" height="34" />
                      ) : (
                        <text x="82" y="206" textAnchor="middle" fontSize="10" fontWeight="800" fill="#64748b">
                          FUEL
                        </text>
                      )}
                      {hasFuel && (
                        <text x="82" y="242" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fbbf24">
                          FUEL
                        </text>
                      )}
                    </g>

                    {/* ── Vertex 3: OXYGEN (Bottom-Right) ── */}
                    <g>
                      <circle
                        cx="278"
                        cy="202"
                        r="26"
                        fill={hasOxygen ? "rgba(56,189,248,0.22)" : "#0f172a"}
                        stroke={hasOxygen ? "#38bdf8" : "#334155"}
                        strokeWidth={hasOxygen ? 2.5 : 2}
                        strokeDasharray={hasOxygen ? "none" : "4 4"}
                      />
                      {hasOxygen ? (
                        <image href="/modules/assets/images/fan.webp" x="261" y="185" width="34" height="34" />
                      ) : (
                        <text x="278" y="206" textAnchor="middle" fontSize="10" fontWeight="800" fill="#64748b">
                          OXYGEN
                        </text>
                      )}
                      {hasOxygen && (
                        <text x="278" y="242" textAnchor="middle" fontSize="10" fontWeight="800" fill="#38bdf8">
                          OXYGEN
                        </text>
                      )}
                    </g>
                  </svg>
                </div>

                {/* Clean Bottom Stage Status & Reset Bar */}
                <div className="px-4 py-3.5 bg-slate-900/95 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <p
                    className={cn(
                      "text-xs sm:text-sm font-bold text-center sm:text-left",
                      fireActive
                        ? "text-amber-400"
                        : pitWater
                        ? "text-cyan-400"
                        : "text-slate-300"
                    )}
                  >
                    {fireActive
                      ? "FIRE STARTED! All 3 legs of the Fire Triangle are connected!"
                      : pitMessage}
                  </p>

                  <button
                    type="button"
                    onClick={resetPit}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-extrabold text-xs rounded-xl border border-slate-700 transition-colors cursor-pointer shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Pit
                  </button>
                </div>
              </div>
            </div>
          )
        })()}

        <style hidden>{`
          @keyframes mixerFlamePulse {
            0%, 100% { transform: scaleY(1) scaleX(1); }
            40% { transform: scaleY(1.08) scaleX(0.95); }
            75% { transform: scaleY(0.94) scaleX(1.04); }
          }
          @keyframes mixerEmberFloat {
            0% { transform: translateY(0) scale(1); opacity: 0.95; }
            100% { transform: translateY(-28px) scale(0.3); opacity: 0; }
          }
          .mixer-flame-main { transform-origin: 180px 170px; animation: mixerFlamePulse 0.55s ease-in-out infinite; }
          .mixer-flame-inner { transform-origin: 180px 170px; animation: mixerFlamePulse 0.38s ease-in-out infinite reverse; }
          .mixer-ember-1 { animation: mixerEmberFloat 1.3s ease-out infinite; }
          .mixer-ember-2 { animation: mixerEmberFloat 1.6s ease-out infinite 0.4s; }
          .mixer-ember-3 { animation: mixerEmberFloat 1.1s ease-out infinite 0.7s; }
          @media (prefers-reduced-motion: reduce) {
            .mixer-flame-main, .mixer-flame-inner, .mixer-ember-1, .mixer-ember-2, .mixer-ember-3 {
              animation: none !important;
            }
          }
        `}</style>
      </ModuleSectionCard>

      {/* ── Adaptive Quiz ── */}
      <AdaptiveQuiz
        moduleNumber={1}
        isLocked={!section4Done || !mixerEverCompleted}
        lockMessage={
          !section4Done
            ? "Complete Section 1.4 (The PASS Method) first"
            : "Complete the Element Mixer Lab above first"
        }
        initialQuizPassed={quizPassed}
        initialQuizScore={quizScore ?? undefined}
        initialQuizAnswers={quizAnswers}
        initialQuizQuestions={quizQuestions.length > 0 ? quizQuestions : initialProgress?.sectionData?.module1?.quizQuestions}
        onComplete={(score) => {
          const wasCompleted = moduleCompleted
          setQuizPassed(true)
          setQuizScore(score)
          setModuleCompleted(true)
          setCompletedModules((prev) => (prev.includes(1) ? prev : [...prev, 1]))
          if (!wasCompleted) setShowBadgeModal(true)
        }}
        nextModuleUrl="/kids/safescape/2"
        nextModuleText="Go to Module 2"
      />
    </KidsModuleLayout>
  )
}

ModuleOnePage.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>

export default ModuleOnePage
