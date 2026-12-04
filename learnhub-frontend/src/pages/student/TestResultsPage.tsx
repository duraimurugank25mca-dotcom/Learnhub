import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, CheckCircle2, FileCheck2, XCircle } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { TestResultSummary } from "../../types";

export const TestResultsPage: React.FC = () => {
  const { showToast } = useToast();
  const [results, setResults] = useState<TestResultSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<TestResultSummary[]>("/test-results");
        setResults(res.data);
      } catch (err) {
        showToast(getErrorMessage(err), "error");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalAttempts = results.length;
  const passedCount = results.filter((r) => r.passed).length;
  const avgPct = totalAttempts
    ? Math.round(results.reduce((acc, r) => acc + r.percentage, 0) / totalAttempts)
    : 0;

  return (
    <DashboardLayout title="Test Results & Analytics">
      {loading ? (
        <LoadingSpinner label="Loading your test history..." />
      ) : results.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No Test Attempts Yet"
          description="Take an online assessment to see your scores, accuracy, and detailed explanations."
          action={
            <Link
              to="/student/tests"
              className="inline-flex rounded-xl bg-navy-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
            >
              Browse Tests
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase text-slate-500">Tests Completed</div>
              <div className="mt-1 text-3xl font-extrabold text-slate-900">{totalAttempts}</div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase text-slate-500">Tests Passed</div>
              <div className="mt-1 text-3xl font-extrabold text-emerald-600">{passedCount}</div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold uppercase text-slate-500">Average Score</div>
                <div className="mt-1 text-3xl font-extrabold text-blue-600">{avgPct}%</div>
              </div>
              <BarChart3 className="h-8 w-8 text-blue-200" />
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Test</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Score</th>
                    <th className="px-5 py-3">Accuracy</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{r.test_title}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">{r.category}</td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {r.score}/{r.total_marks} ({r.percentage}%)
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {r.correct_count}✓ / {r.wrong_count}✗ / {r.unanswered_count} skipped
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            r.passed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {r.passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                          {r.passed ? "Passed" : "Failed"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/student/results/${r.id}`}
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          View Solutions →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
