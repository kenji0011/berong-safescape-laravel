import React, { useState, useMemo, useEffect, useRef, useCallback } from "react"
import { Search, Users as UsersIcon, ChevronLeft, ChevronRight, Filter, ChevronDown, X, Check } from "lucide-react"
import { Popover, PopoverTrigger, PopoverContent } from "@/Components/ui/popover"
import { UserListSkeleton } from "@/Components/dashboard-skeletons"
import type { UsersTabProps } from "@/types/admin"

const USERS_PER_PAGE = 20

const PERMISSION_OPTIONS = [
  {
    id: "accessKids",
    label: "Kid Access",
    dotClass: "bg-amber-400",
    activeRowClass: "bg-amber-50/90 dark:bg-amber-500/12 text-amber-900 dark:text-amber-300",
    activeCheckClass: "bg-amber-500 border-amber-500 text-white",
  },
  {
    id: "accessAdult",
    label: "Adult Access",
    dotClass: "bg-teal-500",
    activeRowClass: "bg-teal-50/90 dark:bg-teal-500/12 text-teal-900 dark:text-teal-300",
    activeCheckClass: "bg-teal-500 border-teal-500 text-white",
  },
  {
    id: "accessProfessional",
    label: "Professional Access",
    dotClass: "bg-rose-500",
    activeRowClass: "bg-rose-50/90 dark:bg-rose-500/12 text-rose-900 dark:text-rose-300",
    activeCheckClass: "bg-rose-500 border-rose-500 text-white",
  },
  {
    id: "isAdmin",
    label: "Admin",
    dotClass: "bg-slate-600 dark:bg-slate-300",
    activeRowClass: "bg-slate-100 dark:bg-slate-700/60 text-slate-900 dark:text-white",
    activeCheckClass: "bg-slate-800 dark:bg-slate-200 border-slate-800 dark:border-slate-200 text-white dark:text-slate-900",
  },
] as const

export const AdminUsersTab: React.FC<UsersTabProps> = ({
  loading,
  users,
  filteredUsers,
  userSearchQuery,
  setUserSearchQuery,
  promptRoleChange
}) => {
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])
  const [filterOpen, setFilterOpen] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  const selectedPermissionSet = useMemo(() => new Set(selectedPermissions), [selectedPermissions])

  const scrollToTop = () => {
    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Count users per permission across filtered users
  const permissionCounts = useMemo(() => {
    const counts: Record<string, number> = {
      accessKids: 0,
      accessAdult: 0,
      accessProfessional: 0,
      isAdmin: 0,
    }
    for (let i = 0; i < filteredUsers.length; i++) {
      const p = filteredUsers[i].permissions
      if (!p) continue
      if (p.accessKids) counts.accessKids++
      if (p.accessAdult) counts.accessAdult++
      if (p.accessProfessional) counts.accessProfessional++
      if (p.isAdmin) counts.isAdmin++
    }
    return counts
  }, [filteredUsers])

  const togglePermission = useCallback((id: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    )
  }, [])

  const clearPermissions = useCallback(() => {
    setSelectedPermissions([])
  }, [])

  // Matches any selected permission
  const permissionFilteredUsers = useMemo(() => {
    if (selectedPermissions.length === 0) return filteredUsers

    return filteredUsers.filter((u) => {
      if (!u.permissions) return false
      for (let i = 0; i < selectedPermissions.length; i++) {
        if ((u.permissions as any)[selectedPermissions[i]]) return true
      }
      return false
    })
  }, [filteredUsers, selectedPermissions])

  // Reset to page 1 when search query or permission filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [userSearchQuery, selectedPermissions])

  const totalPages = Math.max(1, Math.ceil(permissionFilteredUsers.length / USERS_PER_PAGE))
  const safePage = Math.min(currentPage, totalPages)
  const startIdx = (safePage - 1) * USERS_PER_PAGE
  const paginatedUsers = permissionFilteredUsers.slice(startIdx, startIdx + USERS_PER_PAGE)

  const resetFilters = () => {
    setSelectedPermissions([])
    setUserSearchQuery("")
  }

  return (
    <div ref={cardRef} className="scroll-mt-28">
      <div className="rounded-[1.75rem] sm:rounded-[2rem] border-[3px] border-slate-200 dark:border-slate-700 shadow-[0_8px_0_#cbd5e1] dark:shadow-[0_8px_0_#0f172a] overflow-hidden bg-slate-50 dark:bg-slate-800/50 backdrop-blur-md transition-all p-6 sm:p-7 md:p-8 flex flex-col gap-5 sm:gap-6">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-2 border-slate-200 dark:border-slate-700 p-2 sm:p-2.5 rounded-xl shadow-sm shrink-0">
              <UsersIcon className="h-5 w-5 sm:h-6 sm:w-6 text-[#d60000]" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-2xl font-black text-slate-800 dark:text-white tracking-tight truncate">
                System Users
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-0.5 line-clamp-1">
                Manage user roles and access permissions · {permissionFilteredUsers.length} user{permissionFilteredUsers.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 lg:flex lg:items-center gap-2 sm:gap-3 w-full lg:w-auto mt-1 lg:mt-0">
            {/* Optimized Permission Filter Dropdown */}
            <Popover open={filterOpen} onOpenChange={setFilterOpen}>
              <div className="relative w-full lg:w-56">
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Filter users by permissions"
                    className={`inline-flex items-center justify-between gap-2 h-10 sm:h-11 px-3.5 text-xs sm:text-sm font-bold rounded-xl border-2 transition-all cursor-pointer w-full shadow-2xs outline-none ${
                      selectedPermissions.length > 0
                        ? "bg-rose-50/90 dark:bg-rose-950/35 border-rose-400/90 dark:border-rose-700/80 text-rose-700 dark:text-rose-300 pr-9"
                        : "bg-[#fffdf9] dark:bg-slate-900/90 border-[#e6e1d6] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Filter
                        className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 transition-colors ${
                          selectedPermissions.length > 0
                            ? "text-[#d60000] dark:text-rose-400"
                            : "text-slate-400 dark:text-slate-500"
                        }`}
                      />
                      <span className="truncate">
                        {selectedPermissions.length === 0
                          ? "All Permissions"
                          : selectedPermissions.length === 1
                            ? PERMISSION_OPTIONS.find((p) => p.id === selectedPermissions[0])?.label
                            : `${selectedPermissions.length} Permissions`}
                      </span>
                    </span>
                    {selectedPermissions.length === 0 && (
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500 transition-transform duration-200 ease-out ${
                          filterOpen ? "rotate-180" : ""
                        }`}
                      />
                    )}
                  </button>
                </PopoverTrigger>

                {/* Quick 1-click clear when filters are active */}
                {selectedPermissions.length > 0 && (
                  <button
                    type="button"
                    onClick={clearPermissions}
                    aria-label="Clear permission filters"
                    title="Clear permission filters"
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </button>
                )}
              </div>

              <PopoverContent
                align="end"
                sideOffset={8}
                className="w-64 p-2 rounded-2xl border-2 border-[#e6e1d6] dark:border-slate-700/80 bg-[#fffdf9]/96 dark:bg-slate-900/96 backdrop-blur-xl shadow-[0_16px_44px_rgba(15,23,42,0.16)] dark:shadow-[0_18px_48px_rgba(0,0,0,0.55)] z-50 animate-ios-popover"
              >
                {/* Minimal Header */}
                <div className="flex items-center justify-between px-2.5 pt-1 pb-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Permissions
                  </span>
                  {selectedPermissions.length > 0 && (
                    <button
                      type="button"
                      onClick={clearPermissions}
                      className="text-xs font-bold text-[#d60000] dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* "All Permissions" Row */}
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={selectedPermissions.length === 0}
                  onClick={clearPermissions}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-colors cursor-pointer select-none text-left ${
                    selectedPermissions.length === 0
                      ? "bg-[#f2efe9] dark:bg-slate-800 text-slate-900 dark:text-white"
                      : "text-slate-600 dark:text-slate-300 hover:bg-[#f7f5f0] dark:hover:bg-slate-800/50"
                  }`}
                >
                  <span className="text-xs sm:text-[13px] font-bold">All Permissions</span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-bold tabular-nums text-slate-400 dark:text-slate-500">
                      {filteredUsers.length}
                    </span>
                    <span
                      className={`h-5 w-5 rounded-full flex items-center justify-center transition-all duration-200 ${
                        selectedPermissions.length === 0
                          ? "bg-[#ff4b3e] text-white scale-100"
                          : "border-2 border-slate-300 dark:border-slate-600 scale-95"
                      }`}
                    >
                      {selectedPermissions.length === 0 && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                  </span>
                </button>

                <div className="h-px bg-[#ece7dc] dark:bg-slate-800 my-1.5" />

                {/* Clean Permission Rows */}
                <div className="space-y-0.5">
                  {PERMISSION_OPTIONS.map((option) => {
                    const isChecked = selectedPermissionSet.has(option.id)
                    const count = permissionCounts[option.id] || 0

                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={isChecked}
                        onClick={() => togglePermission(option.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-colors cursor-pointer select-none text-left ${
                          isChecked
                            ? option.activeRowClass
                            : "text-slate-700 dark:text-slate-200 hover:bg-[#f7f5f0] dark:hover:bg-slate-800/50"
                        } ${count === 0 && !isChecked ? "opacity-55" : ""}`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${option.dotClass}`} />
                          <span className="text-xs sm:text-[13px] font-bold truncate">
                            {option.label}
                          </span>
                        </span>
                        <span className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-bold tabular-nums text-slate-400 dark:text-slate-500">
                            {count}
                          </span>
                          <span
                            className={`h-5 w-5 rounded-full flex items-center justify-center transition-all duration-200 ${
                              isChecked
                                ? `${option.activeCheckClass} scale-100`
                                : "border-2 border-slate-300 dark:border-slate-600 scale-95"
                            }`}
                          >
                            {isChecked && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </PopoverContent>
            </Popover>

            {/* Search Bar */}
            <div className="relative group w-full lg:w-64 xl:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400 group-focus-within:text-[#d60000] dark:group-focus-within:text-red-400 transition-colors" />
              <input
                type="text"
                placeholder="Search users..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                className="w-full pl-9 sm:pl-10 pr-8 h-10 sm:h-11 text-xs sm:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 border-2 border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900/80 backdrop-blur-sm focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/20 font-bold transition-all hover:border-slate-300 dark:hover:border-slate-600 shadow-2xs"
              />
              {userSearchQuery && (
                <button
                  type="button"
                  onClick={() => setUserSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded-md cursor-pointer"
                  title="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* User List Content */}
        <div className="space-y-4">
          {loading ? (
            <UserListSkeleton count={6} />
          ) : paginatedUsers.length === 0 ? (
            <div className="text-center py-12 px-4 bg-white/30 dark:bg-slate-900/30 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
              <p className="text-slate-500 dark:text-slate-400 font-bold text-base mb-2">
                No users found matching your filters.
              </p>
              {(selectedPermissions.length > 0 || userSearchQuery !== "") && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-black rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition-all cursor-pointer"
                >
                  Reset Filters & Search
                </button>
              )}
            </div>
          ) : (
            paginatedUsers.map((u) => (
              <div key={u.id} className="group p-4 sm:p-5 border-2 border-slate-200 dark:border-slate-700 rounded-xl bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm shadow-sm transition-all">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* User Details */}
                    <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                      <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center border-2 border-slate-300 dark:border-slate-700 text-slate-650 dark:text-slate-350 font-black text-base sm:text-lg shrink-0">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        {/* Display Name */}
                        <h4 className="font-black text-slate-800 dark:text-white truncate text-base sm:text-lg leading-tight w-full mb-1">
                          {u.name}
                        </h4>
                        
                        {/* Info Row (Email, Username, Role) */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-slate-500 dark:text-slate-400">
                          {/* Email */}
                          <span className="text-xs font-semibold truncate max-w-[220px] sm:max-w-xs">{u.email}</span>
                          
                          {/* Separator (desktop only) */}
                          <span className="hidden sm:inline text-slate-305 dark:text-slate-650">•</span>
                          
                          {/* Username and Role Badge */}
                          <div className="flex items-center gap-2 mt-0.5 sm:mt-0">
                            <span className="text-xs font-semibold truncate">@{u.username}</span>
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-500 uppercase tracking-wider shrink-0 select-none">
                              {u.role}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Access Permissions Controls */}
                    <div className="w-full lg:w-auto grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => promptRoleChange(u.id, "accessKids", u.name, u.permissions.accessKids ? "remove" : "add")}
                        className={`inline-flex items-center justify-center font-extrabold px-3 sm:px-4 py-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs tracking-wider uppercase transition-all duration-200 cursor-pointer ${
                          u.permissions.accessKids
                            ? "bg-yellow-500 hover:bg-yellow-600 text-yellow-950 shadow-[0_3px_0_#b45309] dark:bg-yellow-600 dark:hover:bg-yellow-500 dark:text-yellow-950 dark:shadow-[0_3px_0_#78350f] active:translate-y-[3px] active:shadow-none"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-[0_3px_0_#cbd5e1] dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 dark:shadow-[0_3px_0_#0f172a] active:translate-y-[3px] active:shadow-none"
                        }`}
                      >
                        <span className="truncate">Kids</span>
                        {u.permissions.accessKids && <Check className="h-3.5 w-3.5 ml-1.5 shrink-0" strokeWidth={3} />}
                      </button>

                      <button
                        type="button"
                        onClick={() => promptRoleChange(u.id, "accessAdult", u.name, u.permissions.accessAdult ? "remove" : "add")}
                        className={`inline-flex items-center justify-center font-extrabold px-3 sm:px-4 py-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs tracking-wider uppercase transition-all duration-200 cursor-pointer ${
                          u.permissions.accessAdult
                            ? "bg-teal-600 hover:bg-teal-700 text-white shadow-[0_3px_0_#0f766e] dark:bg-teal-700 dark:hover:bg-teal-600 dark:text-white dark:shadow-[0_3px_0_#115e59] active:translate-y-[3px] active:shadow-none"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-[0_3px_0_#cbd5e1] dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 dark:shadow-[0_3px_0_#0f172a] active:translate-y-[3px] active:shadow-none"
                        }`}
                      >
                        <span className="truncate">Adults</span>
                        {u.permissions.accessAdult && <Check className="h-3.5 w-3.5 ml-1.5 shrink-0" strokeWidth={3} />}
                      </button>

                      <button
                        type="button"
                        onClick={() => promptRoleChange(u.id, "accessProfessional", u.name, u.permissions.accessProfessional ? "remove" : "add")}
                        className={`inline-flex items-center justify-center font-extrabold px-3 sm:px-4 py-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs tracking-wider uppercase transition-all duration-200 cursor-pointer ${
                          u.permissions.accessProfessional
                            ? "bg-[#d60000] hover:bg-red-700 text-white shadow-[0_3px_0_#991b1b] dark:bg-red-700 dark:hover:bg-red-600 dark:text-white dark:shadow-[0_3px_0_#7f1d1d] active:translate-y-[3px] active:shadow-none"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-[0_3px_0_#cbd5e1] dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 dark:shadow-[0_3px_0_#0f172a] active:translate-y-[3px] active:shadow-none"
                        }`}
                      >
                        <span className="truncate">Pro</span>
                        {u.permissions.accessProfessional && <Check className="h-3.5 w-3.5 ml-1.5 shrink-0" strokeWidth={3} />}
                      </button>

                      <button
                        type="button"
                        onClick={() => promptRoleChange(u.id, "isAdmin", u.name, u.permissions.isAdmin ? "remove" : "add")}
                        className={`inline-flex items-center justify-center font-extrabold px-3 sm:px-4 py-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs tracking-wider uppercase transition-all duration-200 cursor-pointer ${
                          u.permissions.isAdmin
                            ? "bg-slate-900 hover:bg-slate-800 text-white shadow-[0_3px_0_#020617] dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 dark:shadow-[0_3px_0_#94a3b8] active:translate-y-[3px] active:shadow-none"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-[0_3px_0_#cbd5e1] dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 dark:shadow-[0_3px_0_#0f172a] active:translate-y-[3px] active:shadow-none"
                        }`}
                      >
                        <span className="truncate">Admin</span>
                        {u.permissions.isAdmin && <Check className="h-3.5 w-3.5 ml-1.5 shrink-0" strokeWidth={3} />}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination Controls */}
          {permissionFilteredUsers.length > USERS_PER_PAGE && (
            <div className="flex items-center justify-center gap-3 mt-6 pt-6 border-t-2 border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => { setCurrentPage(p => Math.max(1, p - 1)); setTimeout(scrollToTop, 50); }}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1.5 font-extrabold px-4 pb-2 pt-2.5 rounded-xl text-sm transition-all bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shadow-[0_4px_0_#e2e8f0] dark:shadow-[0_4px_0_#0f172a] active:translate-y-1 active:shadow-[0_0px_0_#e2e8f0] disabled:opacity-40 disabled:pointer-events-none disabled:translate-y-0 disabled:shadow-[0_4px_0_#e2e8f0]"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={3} />
                Previous
              </button>
              <span className="text-sm font-black text-slate-500 dark:text-slate-400 px-2">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => { setCurrentPage(p => Math.min(totalPages, p + 1)); setTimeout(scrollToTop, 50); }}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1.5 font-extrabold px-4 pb-2 pt-2.5 rounded-xl text-sm transition-all bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shadow-[0_4px_0_#e2e8f0] dark:shadow-[0_4px_0_#0f172a] active:translate-y-1 active:shadow-[0_0px_0_#e2e8f0] disabled:opacity-40 disabled:pointer-events-none disabled:translate-y-0 disabled:shadow-[0_4px_0_#e2e8f0]"
              >
                Next
                <ChevronRight className="h-4 w-4" strokeWidth={3} />
              </button>
            </div>
          )}
      </div>
    </div>
  )
}
