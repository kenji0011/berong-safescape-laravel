import React, { useState, useEffect, useCallback } from "react"
import { motion, AnimatePresence, useMotionValue, useTransform } from "motion/react"
import { Head, Link } from "@inertiajs/react"
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Flame,
  Box,
  AlertTriangle,
  Trophy,
  Play,
  RotateCcw,
} from "lucide-react"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"
import { playSound } from "@/lib/audio"

interface SortItem {
  id: number
  name: string
  icon: string
  type: "hot" | "toy"
  tip: string
}

const ITEMS: SortItem[] = [
  { id: 1, name: "MATCHSTICK", icon: "🔥", type: "hot", tip: "Matches and lighters are for adults only. They can start dangerous fires!" },
  { id: 2, name: "TEDDY BEAR", icon: "🧸", type: "toy", tip: "Teddy bears are safe friends to play and cuddle with!" },
  { id: 3, name: "IRON", icon: "🔌", type: "hot", tip: "An iron gets very hot. Never touch it or pull the cord!" },
  { id: 4, name: "LEGO BLOCK", icon: "🧱", type: "toy", tip: "Lego is great for building, but remember to pick them up so no one trips!" },
  { id: 5, name: "STOVE", icon: "🍳", type: "hot", tip: "The stove stays hot even after it is turned off. Stay away from the kitchen when someone is cooking!" },
  { id: 6, name: "TOY CAR", icon: "🏎️", type: "toy", tip: "Vroom! Toy cars are perfect for racing on the floor." },
  { id: 7, name: "CANDLE", icon: "🕯️", type: "hot", tip: "Candles have real fire. Only adults should handle them!" },
  { id: 8, name: "DOLL", icon: "🪆", type: "toy", tip: "Dolls are safe toys to play house and dress up with." },
  { id: 9, name: "FIREWORK", icon: "🎆", type: "hot", tip: "Fireworks are loud and hot. Only watch them from far away with a grown-up!" },
  { id: 10, name: "STORY BOOK", icon: "📚", type: "toy", tip: "Books are safe and help you learn amazing things!" },
]

export default function HotOrNot() {
  const [gameState, setGameState] = useState<"start" | "playing" | "win">("start")
  const [deck, setDeck] = useState<SortItem[]>(ITEMS)
  const [score, setScore] = useState(0)
  const [showIntervention, setShowIntervention] = useState(false)
  const [isAnswering, setIsAnswering] = useState(false)
  const [forcedExitDir, setForcedExitDir] = useState<number>(0)

  const playSoundEffect = useCallback((type: "match" | "wrong" | "win") => {
    playSound(`/sounds/${type}.mp3`, "games")
  }, [])

  const progress = (score / ITEMS.length) * 100

  const initGame = () => {
    setDeck([...ITEMS].sort(() => Math.random() - 0.5))
    setScore(0)
    setShowIntervention(false)
    setIsAnswering(false)
    setForcedExitDir(0)
    setGameState("playing")
  }

  const handleSwipe = useCallback(
    (direction: "left" | "right") => {
      if (!deck.length || isAnswering || showIntervention) return

      const item = deck[0]
      const isCorrect =
        (direction === "left" && item.type === "hot") ||
        (direction === "right" && item.type === "toy")

      if (isCorrect) {
        playSoundEffect("match")
        setForcedExitDir(direction === "left" ? -600 : 600)
        const newScore = score + 1
        setScore(newScore)

        if (newScore === ITEMS.length) {
          setDeck((prev) => prev.slice(1))

          axios
            .post("/api/badges/award", {
              badge_id: "safety_scout",
              badge_name: "Safety Scout",
              badge_icon: "/badges/safety_hall.webp?v=2",
            })
            .catch((err) =>
              console.error(
                "Failed to award badge:",
                err.response?.data || err.message
              )
            )

          setTimeout(() => {
            playSoundEffect("win")
            setGameState("win")
          }, 350)
        } else {
          setDeck((prev) => prev.slice(1))
        }
      } else {
        playSoundEffect("wrong")
        setShowIntervention(true)
        setIsAnswering(true)
      }
    },
    [deck, isAnswering, showIntervention, score, playSoundEffect]
  )

  // Keyboard shortcuts (ArrowLeft = Hot Tool, ArrowRight = Safe Toy)
  useEffect(() => {
    if (gameState !== "playing") return
    const onKeyDown = (e: KeyboardEvent) => {
      if (showIntervention) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          setShowIntervention(false)
          setIsAnswering(false)
        }
        return
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault()
        handleSwipe("left")
      } else if (e.key === "ArrowRight") {
        e.preventDefault()
        handleSwipe("right")
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [gameState, showIntervention, handleSwipe])

  const dangerGlow = useMotionValue(0.5)
  const safeGlow = useMotionValue(0.5)
  const dangerBg = useMotionValue(0)
  const safeBg = useMotionValue(0)

  return (
    <>
      <Head title="Hot or Not? | SafeScape" />
      <div className="-mt-[104px] sm:-mt-[120px] pt-[96px] sm:pt-[120px] min-h-screen relative flex flex-col font-sans bg-[#f7f5f0] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300 overflow-hidden select-none">
        {/* Background Split Zones */}
        <div className="absolute inset-0 flex pointer-events-none overflow-hidden">
          <div className="flex-1 relative flex items-center justify-center border-r border-[#e6e1d6]/60 dark:border-slate-900 overflow-hidden">
            <motion.div style={{ opacity: dangerBg }} className="absolute inset-0 bg-rose-500/12" />
            <motion.div
              style={{ opacity: dangerGlow }}
              className="absolute -left-10 md:-left-16 top-1/2 -translate-y-1/2 z-10"
            >
              <Flame className="h-28 w-28 md:h-52 md:w-52 text-rose-500/40 dark:text-rose-400/50" />
            </motion.div>
          </div>
          <div className="flex-1 relative flex items-center justify-center border-l border-[#e6e1d6]/60 dark:border-slate-900 overflow-hidden">
            <motion.div style={{ opacity: safeBg }} className="absolute inset-0 bg-emerald-500/12" />
            <motion.div
              style={{ opacity: safeGlow }}
              className="absolute -right-10 md:-right-16 top-1/2 -translate-y-1/2 z-10"
            >
              <Box className="h-28 w-28 md:h-52 md:w-52 text-emerald-500/40 dark:text-emerald-400/50" />
            </motion.div>
          </div>
        </div>

        <div className="relative z-10 w-full flex-1 flex flex-col max-w-2xl mx-auto px-3.5 sm:px-6 pt-3 pb-8 sm:py-6">
          {/* In-Flow Top Bar */}
          <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
            <Link
              href="/kids/challenges"
              className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm bg-[#fffdf9] dark:bg-slate-900 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#f0ece3] dark:hover:bg-slate-800 active:translate-y-[2px] active:shadow-none transition-all shrink-0"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2.75]" />
              <span>Activities</span>
            </Link>

            {gameState === "playing" && (
              <div className="flex-1 max-w-[200px] sm:max-w-[260px]">
                <div className="h-2.5 w-full bg-[#e6e1d6] dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 bg-[#fffdf9] dark:bg-slate-900 px-3.5 py-2 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 shadow-sm shrink-0">
              <div className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                <Check className="h-3 w-3 stroke-[3.5]" />
              </div>
              <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white tabular-nums">
                {score}/{ITEMS.length}
              </span>
            </div>
          </div>

          {/* Main Stage */}
          <main className="flex-1 flex flex-col items-center justify-center">
            {gameState === "start" && (
              <div className="max-w-md w-full bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-800 p-7 sm:p-9 rounded-[2rem] shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617] text-center animate-in zoom-in-95 duration-300">
                <div className="w-24 h-24 bg-emerald-100/80 dark:bg-emerald-500/15 border-2 border-emerald-200 dark:border-emerald-800/60 rounded-3xl flex items-center justify-center mx-auto mb-5">
                  <img
                    src="/badges/safety_hall.webp?v=2"
                    alt="Safety Scout"
                    className="w-16 h-16 object-contain drop-shadow-md"
                  />
                </div>
                <h1 className="text-3xl sm:text-4xl font-black mb-2 text-slate-900 dark:text-white tracking-tight uppercase">
                  Hot or <span className="text-rose-500">Not?</span>
                </h1>
                <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm sm:text-base mb-6 leading-relaxed">
                  Swipe or tap to sort dangerous hot tools to the left and safe kids' toys to the right!
                </p>

                <div className="grid grid-cols-2 gap-3 mb-7 text-left">
                  <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border-2 border-rose-200 dark:border-rose-900/50">
                    <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-black text-xs uppercase mb-1">
                      <Flame className="h-4 w-4" />
                      Swipe Left
                    </div>
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Hot &amp; dangerous tools
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border-2 border-emerald-200 dark:border-emerald-900/50">
                    <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-black text-xs uppercase mb-1">
                      <Box className="h-4 w-4" />
                      Swipe Right
                    </div>
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Safe toys to play with
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={initGame}
                  className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-base uppercase tracking-widest shadow-[0_5px_0_#047857] active:translate-y-[3px] active:shadow-none transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Start Sorting
                </button>
              </div>
            )}

            {gameState === "playing" && (
              <div className="w-full flex flex-col items-center justify-center gap-5 sm:gap-6">
                {/* Swipe Card Deck */}
                <div className="relative w-full max-w-[18rem] sm:max-w-[21rem] h-[19.5rem] sm:h-[23rem] flex items-center justify-center">
                  <AnimatePresence custom={forcedExitDir}>
                    {deck.length > 0 && (
                      <SwipeCard
                        key={deck[0].id}
                        item={deck[0]}
                        onSwipe={handleSwipe}
                        dangerGlow={dangerGlow}
                        safeGlow={safeGlow}
                        dangerBg={dangerBg}
                        safeBg={safeBg}
                      />
                    )}
                  </AnimatePresence>
                </div>

                {/* Tactile 3D Action Buttons (works seamlessly on mobile tap, mouse click, and keyboard!) */}
                <div className="w-full max-w-[22rem] grid grid-cols-2 gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => handleSwipe("left")}
                    disabled={isAnswering || showIntervention}
                    className="flex items-center justify-center gap-2 py-3.5 sm:py-4 px-4 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_5px_0_#be123c] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer disabled:opacity-50 touch-manipulation"
                  >
                    <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5 stroke-[3]" />
                    <Flame className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                    <span>Hot Tool</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSwipe("right")}
                    disabled={isAnswering || showIntervention}
                    className="flex items-center justify-center gap-2 py-3.5 sm:py-4 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_5px_0_#047857] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer disabled:opacity-50 touch-manipulation"
                  >
                    <span>Safe Toy</span>
                    <Box className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                    <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 stroke-[3]" />
                  </button>
                </div>

                <p className="text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 text-center">
                  Drag the card, tap a button, or use the Left / Right arrow keys
                </p>
              </div>
            )}

            {gameState === "win" && (
              <div className="max-w-md w-full bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-800 p-7 sm:p-10 rounded-[2rem] shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617] text-center animate-in zoom-in-95 duration-300">
                <div className="w-28 h-28 sm:w-36 sm:h-36 mx-auto mb-4">
                  <img
                    src="/badges/safety_hall.webp?v=2"
                    alt="Safety Scout Badge"
                    className="w-full h-full object-contain drop-shadow-xl"
                  />
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-black uppercase tracking-wider mb-3">
                  <Trophy className="h-3.5 w-3.5" />
                  Badge Unlocked
                </div>
                <h2 className="text-2xl sm:text-3xl font-black mb-2 text-slate-900 dark:text-white tracking-tight">
                  Safety Scout!
                </h2>
                <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm sm:text-base mb-7">
                  Awesome job! You sorted all {ITEMS.length} items safely and know which tools belong to grown-ups.
                </p>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={initGame}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm uppercase tracking-wider shadow-[0_4px_0_#047857] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Again
                  </button>
                  <Link
                    href="/kids/challenges"
                    className="flex-1 inline-flex items-center justify-center py-3.5 px-5 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800 hover:bg-[#ebe6dc] dark:hover:bg-slate-700 text-slate-800 dark:text-white font-black text-sm uppercase tracking-wider border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_4px_0_#d6cfc2] dark:shadow-[0_4px_0_#020617] active:translate-y-[3px] active:shadow-none transition-all"
                  >
                    Back to Games
                  </Link>
                </div>
              </div>
            )}
          </main>
        </div>

        {/* Wrong Choice Safety Tip Modal */}
        <AnimatePresence>
          {showIntervention && deck[0] && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                className="max-w-sm w-full bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-amber-400 dark:border-amber-500 rounded-[2rem] p-6 sm:p-8 text-center shadow-2xl"
              >
                <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4 text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-8 w-8" />
                </div>
                <div className="text-5xl mb-2 leading-none">{deck[0].icon}</div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white uppercase mb-2">
                  Hold On!
                </h3>
                <p className="text-slate-600 dark:text-slate-300 font-semibold text-sm sm:text-base mb-6 leading-relaxed">
                  {deck[0].tip}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowIntervention(false)
                    setIsAnswering(false)
                  }}
                  className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-sm uppercase tracking-wider shadow-[0_4px_0_#b45309] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
                >
                  Got It, Try Again
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}

function SwipeCard({
  item,
  onSwipe,
  dangerGlow,
  safeGlow,
  dangerBg,
  safeBg,
}: {
  item: SortItem
  onSwipe: (dir: "left" | "right") => void
  dangerGlow: any
  safeGlow: any
  dangerBg: any
  safeBg: any
}) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-25, 25])
  const opacity = useTransform(x, [-300, -250, 0, 250, 300], [0.8, 1, 1, 1, 0.8])
  const glowBg = useTransform(
    x,
    [-150, 0, 150],
    [
      "rgba(244, 63, 94, 0.15)",
      "rgba(255, 255, 255, 0)",
      "rgba(16, 185, 129, 0.15)",
    ]
  )

  useEffect(() => {
    const unsubscribeX = x.on("change", (latest) => {
      const d = Math.abs(latest)
      const glowVal = 0.5 + (d / 100) * 0.5
      const bgVal = (d / 100) * 0.5

      if (latest < 0) {
        dangerGlow.set(Math.min(glowVal, 1))
        dangerBg.set(Math.min(bgVal, 0.5))
        safeGlow.set(0.5)
        safeBg.set(0)
      } else if (latest > 0) {
        safeGlow.set(Math.min(glowVal, 1))
        safeBg.set(Math.min(bgVal, 0.5))
        dangerGlow.set(0.5)
        dangerBg.set(0)
      } else {
        dangerGlow.set(0.5)
        safeGlow.set(0.5)
        dangerBg.set(0)
        safeBg.set(0)
      }
    })
    return () => {
      unsubscribeX()
      dangerGlow.set(0.5)
      safeGlow.set(0.5)
      dangerBg.set(0)
      safeBg.set(0)
    }
  }, [x, dangerGlow, safeGlow, dangerBg, safeBg])

  const isMobile = typeof window !== "undefined" && window.innerWidth < 768

  const cardVariants = {
    initial: { scale: 0.8, opacity: 0, y: 20 },
    animate: { scale: 1, opacity: 1, y: 0 },
    exit: (customExitX: number) =>
      isMobile
        ? {
            x: customExitX || 0,
            opacity: 0,
            transition: { duration: 0.2 },
          }
        : {
            x: customExitX || 0,
            y: 0,
            scale: 0,
            opacity: 0,
            rotate: customExitX > 0 ? 45 : -45,
            transition: {
              type: "spring" as const,
              stiffness: 300,
              damping: 30,
              duration: 0.4,
            },
          },
  }

  return (
    <motion.div
      style={{ x, rotate, opacity, position: "absolute" }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, info) => {
        if (info.offset.x < -100) {
          onSwipe("left")
        } else if (info.offset.x > 100) {
          onSwipe("right")
        }
      }}
      className="w-full h-full bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-700 rounded-[2rem] sm:rounded-[2.5rem] shadow-[0_10px_0_#d6cfc2] dark:shadow-[0_10px_0_#020617] flex flex-col items-center justify-center p-6 cursor-grab active:cursor-grabbing overflow-hidden group relative transition-colors duration-300"
      whileTap={{ scale: 0.98 }}
      variants={cardVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Dynamic Glow Background */}
      <motion.div style={{ background: glowBg }} className="absolute inset-0 pointer-events-none" />

      <div className="relative z-10 w-full text-center">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-8xl sm:text-[9.5rem] mb-4 sm:mb-6 filter drop-shadow-2xl select-none leading-none flex justify-center items-center"
        >
          {item.icon}
        </motion.div>
        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
          {item.name}
        </div>
      </div>
    </motion.div>
  )
}

HotOrNot.layout = (page: React.ReactNode) => (
  <DashboardLayout>{page}</DashboardLayout>
)
