import React, { useState, useEffect } from "react"
import { Head, Link } from "@inertiajs/react"
import {
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Lightbulb,
  Flame,
  Zap,
  Trophy,
  Star,
  Play,
  RotateCcw,
} from "lucide-react"
import { playSound as playAudio } from "@/lib/audio"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"
import { cn } from "@/lib/utils"
import confetti from "canvas-confetti"

type Question = {
  text: string
  options: string[]
  correctAnswer: string
  explanation: string
  difficulty: "Easy" | "Medium" | "Hard"
}

const quizData = {
  easy: [
    {
      text: "What should you do if your clothes catch on fire?",
      options: ["Run fast", "Stop, Drop, and Roll", "Jump up and down"],
      correctAnswer: "Stop, Drop, and Roll",
      explanation: "Stop, Drop, and Roll helps put out the flames on your clothes!",
    },
    {
      text: "What is the very first thing you do if you hear a fire alarm?",
      options: ["Hide in the closet", "Get out safely and quickly", "Look for the fire"],
      correctAnswer: "Get out safely and quickly",
      explanation: "Always prioritize getting out safely and quickly over material items!",
    },
    {
      text: "When escaping a fire, if there is smoke, you should...",
      options: ["Crawl low under the smoke", "Run fast and breathe deep", "Walk normally"],
      correctAnswer: "Crawl low under the smoke",
      explanation: "Smoke rises naturally, so crawling low keeps you in the cleanest air.",
    },
    {
      text: "Who should you call if there is a fire?",
      options: ["Your friends", "Ghostbusters", "911 / Emergency Number"],
      correctAnswer: "911 / Emergency Number",
      explanation:
        "911 or your local emergency number will send the fire department to help you right away.",
    },
    {
      text: "Should you ever hide from firefighters?",
      options: ["Yes, they look scary", "No, they are there to help you!", "Sometimes"],
      correctAnswer: "No, they are there to help you!",
      explanation:
        "Firefighters wear masks and heavy gear that might look scary, but they are your friends there to save you.",
    },
  ],
  medium: [
    {
      text: "What is the best way to check if a closed door is safe to open during a fire?",
      options: [
        "Touch the doorknob with your palm",
        "Use the back of your hand to feel the door",
        "Kick the door open",
      ],
      correctAnswer: "Use the back of your hand to feel the door",
      explanation:
        "The back of your hand is very sensitive to heat and won't get burned as easily as your palm.",
    },
    {
      text: "How often should you test the smoke alarms in your home?",
      options: ["Once a year", "Once a month", "Only when they beep"],
      correctAnswer: "Once a month",
      explanation:
        "Testing smoke alarms once a month ensures they are always ready to protect you.",
    },
    {
      text: "What is an EDITH plan?",
      options: [
        "Emergency Door In The House",
        "Exit Drills In The Home",
        "Every Dog Is Trained to Help",
      ],
      correctAnswer: "Exit Drills In The Home",
      explanation:
        "EDITH stands for Exit Drills In The Home, which means practicing your escape plan!",
    },
    {
      text: "Where is the safest place to meet your family after escaping a fire?",
      options: ["In the living room", "A pre-arranged meeting spot outside", "In the car"],
      correctAnswer: "A pre-arranged meeting spot outside",
      explanation:
        "Having a specific meeting spot outside like a mailbox or tree ensures everyone is accounted for safely.",
    },
    {
      text: "If a small pan catches fire while cooking, what is the safest thing to do?",
      options: ["Throw water on it", "Blow on it", "Cover it with a lid to smother the fire"],
      correctAnswer: "Cover it with a lid to smother the fire",
      explanation:
        "Covering the pan removes the oxygen the fire needs to burn. Never use water on a grease fire!",
    },
  ],
  hard: [
    {
      text: "If you find matches or a lighter lying around, what is the safest thing to do?",
      options: [
        "Hide them so no one else finds them",
        "Leave them alone and tell an adult right away",
        "Try to light one outside",
      ],
      correctAnswer: "Leave them alone and tell an adult right away",
      explanation:
        "Matches and lighters are tools for adults, not toys. Always let an adult handle them safely.",
    },
    {
      text: "What should you do if your favorite pet or toy is left inside a burning building?",
      options: [
        "Run back inside quickly to get them",
        "Cry and wait by the door",
        "Never go back inside; tell a firefighter right away",
      ],
      correctAnswer: "Never go back inside; tell a firefighter right away",
      explanation:
        "Firefighters are trained and have special gear to rescue pets. You should never go back inside a burning building for any reason!",
    },
    {
      text: "When you call 911 or your local emergency number, what is the most important information to give them?",
      options: [
        "Your favorite color",
        "Your name, address, and what the emergency is",
        "The time of day",
      ],
      correctAnswer: "Your name, address, and what the emergency is",
      explanation:
        "The operator needs to know exactly where you are and what is happening so they can send the right help immediately.",
    },
    {
      text: "Why is it important to close doors behind you when escaping a fire?",
      options: [
        "So robbers can't get in",
        "To slow down the fire and smoke from spreading",
        "To keep your pets inside",
      ],
      correctAnswer: "To slow down the fire and smoke from spreading",
      explanation:
        "Closing doors cuts off oxygen to the fire and creates a barrier against smoke, giving you more time to escape.",
    },
    {
      text: "If there is a fire and you are trapped in your room, what should you do?",
      options: [
        "Hide under the bed or in the closet",
        "Open the window and wave a bright cloth while yelling for help",
        "Try to run through the fire",
      ],
      correctAnswer: "Open the window and wave a bright cloth while yelling for help",
      explanation:
        "Never hide! Go to a window, yell loudly, and wave a bright cloth so firefighters can easily find and rescue you.",
    },
  ],
}

const shuffleArray = <T,>(array: T[]): T[] => {
  const newArray = [...array]
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[newArray[i], newArray[j]] = [newArray[j], newArray[i]]
  }
  return newArray
}

const QuizPage = () => {
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [selectedOptionText, setSelectedOptionText] = useState<string | null>(null)
  const [isFinished, setIsFinished] = useState(false)
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false)
  const [showLevelTransition, setShowLevelTransition] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)

  const soundMap: Record<string, string> = {
    click: "/sounds/click.mp3",
    match: "/sounds/match.mp3",
    wrong: "/sounds/wrong.mp3",
    win: "/sounds/win.mp3",
    failed: "/sounds/failed.mp3",
  }

  const playSound = (type: "click" | "match" | "wrong" | "win" | "failed") => {
    playAudio(soundMap[type], "games")
  }

  const startQuiz = (playStartSound = true) => {
    const easy = shuffleArray(quizData.easy).map((q) => ({
      ...q,
      difficulty: "Easy" as const,
      options: shuffleArray(q.options),
    }))
    const medium = shuffleArray(quizData.medium).map((q) => ({
      ...q,
      difficulty: "Medium" as const,
      options: shuffleArray(q.options),
    }))
    const hard = shuffleArray(quizData.hard).map((q) => ({
      ...q,
      difficulty: "Hard" as const,
      options: shuffleArray(q.options),
    }))

    setActiveQuestions([...easy, ...medium, ...hard])
    setCurrentQuestionIndex(0)
    setScore(0)
    setSelectedOptionText(null)
    setIsAnswerRevealed(false)
    setIsFinished(false)
    setShowLevelTransition(false)

    if (playStartSound) {
      playSound("click")
    }
  }

  useEffect(() => {
    startQuiz(false)
  }, [])

  const triggerFireworks = () => {
    const duration = 3 * 1000
    const animationEnd = Date.now() + duration
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 }
    const randomInRange = (min: number, max: number) =>
      Math.random() * (max - min) + min

    const interval: any = setInterval(() => {
      const timeLeft = animationEnd - Date.now()
      if (timeLeft <= 0) {
        return clearInterval(interval)
      }
      const particleCount = 50 * (timeLeft / duration)
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
      })
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
      })
    }, 250)
  }

  const handleSubmit = () => {
    if (selectedOptionText === null) return

    if (!isAnswerRevealed) {
      if (selectedOptionText === activeQuestions[currentQuestionIndex].correctAnswer) {
        setScore((prev) => prev + 1)
        playSound("match")
      } else {
        playSound("wrong")
      }
      setIsAnswerRevealed(true)
      return
    }

    if (currentQuestionIndex < activeQuestions.length - 1) {
      const nextIndex = currentQuestionIndex + 1
      setCurrentQuestionIndex(nextIndex)
      setSelectedOptionText(null)
      setIsAnswerRevealed(false)

      if (nextIndex === 5 || nextIndex === 10) {
        setShowLevelTransition(true)
      }
    } else {
      setIsFinished(true)

      if (score === activeQuestions.length) {
        playSound("win")
        triggerFireworks()
        axios
          .post("/api/badges/award", {
            badge_id: "quiz_hero",
            badge_name: "Quiz Hero",
            badge_icon: "/badges/quiz_hall.webp?v=2",
          })
          .catch((err) =>
            console.error(
              "Failed to award badge:",
              err.response?.data || err.message
            )
          )
      } else {
        playSound("failed")
      }
    }
  }

  if (activeQuestions.length === 0) {
    return <div className="min-h-screen bg-[#f7f5f0] dark:bg-slate-950" />
  }

  const currentQuestion = activeQuestions[currentQuestionIndex]
  const progressPercentage =
    ((currentQuestionIndex + (isAnswerRevealed ? 1 : 0)) /
      activeQuestions.length) *
    100
  const isPerfect = score === activeQuestions.length

  return (
    <>
      <Head title="Fire Safety Quiz | SafeScape" />
      <div className="-mt-[104px] sm:-mt-[120px] pt-[96px] sm:pt-[120px] min-h-screen relative flex flex-col font-sans bg-[#f7f5f0] dark:bg-slate-950 bg-[radial-gradient(#e0d9cc_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:18px_18px] text-slate-900 dark:text-slate-100 transition-colors duration-300">
        <div className="relative z-10 w-full flex-1 flex flex-col max-w-3xl mx-auto px-3.5 sm:px-6 pt-3 pb-12 sm:py-6">
          {/* In-Flow Top Bar */}
          <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
            <Link
              href="/kids/challenges"
              className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm bg-[#fffdf9] dark:bg-slate-900 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#f0ece3] dark:hover:bg-slate-800 active:translate-y-[2px] active:shadow-none transition-all shrink-0"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2.75]" />
              <span>Activities</span>
            </Link>

            {hasStarted && !isFinished && (
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "px-3 py-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider rounded-2xl border-2",
                    currentQuestion.difficulty === "Easy" &&
                      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-300",
                    currentQuestion.difficulty === "Medium" &&
                      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:border-amber-800 dark:text-amber-300",
                    currentQuestion.difficulty === "Hard" &&
                      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:border-rose-800 dark:text-rose-300"
                  )}
                >
                  {currentQuestion.difficulty}
                </span>
                <div className="bg-[#fffdf9] dark:bg-slate-900 px-3.5 py-1.5 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-800 font-black text-xs sm:text-sm text-orange-600 dark:text-orange-400 tabular-nums">
                  Score: {score}
                </div>
              </div>
            )}
          </div>

          {/* Stage */}
          <div className="flex-1 flex items-start justify-center pt-1 sm:pt-3">
            {!hasStarted ? (
              <div className="max-w-md w-full bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-800 p-7 sm:p-10 rounded-[2rem] shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617] text-center animate-in zoom-in-95 duration-300">
                <div className="w-24 h-24 bg-amber-100/80 dark:bg-amber-500/15 border-2 border-amber-200 dark:border-amber-800/60 rounded-3xl flex items-center justify-center mx-auto mb-5">
                  <img
                    src="/badges/quiz_hall.webp?v=2"
                    alt="Quiz Hero"
                    className="w-16 h-16 object-contain drop-shadow-md"
                  />
                </div>
                <h1 className="text-3xl sm:text-4xl font-black mb-2 text-slate-900 dark:text-white tracking-tight uppercase">
                  Fire Safety <span className="text-orange-500">Quiz</span>
                </h1>
                <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm sm:text-base mb-6 leading-relaxed">
                  Answer all 15 questions across Easy, Medium, and Hard levels to unlock the Quiz Hero badge!
                </p>

                <div className="grid grid-cols-3 gap-2 mb-7 text-center">
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
                    <span className="block text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase">
                      Easy
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      5 Qs
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
                    <span className="block text-xs font-black text-amber-600 dark:text-amber-400 uppercase">
                      Medium
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      5 Qs
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50">
                    <span className="block text-xs font-black text-rose-600 dark:text-rose-400 uppercase">
                      Hard
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      5 Qs
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playSound("click")
                    setHasStarted(true)
                  }}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-black py-4 rounded-2xl shadow-[0_5px_0_#c2410c] active:translate-y-[3px] active:shadow-none transition-all text-base uppercase tracking-widest flex justify-center items-center gap-2.5 cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Start Quiz
                </button>
              </div>
            ) : isFinished ? (
              <div className="bg-[#fffdf9] dark:bg-slate-900 rounded-[2rem] p-7 sm:p-10 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617] border-[3px] border-[#e6e1d6] dark:border-slate-800 text-center max-w-md w-full animate-in zoom-in-95 duration-300">
                {isPerfect ? (
                  <>
                    <div className="h-28 w-28 mx-auto mb-4">
                      <img
                        src="/badges/quiz_hall.webp?v=2"
                        alt="Quiz Hero Badge"
                        className="w-full h-full object-contain drop-shadow-xl"
                      />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 text-xs font-black uppercase tracking-wider mb-2">
                      <Trophy className="h-3.5 w-3.5" />
                      Badge Unlocked
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-1.5 tracking-tight">
                      Perfect Score!
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400 font-semibold mb-6 text-sm sm:text-base">
                      You earned the{" "}
                      <span className="font-black text-amber-600 dark:text-amber-400">
                        Quiz Hero
                      </span>{" "}
                      badge!
                    </p>
                  </>
                ) : (
                  <>
                    <div className="h-20 w-20 bg-amber-100 dark:bg-amber-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-amber-500 border-2 border-amber-200 dark:border-amber-800/50">
                      <Star className="h-10 w-10 fill-current" />
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-1.5 tracking-tight">
                      Great Effort!
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400 font-semibold mb-6 text-sm sm:text-base">
                      Score{" "}
                      <span className="font-black text-orange-600 dark:text-orange-400">
                        15/15
                      </span>{" "}
                      to unlock the Quiz Hero badge.
                    </p>
                  </>
                )}

                <div className="bg-[#f7f5f0] dark:bg-slate-800/70 rounded-2xl p-5 mb-7 border-2 border-[#e6e1d6] dark:border-slate-700">
                  <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block mb-1">
                    Final Score
                  </span>
                  <div className="flex items-baseline justify-center gap-1.5">
                    <span
                      className={cn(
                        "text-5xl font-black tabular-nums",
                        isPerfect ? "text-emerald-500" : "text-orange-500"
                      )}
                    >
                      {score}
                    </span>
                    <span className="text-2xl font-black text-slate-400 dark:text-slate-500">
                      / {activeQuestions.length}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  {!isPerfect && (
                    <button
                      type="button"
                      onClick={() => startQuiz(true)}
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white font-black py-3.5 rounded-2xl shadow-[0_5px_0_#c2410c] active:translate-y-[3px] active:shadow-none transition-all uppercase tracking-widest flex items-center justify-center gap-2 text-sm cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Try Again
                    </button>
                  )}

                  <Link
                    href="/kids/challenges"
                    className={cn(
                      "w-full font-black py-3.5 rounded-2xl transition-all uppercase tracking-widest flex items-center justify-center gap-2 text-sm",
                      isPerfect
                        ? "bg-orange-500 hover:bg-orange-600 text-white shadow-[0_5px_0_#c2410c] active:translate-y-[3px] active:shadow-none"
                        : "bg-[#f7f5f0] dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#ebe6dc] dark:hover:bg-slate-700 border-2 border-[#e6e1d6] dark:border-slate-700"
                    )}
                  >
                    Back to Activities
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-col w-full bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-800 rounded-[1.75rem] sm:rounded-[2.25rem] p-5 sm:p-8 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#020617] relative">
                {showLevelTransition ? (
                  <div className="flex flex-col items-center justify-center text-center animate-in zoom-in-95 duration-300 py-8">
                    <div
                      className={cn(
                        "h-20 w-20 rounded-2xl flex items-center justify-center text-white mb-5 shadow-md mx-auto",
                        currentQuestionIndex === 5 ? "bg-amber-500" : "bg-rose-500"
                      )}
                    >
                      {currentQuestionIndex === 5 ? (
                        <Flame className="h-10 w-10" strokeWidth={2.5} />
                      ) : (
                        <Zap className="h-10 w-10" strokeWidth={2.5} />
                      )}
                    </div>

                    <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white mb-2 tracking-tight uppercase">
                      Level Up!
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400 font-semibold mb-7 text-sm sm:text-base max-w-md mx-auto leading-relaxed">
                      You are entering the{" "}
                      <span
                        className={cn(
                          "font-black",
                          currentQuestionIndex === 5
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-rose-600 dark:text-rose-400"
                        )}
                      >
                        {currentQuestionIndex === 5 ? "Medium" : "Hard"}
                      </span>{" "}
                      difficulty stage. Keep up the great work!
                    </p>

                    <button
                      type="button"
                      onClick={() => setShowLevelTransition(false)}
                      className={cn(
                        "w-full sm:w-auto px-8 py-3.5 text-white font-black rounded-2xl transition-all uppercase tracking-widest flex items-center justify-center gap-2 active:translate-y-[3px] active:shadow-none cursor-pointer text-sm",
                        currentQuestionIndex === 5
                          ? "bg-amber-500 hover:bg-amber-600 shadow-[0_5px_0_#b45309]"
                          : "bg-rose-500 hover:bg-rose-600 shadow-[0_5px_0_#be123c]"
                      )}
                    >
                      Continue to {currentQuestionIndex === 5 ? "Medium" : "Hard"}
                      <ChevronRight className="h-5 w-5 stroke-[2.75]" />
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Progress Header */}
                    <div className="flex items-center justify-between font-black text-slate-500 dark:text-slate-400 mb-2.5 text-xs sm:text-sm uppercase tracking-wider">
                      <span>
                        Question{" "}
                        <span className="text-orange-600 dark:text-orange-400">
                          {currentQuestionIndex + 1}
                        </span>{" "}
                        of {activeQuestions.length}
                      </span>
                      <span className="tabular-nums">
                        {Math.round(progressPercentage)}%
                      </span>
                    </div>

                    <div className="w-full h-2.5 bg-[#efeae0] dark:bg-slate-800 rounded-full mb-5 sm:mb-6 overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${progressPercentage}%` }}
                      />
                    </div>

                    {/* Question */}
                    <h2 className="text-xl sm:text-2xl md:text-[26px] font-black text-slate-900 dark:text-white mb-5 tracking-tight leading-snug">
                      {currentQuestion.text}
                    </h2>

                    {/* Options */}
                    <div className="space-y-2.5 sm:space-y-3 mb-5">
                      {currentQuestion.options.map((optionText, index) => {
                        const isSelected = selectedOptionText === optionText
                        const isCorrectOption =
                          optionText === currentQuestion.correctAnswer
                        const showCorrect = isAnswerRevealed && isCorrectOption
                        const showIncorrect =
                          isAnswerRevealed && isSelected && !isCorrectOption

                        return (
                          <button
                            key={index}
                            type="button"
                            disabled={isAnswerRevealed}
                            onClick={() => {
                              if (!isAnswerRevealed) {
                                setSelectedOptionText(optionText)
                                playSound("click")
                              }
                            }}
                            className={cn(
                              "w-full rounded-2xl p-3.5 sm:p-4 text-left font-bold text-sm sm:text-base transition-all border-2 flex items-center justify-between gap-3",
                              !isAnswerRevealed && isSelected
                                ? "border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-950 dark:text-orange-100 shadow-[0_4px_0_#f97316] cursor-pointer"
                                : !isAnswerRevealed &&
                                    "border-[#e6e1d6] dark:border-slate-700 bg-[#f7f5f0] dark:bg-slate-800/70 text-slate-800 dark:text-slate-200 hover:border-orange-400 dark:hover:border-orange-600 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] active:translate-y-[2px] active:shadow-none cursor-pointer",
                              showCorrect &&
                                "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 shadow-[0_3px_0_#10b981]",
                              showIncorrect &&
                                "border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100 shadow-[0_3px_0_#f43f5e]",
                              isAnswerRevealed &&
                                !showCorrect &&
                                !showIncorrect &&
                                "border-[#ebe6dc] dark:border-slate-800 bg-[#f7f5f0]/60 dark:bg-slate-800/30 text-slate-400 dark:text-slate-500 opacity-65 cursor-default"
                            )}
                          >
                            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                              <span
                                className={cn(
                                  "h-8 w-8 shrink-0 rounded-xl flex items-center justify-center text-xs sm:text-sm font-black transition-colors",
                                  !isAnswerRevealed && isSelected
                                    ? "bg-orange-500 text-white"
                                    : !isAnswerRevealed
                                    ? "bg-[#e6e1d6] dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                                    : showCorrect
                                    ? "bg-emerald-500 text-white"
                                    : showIncorrect
                                    ? "bg-rose-500 text-white"
                                    : "bg-slate-200 dark:bg-slate-800 text-slate-400"
                                )}
                              >
                                {String.fromCharCode(65 + index)}
                              </span>
                              <span className="leading-snug">{optionText}</span>
                            </div>

                            {showCorrect && (
                              <span className="h-7 w-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                                <Check className="h-4 w-4 stroke-[3.5]" />
                              </span>
                            )}
                            {showIncorrect && (
                              <span className="h-7 w-7 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0">
                                <X className="h-4 w-4 stroke-[3.5]" />
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>

                    {/* Explanation Banner */}
                    {isAnswerRevealed && (
                      <div className="mb-5 p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border-2 border-sky-200 dark:border-sky-800/60 flex items-start gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="h-8 w-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                          <Lightbulb className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h4
                            className={cn(
                              "font-black text-sm sm:text-base mb-0.5",
                              selectedOptionText === currentQuestion.correctAnswer
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            )}
                          >
                            {selectedOptionText === currentQuestion.correctAnswer
                              ? "Correct!"
                              : "Good try!"}
                          </h4>
                          <p className="text-slate-700 dark:text-slate-300 font-semibold text-xs sm:text-sm leading-relaxed">
                            {currentQuestion.explanation}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Action Footer */}
                    <div className="flex justify-end pt-4 border-t-2 border-[#ebe6dc] dark:border-slate-800 mt-auto">
                      <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={selectedOptionText === null}
                        className={cn(
                          "w-full sm:w-auto px-8 py-3.5 rounded-2xl font-black text-sm sm:text-base uppercase tracking-wider transition-all flex items-center justify-center gap-2",
                          selectedOptionText !== null
                            ? "bg-orange-500 hover:bg-orange-600 text-white shadow-[0_5px_0_#c2410c] active:translate-y-[3px] active:shadow-none cursor-pointer"
                            : "bg-[#ebe6dc] dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                        )}
                      >
                        <span>
                          {!isAnswerRevealed
                            ? "Check Answer"
                            : currentQuestionIndex < activeQuestions.length - 1
                            ? "Next Question"
                            : "See Results"}
                        </span>
                        {isAnswerRevealed && (
                          <ChevronRight className="h-5 w-5 stroke-[2.75]" />
                        )}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

QuizPage.layout = (page: React.ReactNode) => (
  <DashboardLayout>{page}</DashboardLayout>
)

export default QuizPage
