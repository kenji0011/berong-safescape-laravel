"use client"

import React, { useEffect, useState, useMemo, useRef, useCallback } from "react"
import {
  Award,
  Ban,
  Check,
  ClipboardCheck,
  Crosshair,
  Flame,
  Keyboard,
  Play,
  RotateCcw,
  Search,
  User,
  Zap,
} from "lucide-react"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"
import { motion, AnimatePresence } from "motion/react"
import { cn } from "@/lib/utils"
import { AdaptiveQuiz } from "@/Components/AdaptiveQuiz"
import { playSound, getVolume } from "@/lib/audio"
import {
  KidsModuleLayout,
  ModuleHero,
  ModuleSectionCard,
  ModuleVideoCard,
  isTruthyFlag,
  type ModuleToastState,
} from "@/Components/Kids/KidsModuleShell"

// ── Sequence Challenge Config ──
const TRAP_ROUNDS = [
  { wordDuration: 3000, spawnInterval: 1400, decoys: ["RUN"], name: "Easy" },
  { wordDuration: 2100, spawnInterval: 1000, decoys: ["RUN", "JUMP"], name: "Medium" },
  { wordDuration: 1350, spawnInterval: 750, decoys: ["RUN", "JUMP", "HIDE"], name: "Hard" },
]
const CORRECT_SEQ = ["STOP", "DROP", "ROLL"] as const
const SPAWN_SLOTS = [
  { top: "14%", left: "10%" },
  { top: "14%", left: "42%" },
  { top: "14%", left: "72%" },
  { top: "44%", left: "10%" },
  { top: "44%", left: "42%" },
  { top: "44%", left: "72%" },
  { top: "72%", left: "10%" },
  { top: "72%", left: "42%" },
  { top: "72%", left: "72%" },
]

interface FloatingWord {
  id: number
  word: string
  isDecoy: boolean
  top: string
  left: string
  duration: number
  tilt: number
  status: "idle" | "correct" | "wrong"
}

interface ClickBurst {
  id: number
  top: string
  left: string
  label: string
  ok: boolean
}

// ── Hazard Hunt Targets (responsive % hitboxes aligned to hazard_room.webp) ──
const HAZARDS = [
  { id: "Candle", label: "CANDLE", style: { top: "46%", left: "10%", width: "10%", height: "22%" } },
  { id: "Power Strip", label: "POWER STRIP", style: { top: "80%", left: "47%", width: "18%", height: "17%" } },
  { id: "Heater", label: "HEATER", style: { top: "52%", left: "61%", width: "18%", height: "32%" } },
  { id: "Fireplace", label: "FIREPLACE", style: { top: "41%", left: "78%", width: "16%", height: "29%" } },
] as const

const ModuleFivePage = ({ moduleNum, initialProgress }: { moduleNum?: number; initialProgress?: any }) => {
  const currentModule = moduleNum || 5
  const m5Init = initialProgress?.sectionData?.module5 ?? {}

  // ── Persisted Progress State (exact legacy DB keys preserved) ──
  const [videoWatched, setVideoWatched] = useState(isTruthyFlag(m5Init.videoWatched))
  const [sdrCompleted, setSdrCompleted] = useState(isTruthyFlag(m5Init.sdrCompleted))
  const [sdrTrapCompleted, setSdrTrapCompleted] = useState(isTruthyFlag(m5Init.sdrTrapCompleted))
  const [hazardHuntCompleted, setHazardHuntCompleted] = useState(isTruthyFlag(m5Init.hazardHuntCompleted))
  const [quizPassed, setQuizPassed] = useState(
    isTruthyFlag(m5Init.quizPassed) || isTruthyFlag(m5Init.finalExamPassed)
  )
  const [quizScore, setQuizScore] = useState<number | null>(
    m5Init.quizScore !== undefined && m5Init.quizScore !== null ? Number(m5Init.quizScore) : null
  )
  const [quizAnswers, setQuizAnswers] = useState<(number | null)[]>(m5Init.quizAnswers || [])
  const [quizQuestions, setQuizQuestions] = useState<any[]>(m5Init.quizQuestions || [])

  const [moduleCompleted, setModuleCompleted] = useState(
    initialProgress?.completedModules?.includes(currentModule) || false
  )
  const [completedModules, setCompletedModules] = useState<number[]>(initialProgress?.completedModules || [])
  const [moduleLoading, setModuleLoading] = useState(!initialProgress)
  const [showBadgeModal, setShowBadgeModal] = useState(false)
  const [toast, setToast] = useState<ModuleToastState | null>(null)

  const badgeAwardedRef = useRef(false)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── SDR Reflex Terminal State ──
  const [sdrActive, setSdrActive] = useState(false)
  const [sdrStep, setSdrStep] = useState<0 | 1 | 2 | 3>(isTruthyFlag(m5Init.sdrCompleted) ? 3 : 0)
  const [sdrStatusText, setSdrStatusText] = useState(
    isTruthyFlag(m5Init.sdrCompleted) ? "FIRE OUT! SAFE." : "System Ready"
  )
  const [pressedKey, setPressedKey] = useState<string | null>(null)

  // ── Sequence Challenge (Trap Game) State ──
  const [trapPhase, setTrapPhase] = useState<"idle" | "playing" | "won" | "lost">(
    isTruthyFlag(m5Init.sdrTrapCompleted) ? "won" : "idle"
  )
  const [trapRound, setTrapRound] = useState(0)
  const [trapSeqIdx, setTrapSeqIdx] = useState(0)
  const [trapWords, setTrapWords] = useState<FloatingWord[]>([])
  const [clickBursts, setClickBursts] = useState<ClickBurst[]>([])
  const [roundBanner, setRoundBanner] = useState<string | null>(null)
  const [arenaFlash, setArenaFlash] = useState<"none" | "correct" | "wrong">("none")
  const [trapResultMsg, setTrapResultMsg] = useState(
    isTruthyFlag(m5Init.sdrTrapCompleted) ? "You mastered all 3 rounds!" : ""
  )

  const trapActiveRef = useRef(false)
  const trapRoundRef = useRef(0)
  const trapSeqRef = useRef(0)
  const trapSpawnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const trapWordIdRef = useRef(1)
  const usedSlotsRef = useRef<number[]>([])

  // ── Hazard Hunt State ──
  const [foundHazards, setFoundHazards] = useState<string[]>(
    isTruthyFlag(m5Init.hazardHuntCompleted) ? HAZARDS.map((h) => h.id) : []
  )
  const [showHazardOverlay, setShowHazardOverlay] = useState(false)

  // Web Audio synth for crisp retro feedback
  const audioCtxRef = useRef<AudioContext | null>(null)
  const playTone = useCallback((kind: "spawn" | "correct" | "wrong" | "roundUp" | "win") => {
    const vol = getVolume("games")
    if (vol <= 0 || typeof window === "undefined") return
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioCtx) return
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx()
      const ctx = audioCtxRef.current
      if (ctx.state === "suspended") ctx.resume().catch(() => {})
      const now = ctx.currentTime

      if (kind === "win") {
        ;[523, 659, 784, 1047].forEach((freq, i) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.frequency.setValueAtTime(freq, now + i * 0.12)
          gain.gain.setValueAtTime(0.14 * vol, now + i * 0.12)
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.22)
          osc.connect(gain).connect(ctx.destination)
          osc.start(now + i * 0.12)
          osc.stop(now + i * 0.12 + 0.24)
        })
        return
      }

      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      if (kind === "spawn") {
        osc.frequency.setValueAtTime(580, now)
        osc.frequency.exponentialRampToValueAtTime(380, now + 0.09)
        gain.gain.setValueAtTime(0.08 * vol, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
      } else if (kind === "correct") {
        osc.frequency.setValueAtTime(523, now)
        osc.frequency.setValueAtTime(659, now + 0.08)
        osc.frequency.setValueAtTime(784, now + 0.16)
        gain.gain.setValueAtTime(0.15 * vol, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26)
      } else if (kind === "wrong") {
        osc.type = "sawtooth"
        osc.frequency.setValueAtTime(200, now)
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.28)
        gain.gain.setValueAtTime(0.14 * vol, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
      } else {
        osc.frequency.setValueAtTime(420, now)
        osc.frequency.exponentialRampToValueAtTime(840, now + 0.2)
        gain.gain.setValueAtTime(0.12 * vol, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
      }
      osc.connect(gain).connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.32)
    } catch {}
  }, [])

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
        console.error("Failed to sync Module 5 progress:", err.response?.data || err.message)
      }
    },
    [currentModule]
  )

  // Hydrate latest progress from API
  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get("/api/kids/safescape")
        const data = res.data
        const m5 = data.sectionData?.module5 ?? {}
        if (isTruthyFlag(m5.videoWatched)) setVideoWatched(true)
        if (isTruthyFlag(m5.sdrCompleted)) {
          setSdrCompleted(true)
          setSdrStep(3)
          setSdrStatusText("FIRE OUT! SAFE.")
        }
        if (isTruthyFlag(m5.sdrTrapCompleted)) {
          setSdrTrapCompleted(true)
          setTrapPhase((p) => (p === "idle" ? "won" : p))
          setTrapResultMsg("You mastered all 3 rounds!")
        }
        if (isTruthyFlag(m5.hazardHuntCompleted)) {
          setHazardHuntCompleted(true)
          setFoundHazards(HAZARDS.map((h) => h.id))
        }
        if (isTruthyFlag(m5.quizPassed) || isTruthyFlag(m5.finalExamPassed)) setQuizPassed(true)
        if (m5.quizAnswers) setQuizAnswers(m5.quizAnswers)
        if (m5.quizQuestions) setQuizQuestions(m5.quizQuestions)
        if (m5.quizScore !== undefined && m5.quizScore !== null) setQuizScore(Number(m5.quizScore))
        if (data.completedModules) setCompletedModules(data.completedModules)
        if (data.completedModules?.includes(currentModule)) setModuleCompleted(true)
      } catch (err) {
        console.error("Failed to load Module 5 state:", err)
      } finally {
        setModuleLoading(false)
      }
    }
    load()
    return () => {
      trapActiveRef.current = false
      if (trapSpawnTimerRef.current) clearInterval(trapSpawnTimerRef.current)
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [currentModule])

  // Award Home Guard badge on completion
  useEffect(() => {
    if (moduleCompleted && !badgeAwardedRef.current) {
      badgeAwardedRef.current = true
      axios
        .post("/api/badges/award", {
          badge_id: `module_${currentModule}`,
          badge_name: "Home Guard",
          badge_icon: "/badges/home_hall.webp?v=2",
        })
        .catch((err: any) => {
          console.error("Failed to award Module 5 badge:", err.response?.data || err.message)
        })
    }
  }, [moduleCompleted, currentModule])

  // Progress % matching KidsController (5 steps)
  const progressPercent = useMemo(() => {
    if (moduleCompleted) return 100
    const steps = [videoWatched, sdrCompleted, sdrTrapCompleted, hazardHuntCompleted, quizPassed]
    return Math.round((steps.filter(Boolean).length / steps.length) * 100)
  }, [videoWatched, sdrCompleted, sdrTrapCompleted, hazardHuntCompleted, quizPassed, moduleCompleted])

  // ── Video Handler ──
  const handleVideoPlay = () => {
    if (!videoWatched) {
      setVideoWatched(true)
      saveSectionPatch({ videoWatched: true })
      showToast("Video started! Keep watching and continue when ready.")
    }
  }

  // ── SDR Reflex Terminal Logic ──
  const startSDR = () => {
    setSdrActive(true)
    setSdrStep(0)
    setSdrStatusText("FIRE! Press S → D → R!")
  }

  const handleSdrInput = useCallback(
    (rawKey: string) => {
      if (!sdrActive) return
      const key = rawKey.toLowerCase()
      if (!["s", "d", "r"].includes(key)) return

      playSound("/sounds/tap.mp3", "general")
      setPressedKey(key)
      setTimeout(() => setPressedKey(null), 130)

      const seq = ["s", "d", "r"]
      if (key === seq[sdrStep]) {
        const nextStep = (sdrStep + 1) as 1 | 2 | 3
        setSdrStep(nextStep)
        if (nextStep === 1) setSdrStatusText("STOPPED! Now DROP (D)!")
        if (nextStep === 2) setSdrStatusText("DROPPED! Now ROLL (R)!")
        if (nextStep === 3) {
          setSdrActive(false)
          setSdrStatusText("FIRE OUT! SAFE.")
          playSound("/sounds/wingame.mp3", "games")
          if (!sdrCompleted) {
            setSdrCompleted(true)
            saveSectionPatch({ sdrCompleted: true })
            showToast("Stop, Drop, Roll mastered!")
          }
        }
      } else {
        setSdrStep(0)
        setSdrStatusText("WRONG! Panic spreads fire! Press S → D → R.")
      }
    },
    [sdrActive, sdrStep, sdrCompleted, saveSectionPatch, showToast]
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!sdrActive) return
      if (["s", "d", "r"].includes(e.key.toLowerCase())) {
        handleSdrInput(e.key)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [sdrActive, handleSdrInput])

  // ── Sequence Challenge (3-Round Trap Game) ──
  const clearTrapLoop = useCallback(() => {
    if (trapSpawnTimerRef.current) {
      clearInterval(trapSpawnTimerRef.current)
      trapSpawnTimerRef.current = null
    }
  }, [])

  const spawnTrapWord = useCallback(
    (roundIdx: number) => {
      if (!trapActiveRef.current) return
      const cfg = TRAP_ROUNDS[roundIdx]
      const pool = [...CORRECT_SEQ, ...cfg.decoys]
      const word = pool[Math.floor(Math.random() * pool.length)]
      const isDecoy = cfg.decoys.includes(word)

      const available = SPAWN_SLOTS.map((_, i) => i).filter((i) => !usedSlotsRef.current.includes(i))
      const slotIdx =
        available.length > 0
          ? available[Math.floor(Math.random() * available.length)]
          : Math.floor(Math.random() * SPAWN_SLOTS.length)
      usedSlotsRef.current = [...usedSlotsRef.current.slice(-4), slotIdx]
      const pos = SPAWN_SLOTS[slotIdx]

      const id = trapWordIdRef.current++
      const tilt = (Math.random() - 0.5) * 7
      setTrapWords((prev) => [
        ...prev,
        { id, word, isDecoy, top: pos.top, left: pos.left, duration: cfg.wordDuration, tilt, status: "idle" },
      ])
      playTone("spawn")

      setTimeout(() => {
        setTrapWords((prev) => prev.filter((w) => w.id !== id || w.status !== "idle"))
      }, cfg.wordDuration)
    },
    [playTone]
  )

  const triggerBurst = useCallback((top: string, left: string, label: string, ok: boolean) => {
    const burstId = Date.now() + Math.random()
    setClickBursts((prev) => [...prev, { id: burstId, top, left, label, ok }])
    setArenaFlash(ok ? "correct" : "wrong")
    setTimeout(() => setArenaFlash("none"), 240)
    setTimeout(() => {
      setClickBursts((prev) => prev.filter((b) => b.id !== burstId))
    }, 520)
  }, [])

  const beginTrapRound = useCallback(
    (roundIdx: number) => {
      clearTrapLoop()
      trapRoundRef.current = roundIdx
      trapSeqRef.current = 0
      usedSlotsRef.current = []
      setTrapRound(roundIdx)
      setTrapSeqIdx(0)
      setTrapWords([])
      setRoundBanner(null)

      const cfg = TRAP_ROUNDS[roundIdx]
      spawnTrapWord(roundIdx)
      trapSpawnTimerRef.current = setInterval(() => spawnTrapWord(roundIdx), cfg.spawnInterval)
    },
    [clearTrapLoop, spawnTrapWord]
  )

  const startTrapGame = () => {
    trapActiveRef.current = true
    setTrapPhase("playing")
    setTrapResultMsg("")
    setClickBursts([])
    setRoundBanner(null)
    beginTrapRound(0)
  }

  const handleTrapWordClick = (fw: FloatingWord) => {
    if (!trapActiveRef.current || fw.status !== "idle") return
    const expected = CORRECT_SEQ[trapSeqRef.current]

    if (fw.isDecoy) {
      trapActiveRef.current = false
      clearTrapLoop()
      playTone("wrong")
      triggerBurst(fw.top, fw.left, "DECOY!", false)
      setTrapWords((prev) => prev.map((w) => (w.id === fw.id ? { ...w, status: "wrong" } : w)))
      setTimeout(() => {
        setTrapWords([])
        setTrapResultMsg(`You clicked "${fw.word}" — that's a decoy!`)
        setTrapPhase("lost")
      }, 460)
      return
    }

    if (fw.word === expected) {
      playTone("correct")
      const nextSeq = trapSeqRef.current + 1
      trapSeqRef.current = nextSeq
      setTrapSeqIdx(nextSeq)
      triggerBurst(fw.top, fw.left, `${fw.word}!`, true)
      setTrapWords((prev) => prev.map((w) => (w.id === fw.id ? { ...w, status: "correct" } : w)))
      setTimeout(() => {
        setTrapWords((prev) => prev.filter((w) => w.id !== fw.id))
      }, 260)

      if (nextSeq >= CORRECT_SEQ.length) {
        clearTrapLoop()
        if (trapRoundRef.current >= TRAP_ROUNDS.length - 1) {
          trapActiveRef.current = false
          playSound("/sounds/wingame.mp3", "games")
          setTimeout(() => {
            setTrapWords([])
            setTrapResultMsg("You mastered all 3 rounds!")
            setTrapPhase("won")
            if (!sdrTrapCompleted) {
              setSdrTrapCompleted(true)
              saveSectionPatch({ sdrTrapCompleted: true })
              showToast("Sequence Challenge completed! You know the order!")
            }
          }, 420)
        } else {
          playTone("roundUp")
          const nextRound = trapRoundRef.current + 1
          setTimeout(() => {
            setTrapWords([])
            setRoundBanner(`Round ${nextRound + 1} · ${TRAP_ROUNDS[nextRound].name}`)
          }, 260)
          setTimeout(() => {
            if (trapActiveRef.current) beginTrapRound(nextRound)
          }, 1200)
        }
      }
    } else {
      trapActiveRef.current = false
      clearTrapLoop()
      playTone("wrong")
      triggerBurst(fw.top, fw.left, "WRONG ORDER!", false)
      setTrapWords((prev) => prev.map((w) => (w.id === fw.id ? { ...w, status: "wrong" } : w)))
      setTimeout(() => {
        setTrapWords([])
        setTrapResultMsg(`Wrong order! Expected "${expected}" but you clicked "${fw.word}".`)
        setTrapPhase("lost")
      }, 460)
    }
  }

  // ── Hazard Hunt Logic ──
  const handleFindHazard = (id: string) => {
    if (foundHazards.includes(id)) return
    playTone("correct")
    const next = [...foundHazards, id]
    setFoundHazards(next)

    if (next.length === HAZARDS.length) {
      setTimeout(() => {
        setShowHazardOverlay(true)
        playTone("win")
      }, 600)
      if (!hazardHuntCompleted) {
        setHazardHuntCompleted(true)
        saveSectionPatch({ hazardHuntCompleted: true })
        showToast("All hazards detected! Good eye, Detective!")
      }
    }
  }

  return (
    <KidsModuleLayout
      moduleNum={currentModule}
      moduleTitle="The Ultimate Defense"
      completedModules={completedModules}
      progressPercent={progressPercent}
      loading={moduleLoading}
      badge={{
        name: "Home Guard",
        image: "/badges/home_hall.webp?v=2",
        description:
          "Congratulations! You've completed the final training session and earned your Home Guard badge.",
      }}
      showBadgeModal={showBadgeModal}
      onCloseBadgeModal={() => setShowBadgeModal(false)}
      nextModuleUrl="/kids/safescape?show_cert_modal=true"
      nextModuleText="Claim Certificate"
      toast={toast}
    >
      {/* ── Hero ── */}
      <ModuleHero
        moduleNum={5}
        title="The Ultimate Defense"
        description="React to danger. Prevent the spark. Prove your knowledge. This is your final training before becoming a certified hero."
      />

      {/* ── Video ── */}
      <ModuleVideoCard
        videoSrc="/modules/assets/videos/m5.mp4"
        subtitleSrc="/modules/assets/subtitles/m5.vtt"
        watched={videoWatched}
        onPlay={handleVideoPlay}
        caption="Watch in Fullscreen for best viewing"
      />

      {/* ── Section 5.1: Protocol 1 (Stop, Drop, Roll + Reflex Terminal) ── */}
      <ModuleSectionCard
        stepBadge="5.1"
        title="Protocol 1: Reactive"
        completed={sdrCompleted}
        locked={!videoWatched}
        lockMessage="Watch the intro video first"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: Clean Stop/Drop/Roll Steps */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-slate-600 dark:text-slate-300 font-medium leading-[1.7] text-[15px] sm:text-[17px]">
              If your clothes catch fire, don't panic. These three moves are your ultimate defense. Master them now so
              you're ready for any emergency.
            </p>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border-y border-slate-100 dark:border-slate-800">
              <div className="py-4 flex items-start gap-4">
                <div className="w-10 h-10 shrink-0 bg-red-500 rounded-xl flex items-center justify-center text-white font-black text-base">
                  1
                </div>
                <div>
                  <h4 className="text-red-600 dark:text-red-400 text-base sm:text-lg font-extrabold uppercase tracking-wide mb-1">
                    STOP
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-[15px] font-medium leading-relaxed">
                    Stop right where you are.{" "}
                    <span className="text-red-600 dark:text-red-400 font-extrabold">Do not run!</span> Running gives the
                    fire oxygen, making it grow bigger.
                  </p>
                </div>
              </div>

              <div className="py-4 flex items-start gap-4">
                <div className="w-10 h-10 shrink-0 bg-amber-500 rounded-xl flex items-center justify-center text-white font-black text-base">
                  2
                </div>
                <div>
                  <h4 className="text-amber-600 dark:text-amber-400 text-base sm:text-lg font-extrabold uppercase tracking-wide mb-1">
                    DROP
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-[15px] font-medium leading-relaxed">
                    Drop to the ground and cover your face. Lying flat protects your face and lungs from the heat.
                  </p>
                </div>
              </div>

              <div className="py-4 flex items-start gap-4">
                <div className="w-10 h-10 shrink-0 bg-emerald-500 rounded-xl flex items-center justify-center text-white font-black text-base">
                  3
                </div>
                <div>
                  <h4 className="text-emerald-600 dark:text-emerald-400 text-base sm:text-lg font-extrabold uppercase tracking-wide mb-1">
                    ROLL
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-[15px] font-medium leading-relaxed">
                    Roll over and over until the fire is out. This smothers the flames and cuts off their air supply.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Reflex Terminal Simulator */}
          <div className="lg:col-span-5">
            <div className="bg-slate-50 dark:bg-slate-950 rounded-3xl p-6 border-2 border-slate-200 dark:border-slate-800 space-y-5 text-center">
              <div>
                <h3 className="text-slate-900 dark:text-white text-lg font-black uppercase tracking-tight">
                  Stop · Drop · Roll Simulator
                </h3>
              </div>

              {/* Screen */}
              <div className="aspect-[4/3] bg-slate-950 rounded-2xl border-2 border-slate-800 relative overflow-hidden flex flex-col items-center justify-center gap-3 p-4">
                <div
                  className={cn(
                    "absolute inset-0 transition-colors duration-300",
                    sdrActive ? "bg-red-500/35" : sdrStep === 3 ? "bg-emerald-500/20" : "bg-transparent"
                  )}
                />
                <div
                  className={cn(
                    "relative z-10 w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300",
                    sdrActive
                      ? "bg-red-500 text-white animate-pulse"
                      : sdrStep === 3
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-800 text-sky-400"
                  )}
                  style={{
                    transform: sdrStep === 2 ? "rotate(90deg)" : sdrStep === 3 ? "rotate(360deg)" : "none",
                  }}
                >
                  {sdrStep === 3 ? <Check className="h-9 w-9 stroke-[3]" /> : <User className="h-9 w-9" />}
                </div>
                <p
                  className={cn(
                    "relative z-10 text-xs sm:text-sm font-black uppercase tracking-wider",
                    sdrActive ? "text-white" : sdrStep === 3 ? "text-emerald-400" : "text-slate-300"
                  )}
                >
                  {sdrStatusText}
                </p>
              </div>

              {/* Mechanical S / D / R Keys */}
              <div className="flex justify-center gap-3">
                {[
                  { k: "s", label: "S", hover: "hover:border-red-400 hover:text-red-500" },
                  { k: "d", label: "D", hover: "hover:border-amber-400 hover:text-amber-500" },
                  { k: "r", label: "R", hover: "hover:border-emerald-400 hover:text-emerald-500" },
                ].map((item) => (
                  <button
                    key={item.k}
                    type="button"
                    onClick={() => handleSdrInput(item.k)}
                    className={cn(
                      "w-14 h-14 rounded-xl border-2 border-b-[5px] font-black text-xl transition-all cursor-pointer select-none active:translate-y-1 active:border-b-2",
                      pressedKey === item.k
                        ? "bg-amber-400 border-amber-600 text-slate-950 translate-y-1 border-b-2"
                        : cn(
                            "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200",
                            item.hover
                          )
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={startSDR}
                  className="w-full bg-[#ff4b3e] hover:bg-[#e83c30] text-white font-extrabold py-3.5 px-6 rounded-2xl shadow-[0_4px_0_#b91c1c] active:translate-y-1 active:shadow-none transition-all uppercase tracking-wider text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="h-4 w-4" />
                  {sdrStep === 3 ? "Replay Simulation" : "Start Simulation"}
                </button>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5">
                  <Keyboard className="h-3.5 w-3.5" />
                  Use Keyboard or Tap S · D · R
                </p>
              </div>
            </div>
          </div>
        </div>
      </ModuleSectionCard>

      {/* ── Activity: Sequence Challenge (3-Round Trap Game) ── */}
      <ModuleSectionCard
        title="Sequence Challenge"
        completed={sdrTrapCompleted}
        locked={!sdrCompleted}
        lockMessage="Complete the Stop, Drop & Roll Simulator first"
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-slate-600 dark:text-slate-300 font-medium text-sm sm:text-base">
              Master the Stop, Drop, and Roll order across 3 rounds — watch out for decoys!
            </p>
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-extrabold tabular-nums">
              <span className="text-slate-500 dark:text-slate-400">
                {trapPhase === "won" ? "3 / 3 Rounds" : `Round ${trapRound + 1} / 3`}
              </span>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <span className="text-amber-600 dark:text-amber-400 uppercase">
                {TRAP_ROUNDS[trapRound]?.name}
              </span>
            </div>
          </div>

          {/* Arena */}
          <div
            className={cn(
              "relative w-full h-64 sm:h-80 bg-slate-950 rounded-2xl border-2 overflow-hidden select-none transition-colors duration-200",
              arenaFlash === "correct"
                ? "border-emerald-400 shadow-[inset_0_0_32px_rgba(16,185,129,0.22)]"
                : arenaFlash === "wrong"
                ? "border-red-500 shadow-[inset_0_0_36px_rgba(239,68,68,0.3)]"
                : "border-slate-200 dark:border-slate-800"
            )}
          >
            {/* Spawned Floating Words with Spring Pop-Up & Clicked Animations */}
            <AnimatePresence>
              {trapPhase === "playing" &&
                trapWords.map((fw) => (
                  <motion.button
                    key={fw.id}
                    type="button"
                    onClick={() => handleTrapWordClick(fw)}
                    style={{ top: fw.top, left: fw.left }}
                    initial={{ opacity: 0, scale: 0.35, y: 20, rotate: fw.tilt }}
                    animate={
                      fw.status === "correct"
                        ? {
                            scale: [1, 0.85, 1.32, 0.2],
                            y: [0, 2, -16, -24],
                            opacity: [1, 1, 0.9, 0],
                            rotate: 0,
                            transition: { duration: 0.26, ease: "easeOut" },
                          }
                        : fw.status === "wrong"
                        ? {
                            x: [0, -12, 12, -9, 9, -4, 0],
                            scale: [1, 1.08, 0.96, 1],
                            rotate: [0, -3, 3, -2, 0],
                            transition: { duration: 0.38, ease: "easeInOut" },
                          }
                        : {
                            opacity: 1,
                            scale: 1,
                            y: 0,
                            rotate: 0,
                            transition: {
                              type: "spring",
                              stiffness: 520,
                              damping: 20,
                              mass: 0.75,
                            },
                          }
                    }
                    exit={{
                      opacity: 0,
                      scale: 0.55,
                      y: -8,
                      transition: { duration: 0.16, ease: "easeIn" },
                    }}
                    whileHover={fw.status === "idle" ? { scale: 1.08, y: -2 } : undefined}
                    whileTap={fw.status === "idle" ? { scale: 0.9, y: 2 } : undefined}
                    className={cn(
                      "absolute px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl font-black text-sm sm:text-base text-white cursor-pointer overflow-hidden",
                      fw.status === "correct"
                        ? "bg-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.85)] ring-2 ring-white pointer-events-none"
                        : fw.status === "wrong"
                        ? "bg-red-600 shadow-[0_0_24px_rgba(239,68,68,0.85)] ring-2 ring-red-200 pointer-events-none"
                        : fw.isDecoy
                        ? "bg-red-500 hover:bg-red-400 shadow-[0_4px_0_#991b1b]"
                        : "bg-emerald-500 hover:bg-emerald-400 shadow-[0_4px_0_#047857]"
                    )}
                  >
                    <span className="relative z-10">{fw.word}</span>
                    {/* Subtle live countdown strip showing how long the target stays up */}
                    {fw.status === "idle" && (
                      <motion.span
                        initial={{ scaleX: 1 }}
                        animate={{ scaleX: 0 }}
                        transition={{ duration: fw.duration / 1000, ease: "linear" }}
                        style={{ transformOrigin: "left center" }}
                        className="absolute bottom-0 left-0 right-0 h-1 bg-white/40 pointer-events-none"
                      />
                    )}
                  </motion.button>
                ))}
            </AnimatePresence>

            {/* Radial Click Burst Shockwaves + Floating Hit Callouts */}
            <AnimatePresence>
              {clickBursts.map((burst) => (
                <div
                  key={burst.id}
                  style={{ top: burst.top, left: burst.left }}
                  className="absolute pointer-events-none z-20"
                >
                  {/* Expanding Shockwave Ring */}
                  <motion.span
                    initial={{ scale: 0.4, opacity: 0.9 }}
                    animate={{ scale: 2.3, opacity: 0 }}
                    transition={{ duration: 0.42, ease: "easeOut" }}
                    className={cn(
                      "block w-14 h-10 rounded-full border-2",
                      burst.ok ? "border-emerald-300" : "border-red-400"
                    )}
                  />
                  {/* 6 Radial Spark Particles */}
                  {burst.ok &&
                    [0, 60, 120, 180, 240, 300].map((deg) => {
                      const rad = (deg * Math.PI) / 180
                      return (
                        <motion.span
                          key={deg}
                          initial={{ x: 24, y: 16, scale: 1, opacity: 1 }}
                          animate={{
                            x: 24 + Math.cos(rad) * 44,
                            y: 16 + Math.sin(rad) * 34,
                            scale: 0,
                            opacity: 0,
                          }}
                          transition={{ duration: 0.42, ease: "easeOut" }}
                          className="absolute top-0 left-0 w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]"
                        />
                      )
                    })}
                  {/* Floating Label Pop */}
                  <motion.span
                    initial={{ y: 0, scale: 0.7, opacity: 0 }}
                    animate={{ y: -28, scale: 1.05, opacity: [0, 1, 0] }}
                    transition={{ duration: 0.48, ease: "easeOut" }}
                    className={cn(
                      "absolute -top-2 left-2 whitespace-nowrap font-black text-xs sm:text-sm tracking-wider drop-shadow",
                      burst.ok ? "text-emerald-300" : "text-red-400"
                    )}
                  >
                    {burst.label}
                  </motion.span>
                </div>
              ))}
            </AnimatePresence>

            {/* Round-Up Pop-In Banner */}
            <AnimatePresence>
              {roundBanner && trapPhase === "playing" && (
                <motion.div
                  key={roundBanner}
                  initial={{ opacity: 0, scale: 0.65 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.15 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
                >
                  <div className="px-6 py-3 rounded-2xl bg-slate-900/90 border border-amber-400/50 text-amber-300 font-black text-lg sm:text-2xl uppercase tracking-wider shadow-xl">
                    {roundBanner}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Idle Overlay */}
            {trapPhase === "idle" && (
              <div className="absolute inset-0 bg-white/92 dark:bg-slate-900/95 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center gap-4">
                <div className="w-14 h-14 bg-amber-50 dark:bg-amber-950/40 rounded-full flex items-center justify-center border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400">
                  <Play className="h-6 w-6 fill-current ml-0.5" />
                </div>
                <div>
                  <h3 className="text-slate-900 dark:text-white text-xl font-black uppercase">Begin Training</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-sm font-medium mt-1">
                    Click STOP → DROP → ROLL in order.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startTrapGame}
                  className="bg-[#ff4b3e] hover:bg-[#e83c30] text-white font-extrabold py-3 px-8 rounded-full shadow-[0_4px_0_#b91c1c] active:translate-y-0.5 active:shadow-none transition-all uppercase tracking-wider text-xs sm:text-sm cursor-pointer"
                >
                  Start Challenge
                </button>
              </div>
            )}

            {/* Win / Lose Overlay */}
            <AnimatePresence>
              {(trapPhase === "won" || trapPhase === "lost") && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  className="absolute inset-0 bg-white/95 dark:bg-slate-900/95 flex flex-col items-center justify-center p-6 text-center gap-4 z-30"
                >
                  <h3
                    className={cn(
                      "text-2xl sm:text-3xl font-black uppercase",
                      trapPhase === "won" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                    )}
                  >
                    {trapPhase === "won" ? "Sequence Master!" : "Try Again!"}
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base font-medium max-w-md">
                    {trapResultMsg}
                  </p>
                  <button
                    type="button"
                    onClick={startTrapGame}
                    className="inline-flex items-center gap-2 bg-[#ff4b3e] hover:bg-[#e83c30] text-white font-extrabold py-2.5 px-7 rounded-full shadow-[0_4px_0_#b91c1c] active:translate-y-0.5 active:shadow-none transition-all uppercase tracking-wider text-xs sm:text-sm cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {trapPhase === "won" ? "Play Again" : "Retry"}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sequence Progress Pills (with spring bounce when completed!) */}
          <div className="flex items-center justify-center gap-3">
            {CORRECT_SEQ.map((label, i) => {
              const done = trapPhase === "won" || i < trapSeqIdx
              const next = trapPhase === "playing" && i === trapSeqIdx
              return (
                <motion.span
                  key={label}
                  animate={done ? { scale: [1, 1.16, 1] } : next ? { scale: 1.05 } : { scale: 1 }}
                  transition={{ type: "spring", stiffness: 460, damping: 20 }}
                  className={cn(
                    "px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest border-2 transition-colors",
                    done
                      ? "bg-emerald-500 border-emerald-600 text-white shadow-[0_3px_0_#047857]"
                      : next
                      ? "bg-amber-400 border-amber-500 text-slate-950 shadow-[0_3px_0_#b45309]"
                      : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                  )}
                >
                  {label}
                </motion.span>
              )
            })}
          </div>
        </div>
      </ModuleSectionCard>

      {/* ── Section 5.2: Protocol 2 (Prevention + Hazard Hunt) ── */}
      <ModuleSectionCard
        stepBadge="5.2"
        title="Protocol 2: Prevention — Hazard Hunt"
        completed={hazardHuntCompleted}
        locked={!sdrTrapCompleted}
        lockMessage="Complete the Sequence Challenge first"
      >
        <div className="space-y-6">
          {/* Top: Clean Prevention Checklist */}
          <div className="space-y-4">
            <p className="text-slate-600 dark:text-slate-300 font-medium text-[15px] sm:text-base leading-relaxed">
              Heroes stop fires before they start. Use your{" "}
              <strong className="text-slate-900 dark:text-white font-extrabold">Safety Scanning</strong> skills!
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  num: "1",
                  content: (
                    <>
                      Keep toys <strong className="text-slate-900 dark:text-white font-extrabold">3 feet away</strong>{" "}
                      from heaters and stoves.
                    </>
                  ),
                },
                {
                  num: "2",
                  content: (
                    <>
                      Report <strong className="text-slate-900 dark:text-white font-extrabold">broken cords</strong> to
                      a grown-up immediately.
                    </>
                  ),
                },
                {
                  num: "3",
                  content: (
                    <>
                      Remind adults to{" "}
                      <strong className="text-slate-900 dark:text-white font-extrabold">blow out candles</strong> before
                      leaving.
                    </>
                  ),
                },
              ].map((rule) => (
                <div
                  key={rule.num}
                  className="bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 flex items-start gap-3"
                >
                  <span className="h-6 w-6 rounded-lg bg-slate-200/80 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {rule.num}
                  </span>
                  <p className="text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                    {rule.content}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 px-4 py-3 bg-red-50/70 dark:bg-red-950/25 rounded-2xl border border-red-200/75 dark:border-red-900/40">
              <Ban className="h-4 w-4 text-red-500 shrink-0" />
              <span className="text-red-700 dark:text-red-400 font-extrabold text-xs sm:text-sm">
                NEVER put objects into electrical sockets!
              </span>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-slate-100 dark:border-slate-800" />

          {/* Bottom: Spacious Full-Width Interactive Room Hazard Hunt */}
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-slate-700 dark:text-slate-200 font-bold text-sm sm:text-base inline-flex items-center gap-2">
                <Search className="h-4 w-4 text-[#ff4b3e] shrink-0" />
                Tap all <strong className="text-slate-900 dark:text-white font-extrabold">4 fire hazards</strong> in the
                room below.
              </p>

              <div className="flex items-center gap-2.5">
                <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-extrabold tabular-nums">
                  {foundHazards.length} / {HAZARDS.length} Found
                </span>
                {foundHazards.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFoundHazards([])
                      setShowHazardOverlay(false)
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 shadow-sm">
              <img
                src="/modules/assets/images/hazard_room.webp"
                alt="Room with fire hazards"
                className="w-full h-full object-cover"
              />

              {HAZARDS.map((h) => {
                const isFound = foundHazards.includes(h.id)
                return (
                  <button
                    key={h.id}
                    type="button"
                    aria-label={`Fire hazard: ${h.id}`}
                    onClick={() => handleFindHazard(h.id)}
                    style={h.style}
                    className={cn(
                      "absolute rounded-xl border-2 transition-all flex items-start justify-end p-1.5 cursor-pointer min-w-[44px] min-h-[44px]",
                      isFound
                        ? "border-emerald-400/90 bg-emerald-500/15 pointer-events-none"
                        : "border-transparent hover:border-amber-300/80 hover:bg-white/10"
                    )}
                  >
                    {isFound && (
                      <motion.span
                        initial={{ scale: 0, rotate: -20 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 520, damping: 20 }}
                        className="h-6 w-6 rounded-full bg-emerald-500 text-white shadow-md flex items-center justify-center"
                      >
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </motion.span>
                    )}
                  </button>
                )
              })}

              <AnimatePresence>
                {showHazardOverlay && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 z-30 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-5 text-center gap-3"
                  >
                    <div className="w-14 h-14 bg-emerald-500/20 rounded-full flex items-center justify-center border-2 border-emerald-400 text-emerald-400">
                      <Award className="h-7 w-7" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase">Area Secured!</h3>
                    <p className="text-slate-300 text-xs sm:text-sm font-medium max-w-sm">
                      All hazards identified. You have successfully prevented a potential fire!
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowHazardOverlay(false)}
                      className="bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold px-6 py-2.5 rounded-full text-xs uppercase tracking-wider shadow-[0_3px_0_#047857] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                    >
                      Continue Mission
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Clean 4-Hazard Discovery Chips Below Image (no overlapping labels on art!) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {HAZARDS.map((h, idx) => {
                const isFound = foundHazards.includes(h.id)
                return (
                  <motion.div
                    key={h.id}
                    animate={isFound ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 22 }}
                    className={cn(
                      "px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors",
                      isFound
                        ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                        : "bg-slate-50 dark:bg-slate-800/40 border-dashed border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500"
                    )}
                  >
                    {isFound ? (
                      <>
                        <Check className="h-3.5 w-3.5 stroke-[3] shrink-0" />
                        <span>{h.id}</span>
                      </>
                    ) : (
                      <span>Hazard #{idx + 1}</span>
                    )}
                  </motion.div>
                )
              })}
            </div>
          </div>
        </div>
      </ModuleSectionCard>

      {/* ── Hero Summary ── */}
      <ModuleSectionCard
        locked={!hazardHuntCompleted}
        lockMessage="Complete the Hazard Hunt first"
        className="bg-slate-900 dark:bg-slate-900 border-slate-800 text-center"
      >
        <div className="max-w-3xl mx-auto space-y-5">
          <h2 className="text-2xl sm:text-4xl font-black text-white leading-tight tracking-tight">
            You Are a Fire Safety Hero!
          </h2>
          <div className="h-1 w-16 bg-amber-400 mx-auto rounded-full" />

          <p className="text-sm sm:text-[17px] text-slate-200 font-medium leading-[1.75]">
            Congratulations! You have completed your training. You learned that{" "}
            <strong className="text-white font-extrabold">fire is a tool, not a toy</strong>, and what it needs to burn
            (Fuel, Heat, Oxygen). You know that{" "}
            <strong className="text-white font-extrabold">smoke alarms</strong> are your home's nose, and you know
            exactly what to do when they beep.
          </p>
          <p className="text-sm sm:text-[17px] text-slate-200 font-medium leading-[1.75]">
            You mastered the <strong className="text-white font-extrabold">Family Escape Plan</strong> with two ways
            out and a safe meeting spot. And you've learned the special hero moves of{" "}
            <strong className="text-white font-extrabold">“Get Low and Go”</strong> and{" "}
            <strong className="text-white font-extrabold">“Stop, Drop, and Roll!”</strong>
          </p>
          <div className="bg-white/10 p-5 sm:p-6 rounded-2xl border border-white/15 inline-block">
            <p className="text-sm sm:text-lg font-bold text-amber-100 leading-relaxed">
              “By remembering these rules and sharing them, you are protecting everyone you love. Your knowledge is your
              power. Be proud, be prepared, and stay safe!”
            </p>
          </div>
        </div>
      </ModuleSectionCard>

      {/* ── Adaptive Final Exam Quiz ── */}
      <AdaptiveQuiz
        moduleNumber={currentModule}
        isLocked={!hazardHuntCompleted}
        lockMessage="Complete the Hazard Hunt above first"
        initialQuizPassed={quizPassed}
        initialQuizScore={quizScore ?? undefined}
        initialQuizAnswers={quizAnswers}
        initialQuizQuestions={quizQuestions.length > 0 ? quizQuestions : initialProgress?.sectionData?.module5?.quizQuestions}
        onComplete={(score) => {
          const wasCompleted = moduleCompleted
          setQuizPassed(true)
          setQuizScore(score)
          setModuleCompleted(true)
          setCompletedModules((prev) => (prev.includes(currentModule) ? prev : [...prev, currentModule]))
          if (!wasCompleted) setShowBadgeModal(true)
        }}
        nextModuleUrl="/kids/safescape?show_cert_modal=true"
        nextModuleText="Back to Course Hub"
      />
    </KidsModuleLayout>
  )
}

ModuleFivePage.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>

export default ModuleFivePage
