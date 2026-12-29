import React, { useState, useEffect, useRef, useCallback } from "react"
import { Head, Link } from "@inertiajs/react"
import { motion, AnimatePresence } from "motion/react"
import {
  ChevronLeft,
  Trophy,
  Heart,
  Zap,
  AlertCircle,
  Play,
  RotateCcw,
  BadgeCheck,
  Maximize,
  Minimize,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { playSound as playAudio } from "@/lib/audio"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"

interface GameObject {
  id: number
  type: "hazard" | "safety"
  icon: string
  label: string
  x: number
  y: number
  vx: number
  vy: number
  rotation: number
  rotationSpeed: number
  scale: number
}

const HAZARDS = [
  { icon: "🔌", label: "Overloaded Plug" },
  { icon: "🚬", label: "Lit Cigarette" },
  { icon: "🕯️", label: "Burning Candle" },
  { icon: "🍳", label: "Grease Fire" },
  { icon: "🧨", label: "Firecracker" },
]

const SAFETY = [
  { icon: "🚨", label: "Smoke Alarm" },
  { icon: "🧯", label: "Extinguisher" },
  { icon: "🪣", label: "Water Bucket" },
  { icon: "🛡️", label: "Safety Shield" },
  { icon: "🧤", label: "Safety Gloves" },
]

const TARGET_SCORE = 500
const BASE_SPAWN_INTERVAL = 2400
const MIN_SPAWN_INTERVAL = 650

const HazardBlitz = () => {
  const [gameState, setGameState] = useState<
    "IDLE" | "PLAYING" | "GAMEOVER" | "VICTORY"
  >("IDLE")
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [level, setLevel] = useState(1)
  const [items, setItems] = useState<GameObject[]>([])
  const [smokeOpacity, setSmokeOpacity] = useState(0)
  const [combo, setCombo] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const arenaShellRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const gameLoopRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number>(0)
  const lastSpawnTimeRef = useRef<number>(0)
  const itemCounterRef = useRef<number>(0)
  const scoreRef = useRef<number>(0)
  const comboRef = useRef<number>(0)
  const gameStateRef = useRef(gameState)

  scoreRef.current = score
  comboRef.current = combo
  gameStateRef.current = gameState

  const soundMap: Record<string, string> = {
    click: "/sounds/click.mp3",
    wrong: "/sounds/wrong.mp3",
    win: "/sounds/win.mp3",
    failed: "/sounds/failed.mp3",
    combo: "/sounds/combo.mp3",
  }

  const playSound = useCallback(
    (type: "click" | "wrong" | "win" | "failed" | "combo") => {
      playAudio(soundMap[type], "games")
    },
    []
  )

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", onFsChange)
    return () => document.removeEventListener("fullscreenchange", onFsChange)
  }, [])

  const toggleFullscreen = useCallback(() => {
    const target = arenaShellRef.current || document.documentElement
    if (!document.fullscreenElement) {
      target.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.().catch(() => {})
    }
  }, [])

  const finishGameOver = useCallback(() => {
    if (gameStateRef.current !== "PLAYING") return
    gameStateRef.current = "GAMEOVER"
    setGameState("GAMEOVER")
    playSound("failed")
    if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
    setHighScore((prev) => Math.max(prev, scoreRef.current))
  }, [playSound])

  const finishVictory = useCallback(
    (finalScore: number) => {
      if (gameStateRef.current !== "PLAYING") return
      gameStateRef.current = "VICTORY"
      setGameState("VICTORY")
      playSound("win")
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
      setHighScore((prev) => Math.max(prev, finalScore))

      axios
        .post("/api/badges/award", {
          badge_id: "hazard_hero",
          badge_name: "Hazard Hero",
          badge_icon: "/badges/hazard_hall.webp?v=2",
        })
        .catch((err) =>
          console.error(
            "Failed to award badge:",
            err.response?.data || err.message
          )
        )
    },
    [playSound]
  )

  const startGame = () => {
    setGameState("PLAYING")
    setScore(0)
    setLives(3)
    setLevel(1)
    setItems([])
    setSmokeOpacity(0)
    setCombo(0)
    const now = performance.now()
    lastFrameTimeRef.current = now
    lastSpawnTimeRef.current = now - 1600 // Spawn first item briskly
  }

  const spawnItem = useCallback(() => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    if (rect.width < 50 || rect.height < 50) return

    const isHazard = Math.random() > 0.3
    const source = isHazard ? HAZARDS : SAFETY
    const template = source[Math.floor(Math.random() * source.length)]

    const edges = ["top"]
    if (level >= 3) edges.push("left", "right")
    if (level >= 5) edges.push("bottom")
    const edge = edges[Math.floor(Math.random() * edges.length)]

    // Scale speeds nicely for compact mobile arenas vs desktop screens
    const compactScale = rect.width < 500 ? 0.85 : 1
    const speedMultiplier = (1 + (level - 1) * 0.05) * compactScale
    const padX = Math.min(64, rect.width * 0.14)

    let x = 0
    let y = 0
    let vx = 0
    let vy = 0

    if (edge === "top") {
      x = padX + Math.random() * Math.max(20, rect.width - padX * 2)
      y = -50
      vx = (Math.random() - 0.5) * 0.7 * speedMultiplier
      vy = (0.75 + Math.random() * 0.55) * speedMultiplier
    } else if (edge === "bottom") {
      x = padX + Math.random() * Math.max(20, rect.width - padX * 2)
      y = rect.height + 50
      vx = (Math.random() - 0.5) * 0.8 * speedMultiplier
      vy = -(2.4 + Math.random() * 0.9) * speedMultiplier
    } else if (edge === "left") {
      x = -50
      y = rect.height * 0.12 + Math.random() * (rect.height * 0.48)
      vx = (0.9 + Math.random() * 0.6) * speedMultiplier
      vy = -(0.4 + Math.random() * 0.4) * speedMultiplier
    } else {
      x = rect.width + 50
      y = rect.height * 0.12 + Math.random() * (rect.height * 0.48)
      vx = -(0.9 + Math.random() * 0.6) * speedMultiplier
      vy = -(0.4 + Math.random() * 0.4) * speedMultiplier
    }

    const newItem: GameObject = {
      id: itemCounterRef.current++,
      type: isHazard ? "hazard" : "safety",
      icon: template.icon,
      label: template.label,
      x,
      y,
      vx,
      vy,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 4,
      scale: rect.width < 500 ? 1.05 + Math.random() * 0.15 : 1.25 + Math.random() * 0.2,
    }

    setItems((prev) => [...prev, newItem])
  }, [level])

  const updateItems = useCallback(
    (dtScale: number) => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()

      let missedHazards = 0

      setItems((prev) => {
        const next: GameObject[] = []
        prev.forEach((item) => {
          const nextItem: GameObject = {
            ...item,
            x: item.x + item.vx * dtScale,
            y: item.y + item.vy * dtScale,
            vy: item.vy + 0.014 * dtScale,
            rotation: item.rotation + item.rotationSpeed * dtScale,
          }

          const isOffScreen =
            nextItem.y < -110 ||
            nextItem.y > rect.height + 90 ||
            nextItem.x < -110 ||
            nextItem.x > rect.width + 110

          if (!isOffScreen) {
            next.push(nextItem)
          } else if (item.type === "hazard") {
            missedHazards++
          }
        })
        return next
      })

      if (missedHazards > 0) {
        setCombo(0)
        setLives((l) => {
          const nextL = Math.max(0, l - missedHazards)
          if (nextL <= 0) finishGameOver()
          return nextL
        })
      }
    },
    [finishGameOver]
  )

  const handleItemHit = (id: number, type: "hazard" | "safety") => {
    if (gameStateRef.current !== "PLAYING") return

    setItems((prev) => prev.filter((item) => item.id !== id))

    if (type === "hazard") {
      playSound("click")
      const points = 10 + comboRef.current * 5
      const nextScore = scoreRef.current + points
      setScore(nextScore)
      setCombo((c) => {
        const nextC = Math.min(c + 1, 10)
        if (nextC > 1) playSound("combo")
        return nextC
      })
      if (nextScore >= TARGET_SCORE) {
        finishVictory(nextScore)
      }
    } else {
      playSound("wrong")
      setCombo(0)
      setLives((l) => {
        const nextL = Math.max(0, l - 1)
        if (nextL <= 0) finishGameOver()
        return nextL
      })
    }
  }

  // Delta-time normalized animation loop (consistent on 60Hz / 120Hz / 144Hz screens)
  useEffect(() => {
    if (gameState !== "PLAYING") return

    lastFrameTimeRef.current = performance.now()

    const gameLoop = (time: number) => {
      const elapsedMs = time - lastFrameTimeRef.current
      lastFrameTimeRef.current = time
      const dtScale = Math.min(Math.max(elapsedMs / 16.67, 0.2), 2.5)

      const spawnInterval = Math.max(
        MIN_SPAWN_INTERVAL,
        BASE_SPAWN_INTERVAL - (level - 1) * 140
      )

      if (time - lastSpawnTimeRef.current > spawnInterval) {
        spawnItem()
        lastSpawnTimeRef.current = time
      }

      updateItems(dtScale)
      gameLoopRef.current = requestAnimationFrame(gameLoop)
    }

    gameLoopRef.current = requestAnimationFrame(gameLoop)
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current)
    }
  }, [gameState, level, spawnItem, updateItems])

  useEffect(() => {
    setLevel(Math.floor(score / 100) + 1)
  }, [score])

  useEffect(() => {
    setSmokeOpacity(Math.min(0.65, (3 - lives) * 0.28))
  }, [lives])

  return (
    <>
      <Head title="Hazard Blitz | SafeScape" />
      <div className="-mt-[104px] sm:-mt-[120px] pt-[96px] sm:pt-[120px] min-h-screen relative flex flex-col bg-[#f7f5f0] dark:bg-slate-950 bg-[radial-gradient(#e0d9cc_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:18px_18px] text-slate-900 dark:text-white transition-colors duration-300 select-none">
        <div
          ref={arenaShellRef}
          className={cn(
            "relative z-10 w-full flex-1 flex flex-col mx-auto",
            isFullscreen
              ? "max-w-none p-3 sm:p-4 bg-[#f7f5f0] dark:bg-slate-950 h-screen"
              : "max-w-5xl px-3.5 sm:px-6 pt-3 pb-8 sm:py-6"
          )}
        >
          {/* In-Flow Responsive HUD Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4">
            <Link
              href="/kids/challenges"
              className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm bg-[#fffdf9] dark:bg-slate-900 px-3.5 py-2 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#f0ece3] dark:hover:bg-slate-800 active:translate-y-[2px] active:shadow-none transition-all shrink-0"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2.75]" />
              <span>Activities</span>
            </Link>

            {/* Live Stats */}
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <div className="bg-[#fffdf9] dark:bg-slate-900 px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 flex items-center gap-2 shadow-sm">
                <Trophy className="h-4 w-4 text-amber-500 shrink-0" />
                <span className="font-black text-xs sm:text-sm tabular-nums text-slate-900 dark:text-white">
                  {score}
                  <span className="text-slate-400 font-bold">/{TARGET_SCORE}</span>
                </span>
              </div>

              <div className="bg-[#fffdf9] dark:bg-slate-900 px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 flex items-center gap-1 shadow-sm">
                {[...Array(3)].map((_, i) => (
                  <Heart
                    key={i}
                    className={cn(
                      "h-4 w-4 sm:h-5 sm:w-5 transition-all",
                      i < lives
                        ? "text-rose-500 fill-rose-500"
                        : "text-slate-300 dark:text-slate-700"
                    )}
                  />
                ))}
              </div>

              <div className="hidden sm:flex bg-[#fffdf9] dark:bg-slate-900 px-3.5 py-2 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 items-center gap-1.5 shadow-sm">
                <Zap className="h-4 w-4 text-blue-500" />
                <span className="font-black text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Lv {level}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-2xl bg-[#fffdf9] dark:bg-slate-900 border-2 border-[#e6e1d6] dark:border-slate-800 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#f0ece3] dark:hover:bg-slate-800 active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize className="h-4 w-4" />
                ) : (
                  <Maximize className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Interactive Arena */}
          <div
            ref={containerRef}
            className={cn(
              "relative isolate w-full overflow-hidden rounded-[1.75rem] sm:rounded-[2.25rem] border-[3px] border-[#e6e1d6] dark:border-slate-800 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617] bg-slate-900 touch-none",
              isFullscreen
                ? "flex-1"
                : "h-[calc(100dvh-205px)] min-h-[430px] max-h-[680px]"
            )}
          >
            {/* Subtle Dark Blueprint Arena Backdrop */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,#1e293b_0%,#0f172a_70%,#020617_100%)] pointer-events-none" />
            <div
              className="absolute inset-0 bg-slate-950 pointer-events-none transition-opacity duration-500 z-10"
              style={{ opacity: smokeOpacity }}
            />
            <div className="absolute bottom-0 inset-x-0 h-1.5 bg-rose-600/80 z-20" />

            {/* Combo Pop */}
            <AnimatePresence>
              {combo > 1 && gameState === "PLAYING" && (
                <motion.div
                  key={combo}
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.3, opacity: 0 }}
                  className="absolute top-5 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
                >
                  <div className="bg-amber-400 text-rose-900 font-black px-4 py-1.5 rounded-full shadow-lg text-sm sm:text-lg uppercase tracking-tight">
                    {combo}× Combo!
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Falling Objects (PointerDown for instant zero-lag mobile & desktop hits!) */}
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onPointerDown={(e) => {
                  e.preventDefault()
                  handleItemHit(item.id, item.type)
                }}
                style={{
                  position: "absolute",
                  left: item.x,
                  top: item.y,
                  transform: `translate(-50%, -50%) rotate(${item.rotation}deg) scale(${item.scale})`,
                }}
                className="z-30 p-3.5 sm:p-4 cursor-pointer active:scale-90 transition-transform touch-manipulation focus:outline-none"
              >
                <span className="text-5xl sm:text-6xl filter drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] block pointer-events-none leading-none">
                  {item.icon}
                </span>
              </button>
            ))}

            {/* Level Pill */}
            {gameState === "PLAYING" && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                <div className="bg-blue-600/90 text-white font-black px-4 py-1 rounded-full text-[11px] sm:text-xs uppercase tracking-widest border border-white/20 shadow-md">
                  Level {level}
                </div>
              </div>
            )}

            {/* State Modals */}
            <AnimatePresence>
              {gameState === "IDLE" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 rounded-[inherit]"
                >
                  <div className="max-w-md w-full max-h-full overflow-y-auto bg-[#fffdf9] dark:bg-slate-900 rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-700 p-5 sm:p-7 text-center shadow-2xl text-slate-900 dark:text-white">
                    <div className="h-16 w-16 sm:h-20 sm:w-20 bg-rose-100 dark:bg-rose-500/20 rounded-2xl flex items-center justify-center mx-auto mb-3 sm:mb-4 border-2 border-rose-200 dark:border-rose-800/50">
                      <img
                        src="/badges/hazard_hall.webp?v=2"
                        alt="Hazard Hero"
                        className="h-12 w-12 sm:h-14 sm:w-14 object-contain"
                      />
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight mb-1.5">
                      Hazard <span className="text-rose-600 dark:text-rose-400">Blitz</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-semibold mb-4 sm:mb-5 leading-relaxed">
                      Tap falling fire hazards before they escape. Don&apos;t tap safety gear! Reach{" "}
                      <span className="font-black text-amber-600 dark:text-amber-400">
                        {TARGET_SCORE} points
                      </span>{" "}
                      to win.
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mb-5">
                      <div className="bg-rose-50 dark:bg-rose-950/30 p-3 rounded-2xl border-2 border-rose-200 dark:border-rose-900/50">
                        <span className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase block mb-1.5 tracking-wider">
                          Tap Hazards
                        </span>
                        <div className="flex justify-center flex-wrap gap-1.5 text-xl sm:text-2xl">
                          {HAZARDS.map((h) => (
                            <span key={h.label}>{h.icon}</span>
                          ))}
                        </div>
                      </div>
                      <div className="bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-2xl border-2 border-emerald-200 dark:border-emerald-900/50">
                        <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase block mb-1.5 tracking-wider">
                          Avoid Gear
                        </span>
                        <div className="flex justify-center flex-wrap gap-1.5 text-xl sm:text-2xl">
                          {SAFETY.map((s) => (
                            <span key={s.label}>{s.icon}</span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={startGame}
                      className="w-full bg-rose-600 hover:bg-rose-500 text-white font-black py-3.5 sm:py-4 rounded-2xl shadow-[0_5px_0_#9f1239] active:translate-y-[3px] active:shadow-none transition-all uppercase tracking-widest flex items-center justify-center gap-2.5 cursor-pointer text-sm sm:text-base"
                    >
                      <Play className="h-5 w-5 fill-current" />
                      Start Blitz
                    </button>
                  </div>
                </motion.div>
              )}

              {gameState === "GAMEOVER" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-rose-950/80 rounded-[inherit]"
                >
                  <div className="max-w-sm w-full bg-[#fffdf9] dark:bg-slate-900 rounded-[2rem] border-[3px] border-rose-500 p-6 sm:p-8 text-center shadow-2xl text-slate-900 dark:text-white">
                    <div className="h-14 w-14 bg-rose-100 dark:bg-rose-500/20 rounded-2xl flex items-center justify-center mx-auto mb-3 text-rose-500">
                      <AlertCircle className="h-8 w-8" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight mb-1">
                      Game Over
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-bold mb-5">
                      Great effort! Keep practicing your reflexes.
                    </p>

                    <div className="grid grid-cols-2 gap-3 mb-6">
                      <div className="bg-[#f7f5f0] dark:bg-slate-800 p-3.5 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-700">
                        <span className="text-[10px] font-black text-slate-500 uppercase block mb-0.5">
                          Score
                        </span>
                        <span className="text-2xl font-black text-amber-500 tabular-nums">
                          {score}
                        </span>
                      </div>
                      <div className="bg-[#f7f5f0] dark:bg-slate-800 p-3.5 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-700">
                        <span className="text-[10px] font-black text-slate-500 uppercase block mb-0.5">
                          Best
                        </span>
                        <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                          {highScore}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={startGame}
                      className="w-full bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 font-black py-3.5 rounded-2xl shadow-[0_5px_0_#334155] dark:shadow-[0_5px_0_#cbd5e1] active:translate-y-[3px] active:shadow-none transition-all uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer text-sm"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Try Again
                    </button>
                  </div>
                </motion.div>
              )}

              {gameState === "VICTORY" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-blue-950/80 rounded-[inherit]"
                >
                  <div className="max-w-sm w-full bg-[#fffdf9] dark:bg-slate-900 rounded-[2rem] border-[3px] border-blue-500 p-6 sm:p-8 text-center shadow-2xl text-slate-900 dark:text-white">
                    <div className="h-14 w-14 bg-blue-100 dark:bg-blue-500/20 rounded-2xl flex items-center justify-center mx-auto mb-3 text-blue-500">
                      <Trophy className="h-8 w-8" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight mb-1">
                      Victory!
                    </h2>
                    <p className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-5">
                      Mission Accomplished
                    </p>

                    <div className="bg-emerald-50 dark:bg-emerald-500/10 border-2 border-emerald-200 dark:border-emerald-500/30 p-3.5 rounded-2xl mb-5 flex items-center gap-3.5 text-left">
                      <div className="h-12 w-12 bg-emerald-500 rounded-xl flex items-center justify-center shrink-0 p-1">
                        <img
                          src="/badges/hazard_hall.webp?v=2"
                          alt="Hazard Hero Badge"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-black text-[11px] uppercase tracking-wider">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Badge Obtained
                        </div>
                        <div className="font-black text-base leading-tight">
                          Hazard Hero ({score} pts)
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={startGame}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-3.5 rounded-2xl shadow-[0_5px_0_#1d4ed8] active:translate-y-[3px] active:shadow-none transition-all uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer text-sm"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Play Again
                      </button>
                      <Link
                        href="/kids/challenges"
                        className="w-full bg-[#f7f5f0] dark:bg-slate-800 hover:bg-[#ebe6dc] dark:hover:bg-slate-700 text-slate-800 dark:text-white font-black py-3 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-700 transition-all uppercase tracking-widest text-xs"
                      >
                        Back to Activities
                      </Link>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </>
  )
}

HazardBlitz.layout = (page: React.ReactNode) => (
  <DashboardLayout>{page}</DashboardLayout>
)

export default HazardBlitz
