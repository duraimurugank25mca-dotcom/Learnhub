import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Brain,
  Building2,
  ClipboardCheck,
  Clock,
  Code2,
  Globe,
  HelpCircle,
  Play,
  Search,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { TestCategory, TestItem, TestResultSummary } from "../../types";

const CATEGORY_TABS: { label: string; value: string }[] = [
  { label: "All", value: "" },
  { label: "Aptitude & Technical", value: "APTITUDE,TECHNICAL" },
  { label: "Aptitude", value: "APTITUDE" },
  { label: "Logical", value: "LOGICAL REASONING" },
  { label: "Verbal", value: "VERBAL ABILITY" },
  { label: "Technical", value: "TECHNICAL" },
  { label: "Programming", value: "PROGRAMMING" },
];

const CATEGORY_STYLES: Record<
  TestCategory,
  {
    iconBg: string;
    btnBg: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  APTITUDE: {
    iconBg: "bg-blue-50 text-blue-600",
    btnBg: "bg-blue-600 hover:bg-blue-700",
    icon: ClipboardCheck,
  },
  "LOGICAL REASONING": {
    iconBg: "bg-purple-50 text-purple-600",
    btnBg: "bg-purple-600 hover:bg-purple-700",
    icon: Brain,
  },
  "VERBAL ABILITY": {
    iconBg: "bg-indigo-50 text-indigo-600",
    btnBg: "bg-indigo-600 hover:bg-indigo-700",
    icon: Sparkles,
  },
  TECHNICAL: {
    iconBg: "bg-emerald-50 text-emerald-600",
    btnBg: "bg-emerald-700 hover:bg-emerald-800",
    icon: Code2,
  },
  PROGRAMMING: {
    iconBg: "bg-amber-50 text-amber-600",
    btnBg: "bg-amber-700 hover:bg-amber-800",
    icon: Terminal,
  },
};

export const OnlineTestsPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [tests, setTests] = useState<TestItem[]>([]);
  const [results, setResults] = useState<TestResultSummary[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedTest, setSelectedTest] = useState<TestItem | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (category) params.set("category", category);
      if (search.trim()) params.set("search", search.trim());
      const res = await api.get<TestItem[]>(`/tests?${params.toString()}`);
      setTests(res.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api
      .get<TestResultSummary[]>("/my-test-results")
      .then((res) => setResults(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [category]);

  const perf = useMemo(() => {
    const completed = results.length;
    if (completed === 0) {
      return { avg: 0, completed: 0, top: 0 };
    }
    const avg = Math.round(results.reduce((acc, r) => acc + (r.percentage || 0), 0) / completed);
    const top = Math.round(Math.max(...results.map((r) => r.percentage || 0)));
    return { avg, completed, top };
  }, [results]);

  const ringRadius = 46;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (Math.min(100, Math.max(0, perf.avg)) / 100) * ringCirc;

  return (
    <DashboardLayout title="Tests & Assessments">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Main Tests Grid */}
        <div className="xl:col-span-9 space-y-5">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Tests &amp; Assessments
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Practice. Prepare. Perform well across campus placement rounds.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_TABS.map((cat) => (
                <button
                  key={cat.value || "ALL"}
                  onClick={() => setCategory(cat.value)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    category === cat.value
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && load()}
                placeholder="Search tests..."
                className="w-full rounded-full border border-slate-200 bg-white pl-9 pr-4 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading available tests..." />
          ) : tests.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No Tests Found"
              description="No published assessments match your current category or search query."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {tests.map((t) => {
                const style = CATEGORY_STYLES[t.category] || CATEGORY_STYLES.APTITUDE;
                const Icon = style.icon;
                return (
                  <div
                    key={t.id}
                    className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${style.iconBg}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        {t.college_id ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700">
                            <Building2 className="h-3 w-3" />
                            {t.college_code || "College"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-semibold text-sky-700">
                            <Globe className="h-3 w-3" />
                            All Colleges
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3.5 text-sm font-bold text-slate-900 leading-snug">
                        {t.title}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <HelpCircle className="h-3 w-3" />
                          {t.question_count} Questions
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {t.duration_minutes} Mins
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedTest(t)}
                      className={`mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white transition shadow-sm ${style.btnBg}`}
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Start Test</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Performance Card */}
        <aside className="xl:col-span-3 xl:sticky xl:top-20">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Test Performance</h3>

            <div className="my-6 flex items-center justify-center">
              <div className="relative h-28 w-28">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 112 112">
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="10"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl font-extrabold text-slate-900">{perf.avg}%</span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-100 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Completed Tests</span>
                <span className="font-bold text-slate-900">{perf.completed}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Top Score</span>
                <span className="font-bold text-emerald-600">{perf.top}%</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Test Instructions Modal */}
      {selectedTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                {selectedTest.category}
              </span>
              <button onClick={() => setSelectedTest(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <h2 className="text-xl font-bold text-slate-900">{selectedTest.title}</h2>
            <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-center text-xs">
              <div>
                <div className="text-base font-bold text-slate-900">{selectedTest.question_count}</div>
                <div className="text-slate-500">Questions</div>
              </div>
              <div>
                <div className="text-base font-bold text-slate-900">{selectedTest.total_marks}</div>
                <div className="text-slate-500">Total Marks</div>
              </div>
              <div>
                <div className="text-base font-bold text-slate-900">{selectedTest.duration_minutes}m</div>
                <div className="text-slate-500">Time Limit</div>
              </div>
            </div>
            <div className="mt-4 text-sm text-slate-600 space-y-2">
              <p className="font-semibold text-slate-800">Test Instructions:</p>
              <p>{selectedTest.instructions}</p>
              <ul className="list-disc pl-5 text-xs space-y-1 text-slate-500">
                <li>Passing marks: {selectedTest.passing_marks} / {selectedTest.total_marks}</li>
                <li>Use the question palette to navigate or mark questions for review.</li>
                <li>The assessment auto-submits when the countdown timer expires.</li>
              </ul>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setSelectedTest(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => navigate(`/student/tests/${selectedTest.id}/run`)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Play className="h-4 w-4" />
                <span>Begin Assessment</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
