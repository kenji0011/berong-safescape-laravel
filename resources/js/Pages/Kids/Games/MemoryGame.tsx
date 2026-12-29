import React, { useState, useEffect } from "react"
import { Head, Link } from "@inertiajs/react"
import { ChevronLeft, RotateCcw, Trophy, Play } from "lucide-react"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"
import { cn } from "@/lib/utils"
import { playSound as playSoundUtil } from "@/lib/audio"

const EMOJIS = [
  { symbol: "🚒", label: "Fire Truck" },
  { symbol: "🔥", label: "Fire" },
  { symbol: "🧯", label: "Extinguisher" },
  { symbol: "🧑‍🚒", label: "Firefighter" },
  { symbol: "🚰", label: "Water" },
  { symbol: "🚨", label: "Alarm" },
]

type Card = {
  id: number
  emoji: string
  label: string
  isFlipped: boolean
  isMatched: boolean
}

const generateCards = (): Card[] => {
  return [...EMOJIS, ...EMOJIS]
    .sort(() => Math.random() - 0.5)
    .map((item, index) => ({
      id: index,
      emoji: item.symbol,
      label: item.label,
      isFlipped: false,
      isMatched: false,
    }))
}

const MemoryGamePage = () => {
  const [cards, setCards] = useState<Card[]>([])
  const [flippedIndices, setFlippedIndices] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [matches, setMatches] = useState(0)
  const [isLocked, setIsLocked] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)

  const initGame = () => {
    setCards(generateCards())
    setFlippedIndices([])
    setMoves(0)
    setMatches(0)
    setIsLocked(false)
  }

  useEffect(() => {
    initGame()
  }, [])

  const soundMap: Record<string, string> = {
    click: "/sounds/click.mp3",
    match: "/sounds/match.mp3",
    wrong: "/sounds/wrong.mp3",
    win: "/sounds/win.mp3",
  }

  const playSound = (type: "click" | "match" | "wrong" | "win") => {
    playSoundUtil(soundMap[type], "games")
  }

  const handleCardClick = (index: number) => {
    if (isLocked || cards[index].isFlipped || cards[index].isMatched) return

    playSound("click")
    const newCards = cards.map((card, i) =>
      i === index ? { ...card, isFlipped: true } : card
    )
    setCards(newCards)

    const newFlippedIndices = [...flippedIndices, index]
    setFlippedIndices(newFlippedIndices)

    if (newFlippedIndices.length === 2) {
      setIsLocked(true)
      setMoves((prev) => prev + 1)

      const [first, second] = newFlippedIndices

      if (newCards[first].emoji === newCards[second].emoji) {
        setTimeout(() => {
          setCards((prev) =>
            prev.map((card, i) =>
              i === first || i === second ? { ...card, isMatched: true } : card
            )
          )
          setMatches((prev) => {
            const next = prev + 1
            if (next === 6) {
              playSound("win")
              axios
                .post("/api/badges/award", {
                  badge_id: "memory_master",
                  badge_name: "Memory Master",
                  badge_icon: "/badges/memory_hall.webp?v=2",
                })
                .catch((err) =>
                  console.error(
                    "Failed to award badge:",
                    err.response?.data || err.message
                  )
                )
            } else {
              playSound("match")
            }
            return next
          })
          setFlippedIndices([])
          setIsLocked(false)
        }, 420)
      } else {
        setTimeout(() => {
          playSound("wrong")
          setCards((prev) =>
            prev.map((card, i) =>
              i === first || i === second ? { ...card, isFlipped: false } : card
            )
          )
          setFlippedIndices([])
          setIsLocked(false)
        }, 850)
      }
    }
  }

  return (
    <>
      <Head title="Memory Match | SafeScape" />
      <div className="-mt-[104px] sm:-mt-[120px] pt-[96px] sm:pt-[120px] min-h-[calc(100vh+104px)] sm:min-h-[calc(100vh+120px)] relative flex flex-col font-sans bg-[#f7f5f0] dark:bg-slate-950 bg-[radial-gradient(#e0d9cc_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:18px_18px] text-slate-900 dark:text-slate-100 transition-colors duration-300 select-none">
        <div className="relative z-10 w-full flex-1 flex flex-col max-w-3xl mx-auto px-3.5 sm:px-6 pt-3 pb-10 sm:py-6">
          {/* In-Flow Top Bar */}
          <div className="flex items-center justify-between gap-2 mb-4 sm:mb-6">
            <Link
              href="/kids/challenges"
              className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm bg-[#fffdf9] dark:bg-slate-900 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#f0ece3] dark:hover:bg-slate-800 active:translate-y-[2px] active:shadow-none transition-all shrink-0"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2.75]" />
              <span>Activities</span>
            </Link>

            {hasStarted && matches < 6 && (
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="bg-[#fffdf9] dark:bg-slate-900 px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 flex items-center gap-3 shadow-sm">
                  <div className="text-center leading-tight">
                    <span className="block text-[9px] font-black uppercase tracking-wider text-slate-400">
                      Moves
                    </span>
                    <span className="text-sm sm:text-base font-black text-teal-600 dark:text-teal-400 tabular-nums">
                      {moves}
                    </span>
                  </div>
                  <div className="h-6 w-[2px] bg-[#ebe6dc] dark:bg-slate-800" />
                  <div className="text-center leading-tight">
                    <span className="block text-[9px] font-black uppercase tracking-wider text-slate-400">
                      Pairs
                    </span>
                    <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
                      {matches}/6
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={initGame}
                  aria-label="Restart game"
                  className="h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-[#fffdf9] dark:bg-slate-900 border-2 border-[#e6e1d6] dark:border-slate-800 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#f0ece3] dark:hover:bg-slate-800 active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4 sm:h-5 sm:w-5" />
                </button>
              </div>
            )}
          </div>

          {/* Main Stage */}
          <div className="flex-1 flex items-start justify-center pt-1 sm:pt-3">
            {matches === 6 ? (
              <div className="w-full max-w-md bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-800 rounded-[2rem] p-7 sm:p-10 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617] text-center animate-in fade-in zoom-in-95 duration-300">
                <div className="w-28 h-28 sm:w-36 sm:h-36 mb-4 mx-auto">
                  <img
                    src="/badges/memory_hall.webp?v=2"
                    alt="Memory Master Badge"
                    className="w-full h-full object-contain drop-shadow-xl"
                  />
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 text-xs font-black uppercase tracking-wider mb-3">
                  <Trophy className="h-3.5 w-3.5" />
                  Badge Unlocked
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
                  Memory Master!
                </h1>
                <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm sm:text-base mb-6">
                  You matched all 6 fire safety pairs in{" "}
                  <span className="font-black text-teal-600 dark:text-teal-400">
                    {moves} moves
                  </span>
                  !
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      initGame()
                      setHasStarted(true)
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-teal-500 hover:bg-teal-600 text-white font-black text-sm uppercase tracking-wider shadow-[0_4px_0_#0f766e] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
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
            ) : !hasStarted ? (
              <div className="w-full max-w-md bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-800 rounded-[2rem] p-7 sm:p-10 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617] text-center animate-in fade-in zoom-in-95 duration-300">
                <div className="w-24 h-24 sm:w-28 sm:h-28 bg-teal-100/80 dark:bg-teal-500/15 rounded-3xl flex items-center justify-center mx-auto mb-5 border-2 border-teal-200 dark:border-teal-800/60">
                  <img
                    src="/badges/memory_hall.webp?v=2"
                    alt="Memory Master"
                    className="w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-md"
                  />
                </div>
                <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight uppercase mb-2">
                  Memory <span className="text-teal-600 dark:text-teal-400">Match</span>
                </h1>
                <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm sm:text-base mb-7 leading-relaxed">
                  Flip two cards at a time and match all 6 fire safety pairs to unlock the Memory Master badge!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playSound("click")
                    setHasStarted(true)
                  }}
                  className="w-full py-4 rounded-2xl bg-teal-500 hover:bg-teal-600 text-white font-black text-base uppercase tracking-widest shadow-[0_5px_0_#0f766e] active:translate-y-[3px] active:shadow-none transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Start Game
                </button>
              </div>
            ) : (
              <div className="w-full bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-800 rounded-[1.75rem] sm:rounded-[2.25rem] p-4 sm:p-6 md:p-7 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617]">
                {/* Progress Strip */}
                <div className="w-full h-2.5 bg-[#efeae0] dark:bg-slate-800 rounded-full overflow-hidden mb-4 sm:mb-6">
                  <div
                    className="h-full bg-teal-500 rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${(matches / 6) * 100}%` }}
                  />
                </div>

                {/* Responsive Card Grid: 3x4 on mobile, 4x3 on sm+ */}
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-4 max-w-[380px] sm:max-w-[560px] mx-auto">
                  {cards.map((card, index) => {
                    const isRevealed = card.isFlipped || card.isMatched
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => handleCardClick(index)}
                        disabled={isRevealed || isLocked}
                        aria-label={isRevealed ? card.label : `Flip card ${index + 1}`}
                        className={cn(
                          "aspect-square rounded-2xl sm:rounded-3xl flex flex-col items-center justify-center transition-all duration-200 cursor-pointer relative touch-manipulation",
                          card.isMatched
                            ? "bg-emerald-50 dark:bg-emerald-950/50 border-[3px] border-emerald-400 dark:border-emerald-600 shadow-[0_4px_0_#10b981] cursor-default"
                            : card.isFlipped
                            ? "bg-white dark:bg-slate-800 border-[3px] border-teal-400 dark:border-teal-500 shadow-[0_4px_0_#14b8a6]"
                            : "bg-teal-500 hover:bg-teal-400 dark:bg-teal-600 dark:hover:bg-teal-500 border-[3px] border-teal-600 dark:border-teal-700 shadow-[0_5px_0_#0f766e] dark:shadow-[0_5px_0_#115e59] active:translate-y-[3px] active:shadow-none"
                        )}
                      >
                        {isRevealed ? (
                          <div className="flex flex-col items-center justify-center gap-1 animate-in zoom-in-75 duration-200">
                            <span className="text-4xl sm:text-5xl leading-none drop-shadow-sm">
                              {card.emoji}
                            </span>
                            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              {card.label}
                            </span>
                          </div>
                        ) : (
                          <span className="text-white/95 font-black text-3xl sm:text-4xl leading-none">
                            ?
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

MemoryGamePage.layout = (page: React.ReactNode) => (
  <DashboardLayout>{page}</DashboardLayout>
)

export default MemoryGamePage
