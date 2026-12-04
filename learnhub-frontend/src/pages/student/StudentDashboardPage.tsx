import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  HelpCircle,
  Star,
} from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { Enrollment, TestItem } from "../../types";

interface StudentDashboardData {
  student_name: string;
  college_name: string;
  college_code: string;
  total_enrolled_courses: number;
  courses_in_progress: number;
  completed_courses: number;
  average_learning_progress: number;
  resume_count: number;
  resume_completion_percent: number;
  available_tests: number;
  tests_taken: number;
  certificates_earned: number;
  recent_test_results: {
    id: number;
    test_id: number;
    test_title: string;
    category: string;
    score: number;
    total_marks: number;
    percentage: number;
    passed: boolean;
    submitted_at: string;
  }[];
  category_analytics: {
    category: string;
    attempts: number;
    average_percentage: number;
  }[];
}

function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return "Self-paced";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h 00m`;
  return `${mins}m`;
}

export const StudentDashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [tests, setTests] = useState<TestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [bannerImgError, setBannerImgError] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [dashRes, coursesRes, testsRes] = await Promise.allSettled([
          api.get<StudentDashboardData>("/student/dashboard"),
          api.get<Enrollment[]>("/my-courses"),
          api.get<TestItem[]>("/tests"),
        ]);

        if (dashRes.status === "fulfilled") {
          setData(dashRes.value.data);
        } else {
          showToast(getErrorMessage(dashRes.reason), "error");
        }
        if (coursesRes.status === "fulfilled") {
          setEnrollments(coursesRes.value.data);
        }
        if (testsRes.status === "fulfilled") {
          setTests(testsRes.value.data);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [showToast]);

  const avgScore = useMemo(() => {
    if (!data) return 0;
    const withAttempts = data.category_analytics.filter((c) => c.attempts > 0);
    if (withAttempts.length > 0) {
      const sum = withAttempts.reduce((acc, c) => acc + c.average_percentage, 0);
      return Math.round(sum / withAttempts.length);
    }
    if (data.recent_test_results.length > 0) {
      const sum = data.recent_test_results.reduce((acc, r) => acc + r.percentage, 0);
      return Math.round(sum / data.recent_test_results.length);
    }
    return 0;
  }, [data]);

  if (loading || !data) {
    return (
      <DashboardLayout title="Student Dashboard">
        <LoadingSpinner label="Loading your learning overview..." />
      </DashboardLayout>
    );
  }

  const firstName = data.student_name.split(" ")[0] || data.student_name;
  const progressPct = Math.min(100, Math.max(0, Math.round(data.average_learning_progress)));
  const notStartedCount = Math.max(
    0,
    data.total_enrolled_courses - data.completed_courses - data.courses_in_progress
  );
  const upcomingTest = tests[0] || null;
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (progressPct / 100) * ringCircumference;

  return (
    <DashboardLayout title="Student Dashboard">
      <div className="space-y-6">
        {/* Top Row: Welcome Banner + Progress Ring */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-2xl brand-gradient p-6 sm:p-7 text-white shadow-md shadow-blue-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-6 overflow-hidden">
            <div className="max-w-md">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Welcome back, {firstName}!
              </h2>
              <p className="mt-2 text-sm text-blue-100 leading-relaxed">
                Continue your learning journey with LearnHub. You have{" "}
                <strong className="text-white">{data.courses_in_progress}</strong> course
                {data.courses_in_progress === 1 ? "" : "s"} in progress and{" "}
                <strong className="text-white">{data.available_tests}</strong> available assessment
                {data.available_tests === 1 ? "" : "s"}.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/student/my-courses"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50 transition shadow-sm"
                >
                  <span>My Courses</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {!bannerImgError && (
              <div className="shrink-0 w-full sm:w-56 h-36 rounded-xl overflow-hidden border border-white/20 bg-white/10 shadow-inner">
                <img
                  src="/images/student-banner.jpg"
                  alt="Student learning online"
                  onError={() => setBannerImgError(true)}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Your Progress</h3>
              <Link
                to="/student/my-courses"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                View Details
              </Link>
            </div>

            <div className="my-3 flex items-center justify-between gap-4">
              <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#eef2ff"
                    strokeWidth="9"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="absolute text-lg font-extrabold text-slate-900">
                  {progressPct}%
                </span>
              </div>

              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Completed
                  </span>
                  <span className="font-bold text-slate-900">{data.completed_courses}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                    In Progress
                  </span>
                  <span className="font-bold text-slate-900">{data.courses_in_progress}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    Not Started
                  </span>
                  <span className="font-bold text-slate-900">{notStartedCount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4 KPI Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/student/my-courses"
            className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-sm hover:shadow-md transition flex items-center gap-3.5"
          >
            <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Enrolled Courses</p>
              <p className="text-2xl font-extrabold text-slate-900 leading-tight mt-0.5">
                {data.total_enrolled_courses}
              </p>
            </div>
          </Link>

          <Link
            to="/student/certificates"
            className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-sm hover:shadow-md transition flex items-center gap-3.5"
          >
            <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Completed Courses</p>
              <p className="text-2xl font-extrabold text-slate-900 leading-tight mt-0.5">
                {data.completed_courses}
              </p>
            </div>
          </Link>

          <Link
            to="/student/results"
            className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-sm hover:shadow-md transition flex items-center gap-3.5"
          >
            <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Tests Attempted</p>
              <p className="text-2xl font-extrabold text-slate-900 leading-tight mt-0.5">
                {data.tests_taken}
              </p>
            </div>
          </Link>

          <Link
            to="/student/results"
            className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-sm hover:shadow-md transition flex items-center gap-3.5"
          >
            <div className="h-11 w-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <Star className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Average Test Score</p>
              <p className="text-2xl font-extrabold text-slate-900 leading-tight mt-0.5">
                {avgScore}%
              </p>
            </div>
          </Link>
        </div>

        {/* Lower Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Continue Learning + Quick Links */}
          <div className="lg:col-span-8 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="text-base font-bold text-slate-900">Continue Learning</h3>
                <Link
                  to="/student/my-courses"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  View All
                </Link>
              </div>

              {enrollments.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200/90 p-8 text-center shadow-sm">
                  <BookOpen className="h-9 w-9 text-blue-500 mx-auto mb-2.5" />
                  <h4 className="text-sm font-bold text-slate-900">No Enrolled Courses Yet</h4>
                  <p className="mt-1 text-xs text-slate-500">
                    Your enrolled courses will appear here once assigned.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {enrollments.slice(0, 3).map((enr) => {
                    const pct = Math.round(enr.progress_percent);
                    const badgeLabel = enr.is_completed
                      ? "Completed"
                      : pct > 0
                      ? "In Progress"
                      : "Enrolled";
                    return (
                      <div
                        key={enr.id}
                        className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative h-28 bg-gradient-to-br from-navy-800 via-blue-800 to-sky-700 overflow-hidden">
                            {enr.course.thumbnail_url ? (
                              <img
                                src={enr.course.thumbnail_url}
                                alt={enr.course.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-white/80">
                                <BookOpen className="h-9 w-9" />
                              </div>
                            )}
                            <span
                              className={`absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-sm ${
                                enr.is_completed
                                  ? "bg-emerald-500 text-white"
                                  : pct > 0
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-blue-50 text-blue-700"
                              }`}
                            >
                              {badgeLabel}
                            </span>
                          </div>

                          <div className="p-4 pb-2">
                            <h4 className="text-sm font-bold text-slate-900 line-clamp-2 min-h-[2.5rem]">
                              {enr.course.title}
                            </h4>
                            <p className="mt-1 text-[11px] text-slate-500">
                              {formatDuration(enr.course.duration_minutes)} • {enr.course.level}
                            </p>
                          </div>
                        </div>

                        <div className="p-4 pt-2">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-blue-600 transition-all"
                                style={{ width: `${Math.min(100, pct)}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-600">{pct}%</span>
                          </div>

                          <Link
                            to={`/student/learn/${enr.course_id}`}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl brand-gradient px-3 py-2 text-xs font-semibold text-white hover:opacity-95 transition"
                          >
                            <span>{pct > 0 ? "Continue Learning" : "Start Course"}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-3.5">Quick Links</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <Link
                  to="/student/resume-builder"
                  className="rounded-2xl bg-white border border-slate-200/90 p-4 text-center shadow-sm hover:shadow-md hover:border-blue-200 transition"
                >
                  <div className="mx-auto mb-2.5 h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="text-xs font-bold text-slate-800">Resume Builder</div>
                </Link>

                <Link
                  to="/student/results"
                  className="rounded-2xl bg-white border border-slate-200/90 p-4 text-center shadow-sm hover:shadow-md hover:border-blue-200 transition"
                >
                  <div className="mx-auto mb-2.5 h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div className="text-xs font-bold text-slate-800">View Results</div>
                </Link>

                <Link
                  to="/student/tests"
                  className="rounded-2xl bg-white border border-slate-200/90 p-4 text-center shadow-sm hover:shadow-md hover:border-blue-200 transition"
                >
                  <div className="mx-auto mb-2.5 h-10 w-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="text-xs font-bold text-slate-800">Online Tests</div>
                </Link>

                <Link
                  to="/student/profile"
                  className="rounded-2xl bg-white border border-slate-200/90 p-4 text-center shadow-sm hover:shadow-md hover:border-blue-200 transition"
                >
                  <div className="mx-auto mb-2.5 h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <HelpCircle className="h-5 w-5" />
                  </div>
                  <div className="text-xs font-bold text-slate-800">Profile & Settings</div>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: Upcoming Test + Achievements + Recent Activities */}
          <div className="lg:col-span-4 space-y-5">
            {/* Upcoming / Available Test */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3">
                <Clock className="h-4 w-4 text-blue-600" />
                <span>Available Assessment</span>
              </div>

              {upcomingTest ? (
                <div>
                  <div className="text-sm font-bold text-slate-900">{upcomingTest.title}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    {upcomingTest.category} • {upcomingTest.duration_minutes} Mins •{" "}
                    {upcomingTest.question_count} Questions
                  </div>
                  <Link
                    to="/student/tests"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl brand-gradient px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition"
                  >
                    <span>View Test</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <p className="text-xs text-slate-500">No assessments currently scheduled.</p>
              )}
            </div>

            {/* Achievements */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Award className="h-4 w-4 text-amber-500" />
                  <span>Achievements</span>
                </div>
                <Link
                  to="/student/certificates"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  View All
                </Link>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Award className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      Certificates Earned
                    </span>
                    <span className="text-[11px] font-bold text-amber-600">
                      {data.certificates_earned} Unlocked
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Resume readiness: {data.resume_completion_percent}%
                  </p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{
                        width: `${Math.min(100, Math.max(15, data.resume_completion_percent))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activities */}
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 mb-3.5">Recent Activities</h3>
              {data.recent_test_results.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Complete a lesson or take a mock test to see your activity feed here.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {data.recent_test_results.slice(0, 4).map((res) => (
                    <Link
                      key={res.id}
                      to={`/student/results/${res.id}`}
                      className="flex items-start gap-2.5 group"
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                          res.passed ? "bg-emerald-500" : "bg-blue-500"
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-800 group-hover:text-blue-600 transition">
                          Scored <strong>{res.percentage}%</strong> in {res.test_title}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{res.category}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
