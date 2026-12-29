import React, { useState, useRef, useEffect } from "react"
import { Check, RotateCcw, AlertTriangle, Hand, MoveHorizontal } from "lucide-react"
import { motion, AnimatePresence } from "motion/react"
import { cn } from "@/lib/utils"
import { playSound, getVolume } from "@/lib/audio"

interface PassSimulatorProps {
  onComplete: () => void
  alreadyCompleted?: boolean
}

const PASS_STEPS = [
  { step: 0, letter: "P", name: "PULL", desc: "Pull the safety pin out of the handle." },
  { step: 1, letter: "A", name: "AIM", desc: "Aim the nozzle low at the base of the fire." },
  { step: 2, letter: "S", name: "SQUEEZE", desc: "Squeeze the top lever slowly and evenly." },
  { step: 3, letter: "S", name: "SWEEP", desc: "Swipe side-to-side across the base." },
]

export function PassSimulator({ onComplete, alreadyCompleted = false }: PassSimulatorProps) {
  const [passStep, setPassStep] = useState(0) // 0=Pull, 1=Aim, 2=Squeeze, 3=Sweep, 4=Extinguished
  const [pinPulled, setPinPulled] = useState(false)
  const [pinDragX, setPinDragX] = useState(0)
  const [isDraggingPin, setIsDraggingPin] = useState(false)
  const pinStartXRef = useRef(0)

  const [aimed, setAimed] = useState(false)
  const [aimFeedback, setAimFeedback] = useState<string | null>(null)
  const [pinBurstActive, setPinBurstActive] = useState(false)
  const [aimLockRipple, setAimLockRipple] = useState(false)
  const [hoseLift, setHoseLift] = useState(0) // 0 = holstered, 1 = smoothly raised & aimed
  const hoseAnimRef = useRef<number | null>(null)

  const [squeezed, setSqueezed] = useState(false)
  const [isPressingLever, setIsPressingLever] = useState(false)

  // Continuous real-time nozzle sweep state (-1 = far left of fire base, +1 = far right)
  const [sweepNorm, setSweepNorm] = useState(0)
  const [isSweeping, setIsSweeping] = useState(false)
  const [sprayActive, setSprayActive] = useState(false)
  const [fireHealth, setFireHealth] = useState(100) // 100 -> 0 continuously!
  const [sweepHint, setSweepHint] = useState<string | null>(null)

  const stageRef = useRef<HTMLDivElement>(null)
  const lastSwipeNormRef = useRef<number | null>(null)
  const fireHealthRef = useRef<number>(100)
  const completedSweepRef = useRef<boolean>(false)
  const lastButtonDirRef = useRef<"left" | "right" | null>(null)

  // ── Realistic Web Audio API Fire Extinguisher Sound Engine ──
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sprayNodesRef = useRef<{
    source: AudioBufferSourceNode
    masterGain: GainNode
    hissFilter: BiquadFilterNode
    roarFilter: BiquadFilterNode
    panner: StereoPannerNode | null
  } | null>(null)

  const getAudioCtx = (): AudioContext | null => {
    if (typeof window === "undefined") return null
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioCtx) return null
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx()
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }

  // Create a 2-second seamless stereo/mono white-noise buffer for pressurized gas & hiss
  const createNoiseBuffer = (ctx: AudioContext) => {
    const length = ctx.sampleRate * 2
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    // Slight pink-ish weighting mixed with crisp white noise for authentic pressurized discharge
    let b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.997 * b0 + white * 0.029
      b1 = 0.985 * b1 + white * 0.032
      b2 = 0.950 * b2 + white * 0.048
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.45) * 0.7))
    }
    return buffer
  }

  // Step 0 Sound: Red plastic tamper-seal snap + metallic brass pin pull
  const playPinSnapSound = () => {
    try {
      const vol = getVolume("games")
      if (vol <= 0) return
      const ctx = getAudioCtx()
      if (!ctx) return
      const now = ctx.currentTime

      // 1. Crisp plastic tamper-seal snap
      const snapSrc = ctx.createBufferSource()
      snapSrc.buffer = createNoiseBuffer(ctx)
      const snapFilter = ctx.createBiquadFilter()
      snapFilter.type = "highpass"
      snapFilter.frequency.setValueAtTime(1800, now)
      const snapGain = ctx.createGain()
      snapGain.gain.setValueAtTime(0.45 * vol, now)
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055)
      snapSrc.connect(snapFilter).connect(snapGain).connect(ctx.destination)
      snapSrc.start(now)
      snapSrc.stop(now + 0.06)

      // 2. Metallic brass ring clink/slide
      const osc = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const ringGain = ctx.createGain()
      osc.type = "triangle"
      osc2.type = "sine"
      osc.frequency.setValueAtTime(2150, now + 0.025)
      osc.frequency.exponentialRampToValueAtTime(2950, now + 0.12)
      osc2.frequency.setValueAtTime(3400, now + 0.025)
      ringGain.gain.setValueAtTime(0.001, now)
      ringGain.gain.linearRampToValueAtTime(0.18 * vol, now + 0.03)
      ringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
      osc.connect(ringGain)
      osc2.connect(ringGain)
      ringGain.connect(ctx.destination)
      osc.start(now + 0.02)
      osc2.start(now + 0.02)
      osc.stop(now + 0.19)
      osc2.stop(now + 0.19)
    } catch {}
  }

  // Step 1 Sound: Heavy rubber hose lock-on thump
  const playHoseLockSound = () => {
    try {
      const vol = getVolume("games")
      if (vol <= 0) return
      const ctx = getAudioCtx()
      if (!ctx) return
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(170, now)
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.11)
      gain.gain.setValueAtTime(0.28 * vol, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.13)
    } catch {}
  }

  // Start continuous pressurized fire extinguisher discharge (hiss + pressurized roar)
  const startSpraySound = (initialNorm = 0) => {
    try {
      const vol = getVolume("games")
      if (vol <= 0) return
      const ctx = getAudioCtx()
      if (!ctx) return
      if (sprayNodesRef.current) return // Already spraying

      const now = ctx.currentTime
      const source = ctx.createBufferSource()
      source.buffer = createNoiseBuffer(ctx)
      source.loop = true

      // Layer 1: High-pressure nozzle hiss (bandpass modulated by sweeping)
      const hissFilter = ctx.createBiquadFilter()
      hissFilter.type = "bandpass"
      hissFilter.frequency.setValueAtTime(2900, now)
      hissFilter.Q.setValueAtTime(0.95, now)

      const hissGain = ctx.createGain()
      hissGain.gain.setValueAtTime(0.65, now)

      // Layer 2: Deep pressurized gas roar through flared horn
      const roarFilter = ctx.createBiquadFilter()
      roarFilter.type = "lowpass"
      roarFilter.frequency.setValueAtTime(780, now)
      roarFilter.Q.setValueAtTime(1.2, now)

      const roarGain = ctx.createGain()
      roarGain.gain.setValueAtTime(0.85, now)

      // Master envelope with crisp valve-open "PSHHT!" transient
      const masterGain = ctx.createGain()
      masterGain.gain.setValueAtTime(0.001, now)
      masterGain.gain.linearRampToValueAtTime(0.58 * vol, now + 0.045)
      masterGain.gain.linearRampToValueAtTime(0.42 * vol, now + 0.16)

      const panner = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null
      if (panner) {
        panner.pan.setValueAtTime(Math.max(-0.55, Math.min(0.55, initialNorm * 0.45)), now)
      }

      source.connect(hissFilter).connect(hissGain).connect(masterGain)
      source.connect(roarFilter).connect(roarGain).connect(masterGain)

      if (panner) {
        masterGain.connect(panner).connect(ctx.destination)
      } else {
        masterGain.connect(ctx.destination)
      }

      source.start(now)
      sprayNodesRef.current = { source, masterGain, hissFilter, roarFilter, panner }
    } catch {}
  }

  // Modulate pressurized spray acoustics in real time as the nozzle sweeps side-to-side!
  const updateSpraySound = (norm: number, speed: number) => {
    const nodes = sprayNodesRef.current
    const ctx = audioCtxRef.current
    if (!nodes || !ctx) return
    const now = ctx.currentTime
    // Faster swipe creates a natural Doppler-like pressurized "WHOOSH" lift in frequency
    const speedBoost = Math.min(1, speed * 9)
    const hissFreq = 2400 + Math.abs(norm) * 650 + speedBoost * 1150
    const roarFreq = 680 + speedBoost * 420
    nodes.hissFilter.frequency.setTargetAtTime(hissFreq, now, 0.04)
    nodes.roarFilter.frequency.setTargetAtTime(roarFreq, now, 0.05)
    if (nodes.panner) {
      nodes.panner.pan.setTargetAtTime(Math.max(-0.6, Math.min(0.6, norm * 0.5)), now, 0.04)
    }
  }

  // Smoothly taper off pressurized discharge when lever/swipe is released
  const stopSpraySound = () => {
    const nodes = sprayNodesRef.current
    const ctx = audioCtxRef.current
    if (!nodes || !ctx) return
    sprayNodesRef.current = null
    try {
      const now = ctx.currentTime
      nodes.masterGain.gain.cancelScheduledValues(now)
      nodes.masterGain.gain.setValueAtTime(Math.max(0.001, nodes.masterGain.gain.value), now)
      nodes.masterGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16)
      nodes.roarFilter.frequency.setTargetAtTime(320, now, 0.06)
      nodes.source.stop(now + 0.18)
    } catch {}
  }

  // Ensure audio stops cleanly on unmount
  useEffect(() => {
    return () => {
      stopSpraySound()
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [])

  // Step 0: Trigger Pull Pin
  const completePullPin = () => {
    if (pinPulled || passStep !== 0) return
    playPinSnapSound()
    setPinPulled(true)
    setPinBurstActive(true)
    setPinDragX(54)
    setTimeout(() => setPinBurstActive(false), 520)
    setTimeout(() => {
      setPassStep(1)
    }, 600)
  }

  const handlePinPointerDown = (e: React.PointerEvent) => {
    if (pinPulled || passStep !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDraggingPin(true)
    pinStartXRef.current = e.clientX
  }

  const handlePinPointerMove = (e: React.PointerEvent) => {
    if (!isDraggingPin || pinPulled) return
    const delta = Math.max(0, Math.min(54, e.clientX - pinStartXRef.current))
    setPinDragX(delta)
    if (delta >= 34) {
      setIsDraggingPin(false)
      completePullPin()
    }
  }

  const handlePinPointerUp = () => {
    if (!isDraggingPin) return
    setIsDraggingPin(false)
    completePullPin()
  }

  // Step 1: Aim at base vs flames
  const handleAimTooHigh = () => {
    if (passStep !== 1 || aimed) return
    setAimFeedback("Too high! Aim lower at the BASE of the fire, not the flames.")
    setTimeout(() => setAimFeedback(null), 2600)
  }

  const handleAimAtBase = () => {
    if (passStep !== 1 || aimed) return
    playHoseLockSound()
    setAimFeedback(null)
    setAimed(true)
    setAimLockRipple(true)
    setTimeout(() => setAimLockRipple(false), 620)
    setTimeout(() => {
      setPassStep(2)
    }, 650)
  }

  // Step 2: Squeeze Lever
  const handleSqueezeLever = () => {
    if (passStep !== 2 || squeezed) return
    startSpraySound(0)
    setIsPressingLever(true)
    setSqueezed(true)
    setSprayActive(true)
    setTimeout(() => {
      stopSpraySound()
      setPassStep(3)
      setSprayActive(false)
    }, 750)
  }

  // Apply continuous fire extinguishing based on horizontal sweep travel
  const applySweepDelta = (newNorm: number) => {
    if (completedSweepRef.current) return
    const clamped = Math.max(-1, Math.min(1, newNorm))
    setSweepNorm(clamped)

    if (lastSwipeNormRef.current !== null) {
      const travel = Math.abs(clamped - lastSwipeNormRef.current)
      updateSpraySound(clamped, travel)
      if (travel > 0.015) {
        setSweepHint(null)
        // ~4.5 full sweeps across [-1, 1] (total travel ~9 units) puts fire from 100 -> 0 smoothly
        const drain = travel * 16.5
        const nextHealth = Math.max(0, fireHealthRef.current - drain)
        fireHealthRef.current = nextHealth
        setFireHealth(Math.round(nextHealth))

        if (nextHealth <= 0 && !completedSweepRef.current) {
          completedSweepRef.current = true
          setIsSweeping(false)
          stopSpraySound()
          try {
            playSound("/sounds/win.mp3", "games")
          } catch {}
          setTimeout(() => {
            setPassStep(4)
            setSprayActive(false)
            setSweepNorm(0)
            onComplete()
          }, 550)
        }
      }
    }
    lastSwipeNormRef.current = clamped
  }

  // Convert pointer X on the stage (or bottom sweep rail) to [-1, 1] across the fire base
  const mapStageClientXToNorm = (clientX: number, rect: DOMRect, isRail = false) => {
    if (isRail) {
      const pct = (clientX - rect.left) / rect.width
      return Math.max(-1, Math.min(1, pct * 2 - 1))
    }
    // On the 600-wide SVG, the fire base sits around x=350..510 (roughly 52%..88% of stage width),
    // but allow forgiving sweeping anywhere across the right half (42%..92%) so kids can swipe freely!
    const pct = (clientX - rect.left) / rect.width
    const normalized = ((pct - 0.42) / (0.92 - 0.42)) * 2 - 1
    return Math.max(-1, Math.min(1, normalized))
  }

  const handleStagePointerDown = (e: React.PointerEvent) => {
    if (passStep !== 3 || completedSweepRef.current || !stageRef.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsSweeping(true)
    setSprayActive(true)
    const rect = stageRef.current.getBoundingClientRect()
    const norm = mapStageClientXToNorm(e.clientX, rect, false)
    startSpraySound(norm)
    lastSwipeNormRef.current = norm
    setSweepNorm(norm)
  }

  const handleStagePointerMove = (e: React.PointerEvent) => {
    if (passStep !== 3 || !isSweeping || completedSweepRef.current || !stageRef.current) return
    const rect = stageRef.current.getBoundingClientRect()
    const norm = mapStageClientXToNorm(e.clientX, rect, false)
    applySweepDelta(norm)
  }

  const handleStagePointerUp = () => {
    if (!isSweeping) return
    setIsSweeping(false)
    setSprayActive(false)
    stopSpraySound()
    lastSwipeNormRef.current = null
    if (fireHealthRef.current > 0 && passStep === 3) {
      setSweepHint("Keep swiping left & right across the fire base!")
    }
  }

  // Accessible quick-sweep buttons for keyboard or single-tap users
  const triggerDirectionalSweep = (dir: "left" | "right") => {
    if (passStep !== 3 || completedSweepRef.current) return
    if (lastButtonDirRef.current === dir) return
    lastButtonDirRef.current = dir
    setSprayActive(true)
    startSpraySound(sweepNorm)

    const startNorm = sweepNorm
    const targetNorm = dir === "left" ? -0.92 : 0.92
    const steps = 12
    let step = 0
    lastSwipeNormRef.current = startNorm

    const interval = setInterval(() => {
      step++
      const t = step / steps
      const eased = startNorm + (targetNorm - startNorm) * t
      applySweepDelta(eased)
      if (step >= steps || completedSweepRef.current) {
        clearInterval(interval)
        setTimeout(() => {
          if (!isSweeping) {
            setSprayActive(false)
            stopSpraySound()
          }
        }, 160)
      }
    }, 28)
  }

  const handleReset = () => {
    stopSpraySound()
    setPassStep(0)
    setPinPulled(false)
    setPinDragX(0)
    setIsDraggingPin(false)
    setAimed(false)
    setAimFeedback(null)
    setSqueezed(false)
    setIsPressingLever(false)
    setSweepNorm(0)
    setIsSweeping(false)
    setSprayActive(false)
    setFireHealth(100)
    setSweepHint(null)
    setPinBurstActive(false)
    setAimLockRipple(false)
    fireHealthRef.current = 100
    lastSwipeNormRef.current = null
    completedSweepRef.current = false
    lastButtonDirRef.current = null
  }

  // Smooth spring interpolation for lifting the rubber hose out of its holster across all browsers
  const isHoseAimed = passStep >= 2 || aimed
  useEffect(() => {
    if (hoseAnimRef.current) cancelAnimationFrame(hoseAnimRef.current)
    const target = isHoseAimed ? 1 : 0
    const startVal = hoseLift
    if (Math.abs(target - startVal) < 0.005) {
      setHoseLift(target)
      return
    }
    const startTime = performance.now()
    const duration = target === 1 ? 460 : 320
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      // Out-back spring curve on lift, smooth ease-out on holster return
      const eased =
        target === 1
          ? 1 + 1.45 * Math.pow(t - 1, 3) + 0.45 * Math.pow(t - 1, 2)
          : 1 - Math.pow(1 - t, 3)
      setHoseLift(startVal + (target - startVal) * eased)
      if (t < 1) {
        hoseAnimRef.current = requestAnimationFrame(tick)
      } else {
        setHoseLift(target)
      }
    }
    hoseAnimRef.current = requestAnimationFrame(tick)
    return () => {
      if (hoseAnimRef.current) cancelAnimationFrame(hoseAnimRef.current)
    }
  }, [isHoseAimed])

  // ── Exact Physics Geometry for Hose, Nozzle, & Spray Cone ──

  // Fire base spans x=380..480 centered at (430, 220) in 600x340 SVG space
  const impactX = 430 + sweepNorm * 52
  const impactY = 221 + sweepNorm * 5 // slight perspective tilt left-to-right

  // Nozzle pivot inside extinguisher local coordinates (interpolates smoothly via hoseLift!)
  const aimedNozzleX = 140 + sweepNorm * 10
  const aimedNozzleY = 122 + sweepNorm * 8
  const nozzleLocalX = 96 + (aimedNozzleX - 96) * hoseLift
  const nozzleLocalY = 200 + (aimedNozzleY - 200) * hoseLift
  const nozzleWorldX = 82 + nozzleLocalX
  const nozzleWorldY = 54 + nozzleLocalY

  // Compute exact angle in degrees so flared horn nozzle points directly at (impactX, impactY)
  const dx = impactX - (82 + aimedNozzleX)
  const dy = impactY - (54 + aimedNozzleY)
  const aimedAngleRad = Math.atan2(dy, dx)
  const aimedAngleDeg = (aimedAngleRad * 180) / Math.PI
  const nozzleAngleDeg = 94 + (aimedAngleDeg - 94) * hoseLift
  const nozzleAngleRad = (nozzleAngleDeg * Math.PI) / 180

  // Smooth cubic Bezier control points for flexible rubber hose
  const hoseCp1X = 106 + (110 + sweepNorm * 6 - 106) * hoseLift
  const hoseCp1Y = 54 + (56 - 54) * hoseLift
  const hoseCp2X = 104 + (108 + sweepNorm * 8 - 104) * hoseLift
  const hoseCp2Y = 148 + (116 + sweepNorm * 4 - 148) * hoseLift
  const hosePathD = `M 74 52 C ${hoseCp1X.toFixed(1)} ${hoseCp1Y.toFixed(1)}, ${hoseCp2X.toFixed(1)} ${hoseCp2Y.toFixed(1)}, ${nozzleLocalX.toFixed(1)} ${nozzleLocalY.toFixed(1)}`

  // Exact mouth tip of the 18px-long horn nozzle in world SVG coords
  const hornLen = 18
  const tipX = nozzleWorldX + Math.cos(nozzleAngleRad) * hornLen
  const tipY = nozzleWorldY + Math.sin(nozzleAngleRad) * hornLen

  // Perpendicular unit vector for accurate spray cone spread at impact point
  const dist = Math.hypot(impactX - tipX, impactY - tipY) || 1
  const perpX = -(impactY - tipY) / dist
  const perpY = (impactX - tipX) / dist
  const coneHalfWidth = 25

  const coneP1X = tipX + perpX * 4
  const coneP1Y = tipY + perpY * 4
  const coneP2X = impactX + perpX * coneHalfWidth
  const coneP2Y = impactY + perpY * coneHalfWidth
  const coneP3X = impactX - perpX * coneHalfWidth
  const coneP3Y = impactY - perpY * coneHalfWidth
  const coneP4X = tipX - perpX * 4
  const coneP4Y = tipY - perpY * 4

  const powderCoverage = Math.min(1, (100 - fireHealth) / 100)
  const fireScale = Math.max(0, fireHealth / 100)

  return (
    <>
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
      {/* Left Side: PASS Step Checklist (flush top-to-bottom with simulator) */}
      <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-2.5 sm:gap-3">
        {PASS_STEPS.map((s) => {
          const isActive = passStep === s.step
          const isDone = passStep > s.step
          return (
            <motion.div
              key={s.step}
              animate={isActive ? { scale: 1.015 } : { scale: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              className={cn(
                "flex items-center gap-3 px-3.5 py-3 sm:px-4 sm:py-3.5 rounded-2xl border text-left transition-colors duration-200",
                isActive
                  ? "bg-amber-400 border-amber-500 text-slate-950 shadow-sm"
                  : isDone
                    ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
                    : "bg-slate-50/90 dark:bg-slate-800/50 border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-200"
              )}
            >
              <motion.div
                key={isDone ? "done" : "letter"}
                initial={isDone ? { scale: 0.4, rotate: -25 } : false}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 520, damping: 18 }}
                className={cn(
                  "h-9 w-9 rounded-full flex items-center justify-center font-black text-sm shrink-0 transition-colors",
                  isActive
                    ? "bg-slate-950 text-amber-400"
                    : isDone
                      ? "bg-emerald-500 text-white"
                      : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300"
                )}
              >
                {isDone ? <Check className="h-4 w-4 stroke-[3]" /> : s.letter}
              </motion.div>
              <div className="min-w-0">
                <div className="text-xs sm:text-[13px] uppercase tracking-wider leading-tight font-extrabold">
                  {s.name}
                </div>
                <div
                  className={cn(
                    "text-[11px] sm:text-xs font-medium mt-0.5 leading-snug hidden sm:block",
                    isActive
                      ? "text-slate-900/85 font-semibold"
                      : isDone
                        ? "text-emerald-700/85 dark:text-emerald-300/80"
                        : "text-slate-500 dark:text-slate-400"
                  )}
                >
                  {s.desc}
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Right Side: Realistic Interactive Simulator Window */}
      <div className="lg:col-span-8 flex flex-col justify-between bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg">
        {/* Realistic Room & Extinguisher Interactive Stage */}
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          className={cn(
            "relative w-full aspect-[16/10] sm:aspect-[16/9] min-h-[260px] select-none overflow-hidden touch-none",
            passStep === 3 && (isSweeping ? "cursor-grabbing" : "cursor-ew-resize")
          )}
        >
          {/* SVG Realistic Room + Extinguisher + Burning Bin Scene */}
          <svg
            viewBox="0 0 600 340"
            className="w-full h-full block"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="Realistic fire extinguisher PASS method simulation"
          >
            <defs>
              {/* Indoor Room Wall & Floor Gradients */}
              <linearGradient id="passWallGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <linearGradient id="passFloorGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="100%" stopColor="#1e293b" />
              </linearGradient>
              {/* Ambient Fire Glow on Wall & Floor */}
              <radialGradient id="fireAmbientGlow" cx="72%" cy="62%" r="48%">
                <stop offset="0%" stopColor="#fb923c" stopOpacity={0.42 * fireScale} />
                <stop offset="50%" stopColor="#ea580c" stopOpacity={0.16 * fireScale} />
                <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
              </radialGradient>

              {/* Realistic 3D Metallic Red Extinguisher Cylinder */}
              <linearGradient id="tankRed3D" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7f1d1d" />
                <stop offset="18%" stopColor="#b91c1c" />
                <stop offset="34%" stopColor="#ef4444" />
                <stop offset="46%" stopColor="#fca5a5" />
                <stop offset="54%" stopColor="#dc2626" />
                <stop offset="82%" stopColor="#991b1b" />
                <stop offset="100%" stopColor="#450a0a" />
              </linearGradient>
              <linearGradient id="chromeMetal" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="35%" stopColor="#cbd5e1" />
                <stop offset="55%" stopColor="#f8fafc" />
                <stop offset="80%" stopColor="#64748b" />
                <stop offset="100%" stopColor="#1e293b" />
              </linearGradient>
              <linearGradient id="brassMetal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="45%" stopColor="#eab308" />
                <stop offset="100%" stopColor="#854d0e" />
              </linearGradient>
              <linearGradient id="binMetal" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="30%" stopColor="#64748b" />
                <stop offset="60%" stopColor="#475569" />
                <stop offset="100%" stopColor="#1e293b" />
              </linearGradient>
              <linearGradient id="sprayConeGrad" x1="0" y1="0.5" x2="1" y2="0.5">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                <stop offset="55%" stopColor="#e2e8f0" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#f8fafc" stopOpacity="0.18" />
              </linearGradient>
              <radialGradient id="flameOuter" cx="50%" cy="75%" r="65%">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="45%" stopColor="#f97316" />
                <stop offset="85%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#991b1b" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="flameInner" cx="50%" cy="80%" r="55%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="45%" stopColor="#fef08a" />
                <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
              </radialGradient>
              <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="sprayBlur" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" />
              </filter>
            </defs>

            {/* 1. Background Room Wall */}
            <rect x="0" y="0" width="600" height="238" fill="url(#passWallGrad)" />
            <line x1="0" y1="234" x2="600" y2="234" stroke="#475569" strokeWidth="6" />
            <line x1="0" y1="237" x2="600" y2="237" stroke="#0f172a" strokeWidth="2" />

            {/* 2. Perspective Floor */}
            <rect x="0" y="238" width="600" height="102" fill="url(#passFloorGrad)" />
            <g stroke="#475569" strokeOpacity="0.28" strokeWidth="1">
              <line x1="0" y1="265" x2="600" y2="265" />
              <line x1="0" y1="298" x2="600" y2="298" />
              <line x1="120" y1="238" x2="40" y2="340" />
              <line x1="250" y1="238" x2="215" y2="340" />
              <line x1="380" y1="238" x2="415" y2="340" />
              <line x1="500" y1="238" x2="575" y2="340" />
            </g>

            {/* 3. Dynamic Ambient Firelight on Room */}
            <rect x="0" y="0" width="600" height="340" fill="url(#fireAmbientGlow)" />

            {/* Safe Stand-Back Distance Marker */}
            <g opacity="0.55">
              <line x1="195" y1="296" x2="365" y2="296" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 5" />
              <text x="280" y="311" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="800" letterSpacing="1.2">
                SAFE DISTANCE (6–8 FT)
              </text>
            </g>

            {/* 4. REALISTIC METAL WASTEBASKET & FIRE (Right Side) */}
            <g transform="translate(385, 112)">
              {/* Ground Cast Shadow */}
              <ellipse cx="45" cy="166" rx="54" ry="12" fill="#020617" opacity="0.6" />

              {/* Rising Smoke Wisps */}
              {fireHealth > 0 && (
                <g opacity={fireHealth > 40 ? 0.45 : 0.35}>
                  <circle cx="38" cy="14" r="14" fill="#475569" filter="url(#sprayBlur)" className="pass-smoke-1" />
                  <circle cx="56" cy="2" r="18" fill="#334155" filter="url(#sprayBlur)" className="pass-smoke-2" />
                  <circle cx="44" cy="-10" r="12" fill="#64748b" filter="url(#sprayBlur)" className="pass-smoke-3" />
                </g>
              )}
              {fireHealth === 0 && (
                <g opacity="0.45">
                  <circle cx="42" cy="70" r="10" fill="#e2e8f0" filter="url(#sprayBlur)" className="pass-smoke-1" />
                  <circle cx="52" cy="54" r="12" fill="#cbd5e1" filter="url(#sprayBlur)" className="pass-smoke-2" />
                </g>
              )}

              {/* Layered Realistic Flames (scaled smoothly by fireHealth + deflected by spray blast!) */}
              <g
                transform={`translate(45, 108) scale(${fireScale}, ${sprayActive ? fireScale * 0.84 : fireScale}) skewX(${sprayActive ? 14 : 0}) translate(-45, -108)`}
                style={{ transition: isSweeping ? "transform 0.1s linear" : "transform 0.35s ease-out", opacity: fireHealth > 0 ? 1 : 0 }}
              >
                <ellipse cx="45" cy="78" rx="44" ry="48" fill="url(#flameOuter)" opacity="0.55" />
                <path
                  d="M20 112 C6 88, 12 52, 30 34 C25 58, 36 62, 34 80 C44 64, 42 42, 46 18 C58 44, 72 56, 66 84 C76 72, 78 58, 72 48 C86 68, 84 96, 68 112 Z"
                  fill="url(#flameOuter)"
                  className="pass-flame-main"
                />
                <path
                  d="M28 112 C19 92, 26 66, 44 42 C49 62, 60 68, 56 88 C64 78, 66 66, 63 58 C72 74, 70 98, 58 112 Z"
                  fill="#fb923c"
                  opacity="0.9"
                  className="pass-flame-mid"
                />
                <path
                  d="M35 112 C31 98, 36 80, 46 66 C52 80, 58 92, 53 112 Z"
                  fill="url(#flameInner)"
                  className="pass-flame-core"
                />
                <circle cx="28" cy="40" r="2.2" fill="#fde047" className="pass-ember-1" />
                <circle cx="60" cy="30" r="1.8" fill="#fb923c" className="pass-ember-2" />
                <circle cx="48" cy="18" r="2" fill="#fef08a" className="pass-ember-3" />
              </g>

              {/* Burning Fuel at Top Rim of Bin */}
              <g>
                <ellipse cx="45" cy="108" rx="34" ry="8" fill="#1c1917" />
                <path d="M22 108 L42 97 L55 104 L34 113 Z" fill="#292524" stroke="#44403c" strokeWidth="1" />
                <path d="M40 105 L66 96 L72 105 L48 113 Z" fill="#1c1917" stroke="#57534e" strokeWidth="1" />
                <ellipse
                  cx="45"
                  cy="107"
                  rx="24"
                  ry="5"
                  fill="#ef4444"
                  opacity={0.75 * fireScale}
                  filter="url(#softGlow)"
                />
                {/* Dry-chemical white powder residue coating fuel */}
                {powderCoverage > 0 && (
                  <g opacity={powderCoverage * 0.92}>
                    <ellipse cx="45" cy="108" rx="31" ry="7" fill="#f1f5f9" />
                    <ellipse cx="36" cy="106" rx="14" ry="4" fill="#ffffff" />
                    <ellipse cx="56" cy="109" rx="15" ry="4" fill="#e2e8f0" />
                  </g>
                )}
              </g>

              {/* Ribbed Steel Wastebasket Body */}
              <path d="M10 108 L18 164 C19 169 71 169 72 164 L80 108 Z" fill="url(#binMetal)" stroke="#1e293b" strokeWidth="2" />
              <ellipse cx="45" cy="108" rx="36" ry="7" fill="none" stroke="#94a3b8" strokeWidth="3" />
              <line x1="25" y1="115" x2="29" y2="161" stroke="#1e293b" strokeOpacity="0.45" strokeWidth="2" />
              <line x1="45" y1="116" x2="45" y2="163" stroke="#1e293b" strokeOpacity="0.45" strokeWidth="2" />
              <line x1="65" y1="115" x2="61" y2="161" stroke="#1e293b" strokeOpacity="0.45" strokeWidth="2" />
              {powderCoverage > 0.2 && (
                <ellipse cx="45" cy="167" rx="44" ry="7" fill="#e2e8f0" opacity={powderCoverage * 0.45} filter="url(#sprayBlur)" />
              )}

              {/* STEP 1 AIMING TARGETS */}
              {passStep === 1 && !aimed && (
                <g>
                  <rect
                    x="10"
                    y="12"
                    width="70"
                    height="78"
                    rx="16"
                    fill="transparent"
                    className="cursor-pointer"
                    onClick={handleAimTooHigh}
                  />
                  <g onClick={handleAimAtBase} className="cursor-pointer">
                    <rect
                      x="-2"
                      y="90"
                      width="94"
                      height="38"
                      rx="12"
                      fill="#fbbf24"
                      fillOpacity="0.22"
                      stroke="#fbbf24"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                      className="animate-pulse"
                    />
                    <circle cx="45" cy="109" r="9" fill="none" stroke="#fde047" strokeWidth="2" />
                    <circle cx="45" cy="109" r="3" fill="#fde047" />
                    <rect x="-12" y="132" width="114" height="22" rx="11" fill="#f59e0b" />
                    <text x="45" y="146.5" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="900" letterSpacing="0.8">
                      TAP BASE OF FIRE
                    </text>
                  </g>
                </g>
              )}

              {/* Aim Lock-On Expanding Target Ripple */}
              {aimLockRipple && (
                <g transform="translate(45, 109)">
                  <circle cx="0" cy="0" r="14" fill="none" stroke="#fde047" strokeWidth="3" className="pass-lock-ripple" />
                  <circle cx="0" cy="0" r="6" fill="#fde047" opacity="0.9" />
                </g>
              )}

              {/* STEP 3 LIVE SWIPE TRACK DIRECTLY OVER FIRE BASE */}
              {passStep === 3 && fireHealth > 0 && (
                <g>
                  {/* Curved swipe guide arc across the base */}
                  <line
                    x1="-8"
                    y1="112"
                    x2="98"
                    y2="112"
                    stroke="#fbbf24"
                    strokeWidth="3"
                    strokeDasharray="6 5"
                    opacity={isSweeping ? 0.45 : 0.85}
                  />
                  {/* Left & Right arrow chevrons */}
                  <path d="M -6 106 L -14 112 L -6 118" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M 96 106 L 104 112 L 96 118" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  {/* Live Reticle tracking exact nozzle aim on the base */}
                  <g transform={`translate(${45 + sweepNorm * 52}, ${109 + sweepNorm * 5})`}>
                    <circle
                      cx="0"
                      cy="0"
                      r={isSweeping ? 11 : 14}
                      fill={isSweeping ? "#fbbf24" : "#f59e0b"}
                      fillOpacity={isSweeping ? 0.25 : 0.35}
                      stroke="#fde047"
                      strokeWidth="2.5"
                    />
                    <circle cx="0" cy="0" r="3.5" fill="#ffffff" />
                  </g>
                  {/* Prompt badge before first swipe */}
                  {!isSweeping && (
                    <g transform="translate(-14, 178)">
                      <rect x="0" y="0" width="118" height="22" rx="11" fill="#f59e0b" />
                      <text x="59" y="14.5" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="900" letterSpacing="0.7">
                        ◀ SWIPE TO SWEEP ▶
                      </text>
                    </g>
                  )}
                </g>
              )}
            </g>

            {/* 5. AIMING GUIDE (Step 1 aimed -> Step 2, animated marching dashes) */}
            {(aimed || passStep === 2) && !sprayActive && hoseLift > 0.7 && (
              <line
                x1={tipX}
                y1={tipY}
                x2={impactX}
                y2={impactY}
                stroke="#fbbf24"
                strokeWidth="2.5"
                strokeDasharray="7 6"
                opacity="0.78"
                className="pass-aim-flow"
              />
            )}

            {/* 6. PRESSURIZED DRY-CHEMICAL POWDER STREAM (Real-time 1:1 tracking + flying particles!) */}
            {sprayActive && (
              <g>
                {/* Pressurized cone jet connected directly from nozzle mouth to live impact spot */}
                <polygon
                  points={`${coneP1X},${coneP1Y} ${coneP2X},${coneP2Y} ${coneP3X},${coneP3Y} ${coneP4X},${coneP4Y}`}
                  fill="url(#sprayConeGrad)"
                  filter="url(#sprayBlur)"
                  className="pass-spray-pulse"
                />
                {/* Muzzle exit burst puff */}
                <circle cx={tipX + (impactX - tipX) * 0.06} cy={tipY + (impactY - tipY) * 0.06} r="9" fill="#ffffff" opacity="0.88" filter="url(#sprayBlur)" />
                {/* High-velocity central core stream */}
                <line
                  x1={tipX}
                  y1={tipY}
                  x2={impactX}
                  y2={impactY}
                  stroke="#ffffff"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  opacity="0.92"
                  strokeDasharray="16 8"
                  className="pass-stream-dash"
                />
                {/* Secondary swirling mist filament */}
                <line
                  x1={tipX}
                  y1={tipY}
                  x2={impactX + perpX * 8}
                  y2={impactY + perpY * 8}
                  stroke="#e2e8f0"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  opacity="0.65"
                  strokeDasharray="8 14"
                  className="pass-stream-dash-fast"
                />
                <line
                  x1={tipX}
                  y1={tipY}
                  x2={impactX - perpX * 9}
                  y2={impactY - perpY * 9}
                  stroke="#f8fafc"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.6"
                  strokeDasharray="6 16"
                  className="pass-stream-dash-fast"
                />
                {/* Billowing dry-chemical powder cloud at exact live impact spot */}
                <g transform={`translate(${impactX}, ${impactY})`}>
                  <circle cx="0" cy="0" r="24" fill="#ffffff" opacity="0.86" filter="url(#sprayBlur)" className="pass-cloud-1" />
                  <circle cx="17" cy="-10" r="18" fill="#f1f5f9" opacity="0.78" filter="url(#sprayBlur)" className="pass-cloud-2" />
                  <circle cx="-15" cy="7" r="16" fill="#e2e8f0" opacity="0.72" filter="url(#sprayBlur)" className="pass-cloud-1" />
                  <circle cx="8" cy="9" r="12" fill="#ffffff" opacity="0.68" filter="url(#sprayBlur)" className="pass-cloud-2" />
                </g>
              </g>
            )}

            {/* 7. REALISTIC 3D METALLIC FIRE EXTINGUISHER (Left Side, subtle pressurized recoil!) */}
            <g transform="translate(82, 54)">
              <g className={cn(sprayActive && "pass-tank-recoil")}>
              {/* Ground Cast Shadow */}
              <ellipse cx="52" cy="236" rx="46" ry="10" fill="#020617" opacity="0.65" />

              {/* Flexible Black Rubber Discharge Hose (smooth cross-browser swing + real-time sweep!) */}
              <path
                d={hosePathD}
                fill="none"
                stroke="#0f172a"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d={hosePathD}
                fill="none"
                stroke="#334155"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.55"
              />
              {/* Crimped Brass Ferrule */}
              <rect x="69" y="45" width="11" height="14" rx="2" fill="url(#brassMetal)" stroke="#713f12" strokeWidth="1" />

              {/* Flared Discharge Horn Nozzle (rotates smoothly to point dead-on at live impact spot!) */}
              <g transform={`translate(${nozzleLocalX.toFixed(1)}, ${nozzleLocalY.toFixed(1)}) rotate(${nozzleAngleDeg.toFixed(1)})`}>
                <path d="M 0 -5 L 18 -11 L 18 11 L 0 5 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
                <ellipse cx="18" cy="0" rx="3" ry="11" fill="#020617" stroke="#64748b" strokeWidth="1" />
                {passStep === 1 && !aimed && (
                  <circle cx="18" cy="0" r="14" fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" className="animate-pulse" />
                )}
              </g>

              {/* Rolled Steel Base Foot Ring */}
              <path d="M 16 218 L 88 218 L 85 232 C 85 236 19 236 19 232 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />

              {/* Main Glossy Cylindrical Red Tank Body */}
              <path
                d="M 16 96 C 16 68, 30 62, 52 62 C 74 62, 88 68, 88 96 L 88 216 C 88 224, 16 224, 16 216 Z"
                fill="url(#tankRed3D)"
                stroke="#450a0a"
                strokeWidth="2"
              />
              <path
                d="M 24 88 C 26 72, 36 67, 52 67 C 66 67, 74 71, 78 82"
                fill="none"
                stroke="#fecaca"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.45"
              />
              <rect x="38" y="76" width="7" height="138" rx="3.5" fill="#ffffff" opacity="0.22" />

              {/* Authentic Commercial ABC Label */}
              <g>
                <rect x="24" y="108" width="56" height="78" rx="5" fill="#f8fafc" stroke="#991b1b" strokeWidth="1.2" opacity="0.96" />
                <rect x="24" y="108" width="56" height="17" rx="4" fill="#b91c1c" />
                <text x="52" y="119.5" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="900" letterSpacing="0.8">
                  ABC FIRE
                </text>
                <text x="52" y="135" textAnchor="middle" fill="#1e293b" fontSize="6" fontWeight="900" letterSpacing="0.5">
                  DRY CHEMICAL
                </text>
                <rect x="30" y="141" width="44" height="14" rx="2.5" fill="#fef3c7" stroke="#f59e0b" strokeWidth="0.8" />
                <text x="52" y="150.5" textAnchor="middle" fill="#92400e" fontSize="7" fontWeight="900" letterSpacing="1.2">
                  P · A · S · S
                </text>
                <g transform="translate(30, 161)">
                  <rect x="0" y="0" width="12" height="12" rx="2" fill="#16a34a" />
                  <text x="6" y="9" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900">A</text>
                  <rect x="16" y="0" width="12" height="12" rx="2" fill="#dc2626" />
                  <text x="22" y="9" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900">B</text>
                  <rect x="32" y="0" width="12" height="12" rx="2" fill="#2563eb" />
                  <text x="38" y="9" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="900">C</text>
                </g>
                <rect x="24" y="108" width="56" height="78" rx="5" fill="url(#tankRed3D)" opacity="0.14" />
              </g>

              {/* Neck Collar & Valve Assembly */}
              <rect x="38" y="54" width="28" height="11" rx="3" fill="url(#chromeMetal)" stroke="#334155" strokeWidth="1.2" />
              <rect x="42" y="34" width="22" height="22" rx="4" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />

              {/* Pressure Gauge Dial */}
              <g transform="translate(52, 63)">
                <circle cx="0" cy="0" r="10.5" fill="url(#chromeMetal)" stroke="#1e293b" strokeWidth="1.5" />
                <circle cx="0" cy="0" r="8" fill="#ffffff" />
                <path d="M -5.5 3 A 6.5 6.5 0 0 1 -2 -6" fill="none" stroke="#ef4444" strokeWidth="2.5" />
                <path d="M -2 -6 A 6.5 6.5 0 0 1 2 -6" fill="none" stroke="#16a34a" strokeWidth="2.8" />
                <path d="M 2 -6 A 6.5 6.5 0 0 1 5.5 3" fill="none" stroke="#ef4444" strokeWidth="2.5" />
                <line
                  x1="0"
                  y1="1"
                  x2={sprayActive ? "-1.8" : "0"}
                  y2="-5.5"
                  stroke="#0f172a"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <circle cx="0" cy="1" r="1.5" fill="#0f172a" />
              </g>

              {/* Fixed Lower Carry Handle */}
              <path
                d="M 42 42 L 6 44 C 2 44 2 52 7 52 L 42 50 Z"
                fill="#1e293b"
                stroke="#0f172a"
                strokeWidth="1.5"
              />

              {/* Pivoting Upper Operating Squeeze Lever (stays depressed while spraying!) */}
              <g
                transform={
                  squeezed || isPressingLever || sprayActive
                    ? "translate(46, 36) rotate(-13) translate(-46, -36)"
                    : "translate(46, 36) rotate(4) translate(-46, -36)"
                }
                style={{ transition: "transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
                onClick={handleSqueezeLever}
                className={cn(passStep === 2 && !squeezed && "cursor-pointer")}
              >
                <path
                  d="M 48 34 L 4 20 C 0 19 -1 27 4 29 L 46 40 Z"
                  fill={passStep === 2 && !squeezed ? "#fbbf24" : "#475569"}
                  stroke={passStep === 2 && !squeezed ? "#b45309" : "#0f172a"}
                  strokeWidth="1.8"
                  className={cn(passStep === 2 && !squeezed && "animate-pulse")}
                />
                <circle cx="48" cy="36" r="3" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1" />
                {passStep === 2 && !squeezed && (
                  <text x="16" y="10" textAnchor="middle" fill="#fde047" fontSize="9.5" fontWeight="900">
                    ↓ SQUEEZE
                  </text>
                )}
              </g>

              {/* Red Plastic Tamper Seal */}
              {!pinPulled && (
                <path
                  d="M 55 34 Q 68 25 74 37"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="2.2"
                  strokeDasharray="3 1"
                />
              )}

              {/* Snapping Red Plastic Tamper Seal Debris + Spark when pin breaks free! */}
              {pinBurstActive && (
                <g transform="translate(66, 33)">
                  <line x1="0" y1="0" x2="-9" y2="-11" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" className="pass-seal-snap-1" />
                  <line x1="2" y1="2" x2="10" y2="-9" stroke="#f87171" strokeWidth="2.2" strokeLinecap="round" className="pass-seal-snap-2" />
                  <circle cx="0" cy="0" r="8" fill="none" stroke="#fde047" strokeWidth="2" className="pass-lock-ripple" />
                </g>
              )}

              {/* Brass Safety Pull-Pin & Ring */}
              <g
                transform={`translate(${pinDragX}, 0)`}
                style={{
                  transition: isDraggingPin ? "none" : "transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.45s ease",
                  opacity: pinPulled && passStep > 0 ? 0 : 1,
                }}
                onPointerDown={handlePinPointerDown}
                onPointerMove={handlePinPointerMove}
                onPointerUp={handlePinPointerUp}
                className={cn(passStep === 0 && !pinPulled && "cursor-grab active:cursor-grabbing")}
              >
                {passStep === 0 && !pinPulled && (
                  <rect x="44" y="12" width="76" height="50" rx="14" fill="transparent" />
                )}
                <rect x="46" y="34.5" width="32" height="4.5" rx="2" fill="url(#brassMetal)" stroke="#713f12" strokeWidth="0.8" />
                <circle
                  cx="89"
                  cy="36.5"
                  r="13"
                  fill="none"
                  stroke="url(#brassMetal)"
                  strokeWidth="4.5"
                  filter={passStep === 0 && !pinPulled ? "url(#softGlow)" : undefined}
                />
                {passStep === 0 && !pinPulled && (
                  <>
                    <circle cx="89" cy="36.5" r="20" fill="none" stroke="#fde047" strokeWidth="2" strokeDasharray="4 4" className="animate-spin" style={{ transformOrigin: "89px 36.5px", animationDuration: "6s" }} />
                    <g transform="translate(114, 27)" className="pass-pin-nudge">
                      <rect x="0" y="0" width="84" height="22" rx="11" fill="#f59e0b" />
                      <text x="42" y="14.5" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="900" letterSpacing="0.6">
                        PULL PIN →
                      </text>
                    </g>
                  </>
                )}
              </g>
              </g>
            </g>
          </svg>

          {/* Aim-Too-High Real-Life Coaching Toast inside Stage */}
          <AnimatePresence>
            {aimFeedback && (
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.94 }}
                transition={{ type: "spring", stiffness: 460, damping: 26 }}
                className="absolute top-3 left-1/2 -translate-x-1/2 z-30 bg-red-600 text-white px-4 py-2 rounded-full shadow-xl border-2 border-red-300 flex items-center gap-2 text-xs font-black max-w-[92%] text-center"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-yellow-300" />
                <span>{aimFeedback}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 4 Extinguished Celebration Overlay */}
          <AnimatePresence>
            {passStep === 4 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ type: "spring", stiffness: 360, damping: 26 }}
                className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center"
              >
                <motion.div
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 480, damping: 18, delay: 0.08 }}
                  className="h-14 w-14 sm:h-16 sm:w-16 bg-emerald-500 rounded-full flex items-center justify-center border-4 border-white shadow-xl shadow-emerald-500/40 mb-3"
                >
                  <Check className="h-8 w-8 text-white" strokeWidth={3} />
                </motion.div>
                <h4 className="text-xl sm:text-2xl font-black text-emerald-400 tracking-tight uppercase mb-1">
                  Fire Extinguished!
                </h4>
                <p className="text-xs sm:text-sm text-slate-200 font-bold max-w-sm leading-relaxed mb-4">
                  Awesome job! You safely used the real-life PASS method:
                  <br />
                  <span className="text-amber-400 font-black">P</span>ull ·{" "}
                  <span className="text-amber-400 font-black">A</span>im ·{" "}
                  <span className="text-amber-400 font-black">S</span>queeze ·{" "}
                  <span className="text-amber-400 font-black">S</span>weep
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border-2 border-white/25 font-black text-xs uppercase tracking-wider px-5 py-2.5 rounded-full transition-all cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Practice Again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Interactive Action Bar */}
        <div className="bg-slate-900 border-t border-slate-800 px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
          {passStep === 0 && (
            <>
              <p className="text-xs sm:text-sm font-bold text-slate-200 text-center sm:text-left">
                <span className="text-amber-400 font-black">Step 1 (Pull):</span> Drag or tap the brass ring to break the red tamper seal.
              </p>
              <button
                type="button"
                onClick={completePullPin}
                disabled={pinPulled}
                className="w-full sm:w-auto shrink-0 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6 py-3 rounded-full text-xs sm:text-sm uppercase tracking-wider border-b-[4px] border-amber-600 active:border-b-0 active:translate-y-1 transition-all cursor-pointer"
              >
                {pinPulled ? "Pin Pulled!" : "Pull Safety Pin →"}
              </button>
            </>
          )}

          {passStep === 1 && (
            <>
              <p className="text-xs sm:text-sm font-bold text-slate-200 text-center sm:text-left">
                <span className="text-amber-400 font-black">Step 2 (Aim):</span> Tap the glowing{" "}
                <span className="text-yellow-300 font-black">base of the fire</span> (where the fuel is burning).
              </p>
              <button
                type="button"
                onClick={handleAimAtBase}
                disabled={aimed}
                className="w-full sm:w-auto shrink-0 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6 py-3 rounded-full text-xs sm:text-sm uppercase tracking-wider border-b-[4px] border-amber-600 active:border-b-0 active:translate-y-1 transition-all cursor-pointer"
              >
                {aimed ? "Locked on Base!" : "Aim at Base"}
              </button>
            </>
          )}

          {passStep === 2 && (
            <>
              <p className="text-xs sm:text-sm font-bold text-slate-200 text-center sm:text-left">
                <span className="text-amber-400 font-black">Step 3 (Squeeze):</span> Squeeze the top lever to release the dry-chemical spray!
              </p>
              <button
                type="button"
                onClick={handleSqueezeLever}
                disabled={squeezed}
                className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6 py-3 rounded-full text-xs sm:text-sm uppercase tracking-wider border-b-[4px] border-amber-600 active:border-b-0 active:translate-y-1 transition-all cursor-pointer"
              >
                <Hand className="h-4 w-4" />
                {squeezed ? "Spraying..." : "Squeeze the Lever!"}
              </button>
            </>
          )}

          {passStep === 3 && (
            <div className="w-full flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <MoveHorizontal className="h-4 w-4 text-amber-400 shrink-0" />
                  {sweepHint ? (
                    <span className="text-amber-300">{sweepHint}</span>
                  ) : (
                    <span>
                      <strong className="text-amber-400">Drag/swipe side-to-side</strong> across the fire base (or slide below)
                    </span>
                  )}
                </span>
                <span className="text-emerald-400 font-black shrink-0 tabular-nums">
                  {100 - fireHealth}% out
                </span>
              </div>

              {/* Tactile Interactive Nozzle Swipe Slider Bar */}
              <div
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  setIsSweeping(true)
                  setSprayActive(true)
                  const norm = mapStageClientXToNorm(e.clientX, e.currentTarget.getBoundingClientRect(), true)
                  startSpraySound(norm)
                  lastSwipeNormRef.current = norm
                  setSweepNorm(norm)
                }}
                onPointerMove={(e) => {
                  if (!isSweeping) return
                  const norm = mapStageClientXToNorm(e.clientX, e.currentTarget.getBoundingClientRect(), true)
                  applySweepDelta(norm)
                }}
                onPointerUp={handleStagePointerUp}
                onPointerCancel={handleStagePointerUp}
                className="relative h-12 rounded-2xl bg-slate-950 border-2 border-slate-700 flex items-center px-3 cursor-grab active:cursor-grabbing touch-none overflow-hidden"
              >
                {/* Extinguishing progress fill */}
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500/20 to-emerald-500/25 pointer-events-none transition-all duration-150"
                  style={{ width: `${100 - fireHealth}%` }}
                />
                <div className="w-full flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-500 pointer-events-none px-1 z-10">
                  <span>◀ Left</span>
                  <span className="text-slate-400">Swipe Nozzle</span>
                  <span>Right ▶</span>
                </div>
                {/* Sliding Nozzle Thumb */}
                <div
                  className="absolute top-1.5 bottom-1.5 w-16 -ml-8 rounded-xl bg-amber-400 border-b-[3px] border-amber-600 shadow-lg flex items-center justify-center text-slate-950 font-black text-xs pointer-events-none z-20"
                  style={{ left: `${((sweepNorm + 1) / 2) * 82 + 9}%` }}
                >
                  ◀ ▶
                </div>
              </div>

              {/* Compact keyboard/tap fallback for kids who prefer tapping */}
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerDirectionalSweep("left")}
                  className="text-[11px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors cursor-pointer"
                >
                  ◀ Tap Left
                </button>
                <button
                  type="button"
                  onClick={() => triggerDirectionalSweep("right")}
                  className="text-[11px] font-black uppercase tracking-wider px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors cursor-pointer"
                >
                  Tap Right ▶
                </button>
              </div>
            </div>
          )}

          {passStep === 4 && (
            <p className="w-full text-center text-xs sm:text-sm font-extrabold text-emerald-400">
              {alreadyCompleted ? "PASS Method Mastered!" : "Simulator Completed!"}
            </p>
          )}
        </div>
      </div>
    </div>

    {/* Organic Realistic Fire, Smoke, & Pressurized Spray Animations */}
    <style hidden>{`
        @keyframes passFlameFlicker {
          0%, 100% { transform: scaleY(1) scaleX(1) skewX(0deg); }
          30% { transform: scaleY(1.07) scaleX(0.96) skewX(-2deg); }
          65% { transform: scaleY(0.94) scaleX(1.04) skewX(2.5deg); }
        }
        @keyframes passEmberRise {
          0% { transform: translateY(0) scale(1); opacity: 0.9; }
          100% { transform: translateY(-28px) translateX(6px) scale(0.3); opacity: 0; }
        }
        @keyframes passSmokeRise {
          0% { transform: translateY(0) scale(0.85); opacity: 0.5; }
          100% { transform: translateY(-26px) scale(1.35); opacity: 0; }
        }
        @keyframes passStreamDash {
          from { stroke-dashoffset: 48; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes passSprayPulse {
          0%, 100% { opacity: 0.92; }
          50% { opacity: 0.72; }
        }
        @keyframes passPinNudge {
          0%, 100% { transform: translate(114px, 27px); }
          50% { transform: translate(121px, 27px); }
        }
        @keyframes passAimFlow {
          from { stroke-dashoffset: 26; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes passLockRipple {
          0% { transform: scale(0.5); opacity: 0.95; }
          100% { transform: scale(2.8); opacity: 0; }
        }
        @keyframes passTankRecoil {
          0%, 100% { transform: translate(0px, 0px); }
          25% { transform: translate(-1.6px, 0.5px); }
          50% { transform: translate(-0.8px, -0.4px); }
          75% { transform: translate(-1.8px, 0.3px); }
        }
        @keyframes passSealSnap1 {
          0% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate(-14px, -18px) rotate(-45deg); opacity: 0; }
        }
        @keyframes passSealSnap2 {
          0% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate(16px, -16px) rotate(55deg); opacity: 0; }
        }
        .pass-flame-main { transform-origin: 45px 112px; animation: passFlameFlicker 0.55s ease-in-out infinite; }
        .pass-flame-mid  { transform-origin: 45px 112px; animation: passFlameFlicker 0.42s ease-in-out infinite reverse; }
        .pass-flame-core { transform-origin: 45px 112px; animation: passFlameFlicker 0.35s ease-in-out infinite; }
        .pass-ember-1 { animation: passEmberRise 1.4s ease-out infinite; }
        .pass-ember-2 { animation: passEmberRise 1.8s ease-out infinite 0.4s; }
        .pass-ember-3 { animation: passEmberRise 1.2s ease-out infinite 0.8s; }
        .pass-smoke-1 { animation: passSmokeRise 2.4s ease-out infinite; }
        .pass-smoke-2 { animation: passSmokeRise 2.8s ease-out infinite 0.8s; }
        .pass-smoke-3 { animation: passSmokeRise 2.2s ease-out infinite 1.4s; }
        .pass-stream-dash { animation: passStreamDash 0.32s linear infinite; }
        .pass-stream-dash-fast { animation: passStreamDash 0.2s linear infinite; }
        .pass-spray-pulse { animation: passSprayPulse 0.16s ease-in-out infinite; }
        .pass-cloud-1 { animation: passSmokeRise 0.55s ease-out infinite; }
        .pass-cloud-2 { animation: passSmokeRise 0.45s ease-out infinite 0.18s; }
        .pass-pin-nudge { animation: passPinNudge 1.35s ease-in-out infinite; }
        .pass-aim-flow { animation: passAimFlow 0.7s linear infinite; }
        .pass-lock-ripple { transform-box: fill-box; transform-origin: center; animation: passLockRipple 0.55s ease-out forwards; }
        .pass-tank-recoil { animation: passTankRecoil 0.12s linear infinite; }
        .pass-seal-snap-1 { animation: passSealSnap1 0.48s ease-out forwards; }
        .pass-seal-snap-2 { animation: passSealSnap2 0.48s ease-out forwards; }

        @media (prefers-reduced-motion: reduce) {
          .pass-flame-main, .pass-flame-mid, .pass-flame-core,
          .pass-ember-1, .pass-ember-2, .pass-ember-3,
          .pass-smoke-1, .pass-smoke-2, .pass-smoke-3,
          .pass-stream-dash, .pass-stream-dash-fast, .pass-spray-pulse,
          .pass-cloud-1, .pass-cloud-2, .pass-pin-nudge, .pass-aim-flow,
          .pass-lock-ripple, .pass-tank-recoil, .pass-seal-snap-1, .pass-seal-snap-2 {
            animation: none !important;
          }
        }
      `}</style>
    </>
  )
}
