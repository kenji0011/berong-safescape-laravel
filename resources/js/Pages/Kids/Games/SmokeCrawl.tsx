import React, { useState, useEffect, useRef, useCallback } from "react"
import { Head, Link } from "@inertiajs/react"
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Wind,
  ShieldAlert,
  Info,
  RotateCcw,
  Flame,
  User,
  Trophy,
  Play,
  DoorOpen,
} from "lucide-react"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"
import { cn } from "@/lib/utils"
import { createAudio } from "@/lib/audio"

const TILE_SIZE = 40

const SmokeCrawl = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [maze, setMaze] = useState<number[][]>([])
  const [player, setPlayer] = useState({ x: 1, y: 1 })
  const [oxygen, setOxygen] = useState(100)
  const [isCrouched, setIsCrouched] = useState(false)
  const [gameState, setGameState] = useState<
    "start" | "countdown" | "playing" | "won" | "lost"
  >("start")
  const [countdown, setCountdown] = useState(3)
  const [message, setMessage] = useState<{
    text: string
    tone: "info" | "danger" | "safe"
  } | null>(null)
  const [doorStates, setDoorStates] = useState<{ [key: string]: "closed" | "open" }>({})
  const [showTouchControls, setShowTouchControls] = useState(false)
  const isCheckingDoorRef = useRef(false)
  const doorTimersRef = useRef<number[]>([])

  useEffect(() => {
    const checkControls = () => {
      const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0
      const isSmall = window.innerWidth < 1024
      setShowTouchControls(isTouch || isSmall)
    }
    checkControls()
    window.addEventListener("resize", checkControls)
    return () => window.removeEventListener("resize", checkControls)
  }, [])

  // Audio refs
  const musicRef = useRef<HTMLAudioElement | null>(null)
  const finishSoundRef = useRef<HTMLAudioElement | null>(null)
  const failSoundRef = useRef<HTMLAudioElement | null>(null)
  const doorSoundRef = useRef<HTMLAudioElement | null>(null)

  const clearDoorTimers = () => {
    doorTimersRef.current.forEach((id) => window.clearTimeout(id))
    doorTimersRef.current = []
    isCheckingDoorRef.current = false
  }

  useEffect(() => {
    musicRef.current = createAudio("/sounds/game_music.mp3", "music")
    musicRef.current.loop = true
    musicRef.current.volume = Math.min(musicRef.current.volume, 0.3)

    finishSoundRef.current = createAudio("/sounds/finish.mp3", "games")
    failSoundRef.current = createAudio("/sounds/failed.mp3", "games")
    doorSoundRef.current = createAudio("/sounds/open_door.mp3", "games")

    return () => {
      clearDoorTimers()
      musicRef.current?.pause()
      musicRef.current = null
    }
  }, [])

  useEffect(() => {
    if (gameState === "playing") {
      musicRef.current?.play().catch(() => {})
    } else {
      musicRef.current?.pause()
    }

    if (gameState === "won" && finishSoundRef.current) {
      finishSoundRef.current.currentTime = 0
      finishSoundRef.current.play().catch(() => {})
    }

    if (gameState === "lost" && failSoundRef.current) {
      failSoundRef.current.currentTime = 0
      failSoundRef.current.play().catch(() => {})
    }
  }, [gameState])

  // Countdown timer logic
  useEffect(() => {
    if (gameState !== "countdown") return

    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    } else {
      setGameState("playing")
    }
  }, [gameState, countdown])

  // Procedural Maze Generation (Recursive Backtracking / DFS + BFS reachability check)
  const generateMaze = useCallback(() => {
    const width = 15
    const height = 15
    let newMaze: number[][] = []
    let validMaze = false

    while (!validMaze) {
      newMaze = Array(height)
        .fill(null)
        .map(() => Array(width).fill(1))

      const walk = (x: number, y: number) => {
        newMaze[y][x] = 0
        const dirs = [
          [0, -2],
          [0, 2],
          [-2, 0],
          [2, 0],
        ].sort(() => Math.random() - 0.5)

        for (const [dx, dy] of dirs) {
          const nx = x + dx
          const ny = y + dy
          if (
            nx > 0 &&
            nx < width - 1 &&
            ny > 0 &&
            ny < height - 1 &&
            newMaze[ny][nx] === 1
          ) {
            newMaze[y + dy / 2][x + dx / 2] = 0
            walk(nx, ny)
          }
        }
      }

      walk(1, 1)

      for (let i = 0; i < 20; i++) {
        const rx = Math.floor(Math.random() * (width - 2)) + 1
        const ry = Math.floor(Math.random() * (height - 2)) + 1
        if (newMaze[ry][rx] === 1) {
          newMaze[ry][rx] = 0
        }
      }

      newMaze[1][1] = 5
      newMaze[height - 2][width - 2] = 4
      newMaze[height - 2][width - 3] = 0
      newMaze[height - 3][width - 2] = 0

      let doorsCount = 0
      while (doorsCount < 5) {
        const rx = Math.floor(Math.random() * (width - 2)) + 1
        const ry = Math.floor(Math.random() * (height - 2)) + 1
        if (
          newMaze[ry][rx] === 0 &&
          (rx !== 1 || ry !== 1) &&
          (rx !== width - 2 || ry !== height - 2)
        ) {
          newMaze[ry][rx] = Math.random() > 0.4 ? 2 : 3
          doorsCount++
        }
      }

      const checkPath = () => {
        const queue = [{ x: 1, y: 1 }]
        const visited = new Set(["1,1"])

        while (queue.length > 0) {
          const { x, y } = queue.shift()!
          if (newMaze[y][x] === 4) return true

          const dirs = [
            [0, 1],
            [0, -1],
            [1, 0],
            [-1, 0],
          ]
          for (const [dx, dy] of dirs) {
            const nx = x + dx
            const ny = y + dy
            if (nx > 0 && nx < width - 1 && ny > 0 && ny < height - 1) {
              const tile = newMaze[ny][nx]
              if (
                (tile === 0 || tile === 2 || tile === 4 || tile === 5) &&
                !visited.has(`${nx},${ny}`)
              ) {
                visited.add(`${nx},${ny}`)
                queue.push({ x: nx, y: ny })
              }
            }
          }
        }
        return false
      }

      validMaze = checkPath()
    }

    return newMaze
  }, [])

  const restartGame = useCallback(
    (autoCountdown = false) => {
      clearDoorTimers()
      const newMaze = generateMaze()
      setMaze(newMaze)
      setOxygen(100)
      setIsCrouched(false)
      setGameState(autoCountdown ? "countdown" : "start")
      setMessage(null)
      setDoorStates({})
      setPlayer({ x: 1, y: 1 })
      setCountdown(3)
    },
    [generateMaze]
  )

  useEffect(() => {
    restartGame(false)
  }, [restartGame])

  const checkDoor = useCallback((x: number, y: number, isHot: boolean) => {
    if (isCheckingDoorRef.current) return
    isCheckingDoorRef.current = true
    setMessage({
      text: "Checking the door with the back of your hand...",
      tone: "info",
    })

    const t1 = window.setTimeout(() => {
      doorSoundRef.current?.play().catch(() => {})
      if (isHot) {
        setMessage({
          text: "This door is HOT! Do not open it — find another path!",
          tone: "danger",
        })
        isCheckingDoorRef.current = false
        const t2 = window.setTimeout(() => setMessage(null), 2600)
        doorTimersRef.current.push(t2)
      } else {
        setMessage({
          text: "This door is cool. Opening safely...",
          tone: "safe",
        })
        const t2 = window.setTimeout(() => {
          setDoorStates((prev) => ({ ...prev, [`${x}-${y}`]: "open" }))
          setPlayer({ x, y })
          setMessage(null)
          isCheckingDoorRef.current = false
        }, 700)
        doorTimersRef.current.push(t2)
      }
    }, 650)

    doorTimersRef.current.push(t1)
  }, [])

  const movePlayer = useCallback(
    (x: number, y: number) => {
      if (gameState !== "playing" || isCheckingDoorRef.current) return
      const tile = maze[y]?.[x]
      if (tile === 1 || tile === undefined) return

      if (tile === 2 || tile === 3) {
        const doorId = `${x}-${y}`
        if (doorStates[doorId] !== "open") {
          checkDoor(x, y, tile === 3)
          return
        }
      }

      if (tile === 4) {
        setPlayer({ x, y })
        setGameState("won")
        axios
          .post("/api/badges/award", {
            badge_id: "smoke_scout",
            badge_name: "Smoke Scout",
            badge_icon: "/badges/smoke_hall.webp?v=2",
          })
          .catch((err) =>
            console.error(
              "Failed to award badge:",
              err.response?.data || err.message
            )
          )
        return
      }

      setPlayer({ x, y })
    },
    [gameState, maze, doorStates, checkDoor]
  )

  // Keyboard controls (Arrows + WASD + Space)
  useEffect(() => {
    if (gameState !== "playing") return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
          e.code
        )
      ) {
        e.preventDefault()
      }

      if (e.code === "Space") {
        setIsCrouched(true)
      }

      let newX = player.x
      let newY = player.y

      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") newY--
      if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") newY++
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") newX--
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") newX++

      if (newX !== player.x || newY !== player.y) {
        movePlayer(newX, newY)
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setIsCrouched(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
    }
  }, [player, gameState, movePlayer])

  // Oxygen depletion logic
  useEffect(() => {
    if (gameState !== "playing") return

    const interval = setInterval(() => {
      setOxygen((prev) => {
        const depletion = isCrouched ? 0.5 : 4
        const next = prev - depletion
        if (next <= 0) {
          setGameState("lost")
          setMessage({
            text: "You inhaled too much smoke! Remember to stay low.",
            tone: "danger",
          })
          return 0
        }
        return next
      })
    }, 200)

    return () => clearInterval(interval)
  }, [gameState, isCrouched])

  // Canvas draw
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || maze.length === 0) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const isDark = document.documentElement.classList.contains("dark")

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    maze.forEach((row, y) => {
      row.forEach((tile, x) => {
        if (tile === 1) {
          ctx.fillStyle = isDark ? "#1e293b" : "#475569"
        } else if (tile === 4) {
          ctx.fillStyle = "#10b981"
        } else if (tile === 2 || tile === 3) {
          const doorId = `${x}-${y}`
          ctx.fillStyle =
            doorStates[doorId] === "open"
              ? isDark
                ? "#334155"
                : "#cbd5e1"
              : "#b45309"
        } else {
          ctx.fillStyle = isDark ? "#0f172a" : "#f8fafc"
        }
        ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE)

        ctx.strokeStyle = isDark ? "#1e293b" : "#e2e8f0"
        ctx.lineWidth = 0.5
        ctx.strokeRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE)
      })
    })

    // Draw EXIT label on exit tile
    ctx.fillStyle = "#ffffff"
    ctx.font = "900 11px sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText("EXIT", 13 * TILE_SIZE + TILE_SIZE / 2, 13 * TILE_SIZE + TILE_SIZE / 2)

    // Draw Player
    ctx.fillStyle = isCrouched ? "#0ea5e9" : "#f97316"
    const playerSize = isCrouched ? TILE_SIZE * 0.62 : TILE_SIZE * 0.8
    const offset = (TILE_SIZE - playerSize) / 2
    ctx.beginPath()
    ctx.roundRect(
      player.x * TILE_SIZE + offset,
      player.y * TILE_SIZE + offset,
      playerSize,
      playerSize,
      8
    )
    ctx.fill()

    // Eyes
    ctx.fillStyle = "white"
    ctx.fillRect(player.x * TILE_SIZE + offset + 5, player.y * TILE_SIZE + offset + 6, 5, 5)
    ctx.fillRect(
      player.x * TILE_SIZE + offset + playerSize - 10,
      player.y * TILE_SIZE + offset + 6,
      5,
      5
    )

    // Smoke Overlay
    const isCountingDown = gameState === "countdown" || gameState === "start"
    const smokeAlpha = isCountingDown ? 0.12 : 0.68
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
    gradient.addColorStop(0, `rgba(15, 23, 42, ${smokeAlpha})`)
    gradient.addColorStop(0.35, `rgba(30, 41, 59, ${Math.max(0, smokeAlpha - 0.22)})`)
    gradient.addColorStop(0.72, `rgba(71, 85, 105, ${Math.max(0, smokeAlpha - 0.55)})`)
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)")
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }, [player, isCrouched, doorStates, maze, gameState])

  const handleStep = (dx: number, dy: number) => {
    movePlayer(player.x + dx, player.y + dy)
  }

  return (
    <>
      <Head title="The Smoke Crawl | SafeScape" />
      <div className="-mt-[104px] sm:-mt-[120px] pt-[96px] sm:pt-[120px] min-h-screen relative bg-[#f7f5f0] dark:bg-slate-950 bg-[radial-gradient(#e0d9cc_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:18px_18px] pb-10 sm:pb-16 overflow-x-hidden transition-colors duration-300 select-none">
        <div className="relative z-10 max-w-5xl mx-auto px-3.5 sm:px-6 pt-3 sm:py-6 w-full">
          {/* In-Flow Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4 sm:mb-6">
            <Link
              href="/kids/challenges"
              className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm bg-[#fffdf9] dark:bg-slate-900 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#f0ece3] dark:hover:bg-slate-800 active:translate-y-[2px] active:shadow-none transition-all shrink-0"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2.75]" />
              <span>Activities</span>
            </Link>

            {/* Compact O2 Bar */}
            <div className="flex-1 min-w-[180px] max-w-sm bg-[#fffdf9] dark:bg-slate-900 rounded-2xl px-3.5 py-2 border-2 border-[#e6e1d6] dark:border-slate-800 shadow-sm flex items-center gap-2.5">
              <Wind
                className={cn(
                  "h-4 w-4 sm:h-5 sm:w-5 shrink-0",
                  oxygen < 30
                    ? "text-rose-500 animate-pulse"
                    : "text-sky-500 dark:text-sky-400"
                )}
              />
              <span className="font-black text-[11px] sm:text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
                O₂
              </span>
              <div className="flex-1 h-2.5 sm:h-3 bg-[#efeae0] dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-200",
                    oxygen > 50
                      ? "bg-emerald-500"
                      : oxygen > 25
                      ? "bg-amber-500"
                      : "bg-rose-500"
                  )}
                  style={{ width: `${Math.max(0, oxygen)}%` }}
                />
              </div>
              <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white tabular-nums w-9 text-right">
                {Math.round(oxygen)}%
              </span>
            </div>

            <button
              type="button"
              onClick={() => restartGame(false)}
              aria-label="New Maze"
              className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm bg-[#fffdf9] dark:bg-slate-900 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#f0ece3] dark:hover:bg-slate-800 active:translate-y-[2px] active:shadow-none transition-all cursor-pointer shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="hidden sm:inline">New Maze</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            {/* Maze Stage */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className="relative w-full max-w-[380px] sm:max-w-[460px] aspect-square bg-[#fffdf9] dark:bg-slate-900 p-2.5 sm:p-3.5 rounded-[1.75rem] sm:rounded-[2.25rem] border-[3px] border-[#e6e1d6] dark:border-slate-800 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617]">
                <canvas
                  ref={canvasRef}
                  width={15 * TILE_SIZE}
                  height={15 * TILE_SIZE}
                  className="rounded-2xl w-full h-full block bg-slate-950"
                />

                {/* Door / Safety Status Toast inside Maze */}
                {message && gameState === "playing" && (
                  <div className="absolute top-5 inset-x-5 z-20 pointer-events-none animate-in fade-in slide-in-from-top-2 duration-200">
                    <div
                      className={cn(
                        "px-3.5 py-2.5 rounded-2xl shadow-lg border-2 font-bold text-xs sm:text-sm flex items-center gap-2.5",
                        message.tone === "danger"
                          ? "bg-rose-600 text-white border-rose-400"
                          : message.tone === "safe"
                          ? "bg-emerald-600 text-white border-emerald-400"
                          : "bg-slate-900/95 text-white border-slate-700"
                      )}
                    >
                      {message.tone === "danger" ? (
                        <ShieldAlert className="h-4 w-4 shrink-0" />
                      ) : (
                        <DoorOpen className="h-4 w-4 shrink-0" />
                      )}
                      <span className="leading-snug">{message.text}</span>
                    </div>
                  </div>
                )}

                {/* Start Overlay */}
                {gameState === "start" && (
                  <div className="absolute inset-2.5 sm:inset-3.5 rounded-2xl bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center z-30">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-orange-500/20 border-2 border-orange-400/50 rounded-2xl flex items-center justify-center mb-3">
                      <img
                        src="/badges/smoke_hall.webp?v=2"
                        alt="Smoke Scout"
                        className="w-12 h-12 sm:w-14 sm:h-14 object-contain"
                      />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight mb-1.5">
                      The Smoke Crawl
                    </h2>
                    <p className="text-slate-200 font-semibold text-xs sm:text-sm max-w-xs mb-5 leading-relaxed">
                      Stay low beneath the smoke to save oxygen and reach the green{" "}
                      <span className="text-emerald-400 font-black">EXIT</span>!
                    </p>
                    <button
                      type="button"
                      onClick={() => setGameState("countdown")}
                      className="px-8 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-400 text-white font-black text-sm sm:text-base uppercase tracking-widest shadow-[0_5px_0_#c2410c] active:translate-y-[3px] active:shadow-none transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <Play className="h-5 w-5 fill-current" />
                      Start Crawl
                    </button>
                  </div>
                )}

                {/* Countdown Overlay */}
                {gameState === "countdown" && (
                  <div className="absolute inset-2.5 sm:inset-3.5 rounded-2xl bg-slate-950/60 backdrop-blur-[2px] flex flex-col items-center justify-center z-30">
                    <div
                      key={countdown}
                      className="text-7xl sm:text-8xl font-black text-white drop-shadow-lg animate-in zoom-in duration-300"
                    >
                      {countdown > 0 ? countdown : "GO!"}
                    </div>
                    <p className="mt-2 text-xs sm:text-sm font-black uppercase tracking-widest text-orange-300">
                      Get ready to stay low!
                    </p>
                  </div>
                )}

                {/* Won Overlay */}
                {gameState === "won" && (
                  <div className="absolute inset-2.5 sm:inset-3.5 rounded-2xl bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center z-30 animate-in fade-in zoom-in-95 duration-300">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 mb-3">
                      <img
                        src="/badges/smoke_hall.webp?v=2"
                        alt="Smoke Scout Badge"
                        className="w-full h-full object-contain drop-shadow-xl"
                      />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-black uppercase tracking-wider mb-2">
                      <Trophy className="h-3.5 w-3.5" />
                      Smoke Scout Unlocked
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-white mb-1.5">
                      Safe Escape!
                    </h2>
                    <p className="text-slate-300 text-xs sm:text-sm font-semibold max-w-xs mb-5">
                      You stayed low, tested doors, and made it out with {Math.round(oxygen)}% oxygen left!
                    </p>
                    <div className="flex gap-2.5 w-full max-w-xs">
                      <button
                        type="button"
                        onClick={() => restartGame(true)}
                        className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_4px_0_#047857] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                      >
                        Play Again
                      </button>
                      <Link
                        href="/kids/challenges"
                        className="flex-1 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center transition-all"
                      >
                        Activities
                      </Link>
                    </div>
                  </div>
                )}

                {/* Lost Overlay */}
                {gameState === "lost" && (
                  <div className="absolute inset-2.5 sm:inset-3.5 rounded-2xl bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center z-30 animate-in fade-in zoom-in-95 duration-300">
                    <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border-2 border-rose-500/40 text-rose-400 flex items-center justify-center mb-3">
                      <Flame className="h-8 w-8" />
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-white mb-1.5">
                      Out of Air!
                    </h2>
                    <p className="text-slate-300 text-xs sm:text-sm font-semibold max-w-xs mb-5">
                      Remember: smoke rises to the ceiling. Hold{" "}
                      <span className="text-sky-400 font-black">Stay Low</span> to protect your lungs!
                    </p>
                    <button
                      type="button"
                      onClick={() => restartGame(true)}
                      className="px-8 py-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_4px_0_#c2410c] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer flex items-center gap-2"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Try Again
                    </button>
                  </div>
                )}
              </div>

              {/* Ergonomic Mobile & Tablet Controls */}
              {showTouchControls && (
                <div className="w-full max-w-[380px] sm:max-w-[460px] mt-4 bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-800 rounded-[1.75rem] p-4 shadow-[0_6px_0_#d6cfc2] dark:shadow-[0_6px_0_#020617] flex items-center justify-between gap-4">
                  {/* Tactile 48px D-Pad */}
                  <div className="grid grid-cols-3 gap-1.5 w-[156px] shrink-0">
                    <div />
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault()
                        handleStep(0, -1)
                      }}
                      aria-label="Move Up"
                      className="h-12 w-12 rounded-xl bg-[#f7f5f0] dark:bg-slate-800 border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] active:translate-y-[2px] active:shadow-none flex items-center justify-center text-slate-800 dark:text-white touch-manipulation"
                    >
                      <ChevronUp className="h-6 w-6 stroke-[2.75]" />
                    </button>
                    <div />
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault()
                        handleStep(-1, 0)
                      }}
                      aria-label="Move Left"
                      className="h-12 w-12 rounded-xl bg-[#f7f5f0] dark:bg-slate-800 border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] active:translate-y-[2px] active:shadow-none flex items-center justify-center text-slate-800 dark:text-white touch-manipulation"
                    >
                      <ChevronLeft className="h-6 w-6 stroke-[2.75]" />
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault()
                        handleStep(0, 1)
                      }}
                      aria-label="Move Down"
                      className="h-12 w-12 rounded-xl bg-[#f7f5f0] dark:bg-slate-800 border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] active:translate-y-[2px] active:shadow-none flex items-center justify-center text-slate-800 dark:text-white touch-manipulation"
                    >
                      <ChevronDown className="h-6 w-6 stroke-[2.75]" />
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault()
                        handleStep(1, 0)
                      }}
                      aria-label="Move Right"
                      className="h-12 w-12 rounded-xl bg-[#f7f5f0] dark:bg-slate-800 border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] active:translate-y-[2px] active:shadow-none flex items-center justify-center text-slate-800 dark:text-white touch-manipulation"
                    >
                      <ChevronRight className="h-6 w-6 stroke-[2.75]" />
                    </button>
                  </div>

                  {/* Stay Low / Crouch Toggle */}
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault()
                      setIsCrouched((prev) => !prev)
                    }}
                    className={cn(
                      "flex-1 h-24 rounded-2xl border-2 font-black uppercase tracking-wider text-xs sm:text-sm flex flex-col items-center justify-center gap-1.5 transition-all active:translate-y-[2px] active:shadow-none touch-manipulation",
                      isCrouched
                        ? "bg-sky-500 text-white border-sky-600 shadow-[0_4px_0_#0369a1]"
                        : "bg-orange-500 text-white border-orange-600 shadow-[0_4px_0_#c2410c]"
                    )}
                  >
                    <User className="h-6 w-6" />
                    <span>{isCrouched ? "Crawling Low" : "Tap to Crawl"}</span>
                    <span className="text-[10px] font-bold opacity-85 normal-case">
                      {isCrouched ? "O₂ Safe Mode" : "Standing (Fast Drain)"}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Mission Guide & Safety Tip Column */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-800 rounded-[1.75rem] p-5 sm:p-6 shadow-[0_6px_0_#d6cfc2] dark:shadow-[0_6px_0_#020617]">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight mb-4 flex items-center gap-2">
                  <Info className="h-5 w-5 text-orange-500 shrink-0" />
                  How to Play
                </h3>

                <div className="space-y-3 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-[#f7f5f0] dark:bg-slate-800/70">
                    <span className="h-6 w-6 rounded-lg bg-orange-500 text-white font-black text-xs flex items-center justify-center shrink-0">
                      1
                    </span>
                    <p>
                      <span className="font-black text-slate-900 dark:text-white">Move:</span>{" "}
                      Use Arrow Keys / WASD on desktop or the D-Pad below on mobile.
                    </p>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-[#f7f5f0] dark:bg-slate-800/70">
                    <span className="h-6 w-6 rounded-lg bg-sky-500 text-white font-black text-xs flex items-center justify-center shrink-0">
                      2
                    </span>
                    <p>
                      <span className="font-black text-slate-900 dark:text-white">Stay Low:</span>{" "}
                      Hold <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#e6e1d6] dark:border-slate-700 font-black text-[11px]">SPACE</kbd> or tap <span className="font-black text-sky-600 dark:text-sky-400">Crawl</span> so you don&apos;t breathe thick smoke.
                    </p>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-[#f7f5f0] dark:bg-slate-800/70">
                    <span className="h-6 w-6 rounded-lg bg-amber-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                      3
                    </span>
                    <p>
                      <span className="font-black text-slate-900 dark:text-white">Test Doors:</span>{" "}
                      Brown tiles are closed doors. Touch them to check if they are cool or hot before opening!
                    </p>
                  </div>
                </div>

                {/* Map Legend */}
                <div className="mt-4 pt-4 border-t-2 border-[#ebe6dc] dark:border-slate-800 flex flex-wrap gap-3 text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-orange-500" /> You
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-sky-500" /> Crawling
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-amber-700" /> Door
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-emerald-500" /> Exit
                  </span>
                </div>
              </div>

              <div className="bg-amber-50 dark:bg-amber-950/30 border-[3px] border-amber-200 dark:border-amber-900/60 rounded-[1.75rem] p-5 shadow-[0_6px_0_#fde68a] dark:shadow-[0_6px_0_#451a03]">
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-amber-900 dark:text-amber-300 uppercase tracking-wide mb-1">
                      BFP Safety Tip
                    </h4>
                    <p className="text-xs sm:text-sm font-semibold text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
                      In a real fire, hot smoke rises toward the ceiling. Crawl low near the floor where the air is cleaner and cooler, and always check closed doors with the back of your hand.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

SmokeCrawl.layout = (page: React.ReactNode) => (
  <DashboardLayout>{page}</DashboardLayout>
)

export default SmokeCrawl
