"use client"

import { useEffect, useState } from "react"
import { Head, router } from '@inertiajs/react'
import axios from 'axios'
import { motion, AnimatePresence } from "motion/react"
import { useAuth } from "@/lib/auth-context"
import { Navigation } from "@/Components/navigation"
import { Button } from "@/Components/ui/button"
import { Input } from "@/Components/ui/input"
import { Label } from "@/Components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/Components/ui/dialog"
import {
  User, Key, AlertCircle, Eye, EyeOff, Loader2,
  Trophy, BookOpen, Lock, Check, Shield,
  Camera, Mail, Award, Calendar, X, ChevronRight
} from "lucide-react"
import { ScoreGauge } from "@/Components/score-gauge"
import { ScoreCardsSkeleton } from "@/Components/dashboard-skeletons"
import { cn } from "@/lib/utils"

interface UserScores {
  preTestScore: number | null
  preTestMax: number
  preTestCompletedAt: string | null
  postTestScore: number | null
  postTestMax: number
  postTestCompletedAt: string | null
  engagementPoints: number
}

type ProfileTab = "profile" | "security" | "assessments"

const AVATAR_OPTIONS = [
  { id: 'cow', icon: '/berong_pr.webp', label: 'Berong', category: 'Special' },
  { id: 'ff1', icon: '/hero_jack.webp?v=2', label: 'Hero Jack', category: 'Firefighter' },
  { id: 'ff2', icon: '/hero_sarah.webp?v=2', label: 'Hero Sarah', category: 'Firefighter' },
  { id: 'kid1', icon: '/hero_boy.webp', label: 'Safety Scout', category: 'Kid' },
  { id: 'kid2', icon: '/hero_girl.webp', label: 'Explorer', category: 'Kid' },
  { id: 'adult1', icon: '/hero_male.webp', label: 'Guardian', category: 'Adult' },
  { id: 'adult2', icon: '/hero_female.webp', label: 'Mentor', category: 'Adult' },
]

const PROFILE_TABS: { id: ProfileTab; label: string; icon: typeof User }[] = [
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Security", icon: Lock },
  { id: "assessments", label: "Assessments", icon: Trophy },
]

export default function ProfilePage() {
  const { user, isAuthenticated, isLoading, refreshUser } = useAuth()
  const isKid = user?.role
    ? user.role.split(',').map(r => r.trim()).some(r => r === 'kid' || r === 'adult')
    : false

  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<ProfileTab>("profile")
  const [success, setSuccess] = useState("")
  const [error, setError] = useState("")

  // Profile Management
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    age: "",
    role: "",
    avatar: "cow",
  })

  // Password Management
  const [password, setPassword] = useState({
    current: "",
    new: "",
    confirm: "",
  })

  // Password visibility toggles
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // Confirm dialog for profile update
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showConfirmPasswordField, setShowConfirmPasswordField] = useState(false)
  const [confirmLoading, setConfirmLoading] = useState(false)
  const [confirmError, setConfirmError] = useState("")

  // Password change loading
  const [passwordLoading, setPasswordLoading] = useState(false)

  // Avatar Modal Management
  const [showAvatarModal, setShowAvatarModal] = useState(false)
  const [avatarLoading, setAvatarLoading] = useState(false)
  const [selectedAvatar, setSelectedAvatar] = useState("cow")
  const [activeAvatarTab, setActiveAvatarTab] = useState("All")

  // Scores
  const [scores, setScores] = useState<UserScores | null>(null)
  const [scoresLoading, setScoresLoading] = useState(true)

  useEffect(() => {
    if (isLoading) return

    if (!isAuthenticated) {
      router.visit("/login")
      return
    }

    if (user) {
      setProfile({
        name: user.name || "",
        email: user.email || "",
        age: user.age ? user.age.toString() : "",
        role: user.role || "",
        avatar: user.avatar || "cow",
      })
      setSelectedAvatar(user.avatar || "cow")
    }

    setLoading(false)
    fetchScores()
  }, [isAuthenticated, user, isLoading])

  // Auto-hide notifications
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(""), 5000)
      return () => clearTimeout(timer)
    }
  }, [error])

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(""), 5000)
      return () => clearTimeout(timer)
    }
  }, [success])

  const fetchScores = async () => {
    try {
      setScoresLoading(true)
      const response = await axios.get('/api/auth/user-scores')
      const result = response.data
      if (result.success) {
        setScores(result.scores)
      }
    } catch (err) {
      console.error('Failed to fetch scores:', err)
    } finally {
      setScoresLoading(false)
    }
  }

  const handleUpdateProfile = () => {
    setError("")
    if (!profile.name.trim()) {
      setError("Name is required")
      return
    }

    if (profile.email && profile.email.trim()) {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
      if (!emailRegex.test(profile.email.trim())) {
        setError("Please enter a valid email address")
        return
      }
    }

    setConfirmPassword("")
    setConfirmError("")
    setShowConfirmPasswordField(false)
    setShowConfirmDialog(true)
  }

  const handleConfirmUpdate = async () => {
    if (!confirmPassword) {
      setConfirmError("Please enter your password to confirm changes")
      return
    }

    setConfirmLoading(true)
    setConfirmError("")

    try {
      const response = await axios.put('/api/auth/update-profile', {
        name: profile.name.trim(),
        email: profile.email.trim() || null,
        avatar: profile.avatar,
        password: confirmPassword,
      })

      const result = response.data

      if (result.success) {
        setShowConfirmDialog(false)
        setConfirmPassword("")
        setSuccess("Profile updated successfully!")
        if (refreshUser) await refreshUser()
      } else {
        setConfirmError(result.error || "Failed to update profile")
      }
    } catch (err: any) {
      setConfirmError(err.response?.data?.error || "Network error. Please try again.")
    } finally {
      setConfirmLoading(false)
    }
  }

  const handleChangePassword = async () => {
    setError("")

    if (!password.current || !password.new || !password.confirm) {
      setError("Please fill all password fields")
      return
    }

    if (password.new !== password.confirm) {
      setError("New passwords do not match")
      return
    }

    const COMMON_PASSWORDS = [
      'password123', 'password', '123456', 'qwerty', 'abc123', 'letmein', 'admin',
      'welcome', 'monkey', 'password1', 'iloveyou', 'sunshine', 'princess',
      'football', 'shadow', 'master', 'trustno1', 'dragon'
    ]

    if (password.new.length < 8) {
      setError("New password must be at least 8 characters")
      return
    }
    if (!/[A-Z]/.test(password.new)) {
      setError("New password must contain at least one uppercase letter")
      return
    }
    if (!/[a-z]/.test(password.new)) {
      setError("New password must contain at least one lowercase letter")
      return
    }
    if (!/[0-9]/.test(password.new)) {
      setError("New password must contain at least one number")
      return
    }
    if (!/[^A-Za-z0-9]/.test(password.new)) {
      setError("New password must contain at least one special character (!@#$%^&*)")
      return
    }
    if (COMMON_PASSWORDS.includes(password.new.toLowerCase())) {
      setError("This password is too common. Please choose a stronger one.")
      return
    }
    if (password.current === password.new) {
      setError("New password must be different from your current password")
      return
    }

    setPasswordLoading(true)

    try {
      const response = await axios.put('/api/auth/change-password', {
        currentPassword: password.current,
        newPassword: password.new,
        confirmPassword: password.confirm,
      })

      const result = response.data

      if (result.success) {
        setPassword({ current: "", new: "", confirm: "" })
        setShowCurrentPassword(false)
        setShowNewPassword(false)
        setShowConfirmPassword(false)
        setSuccess("Password changed successfully!")
      } else {
        setError(result.error || "Failed to change password")
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Network error. Please try again.")
    } finally {
      setPasswordLoading(false)
    }
  }

  const handleSaveAvatar = async () => {
    setAvatarLoading(true)
    setError("")

    try {
      const response = await axios.put('/api/auth/update-avatar', {
        avatar: selectedAvatar,
      })

      if (response.data.success) {
        setProfile({ ...profile, avatar: selectedAvatar })
        if (refreshUser) await refreshUser()
        setSuccess("Hero avatar updated!")
        setShowAvatarModal(false)
      }
    } catch {
      setError("Failed to update avatar. Please try again.")
    } finally {
      setAvatarLoading(false)
    }
  }

  const getScorePercentage = (score: number | null, max: number) => {
    if (score === null || max === 0) return 0
    return Math.round((score / max) * 100)
  }

  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return "text-emerald-600 dark:text-emerald-400"
    if (percentage >= 60) return "text-amber-600 dark:text-amber-400"
    if (percentage >= 40) return "text-orange-500 dark:text-orange-400"
    return "text-rose-500 dark:text-rose-400"
  }

  const getScoreLabel = (percentage: number) => {
    if (percentage >= 90) return "Outstanding!"
    if (percentage >= 80) return "Excellent"
    if (percentage >= 70) return "Very Good"
    if (percentage >= 60) return "Good"
    if (percentage >= 50) return "Fair"
    if (percentage >= 40) return "Needs Improvement"
    return "Keep Studying"
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const currentAvatarOpt = AVATAR_OPTIONS.find(opt => opt.id === profile.avatar) || AVATAR_OPTIONS[0]

  const passwordRequirements = [
    { label: "At least 8 characters", met: password.new.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(password.new) },
    { label: "One lowercase letter", met: /[a-z]/.test(password.new) },
    { label: "One number (0-9)", met: /[0-9]/.test(password.new) },
    { label: "One special character", met: /[^A-Za-z0-9]/.test(password.new) },
  ]
  const passwordMetCount = passwordRequirements.filter(r => r.met).length

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f5f0] dark:bg-slate-950">
        <Head title="Profile | SafeScape" />
        <Navigation />
        <div className="flex items-center justify-center h-96 pt-24">
          <Loader2 className="h-8 w-8 animate-spin text-[#ff4b3e]" />
        </div>
      </div>
    )
  }

  const filteredAvatars = activeAvatarTab === "All"
    ? AVATAR_OPTIONS
    : AVATAR_OPTIONS.filter(opt => opt.category === activeAvatarTab)

  const avgAssessmentProgress = scores
    ? Math.round(
        isKid
          ? (getScorePercentage(scores.preTestScore, 15) + getScorePercentage(scores.postTestScore, 15)) / 2
          : getScorePercentage(scores.preTestScore, 15)
      )
    : 0

  return (
    <div className="min-h-screen relative">
      <Head title="Profile | SafeScape" />
      <Navigation />

      {/* Background Layer with Warm Paper Dotted Pattern */}
      <div className="fixed inset-0 pointer-events-none transition-colors duration-500 bg-[#f7f5f0] dark:bg-slate-950 bg-[radial-gradient(#e5e0d6_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]" />

      <main className="text-scalable max-w-4xl mx-auto px-4 sm:px-6 pt-[104px] sm:pt-[120px] pb-24 sm:pb-16 relative z-10 space-y-6">
        {/* ── Clean Profile Header Card ── */}
        <div
          style={{ viewTransitionName: 'profile-banner-morph' }}
          className="bg-[#fffdf9] dark:bg-slate-900 rounded-[1.75rem] sm:rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-700/80 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] overflow-hidden transition-colors"
        >
          {/* Compact Cover Band */}
          <div className="h-24 sm:h-28 bg-gradient-to-r from-rose-500 via-orange-500 to-amber-400 dark:from-rose-800 dark:via-orange-800 dark:to-amber-600 relative overflow-hidden">
            <div className="absolute inset-0 opacity-15 bg-[linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] bg-[size:16px_24px]" />
          </div>

          {/* Identity & Inline Stats — No nested box-inside-box */}
          <div className="px-5 sm:px-8 pb-6 sm:pb-7 -mt-12 sm:-mt-14 relative flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 sm:gap-5 text-center sm:text-left min-w-0">
              {/* Avatar Selector Trigger */}
              <button
                type="button"
                onClick={() => {
                  setSelectedAvatar(profile.avatar)
                  setShowAvatarModal(true)
                }}
                aria-label="Change hero avatar"
                style={{ viewTransitionName: 'profile-avatar-morph' }}
                className="group relative flex items-center justify-center h-24 w-24 sm:h-28 sm:w-28 rounded-full border-4 border-[#fffdf9] dark:border-slate-900 bg-[#fffdf9] dark:bg-slate-900 shadow-lg hover:border-yellow-400 dark:hover:border-yellow-500 transition-all duration-300 shrink-0 cursor-pointer"
              >
                <div className="h-full w-full flex items-center justify-center group-hover:scale-105 transition-transform overflow-hidden rounded-full relative bg-[#f2efe9] dark:bg-slate-950">
                  <img
                    src={currentAvatarOpt.icon}
                    alt={currentAvatarOpt.label}
                    className={cn(
                      "h-full w-full object-cover rounded-full transform-gpu transition-all duration-300",
                      currentAvatarOpt.id === 'cow' && "dark:brightness-90 dark:contrast-110 dark:grayscale-[5%]"
                    )}
                  />
                  <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-full">
                    <Camera className="h-6 w-6 text-white" strokeWidth={2.5} />
                  </div>
                </div>
                <span className="absolute bottom-0 right-0 h-8 w-8 bg-yellow-400 hover:bg-yellow-500 rounded-full border-[3px] border-[#fffdf9] dark:border-slate-900 flex items-center justify-center shadow-md transition-transform group-hover:scale-110">
                  <Camera className="text-slate-900 h-3.5 w-3.5" strokeWidth={3} />
                </span>
              </button>

              {/* Name, Role, Email directly on the card */}
              <div
                style={{ viewTransitionName: 'profile-header-card-morph' }}
                className="pb-0.5 min-w-0"
              >
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                    {profile.name || "Fire Safety Hero"}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-extrabold capitalize rounded-full border border-rose-200/80 dark:border-rose-900/60">
                    <Shield className="h-3 w-3" strokeWidth={2.5} />
                    {profile.role || "User"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-semibold flex items-center justify-center sm:justify-start gap-1.5 mt-1 truncate">
                  <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{profile.email || "No email linked"}</span>
                </p>
              </div>
            </div>

            {/* Compact Inline Stats Strip */}
            <div className="flex items-center justify-center sm:justify-start md:justify-end gap-5 pt-3 md:pt-0 border-t md:border-t-0 border-[#ece7dc] dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="bg-amber-100/90 dark:bg-amber-950/50 p-2 rounded-xl text-amber-600 dark:text-amber-400 shrink-0">
                  <Award className="h-4 w-4" strokeWidth={2.5} />
                </div>
                <div>
                  <p className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider leading-none">
                    XP Points
                  </p>
                  <p className="text-base font-black text-slate-900 dark:text-white mt-0.5 leading-none tabular-nums">
                    {scores?.engagementPoints ?? 0}
                  </p>
                </div>
              </div>

              <div className="h-8 w-px bg-[#e6e1d6] dark:bg-slate-800" />

              <div className="flex items-center gap-2.5">
                <div className="bg-blue-100/90 dark:bg-blue-950/50 p-2 rounded-xl text-blue-600 dark:text-blue-400 shrink-0">
                  <Calendar className="h-4 w-4" strokeWidth={2.5} />
                </div>
                <div>
                  <p className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider leading-none">
                    Age
                  </p>
                  <p className="text-base font-black text-slate-900 dark:text-white mt-0.5 leading-none tabular-nums">
                    {profile.age ? `${profile.age} yrs` : "N/A"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Cupertino-Style Segmented Tabs ── */}
        <div
          role="tablist"
          aria-label="Profile sections"
          className="bg-[#f2efe9] dark:bg-slate-900/90 border-2 border-[#e6e1d6] dark:border-slate-800 p-1.5 rounded-2xl grid grid-cols-3 gap-1 shadow-xs"
        >
          {PROFILE_TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer outline-none",
                  isActive
                    ? "text-slate-900 dark:text-white"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="profile-active-tab"
                    className="absolute inset-0 bg-[#fffdf9] dark:bg-slate-800 rounded-xl shadow-[0_2px_8px_rgba(15,23,42,0.08)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.4)] border border-[#e6e1d6]/70 dark:border-slate-700"
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                  />
                )}
                <Icon
                  className={cn(
                    "h-4 w-4 relative z-10 shrink-0 transition-colors",
                    isActive ? "text-[#ff4b3e] dark:text-[#ff6b5e]" : "text-slate-400 dark:text-slate-500"
                  )}
                  strokeWidth={2.5}
                />
                <span className="relative z-10 truncate">{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* ── Active Tab Content ── */}
        <AnimatePresence mode="wait">
          {activeTab === "profile" && (
            <motion.section
              key="tab-profile"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="bg-[#fffdf9] dark:bg-slate-900 rounded-[1.75rem] sm:rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-700/80 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] p-5 sm:p-8 space-y-6"
            >
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                  Profile Information
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  Update your display name, email address, or hero avatar.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <div className="space-y-2">
                  <Label htmlFor="name" className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 ml-1">
                    Full Name
                  </Label>
                  <div className="relative flex items-center">
                    <User className="absolute left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500 pointer-events-none" strokeWidth={2.5} />
                    <Input
                      id="name"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      placeholder="Enter your name"
                      className="rounded-xl border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-4 h-12 focus-visible:border-orange-500 dark:focus-visible:border-orange-500 focus-visible:ring-0 font-semibold text-sm text-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 ml-1">
                    Email Address
                  </Label>
                  <div className="relative flex items-center">
                    <Mail className="absolute left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500 pointer-events-none" strokeWidth={2.5} />
                    <Input
                      id="email"
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      placeholder="Enter your email"
                      className="rounded-xl border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-4 h-12 focus-visible:border-orange-500 dark:focus-visible:border-orange-500 focus-visible:ring-0 font-semibold text-sm text-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* Clean Hero Avatar Shortcut Row */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800/50 border border-[#e6e1d6] dark:border-slate-800">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={currentAvatarOpt.icon}
                    alt={currentAvatarOpt.label}
                    className="h-12 w-12 rounded-full object-cover border-2 border-[#fffdf9] dark:border-slate-700 shadow-xs shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {currentAvatarOpt.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Your active fire safety hero avatar
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAvatar(profile.avatar)
                    setShowAvatarModal(true)
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#fffdf9] dark:bg-slate-800 border border-[#e6e1d6] dark:border-slate-700 hover:bg-[#f2efe9] dark:hover:bg-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 transition-colors shrink-0 cursor-pointer"
                >
                  Change
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  onClick={handleUpdateProfile}
                  className="w-full sm:w-auto px-8 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl font-black h-12 shadow-[0_4px_0_#c2410c] active:translate-y-1 active:shadow-none transition-all text-sm cursor-pointer"
                >
                  Save Changes
                </Button>
              </div>
            </motion.section>
          )}

          {activeTab === "security" && (
            <motion.section
              key="tab-security"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="bg-[#fffdf9] dark:bg-slate-900 rounded-[1.75rem] sm:rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-700/80 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] p-5 sm:p-8 space-y-6"
            >
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                  Password &amp; Security
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  Keep your SafeScape account secure with a strong password.
                </p>
              </div>

              <div className="max-w-lg space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current-password" className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 ml-1">
                    Current Password
                  </Label>
                  <div className="relative flex items-center">
                    <Key className="absolute left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500 pointer-events-none" strokeWidth={2.5} />
                    <Input
                      id="current-password"
                      type={showCurrentPassword ? "text" : "password"}
                      placeholder="Enter current password"
                      value={password.current}
                      onChange={(e) => setPassword({ ...password, current: e.target.value })}
                      className="rounded-xl border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-11 h-12 focus-visible:border-rose-500 dark:focus-visible:border-rose-500 focus-visible:ring-0 font-semibold text-sm text-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
                      className="absolute right-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer"
                      tabIndex={-1}
                    >
                      {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-password" className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 ml-1">
                    New Password
                  </Label>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500 pointer-events-none" strokeWidth={2.5} />
                    <Input
                      id="new-password"
                      type={showNewPassword ? "text" : "password"}
                      placeholder="Enter new password"
                      value={password.new}
                      onChange={(e) => setPassword({ ...password, new: e.target.value })}
                      className="rounded-xl border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-11 h-12 focus-visible:border-rose-500 dark:focus-visible:border-rose-500 focus-visible:ring-0 font-semibold text-sm text-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                      className="absolute right-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer"
                      tabIndex={-1}
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* On-demand Password Strength Checklist — appears cleanly only while typing */}
                  <AnimatePresence initial={false}>
                    {password.new.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2 p-3.5 rounded-xl bg-[#f7f5f0] dark:bg-slate-800/55 border border-[#e6e1d6] dark:border-slate-700/80 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                              Password requirements
                            </span>
                            <span className={cn(
                              "text-[11px] font-extrabold tabular-nums",
                              passwordMetCount === 5 ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                            )}>
                              {passwordMetCount} / 5
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#e6e1d6] dark:bg-slate-700 overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-300",
                                passwordMetCount <= 2
                                  ? "bg-rose-500"
                                  : passwordMetCount <= 4
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                              )}
                              style={{ width: `${(passwordMetCount / 5) * 100}%` }}
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                            {passwordRequirements.map((req) => (
                              <div key={req.label} className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "h-4 w-4 shrink-0 rounded-full flex items-center justify-center transition-colors",
                                    req.met
                                      ? "bg-emerald-500 text-white"
                                      : "bg-[#e6e1d6] dark:bg-slate-700 text-transparent"
                                  )}
                                >
                                  <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                                </span>
                                <span
                                  className={cn(
                                    "text-xs font-semibold transition-colors",
                                    req.met
                                      ? "text-emerald-700 dark:text-emerald-400"
                                      : "text-slate-500 dark:text-slate-400"
                                  )}
                                >
                                  {req.label}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password" className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 ml-1">
                    Confirm New Password
                  </Label>
                  <div className="relative flex items-center">
                    <Shield className="absolute left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500 pointer-events-none" strokeWidth={2.5} />
                    <Input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm new password"
                      value={password.confirm}
                      onChange={(e) => setPassword({ ...password, confirm: e.target.value })}
                      className="rounded-xl border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-11 h-12 focus-visible:border-rose-500 dark:focus-visible:border-rose-500 focus-visible:ring-0 font-semibold text-sm text-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      className="absolute right-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer"
                      tabIndex={-1}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    onClick={handleChangePassword}
                    disabled={passwordLoading}
                    className="w-full sm:w-auto px-8 bg-[#e11d48] hover:bg-rose-600 text-white rounded-2xl font-black h-12 shadow-[0_4px_0_#9f1239] active:translate-y-1 active:shadow-none transition-all text-sm cursor-pointer"
                  >
                    {passwordLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      "Update Password"
                    )}
                  </Button>
                </div>
              </div>
            </motion.section>
          )}

          {activeTab === "assessments" && (
            <motion.section
              key="tab-assessments"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="bg-[#fffdf9] dark:bg-slate-900 rounded-[1.75rem] sm:rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-700/80 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] p-5 sm:p-8 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                    Assessment Scores
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    Track your fire safety knowledge growth.
                  </p>
                </div>
                {scores && (
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      Overall
                    </span>
                    <div className="w-24 h-2 bg-[#ece7dc] dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full transition-all duration-700"
                        style={{ width: `${avgAssessmentProgress}%` }}
                      />
                    </div>
                    <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 tabular-nums">
                      {avgAssessmentProgress}%
                    </span>
                  </div>
                )}
              </div>

              {scoresLoading ? (
                <ScoreCardsSkeleton />
              ) : scores ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  {/* Pre-Test */}
                  <div
                    className={cn(
                      "rounded-2xl p-5 sm:p-6 border transition-colors flex flex-col justify-between gap-4",
                      scores.preTestScore !== null
                        ? "bg-[#f7f5f0]/80 dark:bg-slate-800/45 border-[#e6e1d6] dark:border-slate-700/80"
                        : "bg-[#f7f5f0]/40 dark:bg-slate-800/25 border-dashed border-[#d6cfc2] dark:border-slate-700"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className="shrink-0">
                        {scores.preTestScore !== null ? (
                          <ScoreGauge
                            percentage={getScorePercentage(scores.preTestScore, 15)}
                            color="#3b82f6"
                            size={86}
                            strokeWidth={8}
                          />
                        ) : (
                          <div className="w-[86px] h-[86px] rounded-full border-2 border-dashed border-[#d6cfc2] dark:border-slate-700 flex items-center justify-center bg-[#fffdf9] dark:bg-slate-900">
                            <BookOpen className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-black text-slate-900 dark:text-white">Pre-Test</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
                          {scores.preTestScore !== null
                            ? "Taken before starting your modules."
                            : "Take the baseline check to begin."}
                        </p>
                      </div>
                    </div>

                    {scores.preTestScore !== null ? (
                      <div className="space-y-3 pt-3 border-t border-[#e6e1d6] dark:border-slate-700/70">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-500 dark:text-slate-400 font-semibold">Score</span>
                          <span className="font-black text-slate-900 dark:text-white tabular-nums">
                            {scores.preTestScore} / 15
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-500 dark:text-slate-400 font-semibold">Status</span>
                          <span className={cn("font-extrabold", getScoreColor(getScorePercentage(scores.preTestScore, 15)))}>
                            {getScoreLabel(getScorePercentage(scores.preTestScore, 15))}
                          </span>
                        </div>
                        {scores.preTestCompletedAt && (
                          <p className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 font-semibold pt-1">
                            <Check className="h-3.5 w-3.5 text-blue-500" strokeWidth={3} />
                            Completed {formatDate(scores.preTestCompletedAt)}
                          </p>
                        )}
                      </div>
                    ) : (
                      <Button
                        onClick={() => router.visit('/assessment/pre-test')}
                        className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold h-11 shadow-[0_3px_0_#1d4ed8] active:translate-y-0.5 active:shadow-none transition-all text-sm cursor-pointer"
                      >
                        Take Pre-Test
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    )}
                  </div>

                  {/* Post-Test */}
                  {!isKid ? (
                    <div className="rounded-2xl p-5 sm:p-6 border border-[#e6e1d6] dark:border-slate-800 bg-[#f7f5f0]/50 dark:bg-slate-800/30 flex flex-col justify-between gap-4 opacity-80">
                      <div className="flex items-center gap-4">
                        <div className="w-[86px] h-[86px] rounded-full border-2 border-dashed border-[#d6cfc2] dark:border-slate-700 flex items-center justify-center bg-[#fffdf9] dark:bg-slate-900 shrink-0">
                          <Lock className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-lg font-black text-slate-600 dark:text-slate-400">Post-Test</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
                            Only applicable for student profiles to measure progress.
                          </p>
                        </div>
                      </div>
                      <div className="pt-3 border-t border-[#e6e1d6] dark:border-slate-800 flex items-center gap-2 text-xs font-bold text-slate-400 dark:text-slate-500">
                        <Lock className="h-3.5 w-3.5" />
                        Not applicable for Educator / Admin accounts
                      </div>
                    </div>
                  ) : (
                    <div
                      className={cn(
                        "rounded-2xl p-5 sm:p-6 border transition-colors flex flex-col justify-between gap-4",
                        scores.postTestScore !== null
                          ? "bg-[#f7f5f0]/80 dark:bg-slate-800/45 border-[#e6e1d6] dark:border-slate-700/80"
                          : "bg-[#f7f5f0]/40 dark:bg-slate-800/25 border-dashed border-[#d6cfc2] dark:border-slate-700"
                      )}
                    >
                      <div className="flex items-center gap-4">
                        <div className="shrink-0">
                          {scores.postTestScore !== null ? (
                            <ScoreGauge
                              percentage={getScorePercentage(scores.postTestScore, 15)}
                              color="#f97316"
                              size={86}
                              strokeWidth={8}
                            />
                          ) : (
                            <div className="w-[86px] h-[86px] rounded-full border-2 border-dashed border-[#d6cfc2] dark:border-slate-700 flex items-center justify-center bg-[#fffdf9] dark:bg-slate-900">
                              <Trophy className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="text-lg font-black text-slate-900 dark:text-white">Post-Test</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
                            {scores.postTestScore !== null
                              ? "Final assessment after completing modules."
                              : "Measure your improvement after finishing."}
                          </p>
                        </div>
                      </div>

                      {scores.postTestScore !== null ? (
                        <div className="space-y-3 pt-3 border-t border-[#e6e1d6] dark:border-slate-700/70">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-500 dark:text-slate-400 font-semibold">Final Score</span>
                            <span className="font-black text-slate-900 dark:text-white tabular-nums">
                              {scores.postTestScore} / 15
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-500 dark:text-slate-400 font-semibold">Status</span>
                            <span className={cn("font-extrabold", getScoreColor(getScorePercentage(scores.postTestScore, 15)))}>
                              {getScoreLabel(getScorePercentage(scores.postTestScore, 15))}
                            </span>
                          </div>
                          {scores.postTestCompletedAt && (
                            <p className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 font-semibold pt-1">
                              <Check className="h-3.5 w-3.5 text-orange-500" strokeWidth={3} />
                              Completed {formatDate(scores.postTestCompletedAt)}
                            </p>
                          )}
                        </div>
                      ) : (
                        <Button
                          onClick={() => router.visit('/assessment/post-test')}
                          className="w-full rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold h-11 shadow-[0_3px_0_#c2410c] active:translate-y-0.5 active:shadow-none transition-all text-sm cursor-pointer"
                        >
                          Take Post-Test
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <AlertCircle className="h-10 w-10 text-slate-300 dark:text-slate-700 mb-3" />
                  <h3 className="text-base font-black text-slate-800 dark:text-white">No Assessment Data</h3>
                  <p className="text-slate-500 dark:text-slate-400 font-medium text-sm max-w-xs mx-auto mt-1">
                    Take your first step towards becoming a fire safety hero by starting the Pre-Test.
                  </p>
                  <Button
                    onClick={() => router.visit('/assessment/pre-test')}
                    className="mt-5 bg-[#e11d48] hover:bg-rose-600 text-white rounded-2xl font-black px-7 h-11 shadow-[0_4px_0_#9f1239] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                  >
                    Start Assessment
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* ── Floating Feedback Toasts ── */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] flex flex-col items-center gap-2.5 w-[calc(100%-2rem)] max-w-sm pointer-events-none">
        <AnimatePresence>
          {success && (
            <motion.div
              key="profile-toast-success"
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95, transition: { duration: 0.16 } }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
              className="w-full bg-[#fffdf9] dark:bg-slate-900 text-slate-900 dark:text-white px-4 py-3 rounded-2xl shadow-xl border-2 border-emerald-500/40 flex items-center gap-3 pointer-events-auto"
            >
              <span className="h-7 w-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              <span className="text-sm font-bold flex-1">{success}</span>
              <button
                type="button"
                onClick={() => setSuccess("")}
                aria-label="Dismiss message"
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
          {error && (
            <motion.div
              key="profile-toast-error"
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95, transition: { duration: 0.16 } }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
              className="w-full bg-[#fffdf9] dark:bg-slate-900 text-slate-900 dark:text-white px-4 py-3 rounded-2xl shadow-xl border-2 border-rose-500/40 flex items-center gap-3 pointer-events-auto"
            >
              <span className="h-7 w-7 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0">
                <AlertCircle className="h-4 w-4" strokeWidth={2.5} />
              </span>
              <span className="text-sm font-bold flex-1">{error}</span>
              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Password Confirmation Dialog ── */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-md rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-700 p-0 overflow-hidden shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] bg-[#fffdf9] dark:bg-slate-900 transition-colors">
          <div className="bg-[#f7f5f0] dark:bg-slate-950/60 border-b-2 border-[#e6e1d6] dark:border-slate-800 p-6">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3 text-xl font-black text-slate-900 dark:text-white">
                <div className="bg-orange-100 dark:bg-orange-900/30 p-2 rounded-xl">
                  <Key className="h-5 w-5 text-orange-500 dark:text-orange-400" strokeWidth={2.5} />
                </div>
                Confirm Changes
              </DialogTitle>
              <DialogDescription className="text-slate-500 dark:text-slate-400 font-medium mt-1">
                Enter your password to save profile changes.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="p-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="confirm-edit-password" className="font-bold text-slate-700 dark:text-slate-300 ml-1">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="confirm-edit-password"
                  type={showConfirmPasswordField ? "text" : "password"}
                  placeholder="Enter your password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmError("")
                    setConfirmPassword(e.target.value)
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter' && confirmPassword) handleConfirmUpdate() }}
                  className="rounded-xl border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 px-4 h-12 pr-11 focus-visible:border-orange-500 focus-visible:ring-0 font-semibold text-slate-800 dark:text-slate-100"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPasswordField(!showConfirmPasswordField)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
                  tabIndex={-1}
                >
                  {showConfirmPasswordField ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {confirmError && (
              <div className="flex items-center gap-2.5 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-400 rounded-xl p-3">
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                <span className="text-sm font-bold">{confirmError}</span>
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <Button
                variant="outline"
                onClick={() => {
                  setShowConfirmDialog(false)
                  setConfirmPassword("")
                  setConfirmError("")
                }}
                className="flex-1 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-700 font-bold h-12 text-slate-600 dark:text-slate-300 hover:bg-[#f2efe9] dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmUpdate}
                disabled={confirmLoading || !confirmPassword}
                className="flex-[2] bg-orange-500 hover:bg-orange-600 text-white rounded-2xl font-black h-12 shadow-[0_4px_0_#c2410c] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
              >
                {confirmLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Confirm & Save"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Hero Selection Modal ── */}
      <Dialog open={showAvatarModal} onOpenChange={setShowAvatarModal}>
        <DialogContent className="sm:max-w-2xl rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-700 p-0 overflow-hidden shadow-2xl bg-[#fffdf9] dark:bg-slate-900 transition-colors">
          <div className="bg-amber-500 p-5 sm:p-7 text-white">
            <DialogHeader>
              <DialogTitle className="text-xl sm:text-2xl font-black flex items-center gap-2.5">
                <div className="bg-white/20 p-2 rounded-xl">
                  <Trophy className="h-5 w-5 sm:h-6 sm:w-6 text-white" strokeWidth={2.5} />
                </div>
                Choose Your Hero
              </DialogTitle>
              <DialogDescription className="text-amber-50 font-semibold text-sm mt-1">
                Select an avatar to represent you on your fire safety missions.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="p-4 sm:p-7 bg-[#f7f5f0]/60 dark:bg-slate-900 max-h-[70vh] overflow-y-auto">
            {/* Category tabs */}
            <div className="flex flex-nowrap items-center overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] gap-1.5 mb-5 bg-[#ece7dc]/80 dark:bg-slate-800 p-1 rounded-2xl w-full sm:w-fit mx-auto snap-x">
              {['All', 'Special', 'Firefighter', 'Kid', 'Adult'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveAvatarTab(cat)}
                  className={cn(
                    "relative flex items-center justify-center py-1.5 sm:py-2 whitespace-nowrap shrink-0 snap-start px-3.5 sm:px-4 text-xs font-extrabold rounded-xl transition-colors cursor-pointer",
                    activeAvatarTab === cat
                      ? "text-amber-950"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                >
                  {activeAvatarTab === cat && (
                    <motion.div
                      layoutId="activeHeroTab"
                      className="absolute inset-0 bg-yellow-400 shadow-xs rounded-xl"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{cat === 'All' ? 'All' : `${cat}s`}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 content-start gap-2.5 sm:gap-3.5 mb-6 min-h-[280px] sm:min-h-[320px]">
              {filteredAvatars.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedAvatar(opt.id)}
                  className={cn(
                    "group relative flex flex-col items-center gap-2 p-3 sm:p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer",
                    selectedAvatar === opt.id
                      ? "bg-[#fffdf9] dark:bg-slate-800 border-amber-400 dark:border-amber-500 shadow-md scale-[1.03] z-10"
                      : "bg-[#fffdf9]/70 dark:bg-slate-800/50 border-[#e6e1d6] dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                  )}
                >
                  <div className="h-14 w-14 sm:h-18 sm:w-18 rounded-full overflow-hidden bg-[#f2efe9] dark:bg-slate-900 transition-transform group-hover:scale-105">
                    <img
                      src={opt.icon}
                      alt={opt.label}
                      className={cn(
                        "h-full w-full object-cover rounded-full",
                        opt.id === 'cow' && "dark:brightness-90 dark:contrast-110 dark:grayscale-[5%]"
                      )}
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-extrabold text-slate-800 dark:text-white leading-tight">
                      {opt.label}
                    </p>
                    <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                      {opt.category}
                    </p>
                  </div>

                  {selectedAvatar === opt.id && (
                    <span className="absolute top-2 right-2 h-5 w-5 bg-amber-400 rounded-full flex items-center justify-center border-2 border-white shadow-xs">
                      <Check className="h-3 w-3 text-amber-950" strokeWidth={3.5} />
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowAvatarModal(false)}
                className="flex-1 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-700 h-12 font-bold text-slate-600 dark:text-slate-300 hover:bg-[#f2efe9] dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveAvatar}
                disabled={avatarLoading}
                className="flex-[2] bg-yellow-400 hover:bg-yellow-500 text-amber-950 rounded-2xl h-12 font-black shadow-[0_4px_0_#ca8a04] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
              >
                {avatarLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Save Hero"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
