import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, Clock, Send } from "lucide-react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { TestDetail } from "../../types";

interface AnswerState {
  selected_option_id: number | null;
  is_marked_for_review: boolean;
}

interface StartResponse {
  attempt_id: number;
  test: TestDetail;
  started_at: string;
  expires_at: string;
  saved_answers: {
    question_id: number;
    selected_option_id: number | null;
    is_marked_for_review: boolean;
  }[];
}

export const TestRunnerPage: React.FC = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [test, setTest] = useState<TestDetail | null>(null);
  const [answers, setAnswers] = useState<Record<number, AnswerState>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    const start = async () => {
      try {
        setLoading(true);
        const res = await api.post<StartResponse>(`/tests/${testId}/start`);
        setAttemptId(res.data.attempt_id);
        setTest(res.data.test);

        const initialMap: Record<number, AnswerState> = {};
        for (const a of res.data.saved_answers) {
          initialMap[a.question_id] = {
            selected_option_id: a.selected_option_id,
            is_marked_for_review: a.is_marked_for_review,
          };
        }
        setAnswers(initialMap);

        const expiresMs = new Date(res.data.expires_at).getTime();
        const remaining = Math.max(1, Math.floor((expiresMs - Date.now()) / 1000));
        setSecondsLeft(remaining);
      } catch (err) {
        showToast(getErrorMessage(err), "error");
        navigate("/student/tests", { replace: true });
      } finally {
        setLoading(false);
      }
    };
    start();
  }, [testId]);

  const submitTest = useCallback(
    async (auto = false) => {
      if (!attemptId || !test || submittedRef.current) return;
      submittedRef.current = true;
      try {
        setSubmitting(true);
        const payloadAnswers = test.questions.map((q) => ({
          question_id: q.id,
          selected_option_id: answers[q.id]?.selected_option_id ?? null,
          is_marked_for_review: answers[q.id]?.is_marked_for_review ?? false,
        }));
        const res = await api.post<{ id: number }>(`/tests/${test.id}/submit`, {
          attempt_id: attemptId,
          answers: payloadAnswers,
          auto_submitted: auto,
        });
        showToast(
          auto ? "Time expired! Test auto-submitted." : "Test submitted successfully!",
          auto ? "info" : "success"
        );
        navigate(`/student/results/${res.data.id}`, { replace: true });
      } catch (err) {
        submittedRef.current = false;
        showToast(getErrorMessage(err), "error");
      } finally {
        setSubmitting(false);
      }
    },
    [attemptId, test, answers, navigate, showToast]
  );

  useEffect(() => {
    if (loading || !test || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitTest(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, test, submitTest]);

  const persistSingle = async (questionId: number, state: AnswerState) => {
    if (!attemptId || !test) return;
    try {
      await api.post(`/tests/${test.id}/save-answer?attempt_id=${attemptId}`, {
        question_id: questionId,
        selected_option_id: state.selected_option_id,
        is_marked_for_review: state.is_marked_for_review,
      });
    } catch {
      // Non-blocking background save
    }
  };

  const selectOption = (questionId: number, optionId: number) => {
    const nextState: AnswerState = {
      selected_option_id: optionId,
      is_marked_for_review: answers[questionId]?.is_marked_for_review ?? false,
    };
    setAnswers((prev) => ({ ...prev, [questionId]: nextState }));
    persistSingle(questionId, nextState);
  };

  const toggleReview = (questionId: number) => {
    const current = answers[questionId] || { selected_option_id: null, is_marked_for_review: false };
    const nextState: AnswerState = {
      ...current,
      is_marked_for_review: !current.is_marked_for_review,
    };
    setAnswers((prev) => ({ ...prev, [questionId]: nextState }));
    persistSingle(questionId, nextState);
  };

  if (loading || !test) {
    return <LoadingSpinner fullScreen label="Preparing your examination environment..." />;
  }

  const currentQuestion = test.questions[currentIdx];
  const currentAnswer = answers[currentQuestion.id];
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const answeredCount = test.questions.filter((q) => answers[q.id]?.selected_option_id != null).length;
  const reviewCount = test.questions.filter((q) => answers[q.id]?.is_marked_for_review).length;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Exam Header */}
      <header className="bg-navy-900 text-white px-4 sm:px-6 py-3.5 flex items-center justify-between shadow">
        <div>
          <span className="text-[11px] font-bold uppercase text-blue-300">{test.category}</span>
          <h1 className="text-base sm:text-lg font-bold">{test.title}</h1>
        </div>
        <div className="flex items-center gap-4">
          <div
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-mono font-bold ${
              secondsLeft < 120 ? "bg-rose-600 text-white animate-pulse" : "bg-white/10 text-white"
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </span>
          </div>
          <button
            onClick={() => setConfirmSubmit(true)}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-600"
          >
            <Send className="h-4 w-4" />
            <span>Submit Test</span>
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Question Card */}
        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="text-sm font-bold text-blue-600">
              Question {currentIdx + 1} of {test.questions.length}
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {currentQuestion.marks} mark(s)
              </span>
              <button
                type="button"
                onClick={() => toggleReview(currentQuestion.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
                  currentAnswer?.is_marked_for_review
                    ? "bg-amber-50 border-amber-300 text-amber-800"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>
                  {currentAnswer?.is_marked_for_review ? "Marked for Review" : "Mark for Review"}
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
              {currentQuestion.question_text}
            </h2>

            {currentQuestion.code_snippet && (
              <pre className="rounded-xl bg-slate-900 text-slate-100 p-4 text-xs sm:text-sm font-mono overflow-x-auto">
                {currentQuestion.code_snippet}
              </pre>
            )}

            <div className="space-y-2.5 pt-2">
              {currentQuestion.options.map((opt) => {
                const selected = currentAnswer?.selected_option_id === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectOption(currentQuestion.id, opt.id)}
                    className={`w-full text-left rounded-xl border p-4 flex items-center gap-3 transition ${
                      selected
                        ? "border-blue-600 bg-blue-50/70 text-navy-900 ring-2 ring-blue-500/20"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <span
                      className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                        selected ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {opt.option_label}
                    </span>
                    <span className="text-sm font-medium flex-1">{opt.option_text}</span>
                    {selected && <CheckCircle2 className="h-5 w-5 text-blue-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              disabled={currentIdx === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.min(test.questions.length - 1, i + 1))}
              disabled={currentIdx === test.questions.length - 1}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-40"
            >
              <span>Next</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Question Palette */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Question Palette</h3>
          <div className="grid grid-cols-5 gap-2">
            {test.questions.map((q, idx) => {
              const st = answers[q.id];
              const isCurrent = idx === currentIdx;
              const isMarked = st?.is_marked_for_review;
              const isAnswered = st?.selected_option_id != null;
              let color = "bg-slate-100 text-slate-700 border-slate-200";
              if (isMarked) color = "bg-amber-100 text-amber-800 border-amber-300";
              else if (isAnswered) color = "bg-emerald-100 text-emerald-800 border-emerald-300";
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-10 rounded-xl border text-xs font-bold transition ${color} ${
                    isCurrent ? "ring-2 ring-blue-600" : ""
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Answered</span>
              <strong className="text-emerald-700">{answeredCount}</strong>
            </div>
            <div className="flex justify-between">
              <span>Marked for Review</span>
              <strong className="text-amber-700">{reviewCount}</strong>
            </div>
            <div className="flex justify-between">
              <span>Unanswered</span>
              <strong>{test.questions.length - answeredCount}</strong>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmSubmit}
        title="Submit Assessment"
        message={`You have answered ${answeredCount} out of ${test.questions.length} questions. Once submitted, you cannot change your answers.`}
        confirmLabel="Submit Now"
        variant="primary"
        loading={submitting}
        onConfirm={() => submitTest(false)}
        onCancel={() => setConfirmSubmit(false)}
      />
    </div>
  );
};
