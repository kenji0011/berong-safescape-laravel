"use client"

import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import axios from "axios"
import { Head, router } from '@inertiajs/react'
import { motion, AnimatePresence } from "motion/react"
import { Alert, AlertDescription } from "@/Components/ui/alert"
import {
  Users,
  Award,
  TrendingUp,
  AlertTriangle,
  MapPin,
  Clock,
  ChevronLeft,
  RefreshCw,
  BarChart3,
  Download,
  ClipboardCheck,
  Target,
  Flame,
  Briefcase,
  GraduationCap,
  Loader2,
  AlertCircle,
  ChevronDown,
  Star,
  MessageSquare,
  Search,
  X,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { AnalyticsOverviewSkeleton } from "@/Components/dashboard-skeletons"
import { cn } from "@/lib/utils"

interface SummaryData {
  totalUsers: number
  profilesCompleted: number
  preTestsTaken: number
  postTestsTaken: number
  averagePreTestScore: number
  averagePostTestScore: number
  averageImprovement: number
  totalEngagementPoints: number
  avgEngagementPerUser: number
  activeUsersToday: number
  activeUsersThisWeek: number
}

interface BarangayData {
  barangay: string
  userCount: number
  avgPreTestScore: number
  avgPostTestScore: number
  avgImprovement: number
  profilesCompleted: number
}

interface DemographicData {
  gender: Record<string, number>
  ageGroups: Record<string, number>
  occupations: Record<string, number>
  schools: Record<string, number>
}

interface KnowledgeData {
  category: string
  avgScore: number
  totalQuestions: number
  correctAnswers: number
  incorrectAnswers: number
}

type AnalyticsTab = "overview" | "barangay" | "demographics" | "knowledge" | "schools" | "feedback"
type BarangaySort = "users" | "score" | "name"

const TABS: { id: AnalyticsTab; label: string; icon: typeof BarChart3 }[] = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "barangay", label: "Barangays", icon: MapPin },
  { id: "demographics", label: "Demographics", icon: Users },
  { id: "knowledge", label: "Knowledge Gaps", icon: Flame },
  { id: "schools", label: "Schools", icon: GraduationCap },
  { id: "feedback", label: "Feedback", icon: MessageSquare },
]

function formatValue(val: unknown): string {
  if (val === null || val === undefined) return "0"
  const num = Number(val)
  if (Number.isNaN(num)) return String(val)
  return num % 1 === 0 ? num.toString() : num.toFixed(1)
}

const CARD_SURFACE =
  "bg-[#fffdf9] dark:bg-slate-900 rounded-[1.5rem] sm:rounded-[1.75rem] border-[3px] border-[#e6e1d6] dark:border-slate-700/80 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] transition-colors"

export default function AnalyticsDashboard({
  initialSummaryData,
  initialBarangayData,
  initialDemographicData,
  initialKnowledgeData,
}: {
  initialSummaryData?: SummaryData | null
  initialBarangayData?: BarangayData[] | null
  initialDemographicData?: DemographicData | null
  initialKnowledgeData?: KnowledgeData[] | null
}) {
  const { user, isLoading: authLoading } = useAuth()

  const [loading, setLoading] = useState(!initialSummaryData)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")

  const [summary, setSummary] = useState<SummaryData | null>(initialSummaryData || null)
  const [barangayData, setBarangayData] = useState<BarangayData[]>(initialBarangayData || [])
  const [demographicData, setDemographicData] = useState<DemographicData | null>(initialDemographicData || null)
  const [knowledgeData, setKnowledgeData] = useState<KnowledgeData[]>(initialKnowledgeData || [])

  const [schoolAnalytics, setSchoolAnalytics] = useState<any>(null)
  const [schoolLoading, setSchoolLoading] = useState(false)
  const [feedbackAnalytics, setFeedbackAnalytics] = useState<any>(null)
  const [feedbackLoading, setFeedbackLoading] = useState(false)

  const [activeTab, setActiveTab] = useState<AnalyticsTab>("overview")
  const [barangaySearch, setBarangaySearch] = useState("")
  const [barangaySort, setBarangaySort] = useState<BarangaySort>("users")
  const [schoolSearch, setSchoolSearch] = useState("")
  const [expandedFeature, setExpandedFeature] = useState<string | null>(null)
  const [feedbackStarFilter, setFeedbackStarFilter] = useState<number | "all">("all")

  const fetchedSchoolsRef = useRef(false)
  const fetchedFeedbackRef = useRef(false)

  // Sync deferred Inertia props as they resolve
  useEffect(() => {
    if (initialBarangayData) setBarangayData(initialBarangayData)
  }, [initialBarangayData])

  useEffect(() => {
    if (initialDemographicData) setDemographicData(initialDemographicData)
  }, [initialDemographicData])

  useEffect(() => {
    if (initialKnowledgeData) setKnowledgeData(initialKnowledgeData)
  }, [initialKnowledgeData])

  const fetchSchoolAnalytics = useCallback(async () => {
    setSchoolLoading(true)
    try {
      const res = await axios.get('/api/admin/school-analytics')
      if (res.data) setSchoolAnalytics(res.data)
    } catch (err) {
      console.error("Failed to load school analytics:", err)
    } finally {
      setSchoolLoading(false)
    }
  }, [])

  const fetchFeedbackAnalytics = useCallback(async () => {
    setFeedbackLoading(true)
    try {
      const res = await axios.get('/api/admin/feedback-analytics')
      if (res.data) setFeedbackAnalytics(res.data)
    } catch (err) {
      console.error("Failed to load feedback analytics:", err)
    } finally {
      setFeedbackLoading(false)
    }
  }, [])

  const fetchAllData = useCallback(async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true)
      else setLoading(true)
      setError("")

      const refreshParam = refresh ? "&refresh=true" : ""

      const [summaryRes, barangayRes, demographicsRes, knowledgeRes, schoolRes, feedbackRes] = await Promise.all([
        axios.get(`/api/admin/analytics?type=summary${refreshParam}`),
        axios.get(`/api/admin/analytics?type=barangay${refreshParam}`),
        axios.get(`/api/admin/analytics?type=demographics${refreshParam}`),
        axios.get(`/api/admin/analytics?type=knowledge${refreshParam}`),
        axios.get('/api/admin/school-analytics').catch(() => ({ data: null })),
        axios.get('/api/admin/feedback-analytics').catch(() => ({ data: null })),
      ])

      setSummary(summaryRes.data.data)
      setBarangayData(barangayRes.data.data)
      setDemographicData(demographicsRes.data.data)
      setKnowledgeData(knowledgeRes.data.data)
      if (schoolRes.data) {
        setSchoolAnalytics(schoolRes.data)
        fetchedSchoolsRef.current = true
      }
      if (feedbackRes.data) {
        setFeedbackAnalytics(feedbackRes.data)
        fetchedFeedbackRef.current = true
      }
    } catch (err) {
      setError("Failed to load analytics data")
      console.error(err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  // Initial auth check + fallback load if Inertia didn't pass initialSummaryData
  useEffect(() => {
    if (authLoading) return
    if (!user?.permissions?.isAdmin) {
      router.visit("/")
      return
    }
    if (!initialSummaryData) {
      fetchAllData(false)
    } else {
      setLoading(false)
    }
  }, [user, authLoading, initialSummaryData, fetchAllData])

  // Lazy-fetch secondary tabs only when opened (keeps initial Overview super fast!)
  useEffect(() => {
    if (!user?.permissions?.isAdmin) return
    if (activeTab === "schools" && !fetchedSchoolsRef.current) {
      fetchedSchoolsRef.current = true
      fetchSchoolAnalytics()
    } else if (activeTab === "feedback" && !fetchedFeedbackRef.current) {
      fetchedFeedbackRef.current = true
      fetchFeedbackAnalytics()
    }
  }, [activeTab, user, fetchSchoolAnalytics, fetchFeedbackAnalytics])

  const handleExport = useCallback(() => {
    try {
      const a = document.createElement("a")
      a.href = "/api/admin/analytics/export"
      a.download = `safescape_analytics_${new Date().toISOString().split("T")[0]}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } catch {
      setError("Failed to export data")
    }
  }, [])

  // ── Memoized derived datasets ──
  const activeBarangays = useMemo(() => {
    const list = Array.isArray(barangayData) ? barangayData.filter((b) => (b.userCount || 0) > 0) : []
    const q = barangaySearch.trim().toLowerCase()
    const filtered = q ? list.filter((b) => b.barangay.toLowerCase().includes(q)) : list

    return [...filtered].sort((a, b) => {
      if (barangaySort === "score") return (b.avgPostTestScore || 0) - (a.avgPostTestScore || 0)
      if (barangaySort === "name") return a.barangay.localeCompare(b.barangay)
      return (b.userCount || 0) - (a.userCount || 0)
    })
  }, [barangayData, barangaySearch, barangaySort])

  const maxBarangayUsers = useMemo(() => {
    const list = Array.isArray(barangayData) ? barangayData : []
    return Math.max(...list.map((b) => b.userCount || 0), 1)
  }, [barangayData])

  const demographicTotals = useMemo(() => {
    if (!demographicData) return { gender: 0, ageGroups: 0, occupations: 0, schools: 0 }
    const sum = (obj?: Record<string, number>) =>
      Object.values(obj || {}).reduce((acc, v) => acc + (Number(v) || 0), 0)
    return {
      gender: sum(demographicData.gender),
      ageGroups: sum(demographicData.ageGroups),
      occupations: sum(demographicData.occupations),
      schools: sum(demographicData.schools),
    }
  }, [demographicData])

  const { weakKnowledge, strongKnowledge } = useMemo(() => {
    const list = Array.isArray(knowledgeData) ? knowledgeData : []
    return {
      weakKnowledge: list.filter((k) => (k.avgScore || 0) < 60),
      strongKnowledge: list.filter((k) => (k.avgScore || 0) >= 70),
    }
  }, [knowledgeData])

  const filteredSchools = useMemo(() => {
    const list = Array.isArray(schoolAnalytics?.schools) ? schoolAnalytics.schools : []
    const q = schoolSearch.trim().toLowerCase()
    return q ? list.filter((s: any) => s.name?.toLowerCase().includes(q)) : list
  }, [schoolAnalytics, schoolSearch])

  const filteredFeedback = useMemo(() => {
    const list = Array.isArray(feedbackAnalytics?.recentFeedback) ? feedbackAnalytics.recentFeedback : []
    return list
      .filter((fb: any) => feedbackStarFilter === "all" || fb.rating === feedbackStarFilter)
      .slice(0, 15)
  }, [feedbackAnalytics, feedbackStarFilter])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f5f0] dark:bg-slate-950 flex items-center justify-center">
        <Head title="Analytics | SafeScape" />
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-[#d60000] mx-auto" />
          <p className="mt-3 text-slate-500 dark:text-slate-400 font-bold text-sm">Loading analytics...</p>
        </div>
      </div>
    )
  }

  if (!user?.permissions?.isAdmin) {
    return null
  }

  const totalUsers = summary?.totalUsers || 0
  const profileConv = totalUsers > 0 ? Math.round(((summary?.profilesCompleted || 0) / totalUsers) * 100) : 0
  const postTestConv = totalUsers > 0 ? Math.round(((summary?.postTestsTaken || 0) / totalUsers) * 100) : 0

  return (
    <div className="min-h-screen relative bg-[#f7f5f0] dark:bg-slate-950 bg-[radial-gradient(#e5e0d6_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] font-sans transition-colors duration-300">
      <Head title="Analytics | SafeScape" />

      {/* ── Compact Sticky Header ── */}
      <header className="sticky top-0 z-50 bg-[#fffdf9]/92 dark:bg-slate-900/92 backdrop-blur-md border-b-2 border-[#e6e1d6] dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => router.visit("/admin")}
              aria-label="Back to Admin Panel"
              className="h-10 w-10 rounded-full bg-[#f7f5f0] dark:bg-slate-800 border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#0f172a] active:translate-y-0.5 active:shadow-none flex items-center justify-center hover:bg-[#efeae0] dark:hover:bg-slate-700 transition-all shrink-0 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5 text-slate-700 dark:text-white" strokeWidth={2.5} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-orange-100 dark:bg-orange-950/60 rounded-xl text-orange-600 dark:text-orange-400 shrink-0 hidden sm:flex">
                  <BarChart3 className="h-5 w-5" strokeWidth={2.5} />
                </div>
                <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                  Community Analytics
                </h1>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold truncate">
                Santa Cruz, Laguna · Fire Safety Insights
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fetchAllData(true)}
              disabled={refreshing}
              aria-label="Refresh analytics data"
              className="h-10 px-3 sm:px-4 rounded-xl bg-[#f7f5f0] dark:bg-slate-800 hover:bg-[#efeae0] dark:hover:bg-slate-700 border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#0f172a] active:translate-y-0.5 active:shadow-none text-slate-700 dark:text-slate-200 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} strokeWidth={2.5} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleExport}
              aria-label="Export CSV"
              className="h-10 px-3 sm:px-4 rounded-xl bg-[#d60000] hover:bg-red-600 text-white font-extrabold text-xs sm:text-sm shadow-[0_3px_0_#991b1b] active:translate-y-0.5 active:shadow-none inline-flex items-center gap-2 transition-all cursor-pointer"
            >
              <Download className="h-4 w-4" strokeWidth={2.5} />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>
        </div>
      </header>

      <main className="text-scalable max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* ── Clean Segmented Navigation Tabs (All 6 Tabs Immediately Visible) ── */}
        <div
          role="tablist"
          aria-label="Analytics sections"
          className="bg-[#f2efe9] dark:bg-slate-900/90 border-2 border-[#e6e1d6] dark:border-slate-800 p-1.5 rounded-2xl flex items-center gap-1 overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] snap-x"
        >
          {TABS.map((tab) => {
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
                  "relative flex-1 min-w-fit flex items-center justify-center gap-2 py-2.5 px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap snap-start transition-colors cursor-pointer outline-none",
                  isActive
                    ? "text-slate-900 dark:text-white"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="analytics-active-tab"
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
                <span className="relative z-10">{tab.label}</span>
              </button>
            )
          })}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* ── Active Tab View ── */}
        <AnimatePresence mode="wait">
          {/* 1. OVERVIEW TAB */}
          {activeTab === "overview" && (
            <motion.div
              key="tab-overview"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="space-y-6"
            >
              {loading ? (
                <AnalyticsOverviewSkeleton />
              ) : summary ? (
                <>
                  {/* Primary KPIs */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
                    <div className={cn(CARD_SURFACE, "p-5 sm:p-6 flex flex-col justify-between")}>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="font-extrabold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                          Total Users
                        </span>
                        <div className="p-2 bg-blue-50 dark:bg-blue-950/50 rounded-xl text-blue-600 dark:text-blue-400 shrink-0">
                          <Users className="h-4.5 w-4.5" strokeWidth={2.5} />
                        </div>
                      </div>
                      <div>
                        <div className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tabular-nums leading-none">
                          {summary.totalUsers}
                        </div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2">
                          {summary.profilesCompleted} profiles completed
                        </p>
                      </div>
                    </div>

                    <div className={cn(CARD_SURFACE, "p-5 sm:p-6 flex flex-col justify-between")}>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="font-extrabold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                          Pre-Tests
                        </span>
                        <div className="p-2 bg-orange-50 dark:bg-orange-950/50 rounded-xl text-orange-600 dark:text-orange-400 shrink-0">
                          <ClipboardCheck className="h-4.5 w-4.5" strokeWidth={2.5} />
                        </div>
                      </div>
                      <div>
                        <div className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tabular-nums leading-none">
                          {summary.preTestsTaken}
                        </div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
                          Avg score: {formatValue(summary.averagePreTestScore)} / 15
                        </p>
                      </div>
                    </div>

                    <div className={cn(CARD_SURFACE, "p-5 sm:p-6 flex flex-col justify-between")}>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="font-extrabold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                          Post-Tests
                        </span>
                        <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 rounded-xl text-emerald-600 dark:text-emerald-400 shrink-0">
                          <Award className="h-4.5 w-4.5" strokeWidth={2.5} />
                        </div>
                      </div>
                      <div>
                        <div className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tabular-nums leading-none">
                          {summary.postTestsTaken}
                        </div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
                          Avg score: {formatValue(summary.averagePostTestScore)} / 15
                        </p>
                      </div>
                    </div>

                    <div className={cn(CARD_SURFACE, "p-5 sm:p-6 flex flex-col justify-between")}>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span className="font-extrabold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                          Improvement
                        </span>
                        <div className="p-2 bg-rose-50 dark:bg-rose-950/50 rounded-xl text-rose-600 dark:text-rose-400 shrink-0">
                          <TrendingUp className="h-4.5 w-4.5" strokeWidth={2.5} />
                        </div>
                      </div>
                      <div>
                        <div
                          className={cn(
                            "text-3xl sm:text-4xl font-black tabular-nums leading-none",
                            summary.averageImprovement >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          )}
                        >
                          {summary.averageImprovement >= 0 ? "+" : ""}
                          {formatValue(summary.averageImprovement)}
                        </div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2">
                          avg points gained
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Secondary Engagement Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-5">
                    <div className={cn(CARD_SURFACE, "p-5 flex items-center gap-4")}>
                      <div className="p-2.5 bg-purple-50 dark:bg-purple-950/50 rounded-xl text-purple-600 dark:text-purple-400 shrink-0">
                        <Target className="h-5 w-5" strokeWidth={2.5} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Total XP Earned</p>
                        <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums leading-tight">
                          {(summary.totalEngagementPoints || 0).toLocaleString()}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-400">
                          Avg {formatValue(summary.avgEngagementPerUser)} per user
                        </p>
                      </div>
                    </div>

                    <div className={cn(CARD_SURFACE, "p-5 flex items-center gap-4")}>
                      <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 rounded-xl text-amber-600 dark:text-amber-400 shrink-0">
                        <Clock className="h-5 w-5" strokeWidth={2.5} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Active Today</p>
                        <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums leading-tight">
                          {summary.activeUsersToday}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-400">activities recorded today</p>
                      </div>
                    </div>

                    <div className={cn(CARD_SURFACE, "p-5 flex items-center gap-4")}>
                      <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 rounded-xl text-emerald-600 dark:text-emerald-400 shrink-0">
                        <Users className="h-5 w-5" strokeWidth={2.5} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Active This Week</p>
                        <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums leading-tight">
                          {summary.activeUsersThisWeek}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-400">unique active learners</p>
                      </div>
                    </div>
                  </div>

                  {/* Unified User Journey Funnel Card */}
                  <div className={cn(CARD_SURFACE, "p-5 sm:p-7 space-y-5")}>
                    <div>
                      <h2 className="text-lg font-black text-slate-900 dark:text-white">User Journey Funnel</h2>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                        Progression from registration to final post-test completion
                      </p>
                    </div>

                    <div className="space-y-4">
                      {[
                        {
                          label: "Registered Users",
                          desc: "Total platform accounts",
                          count: totalUsers,
                          pct: 100,
                          bar: "bg-blue-500",
                          badge: "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300",
                        },
                        {
                          label: "Profiles & Pre-Test",
                          desc: "Completed profile onboarding",
                          count: summary.profilesCompleted || 0,
                          pct: profileConv,
                          bar: "bg-orange-500",
                          badge: "bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300",
                        },
                        {
                          label: "Post-Test Graduates",
                          desc: "Completed final certification assessment",
                          count: summary.postTestsTaken || 0,
                          pct: postTestConv,
                          bar: "bg-emerald-500",
                          badge: "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300",
                        },
                      ].map((step) => (
                        <div
                          key={step.label}
                          className="p-4 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800/50 border border-[#e6e1d6] dark:border-slate-700/80 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">
                                {step.label}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{step.desc}</p>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                                {step.count}
                              </span>
                              <span className={cn("text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums", step.badge)}>
                                {step.pct}%
                              </span>
                            </div>
                          </div>
                          <div className="w-full h-2.5 bg-[#e6e1d6] dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={cn("h-full rounded-full transition-all duration-700", step.bar)}
                              style={{ width: `${step.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}
            </motion.div>
          )}

          {/* 2. BARANGAYS TAB (Unified Searchable & Sortable View) */}
          {activeTab === "barangay" && (
            <motion.div
              key="tab-barangay"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className={cn(CARD_SURFACE, "p-5 sm:p-7 space-y-5")}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                    Barangay Performance
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    User adoption and assessment scores across Santa Cruz, Laguna ({activeBarangays.length} active)
                  </p>
                </div>

                {/* Search + Sort Controls */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative w-full sm:w-56">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={barangaySearch}
                      onChange={(e) => setBarangaySearch(e.target.value)}
                      placeholder="Search barangay..."
                      className="w-full h-10 pl-9 pr-8 rounded-xl border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm font-semibold text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#ff4b3e]"
                    />
                    {barangaySearch && (
                      <button
                        type="button"
                        onClick={() => setBarangaySearch("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center bg-[#f2efe9] dark:bg-slate-800 p-1 rounded-xl border border-[#e6e1d6] dark:border-slate-700 shrink-0">
                    {(
                      [
                        { id: "users", label: "Users" },
                        { id: "score", label: "Score" },
                        { id: "name", label: "A–Z" },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setBarangaySort(s.id)}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-xs font-extrabold transition-colors cursor-pointer",
                          barangaySort === s.id
                            ? "bg-[#fffdf9] dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                        )}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {activeBarangays.length === 0 ? (
                <p className="text-center text-slate-400 font-bold py-10 text-sm">
                  {barangaySearch ? "No matching barangays found." : "No barangay data available yet."}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {activeBarangays.map((b) => {
                    const barWidth = Math.max(4, Math.round(((b.userCount || 0) / maxBarangayUsers) * 100))
                    return (
                      <div
                        key={b.barangay}
                        className="p-4 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800/50 border border-[#e6e1d6] dark:border-slate-700/75 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 sm:gap-4"
                      >
                        {/* Barangay Name + Distribution Bar */}
                        <div className="lg:col-span-6 space-y-1.5 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-slate-900 dark:text-white text-sm truncate">
                              {b.barangay}
                            </span>
                            <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                              {b.userCount} user{b.userCount !== 1 ? "s" : ""}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-[#e6e1d6] dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-orange-500 rounded-full transition-all duration-500"
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                        </div>

                        {/* Pre / Post / Improvement Metrics */}
                        <div className="lg:col-span-6 grid grid-cols-3 gap-2">
                          <div className="bg-[#fffdf9] dark:bg-slate-900/70 rounded-xl px-3 py-2 border border-[#e6e1d6] dark:border-slate-700/70 text-center">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Pre-Test</p>
                            <p className="text-sm font-black text-orange-600 dark:text-orange-400 tabular-nums mt-0.5">
                              {formatValue(b.avgPreTestScore)}/15
                            </p>
                          </div>
                          <div className="bg-[#fffdf9] dark:bg-slate-900/70 rounded-xl px-3 py-2 border border-[#e6e1d6] dark:border-slate-700/70 text-center">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Post-Test</p>
                            <p className="text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                              {formatValue(b.avgPostTestScore)}/15
                            </p>
                          </div>
                          <div className="bg-[#fffdf9] dark:bg-slate-900/70 rounded-xl px-3 py-2 border border-[#e6e1d6] dark:border-slate-700/70 text-center">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Gain</p>
                            <p
                              className={cn(
                                "text-sm font-black tabular-nums mt-0.5",
                                b.avgImprovement >= 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-600 dark:text-rose-400"
                              )}
                            >
                              {b.avgImprovement >= 0 ? "+" : ""}
                              {formatValue(b.avgImprovement)}%
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* 3. DEMOGRAPHICS TAB */}
          {activeTab === "demographics" && demographicData && (
            <motion.div
              key="tab-demographics"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="grid grid-cols-1 md:grid-cols-2 gap-5"
            >
              {[
                {
                  title: "Gender",
                  icon: Users,
                  iconColor: "bg-pink-50 dark:bg-pink-950/50 text-pink-600 dark:text-pink-400",
                  barColor: "bg-pink-500",
                  unit: "users",
                  total: demographicTotals.gender,
                  entries: Object.entries(demographicData.gender || {}),
                },
                {
                  title: "Age Groups",
                  icon: Clock,
                  iconColor: "bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400",
                  barColor: "bg-purple-500",
                  unit: "users",
                  total: demographicTotals.ageGroups,
                  entries: Object.entries(demographicData.ageGroups || {}).filter(([, c]) => (c as number) > 0),
                },
                {
                  title: "Top Occupations",
                  icon: Briefcase,
                  iconColor: "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400",
                  barColor: "bg-emerald-500",
                  unit: "adults",
                  total: demographicTotals.occupations,
                  entries: Object.entries(demographicData.occupations || {})
                    .sort(([, a], [, b]) => (b as number) - (a as number))
                    .slice(0, 6),
                },
                {
                  title: "Top Schools",
                  icon: GraduationCap,
                  iconColor: "bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400",
                  barColor: "bg-sky-500",
                  unit: "students",
                  total: demographicTotals.schools,
                  entries: Object.entries(demographicData.schools || {})
                    .sort(([, a], [, b]) => (b as number) - (a as number))
                    .slice(0, 6),
                },
              ].map((card) => {
                const Icon = card.icon
                return (
                  <div key={card.title} className={cn(CARD_SURFACE, "p-5 sm:p-6 flex flex-col gap-5")}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className={cn("p-2 rounded-xl shrink-0", card.iconColor)}>
                          <Icon className="h-4.5 w-4.5" strokeWidth={2.5} />
                        </div>
                        <h3 className="font-black text-slate-900 dark:text-white text-base">{card.title}</h3>
                      </div>
                      <span className="text-xs font-bold text-slate-400 tabular-nums">
                        {card.total} {card.unit}
                      </span>
                    </div>

                    <div className="space-y-3.5 flex-1">
                      {card.entries.length === 0 ? (
                        <p className="text-center text-slate-400 font-semibold py-6 text-xs">No data available yet</p>
                      ) : (
                        card.entries.map(([label, count]) => {
                          const num = Number(count) || 0
                          const pct = card.total > 0 ? Math.round((num / card.total) * 100) : 0
                          return (
                            <div key={label} className="space-y-1.5">
                              <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                                <span className="font-bold text-slate-700 dark:text-slate-200 truncate">{label}</span>
                                <span className="font-extrabold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                                  {num} <span className="text-slate-400 font-semibold">({pct}%)</span>
                                </span>
                              </div>
                              <div className="w-full h-2.5 bg-[#ece7dc] dark:bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={cn("h-full rounded-full transition-all duration-700", card.barColor)}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>
                  </div>
                )
              })}
            </motion.div>
          )}

          {/* 4. KNOWLEDGE GAPS TAB */}
          {activeTab === "knowledge" && (
            <motion.div
              key="tab-knowledge"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="space-y-5"
            >
              {/* Actionable Insights Surfaced First */}
              {knowledgeData.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className={cn(CARD_SURFACE, "p-5 sm:p-6 space-y-3")}>
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-rose-50 dark:bg-rose-950/50 rounded-xl text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="h-4.5 w-4.5" strokeWidth={2.5} />
                      </div>
                      <div>
                        <h3 className="font-black text-rose-700 dark:text-rose-400 text-sm sm:text-base">
                          Priority Focus (&lt; 60%)
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                          Topics where learners need more support
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {weakKnowledge.length === 0 ? (
                        <span className="text-xs font-bold text-slate-500 bg-[#f7f5f0] dark:bg-slate-800 px-3 py-1.5 rounded-xl">
                          No critical gaps identified!
                        </span>
                      ) : (
                        weakKnowledge.map((k) => (
                          <span
                            key={k.category}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 text-xs font-extrabold"
                          >
                            {k.category}
                            <span className="tabular-nums opacity-80">{k.avgScore}%</span>
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div className={cn(CARD_SURFACE, "p-5 sm:p-6 space-y-3")}>
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 rounded-xl text-emerald-600 dark:text-emerald-400">
                        <Award className="h-4.5 w-4.5" strokeWidth={2.5} />
                      </div>
                      <div>
                        <h3 className="font-black text-emerald-700 dark:text-emerald-400 text-sm sm:text-base">
                          Strong Knowledge (≥ 70%)
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                          Topics learners consistently master
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {strongKnowledge.length === 0 ? (
                        <span className="text-xs font-bold text-slate-500 bg-[#f7f5f0] dark:bg-slate-800 px-3 py-1.5 rounded-xl">
                          More assessment data needed.
                        </span>
                      ) : (
                        strongKnowledge.map((k) => (
                          <span
                            key={k.category}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-xs font-extrabold"
                          >
                            {k.category}
                            <span className="tabular-nums opacity-80">{k.avgScore}%</span>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Category Breakdown */}
              <div className={cn(CARD_SURFACE, "p-5 sm:p-7 space-y-4")}>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                    Category Breakdown
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    Sorted from lowest accuracy to highest
                  </p>
                </div>

                {knowledgeData.length === 0 ? (
                  <p className="text-center text-slate-400 font-bold py-10 text-sm">
                    No assessment data available yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {knowledgeData.map((k) => (
                      <div
                        key={k.category}
                        className="p-4 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800/50 border border-[#e6e1d6] dark:border-slate-700/80 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">
                            {k.category}
                          </span>
                          <span
                            className={cn(
                              "text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums",
                              k.avgScore >= 70
                                ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                                : k.avgScore >= 50
                                  ? "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400"
                                  : "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400"
                            )}
                          >
                            {k.avgScore}% accuracy
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-[#e6e1d6] dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-700",
                              k.avgScore >= 70 ? "bg-emerald-500" : k.avgScore >= 50 ? "bg-amber-500" : "bg-rose-500"
                            )}
                            style={{ width: `${Math.max(2, k.avgScore)}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap gap-4 text-xs font-bold tabular-nums">
                          <span className="text-slate-500 dark:text-slate-400">Questions: {k.totalQuestions}</span>
                          <span className="text-emerald-600 dark:text-emerald-400">Correct: {k.correctAnswers}</span>
                          <span className="text-rose-600 dark:text-rose-400">Incorrect: {k.incorrectAnswers}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* 5. SCHOOLS TAB */}
          {activeTab === "schools" && (
            <motion.div
              key="tab-schools"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="space-y-5"
            >
              {schoolLoading ? (
                <div className={cn(CARD_SURFACE, "p-12 flex flex-col items-center justify-center gap-3")}>
                  <Loader2 className="h-8 w-8 animate-spin text-[#d60000]" />
                  <p className="text-sm font-bold text-slate-500">Loading school analytics...</p>
                </div>
              ) : (
                <>
                  {schoolAnalytics?.summary && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                      {[
                        { label: "Schools", value: schoolAnalytics.summary.totalSchools, color: "text-slate-900 dark:text-white" },
                        { label: "Students", value: schoolAnalytics.summary.totalStudents, color: "text-slate-900 dark:text-white" },
                        { label: "Avg Pre-Test", value: formatValue(schoolAnalytics.summary.overallAvgPreTest), color: "text-orange-600 dark:text-orange-400" },
                        { label: "Avg Post-Test", value: formatValue(schoolAnalytics.summary.overallAvgPostTest), color: "text-emerald-600 dark:text-emerald-400" },
                        { label: "Completion", value: `${formatValue(schoolAnalytics.summary.overallCompletionRate)}%`, color: "text-blue-600 dark:text-blue-400" },
                      ].map((stat, idx) => (
                        <div
                          key={stat.label}
                          className={cn(
                            CARD_SURFACE,
                            "p-4 sm:p-5",
                            idx === 4 && "col-span-2 sm:col-span-1"
                          )}
                        >
                          <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                            {stat.label}
                          </p>
                          <p className={cn("text-2xl sm:text-3xl font-black tabular-nums mt-1", stat.color)}>
                            {stat.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className={cn(CARD_SURFACE, "p-5 sm:p-7 space-y-5")}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                          School Leaderboard
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                          Ranked by average post-test score
                        </p>
                      </div>
                      <div className="relative w-full sm:w-56">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={schoolSearch}
                          onChange={(e) => setSchoolSearch(e.target.value)}
                          placeholder="Search school..."
                          className="w-full h-10 pl-9 pr-8 rounded-xl border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm font-semibold text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#ff4b3e]"
                        />
                        {schoolSearch && (
                          <button
                            type="button"
                            onClick={() => setSchoolSearch("")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {filteredSchools.length === 0 ? (
                      <p className="text-center text-slate-400 font-bold py-10 text-sm">
                        {schoolSearch ? "No matching schools found." : "No school data available yet."}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {filteredSchools.map((school: any, index: number) => {
                          const increase =
                            school.averagePreTestScore > 0
                              ? Math.round(
                                  ((school.averagePostTestScore - school.averagePreTestScore) /
                                    school.averagePreTestScore) *
                                    100
                                )
                              : 0
                          return (
                            <div
                              key={school.id}
                              className="p-4 sm:p-5 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800/50 border border-[#e6e1d6] dark:border-slate-700/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                            >
                              <div className="flex items-center gap-3.5 min-w-0">
                                <span
                                  className={cn(
                                    "w-10 h-10 rounded-xl flex items-center justify-center font-black text-base shrink-0",
                                    index === 0
                                      ? "bg-amber-400 text-amber-950 shadow-[0_3px_0_#b45309]"
                                      : index === 1
                                        ? "bg-slate-300 text-slate-800 shadow-[0_3px_0_#64748b]"
                                        : index === 2
                                          ? "bg-orange-400 text-orange-950 shadow-[0_3px_0_#c2410c]"
                                          : "bg-[#ece7dc] dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                                  )}
                                >
                                  {index + 1}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base truncate">
                                    {school.name}
                                  </p>
                                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize mt-0.5">
                                    {school.totalStudents} students · {school.type}
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-4 gap-2 shrink-0 lg:w-[360px]">
                                <div className="bg-[#fffdf9] dark:bg-slate-900/70 rounded-xl p-2 border border-[#e6e1d6] dark:border-slate-700/70 text-center">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase">Pre</p>
                                  <p className="text-sm font-black text-orange-600 dark:text-orange-400 tabular-nums">
                                    {formatValue(school.averagePreTestScore)}
                                  </p>
                                </div>
                                <div className="bg-[#fffdf9] dark:bg-slate-900/70 rounded-xl p-2 border border-[#e6e1d6] dark:border-slate-700/70 text-center">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase">Post</p>
                                  <p className="text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                                    {formatValue(school.averagePostTestScore)}
                                  </p>
                                </div>
                                <div className="bg-[#fffdf9] dark:bg-slate-900/70 rounded-xl p-2 border border-[#e6e1d6] dark:border-slate-700/70 text-center">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase">Gain</p>
                                  <p className="text-sm font-black text-amber-600 dark:text-amber-400 tabular-nums">
                                    {increase >= 0 ? `+${increase}%` : `${increase}%`}
                                  </p>
                                </div>
                                <div className="bg-[#fffdf9] dark:bg-slate-900/70 rounded-xl p-2 border border-[#e6e1d6] dark:border-slate-700/70 text-center">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase">Done</p>
                                  <p className="text-sm font-black text-blue-600 dark:text-blue-400 tabular-nums">
                                    {formatValue(school.averageCompletionRate)}%
                                  </p>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* 6. FEEDBACK TAB */}
          {activeTab === "feedback" && (
            <motion.div
              key="tab-feedback"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="space-y-5"
            >
              {feedbackLoading ? (
                <div className={cn(CARD_SURFACE, "p-12 flex flex-col items-center justify-center gap-3")}>
                  <Loader2 className="h-8 w-8 animate-spin text-[#d60000]" />
                  <p className="text-sm font-bold text-slate-500">Loading feedback analytics...</p>
                </div>
              ) : (
                <>
                  {/* Feedback Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className={cn(CARD_SURFACE, "p-5 sm:p-6 flex flex-col justify-between")}>
                      <div className="flex items-center gap-2.5 mb-3">
                        <div className="p-2 bg-amber-50 dark:bg-amber-950/50 rounded-xl text-amber-500">
                          <Star className="h-4.5 w-4.5 fill-current" />
                        </div>
                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Average Rating
                        </span>
                      </div>
                      <div className="text-4xl font-black text-amber-500 tabular-nums">
                        {formatValue(feedbackAnalytics?.overallAverage)}
                        <span className="text-lg text-slate-400 font-bold"> / 5</span>
                      </div>
                    </div>

                    <div className={cn(CARD_SURFACE, "p-5 sm:p-6 flex flex-col justify-between")}>
                      <div className="flex items-center gap-2.5 mb-3">
                        <div className="p-2 bg-blue-50 dark:bg-blue-950/50 rounded-xl text-blue-600 dark:text-blue-400">
                          <MessageSquare className="h-4.5 w-4.5" strokeWidth={2.5} />
                        </div>
                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Total Reviews
                        </span>
                      </div>
                      <div className="text-4xl font-black text-slate-900 dark:text-white tabular-nums">
                        {feedbackAnalytics?.totalFeedback || 0}
                      </div>
                    </div>

                    {/* Interactive Rating Distribution (click a bar to filter reviews!) */}
                    <div className={cn(CARD_SURFACE, "p-5 sm:p-6")}>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Rating Breakdown
                      </span>
                      <div className="mt-3 space-y-1.5">
                        {[5, 4, 3, 2, 1].map((star) => {
                          const count = feedbackAnalytics?.ratingDistribution?.[star] || 0
                          const total = feedbackAnalytics?.totalFeedback || 1
                          const pct = Math.round((count / total) * 100) || 0
                          const active = feedbackStarFilter === star
                          return (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setFeedbackStarFilter(active ? "all" : star)}
                              className={cn(
                                "w-full flex items-center gap-2 px-1.5 py-0.5 rounded-lg transition-colors cursor-pointer",
                                active
                                  ? "bg-amber-50 dark:bg-amber-500/15"
                                  : "hover:bg-[#f2efe9] dark:hover:bg-slate-800/60"
                              )}
                            >
                              <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-amber-500 w-7 shrink-0 tabular-nums">
                                {star}
                                <Star className="h-3 w-3 fill-current" />
                              </span>
                              <div className="flex-1 h-2 bg-[#ece7dc] dark:bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-xs font-bold text-slate-400 tabular-nums w-6 text-right">
                                {count}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Ratings by Feature */}
                  <div className={cn(CARD_SURFACE, "p-5 sm:p-7 space-y-4")}>
                    <div>
                      <h2 className="text-lg font-black text-slate-900 dark:text-white">Ratings by Feature</h2>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                        Click a feature to inspect individual reviews
                      </p>
                    </div>

                    {(!feedbackAnalytics?.byFeatureName || feedbackAnalytics.byFeatureName.length === 0) ? (
                      <p className="text-center text-slate-400 font-bold py-8 text-sm">No feature ratings yet.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {feedbackAnalytics.byFeatureName.map((f: any) => {
                          const isOpen = expandedFeature === f.featureName
                          return (
                            <div
                              key={f.featureName}
                              className="rounded-2xl bg-[#f7f5f0] dark:bg-slate-800/50 border border-[#e6e1d6] dark:border-slate-700/80 overflow-hidden"
                            >
                              <button
                                type="button"
                                onClick={() => setExpandedFeature(isOpen ? null : f.featureName)}
                                className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#f2efe9] dark:hover:bg-slate-800 transition-colors"
                              >
                                <div className="min-w-0">
                                  <p className="font-extrabold text-slate-900 dark:text-white text-sm truncate">
                                    {f.featureName}
                                  </p>
                                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize mt-0.5">
                                    {f.featureType} · {f.totalCount} review{f.totalCount !== 1 ? "s" : ""}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="inline-flex items-center gap-1 font-black text-amber-500 text-base tabular-nums">
                                    {formatValue(f.avgRating)}
                                    <Star className="h-4 w-4 fill-current" />
                                  </span>
                                  <ChevronDown
                                    className={cn(
                                      "h-4 w-4 text-slate-400 transition-transform duration-200",
                                      isOpen && "rotate-180"
                                    )}
                                  />
                                </div>
                              </button>

                              <AnimatePresence initial={false}>
                                {isOpen && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.18 }}
                                    className="overflow-hidden border-t border-[#e6e1d6] dark:border-slate-700/80"
                                  >
                                    <div className="p-3.5 space-y-2">
                                      {f.reviews && f.reviews.length > 0 ? (
                                        f.reviews.map((review: any) => (
                                          <div
                                            key={review.id}
                                            className="bg-[#fffdf9] dark:bg-slate-900/70 rounded-xl p-3 border border-[#e6e1d6] dark:border-slate-700/70"
                                          >
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                                                {review.user?.name || "Anonymous"}
                                              </span>
                                              <div className="flex items-center gap-0.5">
                                                {Array.from({ length: 5 }).map((_, i) => (
                                                  <Star
                                                    key={i}
                                                    className={cn(
                                                      "h-3 w-3",
                                                      i < review.rating
                                                        ? "text-amber-400 fill-amber-400"
                                                        : "text-slate-200 dark:text-slate-700"
                                                    )}
                                                  />
                                                ))}
                                              </div>
                                            </div>
                                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                                              {review.comments || <span className="italic text-slate-400">No comment</span>}
                                            </p>
                                          </div>
                                        ))
                                      ) : (
                                        <p className="text-xs font-semibold text-slate-400 text-center py-2">
                                          No written reviews.
                                        </p>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* Recent Feedback */}
                  <div className={cn(CARD_SURFACE, "p-5 sm:p-7 space-y-4")}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <h2 className="text-lg font-black text-slate-900 dark:text-white">Recent Feedback</h2>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setFeedbackStarFilter("all")}
                          className={cn(
                            "px-3 py-1 rounded-full text-xs font-extrabold transition-colors cursor-pointer",
                            feedbackStarFilter === "all"
                              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                              : "bg-[#f2efe9] dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-[#e6e1d6]"
                          )}
                        >
                          All
                        </button>
                        {[5, 4, 3, 2, 1].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackStarFilter(star)}
                            className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold transition-colors cursor-pointer",
                              feedbackStarFilter === star
                                ? "bg-amber-400 text-amber-950"
                                : "bg-[#f2efe9] dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-[#e6e1d6]"
                            )}
                          >
                            {star}
                            <Star className="h-3 w-3 fill-current" />
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredFeedback.length === 0 ? (
                      <p className="text-center text-slate-400 font-bold py-8 text-sm">
                        No feedback matches this filter.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {filteredFeedback.map((fb: any) => (
                          <div
                            key={fb.id}
                            className="p-4 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800/50 border border-[#e6e1d6] dark:border-slate-700/80"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                                {fb.user?.name || "Anonymous"}
                              </span>
                              <div className="flex items-center gap-0.5 shrink-0">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={cn(
                                      "h-3.5 w-3.5",
                                      i < fb.rating
                                        ? "text-amber-400 fill-amber-400"
                                        : "text-slate-200 dark:text-slate-700"
                                    )}
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
                              {fb.featureName} · {new Date(fb.created_at).toLocaleDateString()}
                            </p>
                            {fb.comments && (
                              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-2 leading-relaxed">
                                &ldquo;{fb.comments}&rdquo;
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
