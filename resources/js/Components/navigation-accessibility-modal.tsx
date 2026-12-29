"use client"

import React, { useState, useEffect } from "react"
import { motion } from "motion/react"
import { useSettings } from "@/lib/settings-context"
import { Slider } from "@/Components/ui/slider"
import { CupertinoToggle } from "@/Components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/Components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/Components/ui/select"
import {
  Sliders,
  Sun,
  Moon,
  Eye,
  BookOpen,
  ZoomIn,
  Focus,
  MessageCircle,
  Volume2,
  Gamepad2,
  Music,
  BellRing,
  Type,
  Zap,
} from "lucide-react"

interface AccessibilityCenterModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AccessibilityCenterModal({
  open,
  onOpenChange,
}: AccessibilityCenterModalProps) {
  const {
    reduceMotion,
    toggleReduceMotion,
    textSize,
    setTextSize,
    isDarkMode,
    toggleDarkMode,
    dyslexiaFont,
    toggleDyslexiaFont,
    focusMode,
    toggleFocusMode,
    colorBlindness,
    setColorBlindness,
    magnifyingMouse,
    toggleMagnifyingMouse,
    chatbotEnabled,
    toggleChatbotEnabled,
    generalVolume,
    setGeneralVolume,
    gamesVolume,
    setGamesVolume,
    musicVolume,
    setMusicVolume,
    notificationVolume,
    setNotificationVolume,
  } = useSettings()

  const [localGeneral, setLocalGeneral] = useState(generalVolume)
  const [localGames, setLocalGames] = useState(gamesVolume)
  const [localMusic, setLocalMusic] = useState(musicVolume)
  const [localNotification, setLocalNotification] = useState(notificationVolume)

  useEffect(() => { setLocalGeneral(generalVolume) }, [generalVolume])
  useEffect(() => { setLocalGames(gamesVolume) }, [gamesVolume])
  useEffect(() => { setLocalMusic(musicVolume) }, [musicVolume])
  useEffect(() => { setLocalNotification(notificationVolume) }, [notificationVolume])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement)?.focus();
        }}
        tabIndex={-1}
        aria-describedby={undefined}
        className="max-w-[95vw] sm:max-w-lg bg-white dark:bg-[#0f172a] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-0 overflow-hidden shadow-2xl transition-colors duration-500 focus:outline-none"
      >
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-3.5 sm:p-4.5 text-left border-b-[6px] border-white/20 flex items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/10 rounded-xl flex items-center justify-center shadow-inner shrink-0">
            <Sliders className="h-5 w-5 sm:h-6 sm:w-6 text-white" strokeWidth={2.5} />
          </div>
          <div className="flex flex-col min-w-0 pr-6 sm:pr-8">
            <DialogTitle className="text-sm sm:text-xl font-black text-white uppercase tracking-tight drop-shadow-md text-left leading-tight">
              Accessibility Center
            </DialogTitle>
            <p className="text-emerald-100 text-[10px] sm:text-xs font-semibold leading-tight mt-0.5 text-left">
              Customize your learning and dashboard environments
            </p>
          </div>
        </div>

        <div className="p-3 sm:p-5 pt-3 sm:pt-4 max-h-[55vh] sm:max-h-[65vh] overflow-y-auto space-y-2.5 sm:space-y-4 scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {/* Visual Assists */}
          <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800/80 space-y-3 sm:space-y-4 transition-colors">
            <h3 className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
              Visual Assists
            </h3>

            {/* Dark Mode */}
            <div
              onClick={() => toggleDarkMode()}
              className="group flex items-center justify-between cursor-pointer py-1"
            >
              <div className="flex flex-col min-w-0 pr-2">
                <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  {isDarkMode ? (
                    <Sun className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-yellow-500 shrink-0" />
                  ) : (
                    <Moon className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
                  )}
                  Dark Mode
                </span>
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">
                  Switch between light and dark visual themes
                </span>
              </div>
              <CupertinoToggle checked={isDarkMode} />
            </div>

            {/* Color Blindness Segmented Filter */}
            <div className="pt-1">
              <div className="flex flex-col mb-1.5">
                <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  <Eye className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                  Color Deficiency Filter
                </span>
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">
                  Enhance contrast and adjust color spaces for vision correction
                </span>
              </div>
              <div className="mt-2">
                <Select
                  value={colorBlindness}
                  onValueChange={(val) => setColorBlindness(val as any)}
                >
                  <SelectTrigger className="w-full h-10 sm:h-11 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-bold text-slate-700 dark:text-slate-300 focus:ring-emerald-400 focus:border-emerald-400 transition-all hover:border-slate-300 dark:hover:border-slate-700">
                    <SelectValue placeholder="Select color filter" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-2 border-slate-200 dark:border-slate-800 dark:bg-slate-900 shadow-xl p-1 z-[1000]">
                    <SelectItem value="none" className="rounded-lg font-bold text-slate-700 dark:text-slate-300 focus:bg-emerald-50 dark:focus:bg-slate-800 focus:text-emerald-600 dark:focus:text-emerald-400 transition-colors cursor-pointer py-2 sm:py-2.5">
                      None (Default)
                    </SelectItem>
                    <SelectItem value="protanopia" className="rounded-lg font-bold text-slate-700 dark:text-slate-300 focus:bg-emerald-50 dark:focus:bg-slate-800 focus:text-emerald-600 dark:focus:text-emerald-400 transition-colors cursor-pointer py-2 sm:py-2.5">
                      Protanopia (Red-blind)
                    </SelectItem>
                    <SelectItem value="deuteranopia" className="rounded-lg font-bold text-slate-700 dark:text-slate-300 focus:bg-emerald-50 dark:focus:bg-slate-800 focus:text-emerald-600 dark:focus:text-emerald-400 transition-colors cursor-pointer py-2 sm:py-2.5">
                      Deuteranopia (Green-blind)
                    </SelectItem>
                    <SelectItem value="tritanopia" className="rounded-lg font-bold text-slate-700 dark:text-slate-300 focus:bg-emerald-50 dark:focus:bg-slate-800 focus:text-emerald-600 dark:focus:text-emerald-400 transition-colors cursor-pointer py-2 sm:py-2.5">
                      Tritanopia (Blue-blind)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Cognitive Assists */}
          <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800/85 space-y-3 sm:space-y-4 transition-colors">
            <h3 className="text-xs sm:text-sm font-bold text-teal-600 dark:text-teal-400 uppercase tracking-widest">
              Cognitive &amp; Reading Aids
            </h3>

            {/* Dyslexia Font */}
            <div
              onClick={() => toggleDyslexiaFont()}
              className="group flex items-center justify-between cursor-pointer py-1"
            >
              <div className="flex flex-col min-w-0 pr-2">
                <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  <BookOpen className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  Dyslexia Font
                </span>
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">
                  Use specialized lettering designed to facilitate reading
                </span>
              </div>
              <CupertinoToggle checked={dyslexiaFont} />
            </div>

            {/* Hover Reader */}
            <div
              onClick={() => toggleMagnifyingMouse()}
              className="group hidden md:flex items-center justify-between cursor-pointer py-1"
            >
              <div className="flex flex-col min-w-0 pr-2">
                <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  <ZoomIn className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  Hover Reader
                </span>
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">
                  Magnify text on hover for easier reading
                </span>
              </div>
              <CupertinoToggle checked={magnifyingMouse} />
            </div>

            {/* ADHD Focus Mode */}
            <div
              onClick={() => toggleFocusMode()}
              className="group flex items-center justify-between cursor-pointer py-1"
            >
              <div className="flex flex-col min-w-0 pr-2">
                <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  <Focus className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  Focus Mode
                </span>
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">
                  Dim peripheral areas to reduce visual distractions
                </span>
              </div>
              <CupertinoToggle checked={focusMode} />
            </div>

            {/* Berong AI Chatbot Toggle */}
            <div
              role="switch"
              aria-checked={chatbotEnabled}
              onClick={() => toggleChatbotEnabled()}
              className="group flex items-center justify-between cursor-pointer py-1"
            >
              <div className="flex flex-col min-w-0 pr-2">
                <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  <MessageCircle className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-orange-500 dark:text-orange-400 shrink-0" />
                  Berong Chatbot
                </span>
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">
                  Show the floating AI assistant across pages (turn off to disable completely)
                </span>
              </div>
              <CupertinoToggle checked={chatbotEnabled} />
            </div>
          </div>

          {/* Audio & Volume */}
          <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800/80 space-y-3 sm:space-y-4 transition-colors">
            <h3 className="text-xs sm:text-sm font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
              Audio &amp; Volume
            </h3>

            <div className="space-y-4 pt-1">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  <span className="flex items-center gap-1.5 sm:gap-2">
                    <Volume2 className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-500 dark:text-indigo-400 shrink-0" /> General
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">{localGeneral}%</span>
                </div>
                <Slider value={[localGeneral]} min={0} max={100} step={1} onValueChange={(vals) => setLocalGeneral(vals[0])} onValueCommit={(vals) => setGeneralVolume(vals[0])} className="w-full" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  <span className="flex items-center gap-1.5 sm:gap-2">
                    <Gamepad2 className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-500 dark:text-indigo-400 shrink-0" /> Games
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">{localGames}%</span>
                </div>
                <Slider value={[localGames]} min={0} max={100} step={1} onValueChange={(vals) => setLocalGames(vals[0])} onValueCommit={(vals) => setGamesVolume(vals[0])} className="w-full" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  <span className="flex items-center gap-1.5 sm:gap-2">
                    <Music className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-500 dark:text-indigo-400 shrink-0" /> Music
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">{localMusic}%</span>
                </div>
                <Slider value={[localMusic]} min={0} max={100} step={1} onValueChange={(vals) => setLocalMusic(vals[0])} onValueCommit={(vals) => setMusicVolume(vals[0])} className="w-full" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  <span className="flex items-center gap-1.5 sm:gap-2">
                    <BellRing className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-500 dark:text-indigo-400 shrink-0" /> Notifications
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">{localNotification}%</span>
                </div>
                <Slider value={[localNotification]} min={0} max={100} step={1} onValueChange={(vals) => setLocalNotification(vals[0])} onValueCommit={(vals) => setNotificationVolume(vals[0])} className="w-full" />
              </div>
            </div>
          </div>

          {/* Typography & Motion */}
          <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800/80 space-y-3 sm:space-y-4 transition-colors">
            <h3 className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">
              Sizing &amp; Performance
            </h3>

            {/* Text Size Control (Cupertino Stepped Slider + Animated Live Preview) */}
            {(() => {
              const steps = [
                { key: 'small' as const, label: 'Small', pct: '90%', previewPx: 13.5 },
                { key: 'normal' as const, label: 'Normal', pct: '100%', previewPx: 15 },
                { key: 'large' as const, label: 'Large', pct: '112%', previewPx: 17 },
                { key: 'xlarge' as const, label: 'XL', pct: '125%', previewPx: 19 },
              ]
              const currentIdx = Math.max(0, steps.findIndex((s) => s.key === textSize))
              const activeStep = steps[currentIdx] || steps[1]

              return (
                <div className="pt-1 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                        <Type className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        Text Scaling
                      </span>
                      <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-0.5">
                        Scales reading text smoothly without shifting layout
                      </span>
                    </div>
                    <motion.span
                      key={activeStep.pct}
                      initial={{ scale: 0.85, opacity: 0.6 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 24 }}
                      className="px-2.5 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-extrabold tabular-nums shrink-0 mt-0.5"
                    >
                      {activeStep.pct}
                    </motion.span>
                  </div>

                  {/* Cupertino Stepped Slider with Small A — Big A Endpoints */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setTextSize(steps[Math.max(0, currentIdx - 1)].key)}
                        aria-label="Decrease text size"
                        className="text-xs font-black text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors px-1 cursor-pointer select-none"
                      >
                        A
                      </button>

                      <div className="relative flex-1">
                        {/* Subtle Cupertino step ticks behind the track */}
                        <div className="pointer-events-none absolute inset-x-[17px] top-1/2 -translate-y-1/2 flex items-center justify-between z-0">
                          {steps.map((s, idx) => (
                            <span
                              key={s.key}
                              className={`h-2.5 w-0.5 rounded-full transition-colors duration-200 ${
                                idx <= currentIdx
                                  ? 'bg-[#ff4b3e]/60'
                                  : 'bg-slate-300 dark:bg-slate-600'
                              }`}
                            />
                          ))}
                        </div>

                        <Slider
                          value={[currentIdx]}
                          min={0}
                          max={steps.length - 1}
                          step={1}
                          onValueChange={(vals) => {
                            const next = steps[vals[0]]
                            if (next) setTextSize(next.key)
                          }}
                          className="w-full relative z-10"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setTextSize(steps[Math.min(steps.length - 1, currentIdx + 1)].key)}
                        aria-label="Increase text size"
                        className="text-xl font-black text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition-colors px-1 leading-none cursor-pointer select-none"
                      >
                        A
                      </button>
                    </div>

                    {/* Clickable Step Labels */}
                    <div className="grid grid-cols-4 px-5 text-center">
                      {steps.map((s) => {
                        const isActive = s.key === textSize
                        return (
                          <button
                            key={s.key}
                            type="button"
                            onClick={() => setTextSize(s.key)}
                            className={`text-[11px] font-bold py-0.5 transition-colors cursor-pointer ${
                              isActive
                                ? 'text-[#ff4b3e] dark:text-[#ff6b60] font-extrabold'
                                : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                            }`}
                          >
                            {s.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Animated Live Reading Preview */}
                  <div className="rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 min-h-[54px] flex items-center overflow-hidden">
                    <motion.p
                      animate={{ fontSize: `${activeStep.previewPx}px` }}
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="text-slate-700 dark:text-slate-200 font-semibold leading-snug"
                    >
                      Fire safety starts with comfortable reading.
                    </motion.p>
                  </div>
                </div>
              )
            })()}

            {/* Reduce Motion */}
            <div
              onClick={() => toggleReduceMotion()}
              className="group flex items-center justify-between cursor-pointer py-1"
            >
              <div className="flex flex-col min-w-0 pr-2">
                <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                  <Zap className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  Performance Mode
                </span>
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">
                  Reduce decorative motion and animations to speed up performance
                </span>
              </div>
              <CupertinoToggle checked={reduceMotion} />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
