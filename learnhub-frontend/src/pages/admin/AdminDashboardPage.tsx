import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Building2,
  ClipboardCheck,
  FilePlus2,
  Megaphone,
  Plus,
  Users,
} from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useAuth } from "../../context/AuthContext";
import { api, getErrorMessage } from "../../services/api";
import { User } from "../../types";

interface CollegeStat {
  college_id: number;
  college_name: string;
  college_code: string;
  is_active: boolean;
  total_students: number;
  active_students: number;
  total_enrollments: number;
  completed_courses: number;
  total_test_attempts: number;
  average_test_score: number;
}

interface AdminStats {
  total_colleges: number;
  total_students: number;
  active_students: number;
  total_courses: number;
  published_courses: number;
  total_enrollments: number;
  total_tests: number;
  published_tests: number;
  total_resumes: number;
  total_test_attempts: number;
  college_breakdown: CollegeStat[];
}

const BAR_COLORS = [
  "bg-blue-600",
  "bg-sky-600",
  "bg-emerald-500",
  "bg-sky-500",
  "bg-amber-500",
];

export const AdminDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentStudents, setRecentStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [dashRes, studentsRes] = await Promise.allSettled([
          api.get<AdminStats>("/admin/dashboard"),
          api.get<User[]>("/admin/students"),
        ]);

        if (dashRes.status === "fulfilled") {
          setStats(dashRes.value.data);
        } else {
          setError(getErrorMessage(dashRes.reason));
        }

        if (studentsRes.status === "fulfilled") {
          setRecentStudents(studentsRes.value.data.slice(0, 5));
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const topColleges = useMemo(() => {
    if (!stats) return [];
    const withActivity = stats.college_breakdown.filter(
      (c) => c.total_students > 0 || c.total_enrollments > 0 || c.total_test_attempts > 0
    );
    const list = withActivity.length > 0 ? withActivity : stats.college_breakdown.slice(0, 5);
    return [...list].sort((a, b) => b.total_students - a.total_students).slice(0, 5);
  }, [stats]);

  const overallAvgScore = useMemo(() => {
    if (!stats) return 0;
    const scored = stats.college_breakdown.filter((c) => c.total_test_attempts > 0);
    if (scored.length === 0) return 0;
    const total = scored.reduce((acc, c) => acc + c.average_test_score, 0);
    return Math.round((total / scored.length) * 10) / 10;
  }, [stats]);

  if (loading) {
    return (
      <DashboardLayout title="Central Admin Overview">
        <LoadingSpinner label="Loading platform overview..." />
      </DashboardLayout>
    );
  }

  if (error || !stats) {
    return (
      <DashboardLayout title="Central Admin Overview">
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-rose-700 text-sm">
          {error || "Unable to load dashboard"}
        </div>
      </DashboardLayout>
    );
  }

  const maxStudents = Math.max(1, ...topColleges.map((c) => c.total_students));
  const chartColleges =
    topColleges.length >= 3 ? topColleges : stats.college_breakdown.slice(0, 6);
  const maxChartValue = Math.max(
    1,
    ...chartColleges.map((c) => c.total_students + c.total_enrollments)
  );

  return (
    <DashboardLayout title="Central Admin Overview">
      <div className="space-y-6">
        {/* Title & Quick Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Central Admin Overview
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Platform-wide metrics across affiliated Tamil Nadu campuses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin/students"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
            >
              <Plus className="h-3.5 w-3.5 text-blue-600" />
              <span>Add Student</span>
            </Link>
            <Link
              to="/admin/courses"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
            >
              <BookOpen className="h-3.5 w-3.5 text-blue-600" />
              <span>Create Course</span>
            </Link>
            <Link
              to="/admin/tests"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
            >
              <ClipboardCheck className="h-3.5 w-3.5 text-blue-600" />
              <span>Create Test</span>
            </Link>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to={isSuperAdmin ? "/superadmin/colleges" : "/admin/students"}
            className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm hover:shadow-md transition flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">Total Colleges</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {stats.total_colleges.toLocaleString()}
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Active
                </span>
              </div>
            </div>
            <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Building2 className="h-5 w-5" />
            </div>
          </Link>

          <Link
            to="/admin/students"
            className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm hover:shadow-md transition flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">Total Students</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {stats.total_students.toLocaleString()}
                </span>
                <span className="text-xs font-semibold text-blue-600">
                  {stats.active_students} active
                </span>
              </div>
            </div>
            <div className="h-11 w-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <Users className="h-5 w-5" />
            </div>
          </Link>

          <Link
            to="/admin/courses"
            className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm hover:shadow-md transition flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">Total Courses & Enrollments</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {stats.total_courses}
                </span>
                <span className="text-xs font-semibold text-emerald-600">
                  • {stats.total_enrollments} enrolled
                </span>
              </div>
            </div>
            <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <BookOpen className="h-5 w-5" />
            </div>
          </Link>

          <Link
            to="/admin/test-results"
            className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm hover:shadow-md transition flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">Total Tests & Avg Score</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {stats.total_tests}
                </span>
                <span className="text-xs font-semibold text-blue-600">
                  • {overallAvgScore}%
                </span>
              </div>
            </div>
            <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <ClipboardCheck className="h-5 w-5" />
            </div>
          </Link>
        </div>

        {/* Middle Row: Bar Chart + College-Wise Statistics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Campus Registrations & Course Enrollments
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Students and course enrollments across top active campuses
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 shrink-0">
                {stats.published_courses}/{stats.total_courses} Published
              </span>
            </div>

            <div className="h-44 flex items-end justify-around gap-4 pt-4 border-b border-slate-100 pb-3">
              {chartColleges.map((col, idx) => {
                const value = col.total_students + col.total_enrollments;
                const heightPct = Math.max(18, Math.round((value / maxChartValue) * 100));
                const shade =
                  idx === chartColleges.length - 1
                    ? "bg-gradient-to-t from-blue-600 to-sky-600"
                    : idx >= chartColleges.length - 2
                    ? "bg-blue-600"
                    : idx === 0
                    ? "bg-blue-100"
                    : "bg-blue-400";
                return (
                  <div key={col.college_id} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[11px] font-bold text-slate-600">{value}</span>
                    <div
                      className={`w-full max-w-[44px] rounded-t-lg transition-all ${shade}`}
                      style={{ height: `${heightPct}%` }}
                      title={`${col.college_name}: ${col.total_students} students, ${col.total_enrollments} enrollments`}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-around gap-4 pt-2.5">
              {chartColleges.map((col) => (
                <div
                  key={col.college_id}
                  className="flex-1 text-center text-[11px] font-medium text-slate-500 truncate"
                >
                  {col.college_code}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-slate-900">College-Wise Statistics</h3>
              {isSuperAdmin && (
                <Link
                  to="/superadmin/colleges"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Manage Colleges
                </Link>
              )}
            </div>

            <div className="space-y-4">
              {topColleges.map((col, idx) => {
                const share =
                  stats.total_students > 0
                    ? Math.round((col.total_students / stats.total_students) * 100)
                    : 0;
                const barWidth = Math.max(8, Math.round((col.total_students / maxStudents) * 100));
                return (
                  <div key={col.college_id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 truncate pr-3">
                        {col.college_name}
                      </span>
                      <span className="font-bold text-slate-900 shrink-0">
                        {col.total_students} <span className="text-slate-400 font-medium">({share}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Row: Recent Student Registrations + Platform Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Recent Student Registrations</h3>
              <Link
                to="/admin/students"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                View All Students
              </Link>
            </div>

            {recentStudents.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No students registered yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="text-[11px] uppercase text-slate-400 border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Student</th>
                      <th className="px-6 py-3 font-semibold">College</th>
                      <th className="px-6 py-3 font-semibold">Department</th>
                      <th className="px-6 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentStudents.map((st) => (
                      <tr key={st.id} className="hover:bg-slate-50/70 transition">
                        <td className="px-6 py-3.5 font-semibold text-slate-900">
                          {st.full_name}
                        </td>
                        <td className="px-6 py-3.5 text-slate-600">{st.college_code || "—"}</td>
                        <td className="px-6 py-3.5 text-slate-500">
                          {st.department || st.year_of_study || "—"}
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              st.is_active
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {st.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4">Platform Summary</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm text-slate-800">
                    <strong>{stats.published_courses}</strong> published courses across{" "}
                    <strong>{stats.total_enrollments}</strong> total enrollments
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Course Catalog</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <ClipboardCheck className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm text-slate-800">
                    <strong>{stats.published_tests}</strong> active assessments with{" "}
                    <strong>{stats.total_test_attempts}</strong> completed attempts
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Online Assessment Engine</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <FilePlus2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm text-slate-800">
                    <strong>{stats.total_resumes}</strong> placement-ready resumes built by students
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">ATS Resume Builder</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <Megaphone className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm text-slate-800">
                    <strong>{stats.total_colleges.toLocaleString()}</strong> affiliated Tamil Nadu institutions enabled
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Multi-College Network</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
