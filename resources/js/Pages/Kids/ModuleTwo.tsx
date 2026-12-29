"use client"

import React, { useEffect, useState, useMemo, useRef, useCallback } from "react"
import {
  Bell,
  Box,
  Flag,
  Footprints,
  Hand,
  Play,
  Power,
  RotateCcw,
  Timer,
  Users,
  Volume2,
} from "lucide-react"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"
import { cn } from "@/lib/utils"
import { AdaptiveQuiz } from "@/Components/AdaptiveQuiz"
import { getVolume } from "@/lib/audio"
import {
  KidsModuleLayout,
  ModuleHero,
  ModuleSectionCard,
  ModuleVideoCard,
  SectionCompleteButton,
  isTruthyFlag,
  type ModuleToastState,
} from "@/Components/Kids/KidsModuleShell"

const BPM = 100
const BEAT_MS = 60000 / BPM // 600ms
const BEAT_WINDOW = 250

const ModuleTwoPage = ({ moduleNum, initialProgress }: { moduleNum?: number; initialProgress?: any }) => {
  const currentModule = moduleNum || 2
  const m2Init = initialProgress?.sectionData?.module2 ?? {}

  // ── Persisted Progress State (exact legacy DB keys preserved) ──
  const [videoWatched, setVideoWatched] = useState(isTruthyFlag(m2Init.videoWatched))
  const [soundDetectivePassed, setSoundDetectivePassed] = useState(isTruthyFlag(m2Init.soundDetectivePassed))
  const [networkMapViewed, setNetworkMapViewed] = useState(isTruthyFlag(m2Init.networkMapViewed))
  const [rhythmGameCompleted, setRhythmGameCompleted] = useState(isTruthyFlag(m2Init.rhythmGameCompleted))
  const [safeMeetingPlaceRead, setSafeMeetingPlaceRead] = useState(isTruthyFlag(m2Init.safeMeetingPlaceRead))
  const [quizPassed, setQuizPassed] = useState(isTruthyFlag(m2Init.quizPassed))
  const [quizScore, setQuizScore] = useState<number | null>(
    m2Init.quizScore !== undefined && m2Init.quizScore !== null ? Number(m2Init.quizScore) : null
  )
  const [quizAnswers, setQuizAnswers] = useState<(number | null)[]>(m2Init.quizAnswers || [])
  const [quizQuestions, setQuizQuestions] = useState<any[]>(m2Init.quizQuestions || [])

  const [moduleCompleted, setModuleCompleted] = useState(
    initialProgress?.completedModules?.includes(currentModule) || false
  )
  const [completedModules, setCompletedModules] = useState<number[]>(initialProgress?.completedModules || [])
  const [moduleLoading, setModuleLoading] = useState(!initialProgress)
  const [showBadgeModal, setShowBadgeModal] = useState(false)
  const [toast, setToast] = useState<ModuleToastState | null>(null)

  const badgeAwardedRef = useRef(false)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Sound Detective State ──
  const [selectedSound, setSelectedSound] = useState<"recess" | "whistle" | "fire" | null>(
    isTruthyFlag(m2Init.soundDetectivePassed) ? "fire" : null
  )
  const [playingSound, setPlayingSound] = useState<"recess" | "whistle" | "fire" | null>(null)
  const [heardSounds, setHeardSounds] = useState<("recess" | "whistle" | "fire")[]>(
    isTruthyFlag(m2Init.soundDetectivePassed) ? ["recess", "whistle", "fire"] : []
  )
  const [soundFeedback, setSoundFeedback] = useState<{ ok: boolean; text: string } | null>(
    isTruthyFlag(m2Init.soundDetectivePassed)
      ? { ok: true, text: "CORRECT! Long Continuous Ring = Fire!" }
      : null
  )
  const playIndicatorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Alarm Network Map State ──
  const [networkActive, setNetworkActive] = useState(false)
  const [bellsRinging, setBellsRinging] = useState(false)
  const networkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Shared Audio Refs (Sound Detective + Network Map + Rhythm Metronome) ──
  const audioCtxRef = useRef<AudioContext | null>(null)
  const fireAlarmAudioRef = useRef<HTMLAudioElement | null>(null)
  const activeOscRef = useRef<OscillatorNode[]>([])
  const fireAlarmTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Rhythm Marshal Challenge State ──
  const trackRef = useRef<HTMLDivElement>(null)
  const [rhythmPhase, setRhythmPhase] = useState<"idle" | "countdown" | "playing" | "warning" | "gameover" | "won">(
    isTruthyFlag(m2Init.rhythmGameCompleted) ? "won" : "idle"
  )
  const [countdownText, setCountdownText] = useState("3")
  const [timeLeft, setTimeLeft] = useState(15)
  const [rhythmScore, setRhythmScore] = useState(0)
  const [positionX, setPositionX] = useState(0)
  const [stumbling, setStumbling] = useState(false)
  const [rhythmFeedback, setRhythmFeedback] = useState<{ text: string; ok: boolean } | null>(null)
  const [overlayNotice, setOverlayNotice] = useState<{ title: string; desc: string; isWarning?: boolean } | null>(null)

  const gameRunningRef = useRef(false)
  const lastBeatTimeRef = useRef(0)
  const lastTapTimeRef = useRef(0)
  const lastActionTimeRef = useRef(0)
  const warningCountRef = useRef(0)
  const positionXRef = useRef(0)
  const scoreRef = useRef(0)
  const timeLeftRef = useRef(15)
  const winThresholdRef = useRef(460)
  const stepSizeRef = useRef(38)

  const metronomeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const gameTimerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const inactivityIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const showToast = useCallback((msg: string, type: "success" | "info" = "success") => {
    setToast({ msg, type })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(null), 3000)
  }, [])

  // Safe partial merge save
  const saveSectionPatch = useCallback(
    async (patch: Record<string, any>, completed = false) => {
      try {
        await axios.post("/api/kids/safescape", {
          moduleNum: currentModule,
          sectionData: patch,
          completed,
        })
      } catch (err: any) {
        console.error("Failed to sync Module 2 progress:", err.response?.data || err.message)
      }
    },
    [currentModule]
  )

  // Hydrate latest progress from API on mount
  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get("/api/kids/safescape")
        const data = res.data
        const m2 = data.sectionData?.module2 ?? {}
        if (isTruthyFlag(m2.videoWatched)) setVideoWatched(true)
        if (isTruthyFlag(m2.soundDetectivePassed)) {
          setSoundDetectivePassed(true)
          setSelectedSound("fire")
          setSoundFeedback({ ok: true, text: "CORRECT! Long Continuous Ring = Fire!" })
        }
        if (isTruthyFlag(m2.networkMapViewed)) setNetworkMapViewed(true)
        if (isTruthyFlag(m2.rhythmGameCompleted)) {
          setRhythmGameCompleted(true)
          setRhythmPhase((prev) => (prev === "idle" ? "won" : prev))
        }
        if (isTruthyFlag(m2.safeMeetingPlaceRead)) setSafeMeetingPlaceRead(true)
        if (isTruthyFlag(m2.quizPassed)) setQuizPassed(true)
        if (m2.quizAnswers) setQuizAnswers(m2.quizAnswers)
        if (m2.quizQuestions) setQuizQuestions(m2.quizQuestions)
        if (m2.quizScore !== undefined && m2.quizScore !== null) setQuizScore(Number(m2.quizScore))
        if (data.completedModules) setCompletedModules(data.completedModules)
        if (data.completedModules?.includes(currentModule)) setModuleCompleted(true)
      } catch (err) {
        console.error("Failed to load Module 2 state:", err)
      } finally {
        setModuleLoading(false)
      }
    }
    load()
  }, [currentModule])

  // Award badge automatically on module completion
  useEffect(() => {
    if (moduleCompleted && !badgeAwardedRef.current) {
      badgeAwardedRef.current = true
      axios
        .post("/api/badges/award", {
          badge_id: `module_${currentModule}`,
          badge_name: "Safety Leader",
          badge_icon: "/badges/shield_hall.webp?v=2",
        })
        .catch((err: any) => {
          console.error("Failed to award Module 2 badge:", err.response?.data || err.message)
        })
    }
  }, [moduleCompleted, currentModule])

  // Progress % matching KidsController (6 steps)
  const progressPercent = useMemo(() => {
    if (moduleCompleted) return 100
    const steps = [
      videoWatched,
      soundDetectivePassed,
      networkMapViewed,
      rhythmGameCompleted,
      safeMeetingPlaceRead,
      quizPassed,
    ]
    return Math.round((steps.filter(Boolean).length / steps.length) * 100)
  }, [
    videoWatched,
    soundDetectivePassed,
    networkMapViewed,
    rhythmGameCompleted,
    safeMeetingPlaceRead,
    quizPassed,
    moduleCompleted,
  ])

  // ── Audio Helpers ──
  const ensureAudio = () => {
    if (typeof window === "undefined") return null
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
    if (!audioCtxRef.current && AudioCtx) {
      audioCtxRef.current = new AudioCtx()
    }
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {})
    }
    if (!fireAlarmAudioRef.current) {
      const a = new Audio("/modules/module_2/audio/fire_alarm.mp3")
      a.preload = "auto"
      fireAlarmAudioRef.current = a
    }
    return audioCtxRef.current
  }

  const stopAllSounds = useCallback(() => {
    activeOscRef.current.forEach((osc) => {
      try {
        osc.stop()
        osc.disconnect()
      } catch {}
    })
    activeOscRef.current = []
    if (fireAlarmAudioRef.current) {
      fireAlarmAudioRef.current.pause()
      fireAlarmAudioRef.current.currentTime = 0
    }
    if (fireAlarmTimeoutRef.current) {
      clearTimeout(fireAlarmTimeoutRef.current)
      fireAlarmTimeoutRef.current = null
    }
    if (playIndicatorTimerRef.current) {
      clearTimeout(playIndicatorTimerRef.current)
      playIndicatorTimerRef.current = null
    }
    setPlayingSound(null)
  }, [])

  const playSampleSound = (type: "recess" | "whistle" | "fire") => {
    // Toggle stop if user taps the currently playing card
    if (playingSound === type) {
      stopAllSounds()
      return
    }
    setHeardSounds((prev) => (prev.includes(type) ? prev : [...prev, type]))
    const vol = getVolume("games")
    stopAllSounds()
    setPlayingSound(type)

    const visualDuration = type === "fire" ? 3000 : 600
    playIndicatorTimerRef.current = setTimeout(() => {
      setPlayingSound((curr) => (curr === type ? null : curr))
    }, visualDuration)

    if (vol <= 0) return
    const ctx = ensureAudio()
    if (!ctx) return

    const now = ctx.currentTime
    if (type === "recess") {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(800, now)
      osc.frequency.setValueAtTime(1000, now + 0.1)
      gain.gain.setValueAtTime(0.14 * vol, now)
      gain.gain.linearRampToValueAtTime(0.001, now + 0.5)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.52)
      activeOscRef.current.push(osc)
    } else if (type === "whistle") {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sawtooth"
      osc.frequency.setValueAtTime(400, now)
      osc.frequency.linearRampToValueAtTime(600, now + 0.5)
      gain.gain.setValueAtTime(0.1 * vol, now)
      gain.gain.linearRampToValueAtTime(0.001, now + 0.5)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.52)
      activeOscRef.current.push(osc)
    } else if (type === "fire" && fireAlarmAudioRef.current) {
      fireAlarmAudioRef.current.volume = Math.min(1, 0.55 * vol)
      fireAlarmAudioRef.current.currentTime = 0
      fireAlarmAudioRef.current.play().catch(() => {})
      fireAlarmTimeoutRef.current = setTimeout(() => {
        if (fireAlarmAudioRef.current) {
          fireAlarmAudioRef.current.pause()
          fireAlarmAudioRef.current.currentTime = 0
        }
        setPlayingSound((curr) => (curr === "fire" ? null : curr))
      }, 3000)
    }
  }

  // Cleanup all audio & timers on unmount
  const clearRhythmTimers = useCallback(() => {
    gameRunningRef.current = false
    if (metronomeTimerRef.current) clearTimeout(metronomeTimerRef.current)
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
    if (gameTimerIntervalRef.current) clearInterval(gameTimerIntervalRef.current)
    if (inactivityIntervalRef.current) clearInterval(inactivityIntervalRef.current)
    metronomeTimerRef.current = null
    countdownIntervalRef.current = null
    gameTimerIntervalRef.current = null
    inactivityIntervalRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      clearRhythmTimers()
      stopAllSounds()
      if (networkTimerRef.current) clearTimeout(networkTimerRef.current)
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [clearRhythmTimers, stopAllSounds])

  // ── Section Handlers ──
  const handleVideoPlay = () => {
    if (!videoWatched) {
      setVideoWatched(true)
      saveSectionPatch({ videoWatched: true })
      showToast("Video started! Keep watching and continue when ready.")
    }
  }

  const handleSelectSound = (type: "recess" | "whistle" | "fire") => {
    setSelectedSound(type)
    if (type === "fire") {
      setSoundFeedback({ ok: true, text: "CORRECT! Long Continuous Ring = Fire!" })
      if (!soundDetectivePassed) {
        setSoundDetectivePassed(true)
        saveSectionPatch({ soundDetectivePassed: true })
        showToast("Sound Detective passed!")
      }
    } else {
      setSoundFeedback({ ok: false, text: "Incorrect. That sounds like a bell or whistle." })
    }
  }

  const triggerNetwork = () => {
    setNetworkActive(false)
    setBellsRinging(false)
    if (networkTimerRef.current) clearTimeout(networkTimerRef.current)
    requestAnimationFrame(() => {
      setNetworkActive(true)
      networkTimerRef.current = setTimeout(() => {
        setBellsRinging(true)
        playSampleSound("fire")
      }, 850)
    })
  }

  const handleMarkContentRead = () => {
    if (networkMapViewed) return
    setNetworkMapViewed(true)
    saveSectionPatch({ networkMapViewed: true })
    showToast("Alarm system section completed!")
  }

  const handleMarkMeetingRead = () => {
    if (safeMeetingPlaceRead) return
    setSafeMeetingPlaceRead(true)
    saveSectionPatch({ safeMeetingPlaceRead: true })
    showToast("Section 2.4 completed! Take the quiz now!")
  }

  // ── Rhythm Marshal Challenge Logic ──
  const scheduleMetronomeTick = useCallback(() => {
    if (!gameRunningRef.current) return
    const vol = getVolume("games")
    const ctx = ensureAudio()
    if (ctx && vol > 0) {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.setValueAtTime(1000, now)
      gain.gain.setValueAtTime(0.18 * vol, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.055)
    }
    lastBeatTimeRef.current = Date.now()
    metronomeTimerRef.current = setTimeout(scheduleMetronomeTick, BEAT_MS)
  }, [])

  const triggerGameOver = useCallback(
    (title: string, desc: string) => {
      clearRhythmTimers()
      setOverlayNotice({ title, desc, isWarning: false })
      setRhythmPhase("gameover")
    },
    [clearRhythmTimers]
  )

  const startLiveRhythmLoop = useCallback(() => {
    gameRunningRef.current = true
    lastActionTimeRef.current = Date.now()
    setRhythmPhase("playing")
    setOverlayNotice(null)
    scheduleMetronomeTick()

    gameTimerIntervalRef.current = setInterval(() => {
      if (!gameRunningRef.current) return
      timeLeftRef.current -= 1
      setTimeLeft(timeLeftRef.current)
      if (timeLeftRef.current <= 0) {
        triggerGameOver("TOO SLOW!", "The smoke caught up. Move with rhythm!")
      }
    }, 1000)

    inactivityIntervalRef.current = setInterval(() => {
      if (!gameRunningRef.current) return
      if (Date.now() - lastActionTimeRef.current > 3000) {
        triggerGameOver("FROZEN!", "You stopped moving for too long.")
      }
    }, 250)
  }, [scheduleMetronomeTick, triggerGameOver])

  const startRhythmGame = () => {
    clearRhythmTimers()
    ensureAudio()
    setRhythmPhase("countdown")
    setCountdownText("3")
    setOverlayNotice(null)
    setRhythmFeedback(null)

    let count = 3
    countdownIntervalRef.current = setInterval(() => {
      count -= 1
      if (count > 0) {
        setCountdownText(String(count))
      } else if (count === 0) {
        setCountdownText("GO!")
      } else {
        if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current)
        countdownIntervalRef.current = null

        const containerW = trackRef.current?.offsetWidth || 540
        winThresholdRef.current = Math.max(150, containerW - 140)
        stepSizeRef.current = Math.max(20, Math.round(winThresholdRef.current / 12))

        positionXRef.current = 0
        warningCountRef.current = 0
        scoreRef.current = 0
        timeLeftRef.current = 15
        lastTapTimeRef.current = 0

        setPositionX(0)
        setRhythmScore(0)
        setTimeLeft(15)
        startLiveRhythmLoop()
      }
    }, 850)
  }

  const handleRhythmWarning = useCallback(
    (reason: string) => {
      warningCountRef.current += 1
      scoreRef.current = Math.max(0, scoreRef.current - 50)
      setRhythmScore(scoreRef.current)

      if (warningCountRef.current === 1) {
        clearRhythmTimers()
        setOverlayNotice({
          title: "WARNING!",
          desc: `${reason} Stay calm and follow the beat.`,
          isWarning: true,
        })
        setRhythmPhase("warning")
      } else {
        triggerGameOver("PANIC CAUSED!", "You stumbled too many times. Stay calm!")
      }
    },
    [clearRhythmTimers, triggerGameOver]
  )

  const handleRhythmStep = useCallback(() => {
    if (!gameRunningRef.current) return
    const now = Date.now()
    lastActionTimeRef.current = now

    if (now - lastTapTimeRef.current < 300) {
      lastTapTimeRef.current = now
      handleRhythmWarning("Too Fast!")
      return
    }
    lastTapTimeRef.current = now

    const timeSinceTick = now - lastBeatTimeRef.current
    const isOnBeat = timeSinceTick < BEAT_WINDOW || timeSinceTick > BEAT_MS - BEAT_WINDOW

    if (isOnBeat) {
      positionXRef.current += stepSizeRef.current
      scoreRef.current += 100
      setPositionX(positionXRef.current)
      setRhythmScore(scoreRef.current)
      setRhythmFeedback({ text: "WALK!", ok: true })
    } else {
      setStumbling(true)
      setTimeout(() => setStumbling(false), 380)
      setRhythmFeedback({ text: "OFF BEAT!", ok: false })
      handleRhythmWarning("Off Beat!")
      return
    }

    if (positionXRef.current >= winThresholdRef.current) {
      clearRhythmTimers()
      scoreRef.current += timeLeftRef.current * 50
      setRhythmScore(scoreRef.current)
      setRhythmFeedback({ text: "SAFE!", ok: true })
      setRhythmPhase("won")

      if (!rhythmGameCompleted) {
        setRhythmGameCompleted(true)
        saveSectionPatch({ rhythmGameCompleted: true })
        showToast("Rhythm Marshal completed!")
      }
    }
  }, [clearRhythmTimers, handleRhythmWarning, rhythmGameCompleted, saveSectionPatch, showToast])

  // Bind Spacebar ONLY while Rhythm Marshal is actively playing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.code === "Space" || e.key === " ") && gameRunningRef.current) {
        e.preventDefault()
        handleRhythmStep()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [handleRhythmStep])

  return (
    <KidsModuleLayout
      moduleNum={currentModule}
      moduleTitle="The School Drill"
      completedModules={completedModules}
      progressPercent={progressPercent}
      loading={moduleLoading}
      badge={{
        name: "Safety Leader",
        image: "/badges/shield_hall.webp?v=2",
        description: "Congratulations! You've mastered the Fire Drill and earned your Safety Leader badge.",
      }}
      showBadgeModal={showBadgeModal}
      onCloseBadgeModal={() => setShowBadgeModal(false)}
      nextModuleUrl="/kids/safescape/3"
      nextModuleText="Go to Module 3"
      toast={toast}
    >
      {/* ── Hero ── */}
      <ModuleHero
        moduleNum={2}
        title="Listen, Line Up, Lead"
        description="In school, safety is about teamwork. Recognize the signal, gather your team, and lead them to safety with rhythm and calm."
      />

      {/* ── Video ── */}
      <ModuleVideoCard
        videoSrc="/modules/assets/videos/m2.mp4"
        subtitleSrc="/modules/assets/subtitles/m2.vtt"
        watched={videoWatched}
        onPlay={handleVideoPlay}
        caption="Watch in Fullscreen for best viewing"
      />

      {/* ── Activity: The Sound Detective ── */}
      <ModuleSectionCard
        title="The Sound Detective"
        completed={soundDetectivePassed}
        locked={!videoWatched}
        lockMessage="Watch the intro video first"
      >
        <div className="space-y-6">
          <p className="text-slate-600 dark:text-slate-300 font-medium text-[15px] sm:text-[17px] leading-[1.7]">
            Step 1: Listen to all three sounds. Step 2: Choose the correct{" "}
            <strong className="text-slate-900 dark:text-white font-extrabold">School Fire Alarm</strong>.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {(
              [
                {
                  id: "recess" as const,
                  letter: "A",
                  label: "Sound A",
                  reveal: "School Recess Bell",
                  playBtn: "bg-amber-500 hover:bg-amber-400 text-white shadow-[0_4px_0_#b45309]",
                  barColor: "bg-amber-400",
                  ringColor: "border-amber-400/70 bg-amber-50/50 dark:bg-amber-950/20",
                  heights: [35, 65, 90, 50, 80, 45, 30],
                },
                {
                  id: "whistle" as const,
                  letter: "B",
                  label: "Sound B",
                  reveal: "Coach's Whistle",
                  playBtn: "bg-sky-500 hover:bg-sky-400 text-white shadow-[0_4px_0_#0369a1]",
                  barColor: "bg-sky-400",
                  ringColor: "border-sky-400/70 bg-sky-50/50 dark:bg-sky-950/20",
                  heights: [25, 45, 70, 95, 75, 55, 40],
                },
                {
                  id: "fire" as const,
                  letter: "C",
                  label: "Sound C",
                  reveal: "School Fire Alarm",
                  playBtn: "bg-[#ff4b3e] hover:bg-[#e83c30] text-white shadow-[0_4px_0_#b91c1c]",
                  barColor: "bg-[#ff4b3e]",
                  ringColor: "border-red-400/70 bg-red-50/50 dark:bg-red-950/20",
                  heights: [85, 95, 90, 100, 90, 95, 85],
                },
              ]
            ).map((opt) => {
              const isPlaying = playingSound === opt.id
              const isHeard = heardSounds.includes(opt.id)
              const isSelected = selectedSound === opt.id
              const isCorrectChoice = isSelected && opt.id === "fire"
              const isWrongChoice = isSelected && opt.id !== "fire"

              return (
                <div
                  key={opt.id}
                  className={cn(
                    "p-5 rounded-2xl border-2 flex flex-col justify-between gap-5 transition-all duration-200",
                    isCorrectChoice
                      ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-400 dark:border-emerald-500/70"
                      : isWrongChoice
                      ? "bg-red-50/60 dark:bg-red-950/20 border-red-400 dark:border-red-500/70"
                      : isPlaying
                      ? opt.ringColor
                      : "bg-slate-50/80 dark:bg-slate-800/40 border-slate-200/90 dark:border-slate-700/70"
                  )}
                >
                  {/* Top: Big Tactile Play Button + Title */}
                  <div className="flex items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => playSampleSound(opt.id)}
                      aria-label={isPlaying ? `Stop ${opt.label}` : `Play ${opt.label}`}
                      className={cn(
                        "relative w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 cursor-pointer transition-all active:translate-y-0.5 active:shadow-none",
                        opt.playBtn,
                        isPlaying && "scale-95"
                      )}
                    >
                      {isPlaying ? (
                        <Volume2 className="h-5 w-5 animate-pulse" />
                      ) : (
                        <Play className="h-5 w-5 fill-current ml-0.5" />
                      )}
                    </button>
                    <div className="text-left min-w-0">
                      <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
                        {opt.label}
                      </p>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {isPlaying
                          ? "Listening..."
                          : soundDetectivePassed
                          ? opt.reveal
                          : isHeard
                          ? "Tap to replay"
                          : "Tap play to listen"}
                      </p>
                    </div>
                  </div>

                  {/* Middle: Visual Sound Wave Bar */}
                  <button
                    type="button"
                    onClick={() => playSampleSound(opt.id)}
                    aria-label={`Listen to ${opt.label}`}
                    className="w-full h-12 rounded-xl bg-white/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 flex items-center justify-center gap-1.5 px-4 cursor-pointer group"
                  >
                    {opt.heights.map((h, i) => (
                      <span
                        key={i}
                        className={cn(
                          "w-1.5 rounded-full transition-all duration-200",
                          isPlaying
                            ? cn(opt.barColor, "sound-wave-bar")
                            : isCorrectChoice
                            ? "bg-emerald-400/70"
                            : "bg-slate-300 dark:bg-slate-700 group-hover:bg-slate-400 dark:group-hover:bg-slate-500"
                        )}
                        style={{
                          height: isPlaying ? `${h}%` : `${Math.max(22, Math.round(h * 0.42))}%`,
                          animationDelay: `${i * 0.09}s`,
                        }}
                      />
                    ))}
                  </button>

                  {/* Bottom: 3D Tactile Selection Button */}
                  <button
                    type="button"
                    onClick={() => handleSelectSound(opt.id)}
                    className={cn(
                      "w-full min-h-[46px] font-extrabold py-2.5 px-4 rounded-xl transition-all text-xs sm:text-sm cursor-pointer active:translate-y-0.5 active:shadow-none flex items-center justify-center gap-2",
                      isCorrectChoice
                        ? "bg-emerald-500 text-white shadow-[0_4px_0_#047857]"
                        : isWrongChoice
                        ? "bg-red-500 text-white shadow-[0_4px_0_#b91c1c]"
                        : "bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-white border-2 border-slate-200 dark:border-slate-700 shadow-[0_3px_0_#cbd5e1] dark:shadow-[0_3px_0_#0f172a]"
                    )}
                  >
                    {isCorrectChoice
                      ? "Fire Alarm Selected"
                      : isWrongChoice
                      ? "Not the Fire Alarm"
                      : `Choose Sound ${opt.letter}`}
                  </button>
                </div>
              )
            })}
          </div>

          {soundFeedback && (
            <div
              className={cn(
                "rounded-2xl px-5 py-3.5 text-center font-extrabold text-sm sm:text-base border transition-all",
                soundFeedback.ok
                  ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                  : "bg-red-50 dark:bg-red-500/15 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300"
              )}
            >
              {soundFeedback.text}
            </div>
          )}
        </div>
        <style hidden>{`
          @keyframes soundWaveBounce {
            0%, 100% { transform: scaleY(0.45); }
            50% { transform: scaleY(1); }
          }
          .sound-wave-bar {
            animation: soundWaveBounce 0.45s ease-in-out infinite;
          }
          @media (prefers-reduced-motion: reduce) {
            .sound-wave-bar { animation: none !important; }
          }
        `}</style>
      </ModuleSectionCard>

      {/* ── Sections 2.1, 2.2, Interactive System Map & Rule #1 Buddy System ── */}
      <ModuleSectionCard
        stepBadge="2.1 – 2.3"
        title="The School Alarm & Buddy System"
        completed={networkMapViewed}
        locked={!soundDetectivePassed}
        lockMessage="Complete Sound Detective first"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 items-center">
          {/* Left: 2.1 & 2.2 Lesson Cards */}
          <div className="flex flex-col gap-5">
            <div className="bg-red-50/60 dark:bg-red-950/20 border border-red-200/70 dark:border-red-900/40 rounded-2xl p-5 flex items-start gap-4">
              <div className="bg-red-500 w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 text-xs font-extrabold px-2 py-0.5 rounded-md">
                    2.1
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
                    The Emergency Sound
                  </h3>
                </div>
                <p className="text-slate-600 dark:text-slate-300 font-medium text-sm sm:text-[15px] leading-relaxed">
                  A Fire Alarm is a{" "}
                  <span className="text-red-600 dark:text-red-400 font-extrabold uppercase">LONG, LOUD RING</span>. It
                  means: Stop playing, leave your things, and get ready to go!
                </p>
              </div>
            </div>

            <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 rounded-2xl p-5 flex items-start gap-4">
              <div className="bg-amber-500 w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white">
                <Box className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 text-xs font-extrabold px-2 py-0.5 rounded-md">
                    2.2
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
                    The Red Box
                  </h3>
                </div>
                <p className="text-slate-600 dark:text-slate-300 font-medium text-sm sm:text-[15px] leading-relaxed">
                  See a red box on the wall? It's the{" "}
                  <strong className="text-slate-900 dark:text-white font-extrabold">Fire Alarm Switch</strong>! Pushing
                  it warns the <em className="font-extrabold">whole school</em>.
                </p>
              </div>
            </div>

            <div>
              <SectionCompleteButton
                completed={networkMapViewed}
                label="I understand the alarm system"
                onClick={handleMarkContentRead}
              />
            </div>
          </div>

          {/* Right: Interactive System Map */}
          <div className="bg-slate-50 dark:bg-slate-950 rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 relative min-h-[250px] sm:min-h-[320px] flex items-center justify-center overflow-hidden">
            <h3 className="absolute top-3.5 w-full text-center text-slate-500 dark:text-slate-400 text-[11px] font-extrabold uppercase tracking-widest z-10">
              Interactive System Map
            </h3>

            <svg viewBox="0 0 400 300" className="w-full h-auto z-0">
              <path
                d="M 80 150 L 180 150 M 180 65 L 180 235 M 180 65 L 260 65 M 180 150 L 260 150 M 180 235 L 260 235"
                fill="none"
                stroke={networkActive ? "#f59e0b" : "#ef4444"}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  strokeDasharray: 1000,
                  strokeDashoffset: networkActive ? 0 : 1000,
                  opacity: networkActive ? 1 : 0.25,
                  transition: "stroke-dashoffset 1.2s ease-out, opacity 0.3s ease",
                }}
              />

              {[
                { label: "CLASSROOMS", y: 35, cy: 65 },
                { label: "GYMNASIUM", y: 120, cy: 150 },
                { label: "CANTEEN", y: 205, cy: 235 },
              ].map((loc) => (
                <g key={loc.label}>
                  <rect
                    x="250"
                    y={loc.y}
                    width="110"
                    height="60"
                    rx="12"
                    className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
                    strokeWidth="2.5"
                  />
                  <text
                    x="305"
                    y={loc.y + 34}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    letterSpacing="0.8"
                    className="fill-slate-800 dark:fill-slate-200"
                  >
                    {loc.label}
                  </text>
                  <circle
                    cx="250"
                    cy={loc.cy}
                    r={bellsRinging ? 8 : 6}
                    className={cn(
                      "transition-all",
                      bellsRinging
                        ? "fill-amber-400 stroke-red-500 animate-pulse"
                        : "fill-white dark:fill-slate-900 stroke-amber-500"
                    )}
                    strokeWidth="2.5"
                  />
                </g>
              ))}
            </svg>

            <div className="absolute z-10 left-[12%] top-1/2 -translate-y-1/2">
              <button
                type="button"
                onClick={triggerNetwork}
                className="relative w-20 h-20 sm:w-24 sm:h-24 bg-red-600 rounded-full shadow-[0_6px_0_#7f1d1d] active:shadow-none active:translate-y-1.5 transition-all flex flex-col items-center justify-center hover:bg-red-500 cursor-pointer"
              >
                <Power className="h-6 w-6 text-white mb-0.5" />
                <span className="text-[11px] text-white font-black tracking-widest uppercase">Push</span>
              </button>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="my-8 border-t border-slate-100 dark:border-slate-800" />

        {/* Rule #1: The Buddy System */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
          <div className="md:col-span-5 order-2 md:order-1">
            <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 h-52 sm:h-64 flex items-center justify-center">
              <img
                src="/modules/assets/images/line.webp"
                alt="Line Up"
                className="w-full h-full object-cover dark:brightness-90"
              />
            </div>
          </div>
          <div className="md:col-span-7 order-1 md:order-2 space-y-3">
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              The Buddy System
            </h3>
            <p className="text-slate-600 dark:text-slate-300 font-medium leading-[1.7] text-[15px] sm:text-[17px]">
              The most important rule in a Fire Drill is:{" "}
              <strong className="text-red-600 dark:text-red-400 font-extrabold block mt-1.5 mb-2">
                “Huwag Tumakbo” (Do Not Run)
              </strong>
              Find your buddy, hold their hand, and walk safely together! If you can't find your buddy, tell your
              teacher super fast!
            </p>
          </div>
        </div>
      </ModuleSectionCard>

      {/* ── Activity: Rhythm Marshal Challenge ── */}
      <ModuleSectionCard
        title="Rhythm Marshal Challenge"
        completed={rhythmGameCompleted}
        locked={!networkMapViewed}
        lockMessage="Complete the Alarm System section first"
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-300 font-medium text-sm sm:text-base text-center">
            Lead your 5 classmates out of the classroom calmly—never run! Press{" "}
            <strong className="text-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded-md text-xs font-extrabold">
              SPACEBAR
            </strong>{" "}
            or tap{" "}
            <strong className="text-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded-md text-xs font-extrabold">
              STEP
            </strong>{" "}
            on each beat.
          </p>

          {/* Integrated School Hallway Rhythm Arena */}
          <div className="relative w-full max-w-3xl mx-auto bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg flex flex-col select-none">
            {/* Top HUD Bar */}
            <div className="w-full bg-slate-900/95 border-b border-slate-800 px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4 z-10">
              <div className="flex items-center gap-2">
                <Timer className={cn("h-4 w-4", timeLeft <= 5 && rhythmPhase === "playing" ? "text-red-400" : "text-slate-400")} />
                <span
                  className={cn(
                    "font-extrabold text-sm tabular-nums",
                    timeLeft <= 5 && rhythmPhase === "playing" ? "text-red-400" : "text-white"
                  )}
                >
                  {rhythmPhase === "won" ? "Completed" : `${timeLeft}s`}
                </span>
              </div>

              <div className="font-extrabold text-amber-400 text-sm tabular-nums">
                Score: {rhythmScore}
              </div>
            </div>

            {/* Illustrated School Hallway Track */}
            <div
              ref={trackRef}
              className="relative h-48 sm:h-56 overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 flex flex-col justify-end"
            >
              {/* Subtle Hallway Architecture: Lockers, Classroom Door, Exit Sign */}
              <div className="absolute inset-0 pointer-events-none">
                {/* Wall wainscoting line */}
                <div className="absolute inset-x-0 top-[56%] h-px bg-slate-800/90" />

                {/* Left: Classroom Doorway */}
                <div className="absolute left-3 sm:left-5 bottom-10 w-12 sm:w-14 h-24 sm:h-28 rounded-t-lg bg-slate-800/70 border border-slate-700/70 flex flex-col items-center pt-2">
                  <div className="w-7 sm:w-8 h-9 sm:h-10 rounded-sm bg-sky-950/80 border border-slate-700/80" />
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400/70 self-end mr-2 mt-3" />
                </div>

                {/* Mid-hallway subtle locker panels */}
                <div className="absolute left-[26%] right-[24%] bottom-10 h-20 sm:h-24 hidden sm:grid grid-cols-6 gap-1.5 opacity-35">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="rounded-t-md bg-slate-800/80 border border-slate-700/60 flex flex-col items-center pt-2.5 gap-1"
                    >
                      <div className="w-5 h-0.5 bg-slate-600 rounded-full" />
                      <div className="w-5 h-0.5 bg-slate-600 rounded-full" />
                    </div>
                  ))}
                </div>

                {/* Right: Glowing Overhead Green EXIT Sign */}
                <div className="absolute right-4 sm:right-6 top-4 flex flex-col items-center">
                  <div className="px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[10px] font-black tracking-[0.2em] shadow-[0_0_16px_rgba(16,185,129,0.28)]">
                    EXIT →
                  </div>
                </div>

                {/* Right: Safe Assembly Door / Zone */}
                <div className="absolute right-3 sm:right-5 bottom-10 w-14 sm:w-16 h-24 sm:h-28 rounded-t-lg bg-emerald-950/40 border border-emerald-500/40 flex flex-col items-center justify-center">
                  <Flag className="h-6 w-6 sm:h-7 sm:w-7 text-emerald-400" />
                </div>

                {/* Hallway Floor + Safety Walkway Lane */}
                <div className="absolute inset-x-0 bottom-0 h-11 bg-slate-800/80 border-t border-slate-700/80">
                  <div className="mt-2.5 border-t-2 border-dashed border-amber-400/35 mx-6" />
                </div>
              </div>

              {/* Start / Safe Zone Floor Labels */}
              <div className="relative z-10 w-full flex justify-between px-4 sm:px-6 pb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                <span>Classroom</span>
                <span className="text-emerald-400">Safe Zone</span>
              </div>

              {/* 5 Students Marching Single-File */}
              <div
                className={cn(
                  "absolute left-4 bottom-10 flex items-end gap-1.5 sm:gap-2 transition-all duration-200 z-20",
                  stumbling && "animate-bounce"
                )}
                style={{
                  transform:
                    rhythmPhase === "won"
                      ? `translateX(${Math.max(positionX, (trackRef.current?.offsetWidth ?? 520) - 210)}px)`
                      : `translateX(${positionX}px)`,
                }}
              >
                {[
                  { bg: "bg-orange-500", label: "5" },
                  { bg: "bg-sky-500", label: "4" },
                  { bg: "bg-pink-500", label: "3" },
                  { bg: "bg-purple-500", label: "2" },
                  { bg: "bg-amber-400 text-slate-950 ring-2 ring-white", label: "★" },
                ].map((student, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <span
                      className={cn(
                        "w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white font-black text-xs shadow-md",
                        student.bg
                      )}
                    >
                      {student.label}
                    </span>
                    <div className="w-4 h-1 rounded-full bg-black/40 mt-0.5" />
                  </div>
                ))}
              </div>

              {/* Live Walk / Off-Beat Callout */}
              {rhythmFeedback && rhythmPhase === "playing" && (
                <div
                  className={cn(
                    "absolute top-4 inset-x-0 text-center font-black text-lg sm:text-xl tracking-wide pointer-events-none z-20 drop-shadow",
                    rhythmFeedback.ok ? "text-emerald-400" : "text-red-400"
                  )}
                >
                  {rhythmFeedback.text}
                </div>
              )}

              {/* Idle / Countdown Overlay */}
              {(rhythmPhase === "idle" || rhythmPhase === "countdown") && (
                <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-[2px] flex flex-col items-center justify-center z-30 p-4 text-center">
                  {rhythmPhase === "idle" ? (
                    <>
                      <p className="text-slate-200 font-bold mb-4 text-sm sm:text-base max-w-sm">
                        Guide all 5 students calmly to the Safe Zone before time runs out.
                      </p>
                      <button
                        type="button"
                        onClick={startRhythmGame}
                        className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3 px-8 rounded-full shadow-[0_4px_0_#b45309] active:translate-y-0.5 active:shadow-none transition-all uppercase tracking-wider text-sm cursor-pointer"
                      >
                        Start Drill
                      </button>
                    </>
                  ) : (
                    <span className="text-5xl sm:text-6xl font-black text-amber-400 drop-shadow">
                      {countdownText}
                    </span>
                  )}
                </div>
              )}

              {/* Warning / Game Over Overlay */}
              {(rhythmPhase === "warning" || rhythmPhase === "gameover") && overlayNotice && (
                <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center z-40 p-5 text-center">
                  <h3
                    className={cn(
                      "text-xl sm:text-2xl font-black mb-1",
                      overlayNotice.isWarning ? "text-amber-400" : "text-red-400"
                    )}
                  >
                    {overlayNotice.title}
                  </h3>
                  <p className="text-slate-300 font-semibold mb-4 text-sm max-w-sm">
                    {overlayNotice.desc}
                  </p>
                  <button
                    type="button"
                    onClick={overlayNotice.isWarning ? startLiveRhythmLoop : startRhythmGame}
                    className="bg-[#ff4b3e] hover:bg-[#e83c30] text-white font-extrabold py-2.5 px-7 rounded-full shadow-[0_4px_0_#b91c1c] active:translate-y-0.5 active:shadow-none transition-all uppercase tracking-wider text-xs sm:text-sm cursor-pointer"
                  >
                    {overlayNotice.isWarning ? "Continue" : "Try Again"}
                  </button>
                </div>
              )}

              {/* Integrated Safe & Sound Win Overlay */}
              {rhythmPhase === "won" && (
                <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-[2px] flex flex-col items-center justify-center z-30 p-5 text-center">
                  <h3 className="text-emerald-400 font-black text-xl sm:text-2xl tracking-tight mb-1">
                    Safe &amp; Sound!
                  </h3>
                  <p className="text-slate-200 font-medium text-xs sm:text-sm max-w-md mb-4 leading-relaxed">
                    Excellent leadership! You guided your entire class to safety calmly and in perfect rhythm.
                  </p>
                  <button
                    type="button"
                    onClick={startRhythmGame}
                    className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold px-6 py-2.5 rounded-full text-xs sm:text-sm uppercase tracking-wider shadow-[0_4px_0_#047857] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Again
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Beat Guide + Interactive Step Control Bar */}
            <div className="bg-slate-900/95 border-t border-slate-800 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
              {/* Visual Beat Lane */}
              <div className="w-full sm:flex-1 h-10 rounded-xl bg-slate-950 border border-slate-800 relative overflow-hidden flex items-center px-3">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 z-10">
                  Beat Track
                </span>
                {/* Target Hit Zone */}
                <div className="absolute right-6 top-1.5 bottom-1.5 w-7 rounded-lg border-2 border-emerald-400/70 bg-emerald-500/15" />
                {/* Sliding Beat Pulse */}
                {rhythmPhase === "playing" && (
                  <div
                    className="absolute top-2 bottom-2 w-3.5 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]"
                    style={{ animation: `m2BeatMove ${BEAT_MS / 1000}s linear infinite` }}
                  />
                )}
              </div>

              {/* Unified Tap / Click Step Button (works on both desktop & mobile!) */}
              <button
                type="button"
                disabled={rhythmPhase !== "playing"}
                onPointerDown={(e) => {
                  e.preventDefault()
                  handleRhythmStep()
                }}
                className={cn(
                  "w-full sm:w-auto min-w-[165px] min-h-[44px] font-black py-2.5 px-6 rounded-xl text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all",
                  rhythmPhase === "playing"
                    ? "bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_4px_0_#b45309] active:translate-y-0.5 active:shadow-none cursor-pointer"
                    : "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed"
                )}
              >
                <Footprints className="h-4 w-4" />
                Step on Beat
              </button>
            </div>
          </div>
        </div>
        <style hidden>{`
          @keyframes m2BeatMove {
            0% { left: 8%; opacity: 0.4; }
            75% { opacity: 1; }
            90% { left: calc(100% - 42px); opacity: 1; }
            100% { left: calc(100% - 20px); opacity: 0; }
          }
        `}</style>
      </ModuleSectionCard>

      {/* ── Section 2.4 — The Safe Meeting Place ── */}
      <ModuleSectionCard
        stepBadge="2.4"
        title="The Safe Meeting Place"
        completed={safeMeetingPlaceRead}
        locked={!rhythmGameCompleted}
        lockMessage="Complete the Rhythm Marshal Challenge first"
      >
        <div className="space-y-6">
          <p className="text-slate-600 dark:text-slate-300 font-medium leading-[1.7] text-[15px] sm:text-[17px]">
            Once you get out of a burning building, where would you go? Learn how to stay safe outside!
          </p>

          <div className="bg-slate-50/80 dark:bg-slate-950 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 flex items-center justify-center p-3 sm:p-5 max-w-3xl mx-auto">
            <img
              src="/modules/assets/images/module_2.4.webp"
              alt="The Safe Meeting Place"
              className="w-full h-auto object-contain rounded-xl dark:brightness-90"
            />
          </div>

          <div className="bg-red-50/75 dark:bg-red-950/25 border border-red-200/80 dark:border-red-900/40 rounded-2xl p-5">
            <h3 className="text-xs font-extrabold text-red-700 dark:text-red-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Hand className="h-4 w-4 text-red-500" />
              GET OUT, STAY OUT!
            </h3>
            <p className="text-slate-700 dark:text-slate-300 font-medium leading-relaxed text-sm sm:text-[15px]">
              Once you are safely outside,{" "}
              <strong className="text-red-600 dark:text-red-400 font-extrabold uppercase">NEVER STEP BACK</strong> into
              a burning building for any reason. Go to the{" "}
              <strong className="text-slate-900 dark:text-white font-extrabold">Safe Meeting Place</strong>, a specific
              landmark like a big tree or a neighbor's gate.
            </p>
          </div>

          <SectionCompleteButton
            completed={safeMeetingPlaceRead}
            label="I understand the safe meeting place"
            onClick={handleMarkMeetingRead}
          />
        </div>
      </ModuleSectionCard>

      {/* ── Adaptive Quiz ── */}
      <AdaptiveQuiz
        moduleNumber={currentModule}
        isLocked={!safeMeetingPlaceRead}
        lockMessage="Complete Section 2.4 first"
        initialQuizPassed={quizPassed}
        initialQuizScore={quizScore ?? undefined}
        initialQuizAnswers={quizAnswers}
        initialQuizQuestions={quizQuestions.length > 0 ? quizQuestions : initialProgress?.sectionData?.module2?.quizQuestions}
        onComplete={(score) => {
          const wasCompleted = moduleCompleted
          setQuizPassed(true)
          setQuizScore(score)
          setModuleCompleted(true)
          setCompletedModules((prev) => (prev.includes(currentModule) ? prev : [...prev, currentModule]))
          if (!wasCompleted) setShowBadgeModal(true)
        }}
        nextModuleUrl="/kids/safescape/3"
        nextModuleText="Go to Module 3"
      />
    </KidsModuleLayout>
  )
}

ModuleTwoPage.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>

export default ModuleTwoPage
