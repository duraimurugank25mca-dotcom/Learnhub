import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  ClipboardCheck,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderKanban,
  GraduationCap,
  HelpCircle,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PlaySquare,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Tags,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { ThemeToggle } from "../ui/ThemeToggle";

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
}

const SUPER_ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", to: "/superadmin/dashboard", icon: LayoutDashboard },
  { label: "Admin Management", to: "/superadmin/admins", icon: ShieldCheck },
  { label: "College Management", to: "/superadmin/colleges", icon: Building2 },
  { label: "Student Management", to: "/superadmin/students", icon: Users },
  { label: "Course Management", to: "/superadmin/courses", icon: BookOpen },
  { label: "Course Categories", to: "/superadmin/categories", icon: Tags },
  { label: "Section Management", to: "/superadmin/sections", icon: Layers },
  { label: "Lesson Management", to: "/superadmin/lessons", icon: PlaySquare },
  { label: "Test Management", to: "/superadmin/tests", icon: ClipboardCheck },
  { label: "Question Bank", to: "/superadmin/questions", icon: HelpCircle },
  { label: "Resume Templates", to: "/superadmin/resume-templates", icon: FileText },
  { label: "Test Results", to: "/superadmin/test-results", icon: FileCheck2 },
  { label: "Reports & Analytics", to: "/superadmin/reports", icon: BarChart3 },
  { label: "Audit Logs", to: "/superadmin/audit-logs", icon: ShieldAlert },
  { label: "Settings", to: "/superadmin/settings", icon: Settings },
];

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard, permission: "dashboard.view" },
  { label: "Student Management", to: "/admin/students", icon: Users, permission: "students.view" },
  { label: "Course Management", to: "/admin/courses", icon: BookOpen, permission: "courses.create" },
  { label: "Course Categories", to: "/admin/categories", icon: Tags, permission: "courses.create" },
  { label: "Section Management", to: "/admin/sections", icon: Layers, permission: "courses.create" },
  { label: "Lesson Management", to: "/admin/lessons", icon: PlaySquare, permission: "lessons.create" },
  { label: "Test Management", to: "/admin/tests", icon: ClipboardCheck, permission: "tests.create" },
  { label: "Question Bank", to: "/admin/questions", icon: HelpCircle, permission: "tests.create" },
  { label: "Resume Templates", to: "/admin/resume-templates", icon: FileText, permission: "courses.create" },
  { label: "Test Results", to: "/admin/test-results", icon: FileCheck2, permission: "reports.view" },
  { label: "Reports & Analytics", to: "/admin/reports", icon: BarChart3, permission: "reports.view" },
  { label: "Settings", to: "/admin/settings", icon: Settings },
];

const STUDENT_NAV: NavItem[] = [
  { label: "Dashboard", to: "/student/dashboard", icon: LayoutDashboard },
  { label: "My Courses", to: "/student/my-courses", icon: FolderKanban },
  { label: "Tests & Assessments", to: "/student/tests", icon: ClipboardCheck },
  { label: "My Results", to: "/student/results", icon: FileCheck2 },
  { label: "Resume Builder", to: "/student/resume-builder", icon: FilePlus2 },
  { label: "Achievements", to: "/student/certificates", icon: Award },
  { label: "My Profile", to: "/student/profile", icon: UserCheck },
  { label: "Settings", to: "/student/settings", icon: Settings },
];

export const DashboardLayout: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => {
  const { user, selectedCollege, setSelectedCollege, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState("");

  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isAdmin = user?.role === "ADMIN";
  const isStaff = isSuperAdmin || isAdmin;
  const userPermissions = user?.permissions ?? [];
  const navItems = isSuperAdmin
    ? SUPER_ADMIN_NAV
    : isAdmin
      ? ADMIN_NAV.filter((item) => !item.permission || userPermissions.includes(item.permission))
      : STUDENT_NAV;
  const homeDashboard = isSuperAdmin
    ? "/superadmin/dashboard"
    : isAdmin
      ? "/admin/dashboard"
      : "/student/dashboard";

  const initials =
    user?.full_name
      ?.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || (isSuperAdmin ? "SA" : isAdmin ? "AD" : "U");

  const handleConfirmLogout = async () => {
    await logout();
    setLogoutOpen(false);
    navigate("/");
  };

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerSearch.trim();
    if (!q) return;
    if (isSuperAdmin) {
      navigate("/superadmin/students");
    } else if (isAdmin) {
      navigate("/admin/students");
    } else {
      navigate("/student/tests");
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fc] flex">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Violet-Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-navy-900 text-white flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 shrink-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <Link
            to={homeDashboard}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl brand-gradient text-white shadow-md shadow-indigo-950/40">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight leading-none">LearnHub</div>
              <div className="text-[11px] font-medium text-indigo-200/80 mt-1">
                {isSuperAdmin
                  ? "Super Admin"
                  : isAdmin
                    ? selectedCollege?.code
                      ? `Admin • ${selectedCollege.code}`
                      : "College Admin"
                    : user?.college_code || "Student Portal"}
              </div>
            </div>
          </Link>
          <button
            className="lg:hidden text-slate-300 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.to ||
              (item.to !== "/superadmin/dashboard" &&
                item.to !== "/admin/dashboard" &&
                item.to !== "/student/dashboard" &&
                location.pathname.startsWith(item.to));
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${active
                  ? "brand-gradient text-white shadow-md shadow-indigo-950/50"
                  : "text-slate-300/90 hover:bg-white/10 hover:text-white"
                  }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Portal Badge + Logout */}
        <div className="p-3 space-y-2 border-t border-white/10">
          {!isStaff && (
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-center">
              <div className="mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/25 text-indigo-200">
                <BookOpen className="h-3.5 w-3.5" />
              </div>
              <div className="text-xs font-semibold text-white">Learn • Practice • Grow</div>
              <div className="text-[11px] text-indigo-200/75 mt-0.5 truncate">
                {user?.college_code || selectedCollege?.code || "Campus"} College Portal
              </div>
            </div>
          )}

          <button
            onClick={() => setLogoutOpen(true)}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-rose-500/15 hover:text-rose-200 transition"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleHeaderSearch} className="relative max-w-md w-full hidden sm:block">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder={
                  isStaff ? "Search colleges, students, courses..." : "Search courses, tests..."
                }
                aria-label={title}
                className="w-full rounded-full border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/15 transition"
              />
            </form>

            <h1 className="text-base font-bold text-slate-900 truncate sm:hidden">{title}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isAdmin && (user?.assigned_colleges?.length ?? 0) > 0 && (
              <select
                aria-label="Active assigned college"
                value={selectedCollege?.id ?? ""}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  const found = user?.assigned_colleges?.find((c) => c.id === id) || null;
                  setSelectedCollege(found);
                }}
                className="hidden md:block rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-400 focus:outline-none"
              >
                {user?.assigned_colleges?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            )}

            {isSuperAdmin && (
              <Link
                to="/superadmin/colleges"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl brand-gradient px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add College</span>
              </Link>
            )}

            <ThemeToggle />

            <Link
              to={
                isSuperAdmin
                  ? "/superadmin/reports"
                  : isAdmin
                    ? "/admin/reports"
                    : "/student/results"
              }
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition"
              title={isStaff ? "Reports & Activity" : "Recent Test Results"}
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            </Link>

            <Link
              to={
                isSuperAdmin
                  ? "/superadmin/settings"
                  : isAdmin
                    ? "/admin/settings"
                    : "/student/profile"
              }
              className="flex items-center gap-2.5 pl-1"
            >
              <div
                className={`h-9 w-9 rounded-full text-white flex items-center justify-center text-xs font-bold shadow-sm ${
                  isSuperAdmin ? "bg-indigo-950" : isAdmin ? "bg-navy-900" : "brand-gradient"
                }`}
              >
                {initials}
              </div>
              <div className="hidden md:block text-left">
                <div className="text-xs font-bold text-slate-900 leading-tight">
                  {user?.full_name}
                </div>
                <div className="text-[11px] text-slate-500 leading-tight mt-0.5">
                  {isSuperAdmin
                    ? "Super Admin"
                    : isAdmin
                      ? selectedCollege?.name || "College Admin"
                      : `${user?.college_code || selectedCollege?.code || "Student"} • ${
                          user?.department || user?.college_roll_id || "Learner"
                        }`}
                </div>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        title="Confirm Logout"
        message="Are you sure you want to sign out of LearnHub?"
        confirmLabel="Logout"
        variant="primary"
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutOpen(false)}
      />
    </div>
  );
};
