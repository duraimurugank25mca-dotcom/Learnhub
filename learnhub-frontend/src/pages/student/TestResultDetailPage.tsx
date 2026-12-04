import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { TestResultDetail } from "../../types";

export const TestResultDetailPage: React.FC = () => {
  const { attemptId } = useParams();
  const { showToast } = useToast();
  const [result, setResult] = useState<TestResultDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<TestResultDetail>(`/test-results/${attemptId}`);
        setResult(res.data);
      } catch (err) {
        showToast(getErrorMessage(err), "error");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [attemptId]);

  if (loading || !result) {
    return (
      <DashboardLayout title="Assessment Result">
        <LoadingSpinner label="Loading answer review..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={result.test_title}>
      <div className="space-y-6">
        <Link
          to="/student/results"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Results</span>
        </Link>

        {/* Summary Card */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm grid grid-cols-2 sm:grid-cols-5 gap-4 text-center">
          <div>
            <div className="text-xs font-semibold uppercase text-slate-500">Score</div>
            <div className="mt-1 text-2xl font-extrabold text-navy-700">
              {result.score}/{result.total_marks}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-slate-500">Percentage</div>
            <div className="mt-1 text-2xl font-extrabold text-blue-600">{result.percentage}%</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-slate-500">Correct</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-600">{result.correct_count}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-slate-500">Wrong</div>
            <div className="mt-1 text-2xl font-extrabold text-rose-600">{result.wrong_count}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-slate-500">Outcome</div>
            <div
              className={`mt-1 text-lg font-extrabold ${
                result.passed ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {result.passed ? "PASSED" : "FAILED"}
            </div>
          </div>
        </div>

        {/* Question-by-Question Review */}
        <div className="space-y-4">
          {result.questions.map((q, idx) => (
            <div key={q.question_id} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-600">
                  Question {idx + 1} • {q.marks_awarded}/{q.marks} marks
                </span>
                {q.is_correct ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                    <XCircle className="h-3.5 w-3.5" />{" "}
                    {q.selected_option_id ? "Incorrect" : "Unanswered"}
                  </span>
                )}
              </div>

              <p className="text-base font-semibold text-slate-900">{q.question_text}</p>
              {q.code_snippet && (
                <pre className="rounded-xl bg-slate-900 text-slate-100 p-3 text-xs font-mono overflow-x-auto">
                  {q.code_snippet}
                </pre>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt) => {
                  const isCorrectOpt = opt.id === q.correct_option_id;
                  const isSelected = opt.id === q.selected_option_id;
                  let cls = "bg-slate-50 border-slate-200 text-slate-700";
                  if (isCorrectOpt) cls = "bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold";
                  else if (isSelected && !isCorrectOpt)
                    cls = "bg-rose-50 border-rose-300 text-rose-900 font-semibold";
                  return (
                    <div key={opt.id} className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 ${cls}`}>
                      <span className="font-bold">{opt.option_label}.</span>
                      <span className="flex-1">{opt.option_text}</span>
                      {isCorrectOpt && <span className="text-[11px] font-bold text-emerald-700">✓ Answer</span>}
                      {isSelected && !isCorrectOpt && (
                        <span className="text-[11px] font-bold text-rose-700">Your Pick</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {q.explanation && (
                <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-3 text-xs text-slate-700">
                  <strong className="text-navy-800">Explanation:</strong> {q.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};
