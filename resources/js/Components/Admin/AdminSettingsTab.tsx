import React, { useState, useEffect } from "react"
import { Label } from "@/Components/ui/label"
import { Input } from "@/Components/ui/input"
import { Textarea } from "@/Components/ui/textarea"
import { Button } from "@/Components/ui/button"
import { Switch } from "@/Components/ui/switch"
import {
  AlertCircle,
  Check,
  ShieldAlert,
  Loader2,
  Save,
  Power,
  Megaphone,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  X,
  Globe,
} from "lucide-react"
import { apiFetch } from "@/lib/api-fetch"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/Components/ui/alert-dialog"

const WARNING_PRESETS = [5, 15, 30, 60]
const MAINTENANCE_PRESETS = [15, 30, 60, 120]

export const AdminSettingsTab: React.FC = () => {
  const [maintenance, setMaintenance] = useState({
    is_active: false,
    message: "",
    warning_active: false,
    warning_message: "",
    scheduled_at: null as string | null,
    duration_minutes: 15,
    maintenance_duration_minutes: 30,
    maintenance_until: null as string | null,
  })

  const [loading, setLoading] = useState(true)
  const [savingAction, setSavingAction] = useState<"warning-toggle" | "warning-save" | "maint-save" | "maint-toggle" | null>(null)
  const [tabError, setTabError] = useState("")
  const [tabSuccess, setTabSuccess] = useState("")

  // Password Confirmation Dialog
  const [showPasswordDialog, setShowPasswordDialog] = useState(false)
  const [adminPassword, setAdminPassword] = useState("")
  const [showAdminPassword, setShowAdminPassword] = useState(false)
  const [passwordError, setPasswordError] = useState("")

  const saving = savingAction !== null

  const applyServerSettings = (settings: any) => {
    setMaintenance({
      is_active: !!settings.is_active,
      message: settings.message || "",
      warning_active: !!settings.warning_active,
      warning_message: settings.warning_message || "",
      scheduled_at: settings.scheduled_at || null,
      duration_minutes: settings.duration_minutes || 15,
      maintenance_duration_minutes: settings.maintenance_duration_minutes || 30,
      maintenance_until: settings.maintenance_until || null,
    })
  }

  const fetchSettings = async () => {
    setLoading(true)
    setTabError("")
    try {
      const response = await apiFetch("/api/admin/settings/maintenance")
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.settings) {
          applyServerSettings(data.settings)
        }
      } else {
        setTabError("Failed to load system settings.")
      }
    } catch (err) {
      console.error("Error fetching settings:", err)
      setTabError("Failed to connect to system settings API.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  useEffect(() => {
    if (!tabSuccess) return
    const t = window.setTimeout(() => setTabSuccess(""), 4500)
    return () => window.clearTimeout(t)
  }, [tabSuccess])

  const handleToggleWarning = async () => {
    if (saving) return
    setSavingAction("warning-toggle")
    setTabError("")
    setTabSuccess("")

    const nextWarningActive = !maintenance.warning_active
    const duration = parseInt(maintenance.duration_minutes as any, 10) || 15
    const scheduledAt = nextWarningActive
      ? new Date(Date.now() + duration * 60 * 1000).toISOString()
      : null

    try {
      const response = await apiFetch("/api/admin/settings/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          is_active: maintenance.is_active,
          message: maintenance.message,
          warning_active: nextWarningActive,
          warning_message: maintenance.warning_message,
          scheduled_at: scheduledAt,
          duration_minutes: duration,
          maintenance_duration_minutes: parseInt(maintenance.maintenance_duration_minutes as any, 10) || 30,
          maintenance_until: maintenance.maintenance_until,
        }),
      })

      const data = await response.json()
      if (response.ok && data.success) {
        applyServerSettings(data.settings)
        setTabSuccess(
          data.settings.warning_active
            ? `Warning banner is now live (${duration} min countdown).`
            : "Warning banner turned off."
        )
      } else {
        setTabError(data.errors?.warning_message?.[0] || data.message || "Failed to update warning banner.")
      }
    } catch (err) {
      console.error("Error updating settings:", err)
      setTabError("Network error occurred.")
    } finally {
      setSavingAction(null)
    }
  }

  const handleSaveDraft = async (kind: "warning-save" | "maint-save") => {
    if (saving) return
    setSavingAction(kind)
    setTabError("")
    setTabSuccess("")

    try {
      const response = await apiFetch("/api/admin/settings/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          is_active: maintenance.is_active,
          message: maintenance.message,
          warning_active: maintenance.warning_active,
          warning_message: maintenance.warning_message,
          scheduled_at: maintenance.scheduled_at,
          duration_minutes: parseInt(maintenance.duration_minutes as any, 10) || 15,
          maintenance_duration_minutes: parseInt(maintenance.maintenance_duration_minutes as any, 10) || 30,
          maintenance_until: maintenance.maintenance_until,
        }),
      })

      const data = await response.json()
      if (response.ok && data.success) {
        applyServerSettings(data.settings)
        setTabSuccess(
          kind === "warning-save"
            ? "Warning banner settings saved."
            : "Maintenance screen message saved."
        )
      } else {
        setTabError(
          data.errors?.warning_message?.[0] ||
          data.errors?.message?.[0] ||
          data.message ||
          "Failed to save settings."
        )
      }
    } catch (err) {
      console.error("Error saving settings:", err)
      setTabError("Network error occurred.")
    } finally {
      setSavingAction(null)
    }
  }

  const handleToggleMaintenanceClick = () => {
    setTabError("")
    setTabSuccess("")

    if (!maintenance.is_active) {
      setAdminPassword("")
      setShowAdminPassword(false)
      setPasswordError("")
      setShowPasswordDialog(true)
    } else {
      saveMaintenanceMode(false)
    }
  }

  const handleConfirmMaintenanceMode = () => {
    if (!adminPassword) {
      setPasswordError("Please enter your password.")
      return
    }
    setPasswordError("")
    saveMaintenanceMode(true)
  }

  const saveMaintenanceMode = async (isActive: boolean) => {
    setSavingAction("maint-toggle")

    try {
      const maintMinutes = parseInt(maintenance.maintenance_duration_minutes as any, 10) || 30
      const nextMaintenanceUntil = isActive
        ? new Date(Date.now() + maintMinutes * 60 * 1000).toISOString()
        : null

      const payload: any = {
        is_active: isActive,
        message: maintenance.message,
        // Automatically dismiss the warning banner when maintenance lockout begins
        warning_active: isActive ? false : maintenance.warning_active,
        warning_message: maintenance.warning_message,
        scheduled_at: isActive ? null : maintenance.scheduled_at,
        duration_minutes: parseInt(maintenance.duration_minutes as any, 10) || 15,
        maintenance_duration_minutes: maintMinutes,
        maintenance_until: nextMaintenanceUntil,
      }

      if (isActive) {
        payload.password = adminPassword
      }

      const response = await apiFetch("/api/admin/settings/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()
      if (response.ok && data.success) {
        applyServerSettings(data.settings)
        setTabSuccess(
          isActive
            ? "Maintenance Mode enabled. Non-admin users now see the maintenance page."
            : "Platform is back online for all users."
        )
        setShowPasswordDialog(false)
      } else {
        if (isActive && data.errors?.password) {
          setPasswordError(data.errors.password[0])
        } else {
          setTabError(data.message || "Failed to update maintenance status.")
          setShowPasswordDialog(false)
        }
      }
    } catch (err) {
      console.error("Error setting maintenance status:", err)
      setTabError("Network error occurred.")
      setShowPasswordDialog(false)
    } finally {
      setSavingAction(null)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-[#fffdf9] dark:bg-slate-900/60 rounded-[2rem] border-2 border-dashed border-[#e6e1d6] dark:border-slate-700">
        <Loader2 className="h-9 w-9 text-[#d60000] animate-spin mb-3" />
        <p className="text-slate-500 dark:text-slate-400 font-bold text-sm">Loading system settings...</p>
      </div>
    )
  }

  return (
    <div className="space-y-5 w-full">
      {/* ── Live System Status Summary Bar ── */}
      <div className="bg-[#fffdf9] dark:bg-slate-900 rounded-[1.5rem] border-[3px] border-[#e6e1d6] dark:border-slate-700/80 shadow-[0_6px_0_#d6cfc2] dark:shadow-[0_6px_0_#1e293b] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
              maintenance.is_active
                ? "bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400"
                : maintenance.warning_active
                  ? "bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400"
                  : "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {maintenance.is_active ? (
              <ShieldAlert className="h-5 w-5" strokeWidth={2.5} />
            ) : maintenance.warning_active ? (
              <Megaphone className="h-5 w-5" strokeWidth={2.5} />
            ) : (
              <Globe className="h-5 w-5" strokeWidth={2.5} />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                {maintenance.is_active
                  ? "Platform Locked for Maintenance"
                  : maintenance.warning_active
                    ? "Platform Online · Warning Banner Active"
                    : "Platform Online"}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              {maintenance.is_active
                ? "Only administrators can browse right now. All other users see the maintenance screen."
                : maintenance.warning_active
                  ? "Users are seeing a live countdown notice at the bottom of the page."
                  : "All users can access SafeScape normally."}
            </p>
          </div>
        </div>

        {/* Simple 2-step workflow indicator */}
        <div className="hidden md:flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 bg-[#f7f5f0] dark:bg-slate-800/70 px-3.5 py-2 rounded-xl border border-[#e6e1d6] dark:border-slate-700/80 shrink-0">
          <span className={maintenance.warning_active ? "text-amber-600 dark:text-amber-400 font-extrabold" : ""}>
            1. Warn Users
          </span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className={maintenance.is_active ? "text-rose-600 dark:text-rose-400 font-extrabold" : ""}>
            2. Lock Platform
          </span>
        </div>
      </div>

      {/* Feedback Banners */}
      {tabSuccess && (
        <div className="bg-emerald-50 dark:bg-emerald-950/35 border-2 border-emerald-200 dark:border-emerald-800/60 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
          <div className="flex items-center gap-2.5">
            <span className="h-6 w-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
            </span>
            <span>{tabSuccess}</span>
          </div>
          <button type="button" onClick={() => setTabSuccess("")} className="text-emerald-500 hover:text-emerald-700 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {tabError && (
        <div className="bg-rose-50 dark:bg-rose-950/35 border-2 border-rose-200 dark:border-rose-800/60 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-rose-700 dark:text-rose-300 font-bold text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{tabError}</span>
          </div>
          <button type="button" onClick={() => setTabError("")} className="text-rose-500 hover:text-rose-700 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ── Two-Column Workflow Cards ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* STEP 1: Pre-Maintenance Warning Banner */}
        <section className="rounded-[1.75rem] border-[3px] border-[#e6e1d6] dark:border-slate-700/80 shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] bg-[#fffdf9] dark:bg-slate-900 p-6 sm:p-7 flex flex-col gap-5 transition-colors">
          {/* Card Header with Direct Cupertino Toggle */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ece7dc] dark:border-slate-800">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-11 w-11 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 flex items-center justify-center shrink-0">
                <Megaphone className="h-5 w-5 text-amber-500" strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    Step 1
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                  Warning Banner
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  Give active users a heads-up before shutting down.
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1 shrink-0 pt-0.5">
              <Switch
                checked={maintenance.warning_active}
                onCheckedChange={() => handleToggleWarning()}
                disabled={saving}
                aria-label="Toggle live warning banner"
                className="data-[state=checked]:bg-amber-500 focus-visible:ring-amber-500/25"
              />
              <span className={`text-[11px] font-extrabold ${maintenance.warning_active ? "text-amber-600 dark:text-amber-400" : "text-slate-400"}`}>
                {savingAction === "warning-toggle" ? "Updating..." : maintenance.warning_active ? "Live" : "Off"}
              </span>
            </div>
          </div>

          {/* Duration with Quick Presets */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="warning-duration" className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Countdown (minutes)
              </Label>
              <div className="flex items-center gap-1">
                {WARNING_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setMaintenance({ ...maintenance, duration_minutes: mins })}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                      Number(maintenance.duration_minutes) === mins
                        ? "bg-amber-500 text-slate-950"
                        : "bg-[#f2efe9] dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-[#e6e1d6] dark:hover:bg-slate-700"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
            <Input
              id="warning-duration"
              type="number"
              min={1}
              max={1440}
              value={(maintenance.duration_minutes as any) === "" ? "" : (maintenance.duration_minutes || 15)}
              onChange={(e) => {
                const val = e.target.value
                setMaintenance({
                  ...maintenance,
                  duration_minutes: val === "" ? ("" as any) : parseInt(val, 10),
                })
              }}
              placeholder="15"
              className="border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 dark:text-white rounded-xl focus-visible:border-amber-500 focus-visible:ring-0 font-bold h-11"
            />
          </div>

          {/* Message */}
          <div className="space-y-2">
            <Label htmlFor="warning-message-text" className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              Banner Message
            </Label>
            <Textarea
              id="warning-message-text"
              rows={3}
              value={maintenance.warning_message}
              onChange={(e) => setMaintenance({ ...maintenance, warning_message: e.target.value })}
              placeholder="e.g., SafeScape will pause for scheduled updates in 15 minutes. Please save your progress."
              className="border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 dark:text-white rounded-xl focus-visible:border-amber-500 focus-visible:ring-0 font-medium resize-none text-sm"
            />
          </div>

          {/* Compact Live Preview */}
          <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/50 px-3.5 py-2.5">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
              User Banner Preview
            </p>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 line-clamp-2">
              {maintenance.warning_message.trim() || "Your scheduled maintenance notice will appear here."}
            </p>
          </div>

          {/* Action */}
          <div className="pt-1 mt-auto">
            <button
              type="button"
              onClick={() => handleSaveDraft("warning-save")}
              disabled={saving}
              className="w-full h-11 inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black rounded-xl shadow-[0_4px_0_#b45309] active:translate-y-0.5 active:shadow-none transition-all text-sm cursor-pointer"
            >
              {savingAction === "warning-save" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" strokeWidth={2.5} />
              )}
              Save Banner Settings
            </button>
          </div>
        </section>

        {/* STEP 2: Maintenance Mode Lockout */}
        <section
          className={`rounded-[1.75rem] border-[3px] shadow-[0_8px_0_#d6cfc2] dark:shadow-[0_8px_0_#1e293b] bg-[#fffdf9] dark:bg-slate-900 p-6 sm:p-7 flex flex-col gap-5 transition-colors ${
            maintenance.is_active
              ? "border-rose-400 dark:border-rose-600/70"
              : "border-[#e6e1d6] dark:border-slate-700/80"
          }`}
        >
          {/* Card Header with Clear Online / Locked Pill */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ece7dc] dark:border-slate-800">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`h-11 w-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                  maintenance.is_active
                    ? "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60"
                    : "bg-[#f7f5f0] dark:bg-slate-800 border-[#e6e1d6] dark:border-slate-700"
                }`}
              >
                <ShieldAlert
                  className={`h-5 w-5 ${maintenance.is_active ? "text-rose-500" : "text-slate-600 dark:text-slate-300"}`}
                  strokeWidth={2.5}
                />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  Step 2
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                  Maintenance Mode
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  Temporarily block non-admin users during updates.
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold shrink-0 ${
                maintenance.is_active
                  ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300"
                  : "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
              }`}
            >
              {maintenance.is_active ? "Locked" : "Site Online"}
            </span>
          </div>

          {/* Estimated Duration with Quick Presets */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="maintenance-duration" className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Estimated Downtime (minutes)
              </Label>
              <div className="flex items-center gap-1">
                {MAINTENANCE_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setMaintenance({ ...maintenance, maintenance_duration_minutes: mins })}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                      Number(maintenance.maintenance_duration_minutes) === mins
                        ? "bg-[#d60000] text-white"
                        : "bg-[#f2efe9] dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-[#e6e1d6] dark:hover:bg-slate-700"
                    }`}
                  >
                    {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                  </button>
                ))}
              </div>
            </div>
            <Input
              id="maintenance-duration"
              type="number"
              min={1}
              max={1440}
              value={
                (maintenance.maintenance_duration_minutes as any) === ""
                  ? ""
                  : maintenance.maintenance_duration_minutes || 30
              }
              onChange={(e) => {
                const val = e.target.value
                setMaintenance({
                  ...maintenance,
                  maintenance_duration_minutes: val === "" ? ("" as any) : parseInt(val, 10),
                })
              }}
              placeholder="30"
              className="border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 dark:text-white rounded-xl focus-visible:border-rose-500 focus-visible:ring-0 font-bold h-11"
            />
          </div>

          {/* Lockout Message */}
          <div className="space-y-2">
            <Label htmlFor="maintenance-message-text" className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              Maintenance Screen Message
            </Label>
            <Textarea
              id="maintenance-message-text"
              rows={3}
              value={maintenance.message}
              onChange={(e) => setMaintenance({ ...maintenance, message: e.target.value })}
              placeholder="e.g., SafeScape is currently undergoing scheduled updates. We'll be back online shortly!"
              className="border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 dark:text-white rounded-xl focus-visible:border-rose-500 focus-visible:ring-0 font-medium resize-none text-sm"
            />
          </div>

          {/* Clear Explanation Note */}
          <div className="rounded-xl bg-[#f7f5f0] dark:bg-slate-800/55 border border-[#e6e1d6] dark:border-slate-700/70 px-3.5 py-2.5">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
              Enabling Maintenance Mode automatically hides the warning banner and requires your admin password to prevent accidental downtime.
            </p>
          </div>

          {/* Actions: Save Draft + Toggle Lockout */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1 mt-auto">
            <button
              type="button"
              onClick={() => handleSaveDraft("maint-save")}
              disabled={saving}
              className="sm:flex-1 h-11 px-4 inline-flex items-center justify-center gap-1.5 bg-[#f7f5f0] hover:bg-[#ece7dc] dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-700 dark:text-slate-200 font-extrabold rounded-xl border border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#0f172a] active:translate-y-0.5 active:shadow-none transition-all text-sm cursor-pointer"
            >
              {savingAction === "maint-save" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" strokeWidth={2.5} />
              )}
              Save Text
            </button>

            <button
              type="button"
              onClick={handleToggleMaintenanceClick}
              disabled={saving}
              className={`sm:flex-[1.6] h-11 px-5 inline-flex items-center justify-center gap-2 font-black rounded-xl active:translate-y-0.5 active:shadow-none disabled:opacity-60 transition-all text-sm cursor-pointer ${
                maintenance.is_active
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_4px_0_#047857]"
                  : "bg-[#d60000] hover:bg-red-600 text-white shadow-[0_4px_0_#991b1b]"
              }`}
            >
              {savingAction === "maint-toggle" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Power className="h-4 w-4" strokeWidth={2.5} />
              )}
              {maintenance.is_active ? "Restore Site Online" : "Enable Maintenance"}
            </button>
          </div>
        </section>
      </div>

      {/* ── Password Confirmation Dialog ── */}
      <AlertDialog
        open={showPasswordDialog}
        onOpenChange={(open) => {
          if (!open && !saving) setShowPasswordDialog(false)
        }}
      >
        <AlertDialogContent className="bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-700 rounded-[2rem] shadow-2xl max-w-md w-full p-6 sm:p-7">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black text-rose-600 dark:text-rose-400 tracking-tight flex items-center gap-2.5">
              <div className="bg-rose-100 dark:bg-rose-950/60 p-2 rounded-xl">
                <ShieldAlert className="h-5 w-5" strokeWidth={2.5} />
              </div>
              Confirm Maintenance Lockout
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-600 dark:text-slate-400 font-medium text-sm mt-2 leading-relaxed">
              This will put SafeScape into <strong className="text-slate-900 dark:text-white">Maintenance Mode</strong> and block all non-admin users until you restore the site. Enter your <strong className="text-slate-900 dark:text-white">Administrator Password</strong> to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="py-3">
            <Label htmlFor="maint-admin-password" className="font-bold text-slate-700 dark:text-slate-300 text-sm">
              Admin Password
            </Label>
            <div className="relative mt-1.5">
              <Input
                id="maint-admin-password"
                type={showAdminPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={adminPassword}
                autoComplete="new-password"
                onChange={(e) => {
                  setAdminPassword(e.target.value)
                  setPasswordError("")
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && adminPassword) handleConfirmMaintenanceMode()
                }}
                autoFocus
                className="border-2 border-[#e6e1d6] dark:border-slate-700 bg-white dark:bg-slate-950 dark:text-white focus-visible:border-rose-500 focus-visible:ring-0 rounded-xl h-12 pr-11 font-semibold"
              />
              <button
                type="button"
                onClick={() => setShowAdminPassword(!showAdminPassword)}
                aria-label={showAdminPassword ? "Hide password" : "Show password"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                tabIndex={-1}
              >
                {showAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {passwordError && (
              <p className="text-xs font-bold text-rose-600 dark:text-rose-400 mt-2 flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {passwordError}
              </p>
            )}
          </div>

          <AlertDialogFooter className="gap-2.5 mt-1">
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => setShowPasswordDialog(false)}
              className="rounded-xl border-2 border-[#e6e1d6] dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300 hover:bg-[#f2efe9] dark:hover:bg-slate-800 h-11 cursor-pointer"
            >
              Cancel
            </Button>
            <button
              type="button"
              onClick={handleConfirmMaintenanceMode}
              disabled={saving || !adminPassword}
              className="rounded-xl font-black h-11 px-5 transition-all shadow-[0_4px_0_#991b1b] active:translate-y-0.5 active:shadow-none bg-[#d60000] text-white hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2 text-sm cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify & Lock Platform"}
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
