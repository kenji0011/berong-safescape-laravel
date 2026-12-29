"use client"

import React, { useEffect, useState, useMemo, useRef, useCallback } from "react"
import {
  AlertTriangle,
  ArrowDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  DoorClosed,
  Flame,
  Footprints,
  Hand,
  Radar,
  RotateCcw,
  Square,
} from "lucide-react"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"
import { cn } from "@/lib/utils"
import { AdaptiveQuiz } from "@/Components/AdaptiveQuiz"
import {
  KidsModuleLayout,
  ModuleHero,
  ModuleSectionCard,
  ModuleVideoCard,
  SectionCompleteButton,
  isTruthyFlag,
  type ModuleToastState,
} from "@/Components/Kids/KidsModuleShell"

type Wall = { x: number; y: number; w: number; h: number }
type Exit = { type: "door" | "hot_door" | "window"; x: number; y: number; w: number; h: number; color: string; label: string }

const CANVAS_W = 600
const CANVAS_H = 400
const CELL_SIZE = 20
const COLS = Math.floor(CANVAS_W / CELL_SIZE)
const ROWS = Math.floor(CANVAS_H / CELL_SIZE)

const ModuleThreePage = ({ moduleNum, initialProgress }: { moduleNum?: number; initialProgress?: any }) => {
  const currentModule = moduleNum || 3
  const m3Init = initialProgress?.sectionData?.module3 ?? {}

  // ── Persisted Progress State (exact legacy DB keys preserved) ──
  const [videoWatched, setVideoWatched] = useState(isTruthyFlag(m3Init.videoWatched))
  const [scannerInteracted, setScannerInteracted] = useState(isTruthyFlag(m3Init.scannerInteracted))
  const [twoWaysOutRead, setTwoWaysOutRead] = useState(isTruthyFlag(m3Init.twoWaysOutRead))
  const [labyrinthEscaped, setLabyrinthEscaped] = useState(isTruthyFlag(m3Init.labyrinthEscaped))
  const [integrityPassed, setIntegrityPassed] = useState(isTruthyFlag(m3Init.integrityPassed))
  const [quizPassed, setQuizPassed] = useState(isTruthyFlag(m3Init.quizPassed))
  const [quizScore, setQuizScore] = useState<number | null>(
    m3Init.quizScore !== undefined && m3Init.quizScore !== null ? Number(m3Init.quizScore) : null
  )
  const [quizAnswers, setQuizAnswers] = useState<(number | null)[]>(m3Init.quizAnswers || [])
  const [quizQuestions, setQuizQuestions] = useState<any[]>(m3Init.quizQuestions || [])

  const [moduleCompleted, setModuleCompleted] = useState(
    initialProgress?.completedModules?.includes(currentModule) || false
  )
  const [completedModules, setCompletedModules] = useState<number[]>(initialProgress?.completedModules || [])
  const [moduleLoading, setModuleLoading] = useState(!initialProgress)
  const [showBadgeModal, setShowBadgeModal] = useState(false)
  const [toast, setToast] = useState<ModuleToastState | null>(null)

  const badgeAwardedRef = useRef(false)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const quizRef = useRef<HTMLDivElement>(null)

  // ── Blueprint Exit Inspector State ──
  const [selectedExit, setSelectedExit] = useState<"door" | "window" | null>(null)

  // ── Smoke Labyrinth Canvas Game State ──
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fogCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const animFrameRef = useRef<number | null>(null)
  const keysRef = useRef({ ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false })
  const playerRef = useRef({ x: 30, y: 30, radius: 5, speed: 1.15 })
  const wallsRef = useRef<Wall[]>([])
  const exitsRef = useRef<Exit[]>([])
  const gameStateRef = useRef<"playing" | "paused" | "won">("playing")
  const modalOpenedAtRef = useRef(0)

  const [activeOverlay, setActiveOverlay] = useState<
    null | "door_check" | "door_hot" | "integrity" | "fail_door" | "fail_integrity"
  >(null)
  const [showEscapeBanner, setShowEscapeBanner] = useState(
    isTruthyFlag(m3Init.labyrinthEscaped) && isTruthyFlag(m3Init.integrityPassed)
  )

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
        console.error("Failed to sync Module 3 progress:", err.response?.data || err.message)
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
        const m3 = data.sectionData?.module3 ?? {}
        if (isTruthyFlag(m3.videoWatched)) setVideoWatched(true)
        if (isTruthyFlag(m3.scannerInteracted)) setScannerInteracted(true)
        if (isTruthyFlag(m3.twoWaysOutRead)) setTwoWaysOutRead(true)
        if (isTruthyFlag(m3.labyrinthEscaped)) setLabyrinthEscaped(true)
        if (isTruthyFlag(m3.integrityPassed)) setIntegrityPassed(true)
        if (isTruthyFlag(m3.labyrinthEscaped) && isTruthyFlag(m3.integrityPassed)) {
          setShowEscapeBanner(true)
        }
        if (isTruthyFlag(m3.quizPassed)) setQuizPassed(true)
        if (m3.quizAnswers) setQuizAnswers(m3.quizAnswers)
        if (m3.quizQuestions) setQuizQuestions(m3.quizQuestions)
        if (m3.quizScore !== undefined && m3.quizScore !== null) setQuizScore(Number(m3.quizScore))
        if (data.completedModules) setCompletedModules(data.completedModules)
        if (data.completedModules?.includes(currentModule)) setModuleCompleted(true)
      } catch (err) {
        console.error("Failed to load Module 3 state:", err)
      } finally {
        setModuleLoading(false)
      }
    }
    load()
  }, [currentModule])

  // Award Plan Master badge on completion
  useEffect(() => {
    if (moduleCompleted && !badgeAwardedRef.current) {
      badgeAwardedRef.current = true
      axios
        .post("/api/badges/award", {
          badge_id: `module_${currentModule}`,
          badge_name: "Plan Master",
          badge_icon: "/badges/plan_hall.webp?v=2",
        })
        .catch((err: any) => {
          console.error("Failed to award Module 3 badge:", err.response?.data || err.message)
        })
    }
  }, [moduleCompleted, currentModule])

  // Progress % matching KidsController (6 steps)
  const progressPercent = useMemo(() => {
    if (moduleCompleted) return 100
    const steps = [
      videoWatched,
      scannerInteracted,
      twoWaysOutRead,
      labyrinthEscaped,
      integrityPassed,
      quizPassed,
    ]
    return Math.round((steps.filter(Boolean).length / steps.length) * 100)
  }, [videoWatched, scannerInteracted, twoWaysOutRead, labyrinthEscaped, integrityPassed, quizPassed, moduleCompleted])

  // ── Smoke Labyrinth Maze Engine ──
  const rectCircleColliding = (circle: { x: number; y: number; r: number }, rect: { x: number; y: number; w: number; h: number }) => {
    const distX = Math.abs(circle.x - rect.x - rect.w / 2)
    const distY = Math.abs(circle.y - rect.y - rect.h / 2)
    if (distX > rect.w / 2 + circle.r) return false
    if (distY > rect.h / 2 + circle.r) return false
    if (distX <= rect.w / 2) return true
    if (distY <= rect.h / 2) return true
    const dx = distX - rect.w / 2
    const dy = distY - rect.h / 2
    return dx * dx + dy * dy <= circle.r * circle.r
  }

  const generateMaze = useCallback(() => {
    const maze = Array.from({ length: ROWS }, () => Array(COLS).fill(1))
    const stack = [{ x: 1, y: 1 }]
    maze[1][1] = 0

    while (stack.length > 0) {
      const current = stack[stack.length - 1]
      const neighbors: { x: number; y: number; dx: number; dy: number }[] = []
      const dirs = [
        { x: 0, y: -2 },
        { x: 2, y: 0 },
        { x: 0, y: 2 },
        { x: -2, y: 0 },
      ]
      dirs.forEach((d) => {
        const nx = current.x + d.x
        const ny = current.y + d.y
        if (nx > 0 && nx < COLS - 1 && ny > 0 && ny < ROWS - 1 && maze[ny][nx] === 1) {
          neighbors.push({ x: nx, y: ny, dx: d.x / 2, dy: d.y / 2 })
        }
      })
      if (neighbors.length > 0) {
        const next = neighbors[Math.floor(Math.random() * neighbors.length)]
        maze[current.y + next.dy][current.x + next.dx] = 0
        maze[next.y][next.x] = 0
        stack.push({ x: next.x, y: next.y })
      } else {
        stack.pop()
      }
    }

    // Open some dead-ends for a fairer, kid-friendly maze
    for (let y = 1; y < ROWS - 1; y++) {
      for (let x = 1; x < COLS - 1; x++) {
        if (maze[y][x] === 0) {
          let wallCount = 0
          if (maze[y - 1][x] === 1) wallCount++
          if (maze[y + 1][x] === 1) wallCount++
          if (maze[y][x - 1] === 1) wallCount++
          if (maze[y][x + 1] === 1) wallCount++
          if (wallCount >= 3 && Math.random() > 0.5) {
            const dirs = [
              { x: 0, y: -1 },
              { x: 0, y: 1 },
              { x: -1, y: 0 },
              { x: 1, y: 0 },
            ]
            const d = dirs[Math.floor(Math.random() * dirs.length)]
            if (x + d.x > 0 && x + d.x < COLS - 1 && y + d.y > 0 && y + d.y < ROWS - 1) {
              maze[y + d.y][x + d.x] = 0
            }
          }
        }
      }
    }

    const newWalls: Wall[] = []
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (maze[y][x] === 1) {
          newWalls.push({ x: x * CELL_SIZE, y: y * CELL_SIZE, w: CELL_SIZE, h: CELL_SIZE })
        }
      }
    }

    wallsRef.current = newWalls
    exitsRef.current = [
      {
        type: "door",
        x: (COLS - 2) * CELL_SIZE,
        y: (ROWS - 5) * CELL_SIZE,
        w: CELL_SIZE,
        h: CELL_SIZE * 2,
        color: "#ef4444",
        label: "DOOR",
      },
      {
        type: "window",
        x: 2 * CELL_SIZE,
        y: (ROWS - 3) * CELL_SIZE,
        w: CELL_SIZE * 2,
        h: CELL_SIZE,
        color: "#3b82f6",
        label: "WINDOW",
      },
    ]
  }, [])

  const runLoop = useCallback(() => {
    const canvas = canvasRef.current
    const fogCanvas = fogCanvasRef.current
    if (!canvas || !fogCanvas) return
    const ctx = canvas.getContext("2d")
    const fogCtx = fogCanvas.getContext("2d")
    if (!ctx || !fogCtx) return

    const step = () => {
      if (gameStateRef.current !== "playing") return

      const p = playerRef.current
      let dx = 0
      let dy = 0
      if (keysRef.current.ArrowUp) dy -= p.speed
      if (keysRef.current.ArrowDown) dy += p.speed
      if (keysRef.current.ArrowLeft) dx -= p.speed
      if (keysRef.current.ArrowRight) dx += p.speed

      // Try X and Y independently so kids slide smoothly along walls
      const tryX = p.x + dx
      const tryY = p.y + dy
      let hitExit = false

      for (const e of exitsRef.current) {
        if (rectCircleColliding({ x: tryX, y: tryY, r: p.radius }, e)) {
          if (e.type === "door") {
            gameStateRef.current = "paused"
            modalOpenedAtRef.current = Date.now()
            setActiveOverlay("door_check")
            hitExit = true
            break
          }
          if (e.type === "window") {
            gameStateRef.current = "won"
            modalOpenedAtRef.current = Date.now()
            if (!labyrinthEscaped) {
              setLabyrinthEscaped(true)
              saveSectionPatch({ labyrinthEscaped: true })
            }
            setActiveOverlay("integrity")
            hitExit = true
            break
          }
        }
      }

      if (!hitExit) {
        const hitX = wallsRef.current.some((w) => rectCircleColliding({ x: tryX, y: p.y, r: p.radius }, w))
        if (!hitX) p.x = tryX
        const hitY = wallsRef.current.some((w) => rectCircleColliding({ x: p.x, y: tryY, r: p.radius }, w))
        if (!hitY) p.y = tryY
      }

      // Reveal fog around player
      fogCtx.globalCompositeOperation = "destination-out"
      fogCtx.beginPath()
      fogCtx.arc(p.x, p.y, 60, 0, Math.PI * 2)
      fogCtx.fill()
      fogCtx.globalCompositeOperation = "source-over"

      // Draw frame
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)
      ctx.fillStyle = "#475569"
      wallsRef.current.forEach((w) => ctx.fillRect(w.x, w.y, w.w, w.h))

      exitsRef.current.forEach((e) => {
        ctx.fillStyle = e.color
        ctx.fillRect(e.x, e.y, e.w, e.h)
        const pulse = (Math.sin(Date.now() / 200) + 1) * 5
        ctx.beginPath()
        ctx.arc(e.x + e.w / 2, e.y + e.h / 2, 20 + pulse, 0, Math.PI * 2)
        ctx.strokeStyle = e.color
        ctx.globalAlpha = 0.3
        ctx.stroke()
        ctx.globalAlpha = 1.0
      })

      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
      ctx.fillStyle = "#f97316"
      ctx.fill()

      ctx.drawImage(fogCanvas, 0, 0)

      if (gameStateRef.current === "playing") {
        animFrameRef.current = requestAnimationFrame(step)
      }
    }

    animFrameRef.current = requestAnimationFrame(step)
  }, [labyrinthEscaped, saveSectionPatch])

  const initGame = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
    if (!fogCanvasRef.current && typeof document !== "undefined") {
      const fc = document.createElement("canvas")
      fc.width = CANVAS_W
      fc.height = CANVAS_H
      fogCanvasRef.current = fc
    }
    const fogCtx = fogCanvasRef.current?.getContext("2d")
    if (fogCtx) {
      fogCtx.globalCompositeOperation = "source-over"
      fogCtx.fillStyle = "#020617"
      fogCtx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    }

    generateMaze()
    playerRef.current = { x: 30, y: 30, radius: 5, speed: 1.15 }
    keysRef.current = { ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false }
    gameStateRef.current = "playing"
    setActiveOverlay(null)
    runLoop()
  }, [generateMaze, runLoop])

  // Start maze once mounted & unlocked
  useEffect(() => {
    if (!moduleLoading) {
      initGame()
    }
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [moduleLoading, initGame])

  // Arrow keys listener (prevent scroll only when labyrinth is unlocked & playing)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code in keysRef.current) {
        if (twoWaysOutRead && gameStateRef.current === "playing") {
          e.preventDefault()
          keysRef.current[e.code as keyof typeof keysRef.current] = true
        }
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code in keysRef.current) {
        keysRef.current[e.code as keyof typeof keysRef.current] = false
      }
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
    }
  }, [twoWaysOutRead])

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  // ── Handlers ──
  const handleVideoPlay = () => {
    if (!videoWatched) {
      setVideoWatched(true)
      saveSectionPatch({ videoWatched: true })
      showToast("Video started! You can continue when ready.")
    }
  }

  const handleMarkEscapePlanRead = () => {
    if (scannerInteracted) return
    setScannerInteracted(true)
    saveSectionPatch({ scannerInteracted: true })
    showToast("Escape plan understood!")
  }

  const handleMarkSmokeCrawlRead = () => {
    if (twoWaysOutRead) return
    setTwoWaysOutRead(true)
    saveSectionPatch({ twoWaysOutRead: true })
    showToast("Smoke crawl safety plan understood!")
  }

  const handleResolveDoor = (checkedHeat: boolean) => {
    if (Date.now() - modalOpenedAtRef.current < 350) return
    if (checkedHeat) {
      setActiveOverlay("door_hot")
    } else {
      setActiveOverlay("fail_door")
    }
  }

  const handleRestartMaze = () => {
    setShowEscapeBanner(false)
    initGame()
  }

  const handleCloseDoorHot = () => {
    const door = exitsRef.current.find((e) => e.type === "door")
    const fogCtx = fogCanvasRef.current?.getContext("2d")
    if (door && fogCtx) {
      fogCtx.globalCompositeOperation = "destination-out"
      fogCtx.beginPath()
      fogCtx.arc(door.x + 10, door.y + 10, 40, 0, Math.PI * 2)
      fogCtx.fill()
      fogCtx.globalCompositeOperation = "source-over"
      door.type = "hot_door"
    }
    setActiveOverlay(null)
    gameStateRef.current = "playing"
    runLoop()
  }

  const handleIntegrityChoice = (stayOut: boolean) => {
    if (Date.now() - modalOpenedAtRef.current < 350) return
    if (stayOut) {
      setActiveOverlay(null)
      setShowEscapeBanner(true)
      if (!integrityPassed || !labyrinthEscaped) {
        setLabyrinthEscaped(true)
        setIntegrityPassed(true)
        saveSectionPatch({ labyrinthEscaped: true, integrityPassed: true })
        showToast("Integrity test passed!")
      }
    } else {
      setActiveOverlay("fail_integrity")
    }
  }

  const setDpadDir = (dir: keyof typeof keysRef.current, active: boolean) => {
    keysRef.current[dir] = active
  }

  const labyrinthCompleted = labyrinthEscaped && integrityPassed

  return (
    <KidsModuleLayout
      moduleNum={currentModule}
      moduleTitle="The Escape Plan"
      completedModules={completedModules}
      progressPercent={progressPercent}
      loading={moduleLoading}
      badge={{
        name: "Plan Master",
        image: "/badges/plan_hall.webp?v=2",
        description: "Congratulations! You've mastered the Family Escape Plan and earned your Plan Master badge.",
      }}
      showBadgeModal={showBadgeModal}
      onCloseBadgeModal={() => setShowBadgeModal(false)}
      nextModuleUrl="/kids/safescape/4"
      nextModuleText="Go to Module 4"
      toast={toast}
    >
      {/* ── Hero ── */}
      <ModuleHero
        moduleNum={3}
        title="Get Out & Stay Out!"
        description="A hero always has a strategy. Learn to navigate the danger zone, check your path, and show integrity by never going back inside."
      />

      {/* ── Video ── */}
      <ModuleVideoCard
        videoSrc="/modules/assets/videos/m3.mp4"
        subtitleSrc="/modules/assets/subtitles/m3.vtt"
        watched={videoWatched}
        onPlay={handleVideoPlay}
        caption="Watch in Fullscreen for best viewing"
      />

      {/* ── Section 3.1 & 3.2: Two Ways Out & Hand Check + Interactive Blueprint ── */}
      <ModuleSectionCard
        stepBadge="3.1 – 3.2"
        title="Two Ways Out & The Hand Check"
        completed={scannerInteracted}
        locked={!videoWatched}
        lockMessage="Watch the intro video first"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
          {/* Left: Clean Lesson Column (100% BFP copy preserved verbatim) */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-baseline gap-2">
                  <span className="text-amber-600 dark:text-amber-400 font-black text-sm">3.1</span>
                  Two Ways Out
                </h3>
                <p className="text-slate-600 dark:text-slate-300 font-medium leading-[1.7] text-[15px] sm:text-base">
                  Every room needs a primary exit (usually the door) and a backup plan (usually a window). If smoke
                  blocks one path,{" "}
                  <strong className="text-slate-900 dark:text-white font-extrabold uppercase">
                    reroute immediately
                  </strong>
                  .
                </p>
              </div>

              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-baseline gap-2">
                  <span className="text-amber-600 dark:text-amber-400 font-black text-sm">3.2</span>
                  The Hand Check Algorithm
                </h3>
                <p className="text-slate-600 dark:text-slate-300 font-medium leading-[1.7] text-[15px] sm:text-base">
                  Before opening a closed door, you must run a safety check. Use the{" "}
                  <strong className="text-amber-600 dark:text-amber-400 font-extrabold">back of your hand</strong> to
                  touch the door and knob.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <div className="rounded-xl px-3.5 py-3 bg-red-50/75 dark:bg-red-950/25 border border-red-200/80 dark:border-red-900/40">
                    <p className="text-red-700 dark:text-red-400 font-extrabold text-xs sm:text-sm leading-snug">
                      IF (HOT) → DO NOT OPEN.
                    </p>
                  </div>
                  <div className="rounded-xl px-3.5 py-3 bg-emerald-50/75 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/40">
                    <p className="text-emerald-700 dark:text-emerald-400 font-extrabold text-xs sm:text-sm leading-snug">
                      IF (COOL) → OPEN SLOWLY.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <SectionCompleteButton
                completed={scannerInteracted}
                label="I understand the escape plan"
                onClick={handleMarkEscapePlanRead}
              />
            </div>
          </div>

          {/* Right: Interactive Bedroom Escape Blueprint */}
          <div className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-900">
            {/* Clean Blueprint Header */}
            <div className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-white">
                Room Escape Blueprint
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Tap an exit to inspect
              </span>
            </div>

            {/* Seamless Blueprint Canvas (matches blueprint.png slate tone — zero letterboxing!) */}
            <div className="relative flex-1 min-h-[220px] sm:min-h-[245px] bg-[#2c3645] flex items-center justify-center overflow-hidden p-3">
              <img
                src="/modules/assets/images/blueprint.png"
                alt="Bedroom Escape Blueprint"
                className="w-full h-full max-h-[240px] object-contain select-none pointer-events-none"
              />

              {/* Exit 1: Primary Door Pin */}
              <button
                type="button"
                onClick={() => setSelectedExit("door")}
                className={cn(
                  "absolute top-[28%] right-[8%] sm:right-[10%] inline-flex items-center gap-1.5 px-3 py-2 rounded-full font-extrabold text-xs text-white transition-all cursor-pointer shadow-[0_3px_0_#991b1b] active:translate-y-0.5 active:shadow-none",
                  selectedExit === "door"
                    ? "bg-red-500 ring-2 ring-white scale-105"
                    : "bg-red-500/95 hover:bg-red-500 hover:-translate-y-0.5"
                )}
              >
                <DoorClosed className="h-3.5 w-3.5 shrink-0" />
                <span>Exit 1: Door</span>
              </button>

              {/* Exit 2: Backup Window Pin */}
              <button
                type="button"
                onClick={() => setSelectedExit("window")}
                className={cn(
                  "absolute bottom-[24%] left-[8%] sm:left-[10%] inline-flex items-center gap-1.5 px-3 py-2 rounded-full font-extrabold text-xs text-white transition-all cursor-pointer shadow-[0_3px_0_#0369a1] active:translate-y-0.5 active:shadow-none",
                  selectedExit === "window"
                    ? "bg-sky-500 ring-2 ring-white scale-105"
                    : "bg-sky-500/95 hover:bg-sky-500 hover:-translate-y-0.5"
                )}
              >
                <Square className="h-3.5 w-3.5 shrink-0" />
                <span>Exit 2: Window</span>
              </button>
            </div>

            {/* Live Exit Explanation Footer */}
            <div className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 py-3.5 min-h-[68px] flex items-center">
              {selectedExit === "door" ? (
                <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong className="text-red-600 dark:text-red-400 font-extrabold">Primary Exit (Door):</strong> Touch
                  with the back of your hand first. If it feels hot, keep it closed and use Exit 2!
                </p>
              ) : selectedExit === "window" ? (
                <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong className="text-sky-600 dark:text-sky-400 font-extrabold">Backup Exit (Window):</strong> Your
                  second way out if smoke or heat blocks the doorway.
                </p>
              ) : (
                <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                  Tap <strong className="text-slate-800 dark:text-slate-200 font-bold">Exit 1: Door</strong> or{" "}
                  <strong className="text-slate-800 dark:text-slate-200 font-bold">Exit 2: Window</strong> above to see
                  how each escape path works.
                </p>
              )}
            </div>
          </div>
        </div>
      </ModuleSectionCard>

      {/* ── Section 3.3: Smoke Crawl Safety ── */}
      <ModuleSectionCard
        stepBadge="3.3"
        title="Smoke Crawl Safety"
        completed={twoWaysOutRead}
        locked={!scannerInteracted}
        lockMessage="Complete Two Ways Out & Hand Check first"
      >
        <div className="space-y-6">
          <p className="text-slate-600 dark:text-slate-300 font-medium leading-[1.7] text-[15px] sm:text-[17px]">
            Smoke rises to the ceiling during a fire, leaving clean air near the floor. Learn the crawl technique!
          </p>

          <div className="bg-slate-50/80 dark:bg-slate-950 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 flex items-center justify-center p-3 sm:p-5 max-w-3xl mx-auto">
            <img
              src="/modules/assets/images/module_3.3.webp"
              alt="Smoke Crawl Safety"
              className="w-full h-auto object-contain rounded-xl dark:brightness-90"
            />
          </div>

          <div className="bg-red-50/75 dark:bg-red-950/25 border border-red-200/80 dark:border-red-900/40 rounded-2xl p-5">
            <h3 className="text-xs font-extrabold text-red-700 dark:text-red-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Footprints className="h-4 w-4 text-red-500" />
              GET LOW &amp; GO!
            </h3>
            <p className="text-slate-700 dark:text-slate-300 font-medium leading-relaxed text-sm sm:text-[15px]">
              Always crawl under the smoke! Keep your{" "}
              <strong className="text-slate-900 dark:text-white font-extrabold">head 12 to 24 inches</strong> above the
              floor where the air is cleanest and easiest to breathe.
            </p>
          </div>

          <SectionCompleteButton
            completed={twoWaysOutRead}
            label="I understand smoke crawl safety"
            onClick={handleMarkSmokeCrawlRead}
          />
        </div>
      </ModuleSectionCard>

      {/* ── Activity: The Smoke Labyrinth ── */}
      <ModuleSectionCard
        title="The Smoke Labyrinth"
        completed={labyrinthCompleted}
        locked={!twoWaysOutRead}
        lockMessage="Complete Smoke Crawl Safety first"
      >
        <div className="space-y-4 text-center relative">
          <p className="text-slate-600 dark:text-slate-300 font-medium text-sm sm:text-base hidden md:block">
            Use{" "}
            <strong className="text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded-md text-xs font-extrabold">
              ARROW KEYS
            </strong>{" "}
            to find your way through the smoke.
          </p>
          <p className="text-slate-600 dark:text-slate-300 font-medium text-sm md:hidden">
            Use the{" "}
            <strong className="text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded-md text-xs font-extrabold">
              TOUCH ARROWS
            </strong>{" "}
            below to find your way through the smoke.
          </p>

          {/* Compact Integrated Maze Arena */}
          <div className="relative w-full max-w-2xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden bg-slate-950">
            {/* Slim Top Control Bar (no clunky separate legend box below!) */}
            <div className="bg-slate-900/95 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-400">
                Find a safe exit through the smoke
              </span>
              <button
                type="button"
                onClick={handleRestartMaze}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-extrabold text-xs transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            <div className="relative">
              <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H} className="w-full h-auto block" />

              {/* In-Game Overlays (no browser window.alert!) */}
              {activeOverlay === "door_check" && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-30">
                  <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-amber-400 max-w-sm w-full text-center shadow-2xl space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                      <Hand className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-900 dark:text-white">Closed Door Detected</h3>
                      <p className="text-slate-600 dark:text-slate-400 font-medium text-sm mt-1">
                        You must check for heat before proceeding.
                      </p>
                    </div>
                    <div className="grid gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleResolveDoor(false)}
                        className="w-full bg-red-600 hover:bg-red-500 text-white font-extrabold py-3 rounded-xl text-xs sm:text-sm uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Open Immediately
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveDoor(true)}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-extrabold py-3 rounded-xl text-xs sm:text-sm uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Touch with Back of Hand
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeOverlay === "door_hot" && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-30">
                  <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-red-500 max-w-sm w-full text-center shadow-2xl space-y-4">
                    <div className="w-12 h-12 rounded-full bg-red-500 text-white flex items-center justify-center mx-auto">
                      <Flame className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-red-600 uppercase">Danger! Door is Hot</h3>
                      <p className="text-slate-600 dark:text-slate-400 font-medium text-sm mt-1">
                        Opening this door is extremely dangerous. There is a fire on the other side. Find another way out!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCloseDoorHot}
                      className="w-full bg-blue-600 hover:bg-blue-500 text-white font-extrabold py-3 rounded-xl text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
                    >
                      Find Another Exit (Window)
                    </button>
                  </div>
                </div>
              )}

              {activeOverlay === "fail_door" && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-30">
                  <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-red-500 max-w-sm w-full text-center shadow-2xl space-y-4">
                    <h3 className="text-xl font-black text-red-600 uppercase">Backdraft Warning!</h3>
                    <p className="text-slate-600 dark:text-slate-400 font-medium text-sm">
                      You opened a closed door without checking for heat first. Always touch with the back of your hand!
                    </p>
                    <button
                      type="button"
                      onClick={handleRestartMaze}
                      className="w-full bg-[#ff4b3e] hover:bg-[#e83c30] text-white font-extrabold py-3 rounded-xl text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
                    >
                      Try Again
                    </button>
                  </div>
                </div>
              )}

              {activeOverlay === "integrity" && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-30">
                  <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-amber-400 max-w-sm w-full text-center shadow-2xl space-y-4">
                    <div className="w-12 h-12 rounded-full bg-amber-500 text-white flex items-center justify-center mx-auto">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase">Temptation Alert!</h3>
                      <p className="text-slate-600 dark:text-slate-400 font-medium text-sm mt-1">
                        You are safe outside. But you left your tablet inside!
                      </p>
                    </div>
                    <div className="grid gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleIntegrityChoice(false)}
                        className="w-full bg-red-500 hover:bg-red-600 text-white font-extrabold py-3 rounded-xl text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
                      >
                        Go Back For It
                      </button>
                      <button
                        type="button"
                        onClick={() => handleIntegrityChoice(true)}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-3 rounded-xl text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
                      >
                        Stay Out (Integrity)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeOverlay === "fail_integrity" && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-30">
                  <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-red-500 max-w-sm w-full text-center shadow-2xl space-y-4">
                    <h3 className="text-xl font-black text-red-600 uppercase">Never Go Back Inside!</h3>
                    <p className="text-slate-600 dark:text-slate-400 font-medium text-sm">
                      Things can be replaced, but you cannot. Once you get out, stay out!
                    </p>
                    <button
                      type="button"
                      onClick={handleRestartMaze}
                      className="w-full bg-[#ff4b3e] hover:bg-[#e83c30] text-white font-extrabold py-3 rounded-xl text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
                    >
                      Try Again
                    </button>
                  </div>
                </div>
              )}

              {/* Integrated Escape Successful Overlay (no bloated second box underneath!) */}
              {showEscapeBanner && !activeOverlay && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center z-20 gap-3">
                  <h3 className="text-emerald-400 text-xl sm:text-2xl font-black uppercase tracking-tight">
                    Escape Successful!
                  </h3>
                  <p className="text-slate-200 font-medium text-xs sm:text-sm max-w-sm leading-relaxed">
                    You navigated the smoke and showed perfect integrity.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleRestartMaze}
                      className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-extrabold px-5 py-2.5 rounded-full text-xs uppercase tracking-wider border border-slate-700 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Play Again
                    </button>
                    <button
                      type="button"
                      onClick={() => quizRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                      className="inline-flex items-center gap-2 bg-[#ff4b3e] hover:bg-[#e83c30] text-white font-extrabold px-5 py-2.5 rounded-full text-xs uppercase tracking-wider shadow-[0_3px_0_#b91c1c] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                    >
                      Go to Quiz
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Touch D-Pad */}
          <div className="md:hidden flex flex-col items-center gap-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 max-w-[210px] mx-auto select-none">
            <div className="grid grid-cols-3 gap-2 w-36 h-36">
              <div />
              <button
                type="button"
                aria-label="Move Up"
                onPointerDown={() => setDpadDir("ArrowUp", true)}
                onPointerUp={() => setDpadDir("ArrowUp", false)}
                onPointerLeave={() => setDpadDir("ArrowUp", false)}
                className="rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 active:bg-amber-400 active:text-slate-950 flex items-center justify-center touch-none"
              >
                <ChevronUp className="h-6 w-6" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move Left"
                onPointerDown={() => setDpadDir("ArrowLeft", true)}
                onPointerUp={() => setDpadDir("ArrowLeft", false)}
                onPointerLeave={() => setDpadDir("ArrowLeft", false)}
                className="rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 active:bg-amber-400 active:text-slate-950 flex items-center justify-center touch-none"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move Right"
                onPointerDown={() => setDpadDir("ArrowRight", true)}
                onPointerUp={() => setDpadDir("ArrowRight", false)}
                onPointerLeave={() => setDpadDir("ArrowRight", false)}
                className="rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 active:bg-amber-400 active:text-slate-950 flex items-center justify-center touch-none"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move Down"
                onPointerDown={() => setDpadDir("ArrowDown", true)}
                onPointerUp={() => setDpadDir("ArrowDown", false)}
                onPointerLeave={() => setDpadDir("ArrowDown", false)}
                className="rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 active:bg-amber-400 active:text-slate-950 flex items-center justify-center touch-none"
              >
                <ChevronDown className="h-6 w-6" />
              </button>
              <div />
            </div>
          </div>
        </div>
      </ModuleSectionCard>

      {/* ── Adaptive Quiz ── */}
      <div ref={quizRef}>
        <AdaptiveQuiz
          moduleNumber={currentModule}
          isLocked={!labyrinthCompleted || !twoWaysOutRead}
          lockMessage="Complete the Smoke Labyrinth and previous sections first"
          initialQuizPassed={quizPassed}
          initialQuizScore={quizScore ?? undefined}
          initialQuizAnswers={quizAnswers}
          initialQuizQuestions={quizQuestions.length > 0 ? quizQuestions : initialProgress?.sectionData?.module3?.quizQuestions}
          onComplete={(score) => {
            const wasCompleted = moduleCompleted
            setQuizPassed(true)
            setQuizScore(score)
            setModuleCompleted(true)
            setCompletedModules((prev) => (prev.includes(currentModule) ? prev : [...prev, currentModule]))
            if (!wasCompleted) setShowBadgeModal(true)
          }}
          nextModuleUrl="/kids/safescape/4"
          nextModuleText="Go to Module 4"
        />
      </div>
    </KidsModuleLayout>
  )
}

ModuleThreePage.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>

export default ModuleThreePage
