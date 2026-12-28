"use client"

import React, { useState, useEffect, useRef, useCallback, Suspense } from "react"
import { Card } from "@/Components/ui/card"
import { Input } from "@/Components/ui/input"
import { X, Send, Minimize2, Maximize2, Volume2, VolumeX, Mic, Square, User, Loader2 } from "lucide-react"
import Image from '@/Components/Image';
import { motion, AnimatePresence, useMotionValue, useSpring, useReducedMotion, animate } from "motion/react"
import { useAuth } from "@/lib/auth-context"
import { usePage } from '@inertiajs/react';
import axios from 'axios';
import { createAudio, getVolume } from '@/lib/audio'

// Lazy-load react-markdown (~110 KB) only when the chat window actually renders bot messages
const ReactMarkdown = React.lazy(() => import("react-markdown"))

interface Message {
  id: string
  text: string
  sender: "user" | "bot"
  timestamp: Date
}

interface QuickQuestion {
  id: number;
  questionText: string;
  responseText: string;
  category: string;
}

type IntentEntry = {
  tag: string;
  patterns: string[];
  responses: string[];
  keywords: string[];
}

// Lazily load and preprocess the 62.5 KB intents JSON only if offline fallback is triggered
let cachedIntentsModule: Record<string, { patterns: string[]; responses: string[] }> | null = null;
let cachedProcessedIntents: IntentEntry[] | null = null;

async function getOfflineIntents(): Promise<{
  raw: Record<string, { patterns: string[]; responses: string[] }>;
  processed: IntentEntry[];
}> {
  if (!cachedIntentsModule || !cachedProcessedIntents) {
    const mod = await import("@/lib/chatbot-intents.json");
    cachedIntentsModule = (mod.default || mod) as Record<string, { patterns: string[]; responses: string[] }>;
    cachedProcessedIntents = Object.entries(cachedIntentsModule).map(([tag, data]) => {
      const allKeywords = new Set<string>();
      data.patterns.forEach((pattern: string) => {
        pattern.toLowerCase().split(/\s+/).forEach((word: string) => {
          const clean = word.replace(/[^a-z0-9]/g, "");
          if (clean.length >= 3) allKeywords.add(clean);
        });
      });
      return {
        tag,
        patterns: data.patterns.map((p: string) => p.toLowerCase()),
        responses: data.responses,
        keywords: Array.from(allKeywords),
      };
    });
  }
  return { raw: cachedIntentsModule, processed: cachedProcessedIntents };
}

export function Chatbot() {
  const { user, isAuthenticated } = useAuth()
  const { props, url } = usePage()
  const maintenanceAlert: any = props.maintenanceAlert
  const hasBanner = maintenanceAlert && !maintenanceAlert.is_active
  const [isOpen, setIsOpen] = useState(false)
  const [showCTA, setShowCTA] = useState(true)
  const ctaTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState("")
  const [quickQuestions, setQuickQuestions] = useState<Record<string, QuickQuestion[]>>({})
  const [loadingQuestions, setLoadingQuestions] = useState(true)
  const [showQuickQuestions, setShowQuickQuestions] = useState(true)
  const [readAloud, setReadAloud] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const abortControllerRef = useRef<AbortController | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const currentAudioRef = useRef<HTMLAudioElement | null>(null)
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null)
  const [isTTSLoading, setIsTTSLoading] = useState(false)

  // Stop speaking, voice input, and pending requests when navigation happens or component unmounts
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined') {
        window.speechSynthesis.cancel()
      }
      if (currentAudioRef.current) {
        currentAudioRef.current.pause()
        currentAudioRef.current.currentTime = 0
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {}
        recognitionRef.current = null
      }
      setSpeakingMessageId(null)
    }
  }, [url])

  const playPop = () => {
    try {
      const volume = getVolume('general')
      if (volume <= 0) return

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioContextClass) return
      const ctx = new AudioContextClass()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(400, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1)
      gain.gain.setValueAtTime(0.4 * volume, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.1)
    } catch (e) {
      console.warn("Pop sound failed:", e)
    }
  }

  const playChirp = () => {
    try {
      const volume = getVolume('general')
      if (volume <= 0) return

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioContextClass) return
      const ctx = new AudioContextClass()
      const now = ctx.currentTime
      const osc1 = ctx.createOscillator()
      const gain1 = ctx.createGain()
      osc1.type = "sine"
      osc1.frequency.setValueAtTime(600, now)
      gain1.gain.setValueAtTime(0.3 * volume, now)
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15)
      osc1.connect(gain1)
      gain1.connect(ctx.destination)
      osc1.start(now)
      osc1.stop(now + 0.15)

      const osc2 = ctx.createOscillator()
      const gain2 = ctx.createGain()
      osc2.type = "sine"
      osc2.frequency.setValueAtTime(800, now + 0.08)
      gain2.gain.setValueAtTime(0.3 * volume, now + 0.08)
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.25)
      osc2.connect(gain2)
      gain2.connect(ctx.destination)
      osc2.start(now + 0.08)
      osc2.stop(now + 0.25)
    } catch (e) {
      console.warn("Chirp sound failed:", e)
    }
  }

  const playClose = () => {
    try {
      const volume = getVolume('general')
      if (volume <= 0) return

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioContextClass) return
      const ctx = new AudioContextClass()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(800, ctx.currentTime)
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.15)
      gain.gain.setValueAtTime(0.3 * volume, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.15)
    } catch (e) {
      console.warn("Close sound failed:", e)
    }
  }

  const readAloudRef = useRef(readAloud)
  useEffect(() => {
    readAloudRef.current = readAloud
  }, [readAloud])

  const speakText = async (text: string, messageId: string | null = null, force: boolean = false) => {
    if (!readAloudRef.current && !force) return

    // If clicking the button of the currently speaking or loading message, stop/cancel it
    if (messageId && speakingMessageId === messageId) {
      window.speechSynthesis.cancel();
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current.currentTime = 0;
      }
      setSpeakingMessageId(null);
      setIsTTSLoading(false);
      return;
    }

    if (isTTSLoading) return;

    // Stop any current native speech or audio
    window.speechSynthesis.cancel()
    if (currentAudioRef.current) {
      currentAudioRef.current.pause()
      currentAudioRef.current.currentTime = 0
    }
    setSpeakingMessageId(null)

    // Set new speaking message
    setSpeakingMessageId(messageId)
    setIsTTSLoading(true)

    try {
      // Call our backend API to get the audio from OpenAI
      const response = await axios.post('/api/chatbot/tts', { text }, {
        responseType: 'blob' // Expecting an audio file back
      })

      // Create a URL for the blob and play it
      const audioUrl = URL.createObjectURL(response.data)
      const audio = createAudio(audioUrl, 'general')

      currentAudioRef.current = audio
      audio.play()
      setIsTTSLoading(false)

      // Cleanup URL after playing
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl)
        setSpeakingMessageId(null)
        setIsTTSLoading(false)
      }
      audio.onerror = () => {
        setSpeakingMessageId(null)
        setIsTTSLoading(false)
      }
    } catch (error) {
      setIsTTSLoading(false)
      console.error("AI Voice Error, falling back to browser voice:", error)

      // Fallback to built-in browser voice if the API fails (e.g., missing API key)
      const cleanText = text.replace(/[*#_`]/g, '').replace(/\n+/g, ' ')
      const utterance = new SpeechSynthesisUtterance(cleanText)

      const voices = window.speechSynthesis.getVoices()
      const preferredVoice = voices.find(voice =>
        voice.name.includes('Google US English') ||
        voice.name.includes('Samantha') ||
        voice.name.includes('Microsoft Zira') ||
        voice.lang === 'en-US' ||
        voice.lang === 'en-GB'
      )

      if (preferredVoice) {
        utterance.voice = preferredVoice
      } else {
        utterance.lang = 'en-US'
      }

      utterance.onend = () => {
        setSpeakingMessageId(null)
        setIsTTSLoading(false)
      }
      utterance.onerror = () => {
        setSpeakingMessageId(null)
        setIsTTSLoading(false)
      }

      window.speechSynthesis.speak(utterance)
    }
  }

  const recognitionRef = useRef<any>(null)

  const startListening = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      setIsListening(false)
      return
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    const isOpera = typeof navigator !== 'undefined' && /OPR|Opera|GX/i.test(navigator.userAgent)

    if (!SpeechRecognition || isOpera) {
      setMessages(prev => [
        ...prev,
        {
          id: String(Date.now()),
          sender: 'bot',
          text: "**Voice Input Support:** Speech recognition is not fully supported by Opera GX or your current browser. For the best voice experience, please try using **Google Chrome** or **Microsoft Edge**.",
          timestamp: new Date()
        }
      ])
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
      return
    }

    try {
      const recognition = new SpeechRecognition()
      recognitionRef.current = recognition
      
      recognition.continuous = false
      recognition.interimResults = false
      
      // Auto-detect browser language or fall back to local settings
      recognition.lang = navigator.language || 'en-US'

      const initialText = inputValue

      recognition.onstart = () => {
        setIsListening(true)
      }

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript
        if (transcript) {
          setInputValue(initialText + (initialText.length > 0 ? ' ' : '') + transcript)
        }
      }

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error)
        
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          alert("Microphone access was denied. Please check your browser settings to enable microphone input.")
        } else if (event.error === 'network') {
          alert("Network error: Speech recognition requires an active internet connection.")
        }
        // Silence other harmless errors like 'no-speech' or 'aborted'
        setIsListening(false)
      }

      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
      }

      recognition.start()
    } catch (err) {
      console.error("Failed to start speech recognition:", err)
      setIsListening(false)
    }
  }

  // Compact mode — default to compact circle button on mobile (< 768px) unless user saved a preference
  const [useMiniButton, setUseMiniButton] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('chatbot-mini-mode')
      if (saved !== null) return saved === 'true'
      return window.innerWidth < 768
    }
    return false
  })

  const toggleMiniMode = () => {
    setUseMiniButton(prev => {
      const next = !prev
      localStorage.setItem('chatbot-mini-mode', String(next))
      return next
    })
  }

  const prefersReducedMotion = useReducedMotion()

  // Unified pointer-captured draggable state (shared by both full mascot & mini button)
  const [isDragging, setIsDragging] = useState(false)
  const [isHolding, setIsHolding] = useState(false)
  const [isOnLeft, setIsOnLeft] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      const saved = sessionStorage.getItem('safescape_chatbot_pos')
      if (saved) return Boolean(JSON.parse(saved).isOnLeft)
    } catch {}
    return false
  })
  const isOnLeftRef = useRef(isOnLeft)
  isOnLeftRef.current = isOnLeft

  const chatheadRef = useRef<HTMLDivElement>(null)
  const dragX = useMotionValue(0)
  const dragY = useMotionValue(0)
  const tiltSpring = useSpring(0, { stiffness: 320, damping: 24, mass: 0.7 })
  const liftScale = useSpring(1, { stiffness: 460, damping: 28, mass: 0.6 })

  const xAnimRef = useRef<ReturnType<typeof animate> | null>(null)
  const yAnimRef = useRef<ReturnType<typeof animate> | null>(null)
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const idleTiltTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const dragSessionRef = useRef<{
    pointerId: number | null
    active: boolean
    hasDragged: boolean
    startClientX: number
    startClientY: number
    startX: number
    startY: number
    samples: Array<{ x: number; y: number; t: number }>
  }>({
    pointerId: null,
    active: false,
    hasDragged: false,
    startClientX: 0,
    startClientY: 0,
    startX: 0,
    startY: 0,
    samples: [],
  })

  // Compute exact viewport bounds relative to the anchored bottom-right home corner
  const getBounds = useCallback(() => {
    if (typeof window === 'undefined') {
      return { minX: 0, maxX: 0, minY: 0, maxY: 0, edgeInsetX: 0, elW: 160, elH: 160, vw: 1280 }
    }
    const vw = document.documentElement.clientWidth || window.innerWidth
    const vh = document.documentElement.clientHeight || window.innerHeight
    const el = chatheadRef.current
    const fallbackSize = useMiniButton ? (vw < 640 ? 56 : 64) : (vw < 640 ? 96 : vw < 1024 ? 144 : 160)
    const elW = el?.offsetWidth || fallbackSize
    const elH = el?.offsetHeight || fallbackSize
    const edgeInsetX = useMiniButton ? (vw < 640 ? 20 : 24) : 0
    const baseBottom = useMiniButton
      ? (hasBanner ? (vw < 640 ? 96 : 80) : (vw < 640 ? 20 : 24))
      : (hasBanner ? (vw < 640 ? 96 : 48) : 0)
    const topSafeZone = vw < 640 ? 84 : 96

    const minX = Math.min(0, -(vw - elW - edgeInsetX * 2))
    const maxX = 0
    const minY = Math.min(0, -(vh - baseBottom - elH - topSafeZone))
    const maxY = 0
    return { minX, maxX, minY, maxY, edgeInsetX, elW, elH, vw }
  }, [useMiniButton, hasBanner])

  const clampVal = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

  const rubberBand = (v: number, min: number, max: number, factor = 0.22) => {
    if (v < min) return min + (v - min) * factor
    if (v > max) return max + (v - max) * factor
    return v
  }

  const persistPosition = useCallback((left: boolean, yVal: number, minY: number) => {
    try {
      const yRatio = minY < 0 ? clampVal(yVal / minY, 0, 1) : 0
      sessionStorage.setItem('safescape_chatbot_pos', JSON.stringify({ isOnLeft: left, yRatio }))
    } catch {}
  }, [])

  const stopActiveSprings = useCallback(() => {
    xAnimRef.current?.stop()
    yAnimRef.current?.stop()
    xAnimRef.current = null
    yAnimRef.current = null
  }, [])

  // Restore parked position on mount & smoothly slide back in when closing the chat window
  const isMounted = useRef(false)
  useEffect(() => {
    if (!isOpen) {
      tiltSpring.set(0)
      liftScale.set(1)
      const bounds = getBounds()
      const targetX = isOnLeftRef.current ? bounds.minX : bounds.maxX

      if (!isMounted.current) {
        let initialY = 0
        try {
          const saved = sessionStorage.getItem('safescape_chatbot_pos')
          if (saved) {
            const parsed = JSON.parse(saved)
            if (typeof parsed.yRatio === 'number' && bounds.minY < 0) {
              initialY = clampVal(parsed.yRatio * bounds.minY, bounds.minY, bounds.maxY)
            }
          }
        } catch {}
        dragX.set(targetX)
        dragY.set(initialY)
      } else {
        stopActiveSprings()
        const clampedY = clampVal(dragY.get(), bounds.minY, bounds.maxY)
        dragY.set(clampedY)
        if (prefersReducedMotion) {
          dragX.set(targetX)
        } else {
          dragX.set(isOnLeftRef.current ? targetX - 56 : 56)
          xAnimRef.current = animate(dragX, targetX, {
            type: "spring",
            stiffness: 420,
            damping: 32,
            mass: 0.9,
          })
        }
      }
      isMounted.current = true
    }
  }, [isOpen, getBounds, dragX, dragY, tiltSpring, liftScale, stopActiveSprings, prefersReducedMotion])

  // Re-sync snapped edge & vertical clamp cleanly on resize, mode toggle, or banner change
  useEffect(() => {
    if (isOpen) return
    let rafId: number | null = null

    const syncToBounds = () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        rafId = null
        if (dragSessionRef.current.active) return
        stopActiveSprings()
        const bounds = getBounds()
        const targetX = isOnLeftRef.current ? bounds.minX : bounds.maxX
        const targetY = clampVal(dragY.get(), bounds.minY, bounds.maxY)
        dragX.set(targetX)
        dragY.set(targetY)
      })
    }

    syncToBounds()
    window.addEventListener('resize', syncToBounds, { passive: true })
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      window.removeEventListener('resize', syncToBounds)
    }
  }, [getBounds, useMiniButton, hasBanner, isOpen, dragX, dragY, stopActiveSprings])

  // Cleanup any timers/springs on unmount
  useEffect(() => {
    return () => {
      stopActiveSprings()
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
      if (idleTiltTimerRef.current) clearTimeout(idleTiltTimerRef.current)
    }
  }, [stopActiveSprings])

  // Pointer-captured drag & hold handlers (zero React re-renders per drag frame)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return

    stopActiveSprings()
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
    if (idleTiltTimerRef.current) clearTimeout(idleTiltTimerRef.current)

    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}

    const startX = dragX.get()
    const startY = dragY.get()
    const now = performance.now()

    dragSessionRef.current = {
      pointerId: e.pointerId,
      active: true,
      hasDragged: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX,
      startY,
      samples: [{ x: startX, y: startY, t: now }],
    }

    // Immediate crisp tactile press
    if (!prefersReducedMotion) {
      liftScale.set(0.95)
    }

    // Hold-to-lift cue after 150ms of holding down
    holdTimerRef.current = setTimeout(() => {
      if (dragSessionRef.current.active && !dragSessionRef.current.hasDragged) {
        setIsHolding(true)
        setShowCTA(false)
        if (!prefersReducedMotion) {
          liftScale.set(1.06)
        }
      }
    }, 150)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current
    if (!session.active || session.pointerId !== e.pointerId) return

    const dx = e.clientX - session.startClientX
    const dy = e.clientY - session.startClientY

    if (!session.hasDragged) {
      if (Math.hypot(dx, dy) < 6) return
      session.hasDragged = true
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current)
        holdTimerRef.current = null
      }
      setIsHolding(false)
      setIsDragging(true)
      setShowCTA(false)
      if (!prefersReducedMotion) {
        liftScale.set(1.06)
      }
    }

    const bounds = getBounds()
    const nextX = rubberBand(session.startX + dx, bounds.minX, bounds.maxX)
    const nextY = rubberBand(session.startY + dy, bounds.minY, bounds.maxY)

    dragX.set(nextX)
    dragY.set(nextY)

    const now = performance.now()
    session.samples.push({ x: nextX, y: nextY, t: now })
    const cutoff = now - 90
    while (session.samples.length > 2 && session.samples[0].t < cutoff) {
      session.samples.shift()
    }

    if (!prefersReducedMotion && session.samples.length >= 2) {
      const oldest = session.samples[0]
      const dt = Math.max(8, now - oldest.t)
      const vx = ((nextX - oldest.x) / dt) * 1000
      tiltSpring.set(clampVal(-vx * 0.011, -13, 13))

      // Level smoothly back to upright if user pauses & holds still in mid-air
      if (idleTiltTimerRef.current) clearTimeout(idleTiltTimerRef.current)
      idleTiltTimerRef.current = setTimeout(() => {
        if (dragSessionRef.current.active) {
          tiltSpring.set(0)
        }
      }, 75)
    }
  }

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const session = dragSessionRef.current
    if (!session.active || session.pointerId !== e.pointerId) return

    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
    if (idleTiltTimerRef.current) {
      clearTimeout(idleTiltTimerRef.current)
      idleTiltTimerRef.current = null
    }

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    } catch {}

    const wasDragged = session.hasDragged
    const samples = session.samples
    session.active = false
    session.pointerId = null
    session.hasDragged = false

    setIsDragging(false)
    setIsHolding(false)
    tiltSpring.set(0)
    liftScale.set(1)

    // Clean tap/click (< 6px drag) opens chat immediately without accidental drag blocking
    if (!wasDragged) {
      if (!cancelled) {
        setIsOpen(true)
        playPop()
      }
      return
    }

    // Compute smooth release velocity (zeroed if user held still > 65ms before releasing)
    const now = performance.now()
    let vx = 0
    let vy = 0
    if (samples.length >= 2) {
      const last = samples[samples.length - 1]
      if (now - last.t <= 65) {
        const first = samples[0]
        const dt = Math.max(12, last.t - first.t)
        vx = clampVal(((last.x - first.x) / dt) * 1000, -2400, 2400)
        vy = clampVal(((last.y - first.y) / dt) * 1000, -2400, 2400)
      }
    }

    const bounds = getBounds()
    const curX = dragX.get()
    const curY = dragY.get()

    // Project horizontal center with momentum so a flick snaps effortlessly to the opposite side
    const currentCenterX = (bounds.vw - bounds.edgeInsetX - bounds.elW) + curX + bounds.elW / 2
    const projectedCenterX = currentCenterX + vx * 0.16
    const snapToLeft = projectedCenterX < bounds.vw / 2
    const targetX = snapToLeft ? bounds.minX : bounds.maxX

    // Subtle vertical deceleration (capped at +/-48px so Berong parks cleanly where released)
    const verticalGlide = clampVal(vy * 0.04, -48, 48)
    const targetY = clampVal(curY + verticalGlide, bounds.minY, bounds.maxY)

    setIsOnLeft(snapToLeft)
    isOnLeftRef.current = snapToLeft
    persistPosition(snapToLeft, targetY, bounds.minY)

    if (prefersReducedMotion) {
      xAnimRef.current = animate(dragX, targetX, { duration: 0.18, ease: [0.22, 1, 0.36, 1] })
      yAnimRef.current = animate(dragY, targetY, { duration: 0.18, ease: [0.22, 1, 0.36, 1] })
    } else {
      xAnimRef.current = animate(dragX, targetX, {
        type: "spring",
        stiffness: 420,
        damping: 32,
        mass: 0.9,
        velocity: vx,
      })
      yAnimRef.current = animate(dragY, targetY, {
        type: "spring",
        stiffness: 360,
        damping: 34,
        mass: 0.9,
        velocity: vy,
      })
    }
  }

  const startCTATimeout = () => {
    if (ctaTimeoutRef.current) clearTimeout(ctaTimeoutRef.current)
    ctaTimeoutRef.current = setTimeout(() => {
      setShowCTA(false)
    }, 5000)
  }

  useEffect(() => {
    if (!isOpen) {
      setShowCTA(true)
      startCTATimeout()
    }
    return () => {
      if (ctaTimeoutRef.current) clearTimeout(ctaTimeoutRef.current)
    }
  }, [isOpen])

  const handleMouseEnter = () => {
    if (!isOpen && !dragSessionRef.current.active) {
      setShowCTA(true)
      if (ctaTimeoutRef.current) clearTimeout(ctaTimeoutRef.current)
      if (!prefersReducedMotion && typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        liftScale.set(1.04)
      }
    }
  }

  const handleMouseLeave = () => {
    if (!isOpen) {
      startCTATimeout()
      if (!dragSessionRef.current.active) {
        liftScale.set(1)
      }
    }
  }

  // Auto-scroll to bottom when messages change or typing indicator appears
  useEffect(() => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    })
  }, [messages, isTyping, isOpen])

  // Load quick questions when the component mounts
  useEffect(() => {
    const loadQuickQuestions = async () => {
      try {
        const response = await axios.get('/api/quick-questions')
        if (response.data) {
          const questionsArray: QuickQuestion[] = response.data

          const grouped: Record<string, QuickQuestion[]> = {}
          questionsArray.forEach((q) => {
            const cat = q.category || 'General'
            if (!grouped[cat]) grouped[cat] = []
            grouped[cat].push(q)
          })

          setQuickQuestions(grouped)
        }
      } catch (error) {
        console.error('Error loading quick questions:', error)
      } finally {
        setLoadingQuestions(false)
      }
    }

    if (isOpen) {
      // Add initial welcome message when the chatbot opens
      if (messages.length === 0) {
        const welcomeMessage = isAuthenticated
          ? "Hello! I'm Berong, the BFP Sta. Cruz assistant. I'm powered by AI to help you with fire safety questions. Ask me anything!"
          : "Hello! I'm Berong, the BFP Sta. Cruz assistant. How can I help you with fire safety today?\n\nTip: Sign in to unlock AI-powered responses for more personalized help."

        setMessages([
          {
            id: "1",
            text: welcomeMessage,
            sender: "bot",
            timestamp: new Date(),
          }
        ])
      }

      // Show quick questions when opening chatbot
      setShowQuickQuestions(true);

      // Load quick questions if not already loaded
      if (Object.keys(quickQuestions).length === 0) {
        loadQuickQuestions()
      }
    }
  }, [isOpen, messages.length, quickQuestions, isAuthenticated])

  const handleSend = async () => {
    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue("")

    // Create an abort controller for stopping generation
    abortControllerRef.current = new AbortController()

    // Get bot response and add to messages
    const currentContext = [...messages, userMessage]
    setIsTyping(true)

    let botResponse = ""
    try {
      botResponse = await generateBotResponse(inputValue, currentContext, abortControllerRef.current.signal)
    } finally {
      setIsTyping(false)
      abortControllerRef.current = null
    }

    const botMessage: Message = {
      id: (Date.now() + 1).toString(),
      text: botResponse,
      sender: "bot",
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, botMessage])
    playChirp()
    if (botResponse !== "Response generation stopped.") {
      speakText(botResponse, botMessage.id)
    }
  }

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
  }

  const handleQuickQuestion = async (questionText: string, responseText: string) => {
    // Add the question as a user message
    const userMessage: Message = {
      id: Date.now().toString(),
      text: questionText,
      sender: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])

    // Add the response as a bot message
    const botMessage: Message = {
      id: (Date.now() + 1).toString(),
      text: responseText,
      sender: "bot",
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, botMessage])
    playChirp()
    speakText(responseText, botMessage.id)
  }

  const generateBotResponse = async (input: string, currentHistory: Message[] = [], signal?: AbortSignal): Promise<string> => {
    // Guest users cannot use the chatbot (no API, no fallback)
    if (!isAuthenticated) {
      return "Please log in to your account to use the Berong AI Assistant."
    }

    try {
      // Use AI backend for logged-in users
      // Map history to simple role/text objects
      const recentHistory = currentHistory.slice(currentHistory.length > 5 ? currentHistory.length - 5 : 0).map(m => ({
        role: m.sender === 'user' ? 'user' : 'bot',
        text: m.text
      }));

      const response = await axios.post('/api/chatbot/ai-response', {
        message: input,
        history: recentHistory
      }, { signal });

      // If the backend indicates an error (e.g. missing API key, 503 overload)
      if (response.data && response.data.error) {
        console.warn('AI fallback triggered due to backend error:', response.data.response);
        return (await generateRuleBasedResponse(input)) + "\n\n*(Offline Mode)*";
      }

      if (response.data && response.data.response) {
        return response.data.response;
      } else {
        console.error('AI response data empty:', response);
        return (await generateRuleBasedResponse(input)) + "\n\n*(Offline Mode)*";
      }
    } catch (error: any) {
      if (axios.isCancel(error)) {
        return "Response generation stopped.";
      }
      console.error('Error calling AI backend, triggering fallback:', error);
      return (await generateRuleBasedResponse(input)) + "\n\n*(Offline Mode)*";
    }
  }

  const generateRuleBasedResponse = async (input: string): Promise<string> => {
    const { raw: chatbotIntents, processed: processedIntents } = await getOfflineIntents();
    const lowerInput = input.toLowerCase()

    // Stop words to prevent false positive matches on common conversational words
    const stopWords = new Set([
      'what', 'when', 'where', 'how', 'why', 'who', 'is', 'the', 'a', 'an', 'and', 'or', 'do', 'does', 'did',
      'for', 'to', 'in', 'of', 'on', 'with', 'about', 'should', 'can', 'will', 'would', 'could', 'if', 'my',
      'your', 'i', 'me', 'you', 'it', 'know', 'are', 'we', 'they', 'them', 'that', 'this', 'then', 'than',
      'there', 'their', 'was', 'were', 'been', 'has', 'have', 'had', 'got', 'get', 'some', 'any', 'all',
      'out', 'put', 'up', 'down', 'from', 'by', 'as', 'at', 'so', 'be', 'yout', 'tell', 'make', 'use',
      'chatbot', 'bot', 'assistant', 'want', 'wanted', 'ask', 'question', 'quick'
    ]);

    // Only consider meaningful words >= 2 chars
    const inputWords = lowerInput.split(/\s+/).map(w => w.replace(/[^a-z0-9]/g, "")).filter(w => w.length >= 2 && !stopWords.has(w))

    // Step 1: Check for exact/near-exact pattern match using Cosine Similarity
    let bestMatch: { tag: string; score: number } = { tag: "", score: 0 }

    for (const intent of processedIntents) {
      // Check if input closely matches any full pattern
      for (const pattern of intent.patterns) {
        const patternWords = pattern.toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z0-9]/g, "")).filter(w => w.length >= 2 && !stopWords.has(w))

        // Skip if pattern only contained stop words
        if (patternWords.length === 0) continue;

        const matchingWords = inputWords.filter(w => patternWords.includes(w))

        if (matchingWords.length > 0) {
          // Calculate Cosine Similarity: MatchCount / sqrt(PatternLength * InputLength)
          const denominator = Math.sqrt(patternWords.length * inputWords.length);
          const score = denominator > 0 ? matchingWords.length / denominator : 0;

          if (score > bestMatch.score) {
            bestMatch = { tag: intent.tag, score }
          }
        }
      }

      // Also do keyword overlap scoring as a secondary measure
      const matchingKeywords = inputWords.filter(w => intent.keywords.includes(w))
      if (matchingKeywords.length > 0 && intent.keywords.length > 0) {
        const keywordDenominator = Math.sqrt(intent.keywords.length * inputWords.length);
        const keywordScore = keywordDenominator > 0 ? (matchingKeywords.length / keywordDenominator) * 0.8 : 0;

        if (keywordScore > bestMatch.score) {
          bestMatch = { tag: intent.tag, score: keywordScore }
        }
      }
    }

    // Step 2: If we have a decent match (Cosine Similarity > 0.55), return a response
    // 0.55 is a strict threshold that prevents random guesses
    if (bestMatch.score > 0.55 && bestMatch.tag) {
      const intentData = chatbotIntents[bestMatch.tag as keyof typeof chatbotIntents]
      if (intentData && intentData.responses.length > 0) {
        const randomIndex = Math.floor(Math.random() * intentData.responses.length)
        return intentData.responses[randomIndex]
      }
    }

    // Step 3: Fallback for no match
    return "I couldn't find a direct answer to that in my manual. Please try asking a specific fire safety question."
  }

  return (
    <>
      {/* Chatbot Toggle - Berong Character or Mini Button */}
      <div className="fixed inset-0 z-[60] pointer-events-none">
        <AnimatePresence>
          {!isOpen ? (
            <motion.div
              key="chatbot-toggle"
              ref={chatheadRef}
              role="button"
              tabIndex={0}
              aria-label="Open BFP Fire Safety Assistant (drag to move)"
              className={`pointer-events-auto fixed ss-chatbot-toggle select-none outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 rounded-full ${
                useMiniButton
                  ? (hasBanner ? 'right-5 sm:right-6 bottom-24 sm:bottom-20' : 'right-5 sm:right-6 bottom-5 sm:bottom-6')
                  : (hasBanner ? 'right-0 bottom-24 sm:bottom-12' : 'right-0 bottom-0')
              }`}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => finishPointerDrag(e, false)}
              onPointerCancel={(e) => finishPointerDrag(e, true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setIsOpen(true)
                  playPop()
                }
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              style={{
                x: dragX,
                y: dragY,
                rotate: tiltSpring,
                scale: liftScale,
                cursor: isDragging || isHolding ? "grabbing" : "grab",
                touchAction: "none",
                willChange: "transform",
              }}
            >
              {useMiniButton ? (
                /* Mini Button Rendering */
                <motion.div
                  initial={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.88 }}
                  transition={{ type: "spring", stiffness: 480, damping: 30 }}
                  className="relative"
                >
                  <div
                    className={`relative h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-white border-[3px] border-orange-500 flex items-center justify-center overflow-hidden group transition-shadow duration-200 ${
                      isDragging || isHolding
                        ? "shadow-[0_18px_32px_rgba(15,23,42,0.32)] ring-4 ring-orange-400/35"
                        : "shadow-[0_8px_20px_rgba(15,23,42,0.18)]"
                    }`}
                  >
                    <Image
                      src="/berong_pr.webp"
                      alt="Berong - BFP Assistant"
                      width={56}
                      height={56}
                      className="h-11 w-11 sm:h-13 sm:w-13 object-contain select-none pointer-events-none drop-shadow-md [@media(hover:hover)]:group-hover:scale-105 transition-transform duration-200"
                      draggable={false}
                    />
                  </div>
                </motion.div>
              ) : (
                /* Full Mascot Rendering */
                <>
                  {/* Speech Bubble CTA — desktop only so it never overlaps mobile/tablet hero content */}
                  <AnimatePresence>
                    {showCTA && !isDragging && !isHolding && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.88, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: prefersReducedMotion ? 0 : [0, -6, 0] }}
                        exit={{ opacity: 0, scale: 0.88, y: 8, transition: { delay: 0, duration: 0.16 } }}
                        transition={{
                          delay: 1.2,
                          y: { duration: 2.6, repeat: Infinity, ease: "easeInOut" },
                          default: { type: "spring", stiffness: 280, damping: 24 }
                        }}
                        className={`hidden lg:block absolute bottom-full mb-4 z-50 pointer-events-none ${isOnLeft ? 'left-4' : 'right-2'}`}
                      >
                        <div className="relative bg-white border-[4px] border-[#ff6b00] rounded-[2rem] px-5 sm:px-6 py-2 sm:py-3 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.3)]">
                          <div className="text-[#e60000] font-black text-xs sm:text-sm md:text-base leading-[1.2] text-center tracking-wide whitespace-nowrap">
                            LET&apos;S LEARN ABOUT<br />FIRE SAFETY!
                          </div>
                          <div className={`absolute -bottom-[11px] w-4 h-4 sm:w-5 sm:h-5 bg-white border-b-[4px] border-r-[4px] border-[#ff6b00] transform rotate-45 rounded-br-[3px] ${isOnLeft ? 'left-6 sm:left-10' : 'right-6 sm:right-10'}`}></div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <Image
                    src="/rd-logo.webp"
                    alt="Berong - BFP Assistant"
                    width={180}
                    height={180}
                    className="chatbot-berong-image select-none pointer-events-none w-24 sm:w-28 md:w-36 lg:w-40 h-auto transition-[transform,filter] duration-200 ease-out"
                    style={{
                      transform: isOnLeft ? 'scaleX(-1)' : 'none',
                      filter: isDragging || isHolding
                        ? 'drop-shadow(0 20px 26px rgba(15, 23, 42, 0.34))'
                        : 'drop-shadow(0 12px 18px rgba(15, 23, 42, 0.22))',
                    }}
                    draggable={false}
                    loading="lazy"
                  />
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="chatbot-window"
              initial={{ opacity: 0, y: 24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.14 } }}
              transition={{ type: "spring", stiffness: 520, damping: 34 }}
              className={`chatbot-window-container ss-chatbot-window fixed z-50 ${isOnLeft ? 'left-5 sm:left-6' : 'right-5 sm:right-6'} ${hasBanner ? 'bottom-[120px]' : 'bottom-20'}`}
              style={{
                transformOrigin: isOnLeft ? 'bottom left' : 'bottom right',
                willChange: 'transform, opacity',
                pointerEvents: 'auto',
                backfaceVisibility: 'hidden',
              }}
            >
              <Card className="chatbot-window w-[480px] max-w-[90vw] h-[min(70dvh,calc(100dvh-112px))] min-h-[min(420px,calc(100dvh-112px))] max-h-[min(620px,calc(100dvh-112px))] flex flex-col shadow-2xl p-0 gap-0 overflow-hidden border-[3px] border-[#ff6b00] rounded-2xl dark:bg-slate-900 dark:border-[#ff8c00]">
                {/* Header — Orange */}
                <div className="flex items-center justify-between px-4 py-3 bg-orange-600 text-white rounded-t-xl shrink-0">
                  <div className="flex items-center gap-3">
                    <Image
                      src="/berong_pr.webp"
                      alt="BFP Assistant"
                      width={32}
                      height={32}
                      className="h-8 w-8 object-contain rounded-full bg-white p-0.5"
                    />
                    <h3 className="font-black text-lg tracking-wide">BFP Assistant</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    {/* Toggle Read Aloud */}
                    <button
                      onClick={() => {
                        setReadAloud(prev => !prev)
                        if (readAloud) {
                          window.speechSynthesis.cancel()
                          if (currentAudioRef.current) {
                            currentAudioRef.current.pause()
                            currentAudioRef.current.currentTime = 0
                          }
                          setSpeakingMessageId(null)
                          setIsTTSLoading(false)
                        }
                      }}
                      className={`h-9 w-9 flex items-center justify-center rounded-lg transition-colors ${readAloud ? 'bg-white/30 text-white' : 'text-white/80 hover:bg-white/20'}`}
                      title={readAloud ? 'Turn off voice' : 'Turn on voice'}
                    >
                      {readAloud ? <Volume2 className="h-5 w-5" strokeWidth={2.5} /> : <VolumeX className="h-5 w-5" strokeWidth={2.5} />}
                    </button>

                    {/* Toggle mini/full mascot mode */}
                    <button
                      onClick={toggleMiniMode}
                      className="h-9 w-9 flex items-center justify-center text-white hover:bg-white/20 rounded-lg transition-colors"
                      title={useMiniButton ? 'Switch to full mascot' : 'Switch to mini button'}
                    >
                      {useMiniButton ? <Maximize2 className="h-5 w-5" strokeWidth={2.5} /> : <Minimize2 className="h-5 w-5" strokeWidth={2.5} />}
                    </button>
                    <button
                      onClick={() => {
                        setIsOpen(false)
                        playClose()
                      }}
                      className="h-9 w-9 flex items-center justify-center text-white hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <X className="h-6 w-6" strokeWidth={3} />
                    </button>
                  </div>
                </div>

                {/* Quick Questions Section */}
                {loadingQuestions ? (
                  <div className="p-3 text-center dark:bg-slate-950/50">
                    <div className="animate-pulse text-xs text-muted-foreground dark:text-slate-500">Loading suggestions...</div>
                  </div>
                ) : Object.keys(quickQuestions).length > 0 && showQuickQuestions ? (
                  <div className="py-2 px-3 bg-gray-50 dark:bg-slate-950 border-b dark:border-slate-800 shrink-0">
                    {/* Header with Icon */}
                    <div className="flex items-center gap-2 mb-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                      <h4 className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                        Suggested Topics
                      </h4>
                    </div>

                    {/* Scrollable Area */}
                    <div className="max-h-[110px] overflow-y-auto pr-1 space-y-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-200 dark:[&::-webkit-scrollbar-thumb]:bg-slate-800 [&::-webkit-scrollbar-thumb]:rounded-full">
                      {Object.entries(quickQuestions).map(([category, questions]) => (
                        <div key={category} className="first:mt-0">
                          <h5 className="text-[10px] font-bold text-gray-400 dark:text-slate-500 mb-2 pl-1 uppercase">
                            {category}
                          </h5>
                          <div className="flex flex-wrap gap-2">
                            {questions.slice(0, 4).map((question) => (
                              <button
                                key={question.id}
                                onClick={() => handleQuickQuestion(question.questionText, question.responseText)}
                                className="text-xs text-left px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-sm text-gray-700 dark:text-slate-300 transition-all duration-200 hover:border-orange-300 dark:hover:border-orange-500/50 hover:bg-orange-50 dark:hover:bg-orange-500/10 hover:text-orange-700 dark:hover:text-orange-400 hover:shadow-md active:scale-95"
                              >
                                {question.questionText}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Messages — theme aware background */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white dark:bg-slate-900 scroll-smooth [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-200 dark:[&::-webkit-scrollbar-thumb]:bg-slate-800 [&::-webkit-scrollbar-thumb]:rounded-full">
                  {messages.map((message) => (
                    <div key={message.id} className={`flex gap-2 max-w-[90%] ${message.sender === "user" ? "ml-auto justify-end" : "justify-start"}`}>
                      {message.sender === "bot" && (
                        <div className="shrink-0 mt-auto">
                          <Image
                            src="/berong_pr.webp"
                            alt="Berong"
                            width={40}
                            height={40}
                            className="h-10 w-10 object-contain rounded-full bg-white p-0.5 border border-slate-200 shadow-sm"
                          />
                        </div>
                      )}
                      <div
                        className={`rounded-2xl p-3 shadow-sm relative group w-fit ${message.sender === "user"
                            ? "bg-[#1a6b3c] dark:bg-[#1a6b3c] text-white"
                            : "bg-[#1e3a4a] dark:bg-slate-800 text-white border border-[#2a5060] dark:border-slate-700"
                          }`}
                      >
                        {message.sender === "bot" ? (
                          <>
                            <div className="text-sm prose prose-sm prose-invert max-w-none
                            [&>p]:my-1 [&>ul]:my-1 [&>ol]:my-1 [&>li]:my-0.5
                            [&>ul]:pl-4 [&>ol]:pl-4 [&>ul]:list-disc [&>ol]:list-decimal
                            [&>h1]:text-base [&>h1]:font-bold [&>h1]:mt-2 [&>h1]:mb-1
                            [&>h2]:text-sm [&>h2]:font-bold [&>h2]:mt-2 [&>h2]:mb-1
                            [&>h3]:text-sm [&>h3]:font-semibold [&>h3]:mt-1.5 [&>h3]:mb-0.5
                            [&>strong]:font-semibold [&>em]:italic
                            [&>code]:bg-white/10 dark:[&>code]:bg-slate-950/50 [&>code]:px-1 [&>code]:rounded [&>code]:text-xs
                            [&>blockquote]:border-l-2 [&>blockquote]:border-orange-400 [&>blockquote]:pl-2 [&>blockquote]:italic
                          ">
                              <Suspense fallback={<span className="whitespace-pre-wrap">{message.text}</span>}>
                                <ReactMarkdown>{message.text}</ReactMarkdown>
                              </Suspense>
                            </div>
                            <button
                              onClick={() => speakText(message.text, message.id, true)}
                              disabled={isTTSLoading && speakingMessageId !== message.id}
                              className={`absolute -bottom-2 -right-2 h-8 w-8 flex items-center justify-center rounded-full border-2 shadow-md transition-all z-10 ${
                                speakingMessageId === message.id
                                  ? isTTSLoading
                                    ? "bg-amber-500 border-amber-200 text-white animate-pulse"
                                    : "bg-orange-500 border-orange-200 text-white hover:scale-110 active:scale-90"
                                  : "bg-slate-500 dark:bg-slate-700 border-white dark:border-slate-900 text-white hover:scale-110 active:scale-90"
                              } ${isTTSLoading && speakingMessageId !== message.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                              title={
                                speakingMessageId === message.id
                                  ? isTTSLoading
                                    ? "Generating voice audio..."
                                    : "Stop reading"
                                  : "Read aloud"
                              }
                            >
                              {speakingMessageId === message.id ? (
                                isTTSLoading ? (
                                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                                ) : (
                                  <Square className="h-3 w-3 fill-current" />
                                )
                              ) : (
                                <Volume2 className="h-4 w-4" strokeWidth={2.5} />
                              )}
                            </button>
                          </>
                        ) : (
                          <p className="text-sm font-medium">{message.text}</p>
                        )}
                      </div>
                      {message.sender === "user" && (() => {
                        const avatarId = user?.avatar || 'cow';
                        const avatarOpt = [
                          { id: 'cow', icon: '/berong_pr.webp' },
                          { id: 'ff1', icon: '/hero_jack.webp?v=2' },
                          { id: 'ff2', icon: '/hero_sarah.webp?v=2' },
                          { id: 'kid1', icon: '/hero_boy.webp' },
                          { id: 'kid2', icon: '/hero_girl.webp' },
                          { id: 'adult1', icon: '/hero_male.webp' },
                          { id: 'adult2', icon: '/hero_female.webp' },
                        ].find(opt => opt.id === avatarId);
                        
                        return (
                          <div className="shrink-0 mt-auto flex items-center justify-center h-10 w-10 rounded-full bg-slate-200 border border-slate-300 shadow-sm overflow-hidden">
                            {avatarOpt ? (
                              avatarOpt.icon.startsWith('/') ? (
                                <Image
                                  src={avatarOpt.icon}
                                  alt="User Avatar"
                                  width={40}
                                  height={40}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span className="text-sm">{avatarOpt.icon}</span>
                              )
                            ) : avatarId && avatarId !== 'cow' ? (
                                <Image
                                  src={avatarId.startsWith('http') ? avatarId : `/storage/${avatarId}`}
                                  alt="User Avatar"
                                  width={40}
                                  height={40}
                                  className="h-full w-full object-cover"
                                />
                            ) : (
                              <User className="h-6 w-6 text-slate-500" />
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  ))}
                  {/* Typing Indicator */}
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="bg-[#1e3a4a] dark:bg-slate-800 text-white border border-[#2a5060] dark:border-slate-700 rounded-2xl rounded-bl-md p-3 px-4 flex items-center gap-1.5 h-10 w-16">
                        <motion.div
                          className="w-1.5 h-1.5 bg-orange-400 rounded-full"
                          animate={{ y: [0, -5, 0] }}
                          transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut" }}
                        />
                        <motion.div
                          className="w-1.5 h-1.5 bg-orange-400 rounded-full"
                          animate={{ y: [0, -5, 0] }}
                          transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
                        />
                        <motion.div
                          className="w-1.5 h-1.5 bg-orange-400 rounded-full"
                          animate={{ y: [0, -5, 0] }}
                          transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
                        />
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Input Footer — with mic + send */}
                <div className="px-4 py-3 border-t border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-b-xl shrink-0">
                  <div className="flex items-center gap-2">
                    <Input
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && !isTyping && handleSend()}
                      placeholder={isTyping ? "Berong is thinking..." : "Ask about fire safety..."}
                      disabled={isTyping}
                      className="flex-1 border-gray-300 dark:border-slate-800 bg-gray-50 dark:bg-slate-950 rounded-xl focus:ring-orange-400 dark:focus:ring-orange-500 focus:border-orange-400 dark:focus:border-orange-500 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
                    />
                    <button
                      type="button"
                      onClick={isTyping ? undefined : startListening}
                      disabled={isTyping}
                      className={`h-10 w-10 flex items-center justify-center transition-all ${isListening
                          ? 'text-red-500 bg-red-100 dark:bg-red-950/30 rounded-full animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                          : 'text-gray-400 dark:text-slate-500 hover:text-orange-500 dark:hover:text-orange-400 disabled:opacity-30 disabled:cursor-not-allowed'
                        }`}
                      title={isTyping ? "Generation in progress..." : (isListening ? "Listening..." : "Voice input")}
                    >
                      <Mic className="h-5 w-5" strokeWidth={isListening ? 2.5 : 2} />
                    </button>
                    {isTyping ? (
                      <button
                        onClick={handleStopGeneration}
                        className="h-10 w-10 flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-colors"
                      >
                        <Square className="h-5 w-5 fill-current" />
                      </button>
                    ) : (
                      <button
                        onClick={handleSend}
                        disabled={!inputValue.trim()}
                        className="h-10 w-10 flex items-center justify-center bg-orange-500 hover:bg-orange-600 dark:bg-orange-600 dark:hover:bg-orange-500 text-white rounded-xl shadow-sm transition-all disabled:opacity-50 disabled:grayscale hover:scale-105 active:scale-95"
                      >
                        <Send className="h-5 w-5" strokeWidth={2.5} />
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}
