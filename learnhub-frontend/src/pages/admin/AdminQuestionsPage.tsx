import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, Edit2, Plus, Trash2, X } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { QuestionItem, TestDetail, TestItem } from "../../types";

export const AdminQuestionsPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [tests, setTests] = useState<TestItem[]>([]);
  const [selectedTestId, setSelectedTestId] = useState(searchParams.get("testId") || "");
  const [testDetail, setTestDetail] = useState<TestDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<QuestionItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<QuestionItem | null>(null);

  const [questionText, setQuestionText] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [questionType, setQuestionType] = useState<"mcq" | "coding_mcq" | "output_prediction">("mcq");
  const [marks, setMarks] = useState(1);
  const [explanation, setExplanation] = useState("");
  const [options, setOptions] = useState([
    { option_label: "A", option_text: "", is_correct: true },
    { option_label: "B", option_text: "", is_correct: false },
    { option_label: "C", option_text: "", is_correct: false },
    { option_label: "D", option_text: "", is_correct: false },
  ]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadTests = async () => {
      try {
        const res = await api.get<TestItem[]>("/admin/tests");
        setTests(res.data);
        if (!selectedTestId && res.data.length > 0) {
          setSelectedTestId(String(res.data[0].id));
        }
      } catch (err) {
        showToast(getErrorMessage(err), "error");
      } finally {
        setLoading(false);
      }
    };
    loadTests();
  }, []);

  const loadDetail = async (tid: string) => {
    if (!tid) return;
    try {
      const res = await api.get<TestDetail>(`/admin/tests/${tid}`);
      setTestDetail(res.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  useEffect(() => {
    if (selectedTestId) loadDetail(selectedTestId);
  }, [selectedTestId]);

  const openCreate = () => {
    setEditing(null);
    setQuestionText("");
    setCodeSnippet("");
    setQuestionType("mcq");
    setMarks(1);
    setExplanation("");
    setOptions([
      { option_label: "A", option_text: "", is_correct: true },
      { option_label: "B", option_text: "", is_correct: false },
      { option_label: "C", option_text: "", is_correct: false },
      { option_label: "D", option_text: "", is_correct: false },
    ]);
    setModalOpen(true);
  };

  const openEdit = (q: QuestionItem) => {
    setEditing(q);
    setQuestionText(q.question_text);
    setCodeSnippet(q.code_snippet || "");
    setQuestionType(q.question_type);
    setMarks(q.marks);
    setExplanation(q.explanation || "");
    setOptions(
      q.options.map((o) => ({
        option_label: o.option_label,
        option_text: o.option_text,
        is_correct: !!o.is_correct,
      }))
    );
    setModalOpen(true);
  };

  const setCorrectIndex = (idx: number) => {
    setOptions((prev) => prev.map((o, i) => ({ ...o, is_correct: i === idx })));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editing) {
        await api.put(`/admin/questions/${editing.id}`, {
          question_text: questionText,
          code_snippet: codeSnippet || null,
          question_type: questionType,
          marks: Number(marks),
          explanation: explanation || null,
          options,
        });
        showToast("Question updated", "success");
      } else {
        await api.post("/admin/questions", {
          test_id: Number(selectedTestId),
          question_text: questionText,
          code_snippet: codeSnippet || null,
          question_type: questionType,
          marks: Number(marks),
          explanation: explanation || null,
          options,
        });
        showToast("Question added", "success");
      }
      setModalOpen(false);
      await loadDetail(selectedTestId);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/admin/questions/${confirmDelete.id}`);
      showToast("Question deleted", "success");
      setConfirmDelete(null);
      await loadDetail(selectedTestId);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <DashboardLayout title="Question Management">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <select
          value={selectedTestId}
          onChange={(e) => setSelectedTestId(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm max-w-lg w-full"
        >
          {tests.map((t) => (
            <option key={t.id} value={t.id}>
              [{t.category}] {t.title}
            </option>
          ))}
        </select>

        <button
          onClick={openCreate}
          disabled={!selectedTestId}
          className="inline-flex items-center gap-2 rounded-xl bg-navy-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Add Question</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading questions..." />
      ) : !testDetail || testDetail.questions.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
          No questions in this test yet. Click "Add Question" to create MCQs or output prediction items.
        </div>
      ) : (
        <div className="space-y-4">
          {testDetail.questions.map((q, idx) => (
            <div key={q.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-1">
                    <span>Q{idx + 1}</span>
                    <span>•</span>
                    <span className="uppercase">{q.question_type.replace("_", " ")}</span>
                    <span>•</span>
                    <span>{q.marks} marks</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{q.question_text}</p>
                  {q.code_snippet && (
                    <pre className="mt-2 rounded-xl bg-slate-900 text-slate-100 p-3 text-xs overflow-x-auto font-mono">
                      {q.code_snippet}
                    </pre>
                  )}
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => (
                      <div
                        key={opt.id}
                        className={`rounded-xl border px-3 py-2 text-xs flex items-center gap-2 ${
                          opt.is_correct
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold"
                            : "bg-slate-50 border-slate-200 text-slate-700"
                        }`}
                      >
                        <span className="font-bold">{opt.option_label}.</span>
                        <span className="flex-1">{opt.option_text}</span>
                        {opt.is_correct && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                      </div>
                    ))}
                  </div>
                  {q.explanation && (
                    <p className="mt-2.5 text-xs text-slate-500">
                      <strong>Explanation:</strong> {q.explanation}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(q)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setConfirmDelete(q)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editing ? "Edit Question" : "Add Question"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Question Type</label>
                  <select
                    value={questionType}
                    onChange={(e) => setQuestionType(e.target.value as typeof questionType)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="mcq">Multiple Choice (MCQ)</option>
                    <option value="coding_mcq">Coding Question (MCQ)</option>
                    <option value="output_prediction">Output Prediction</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Marks</label>
                  <input
                    type="number"
                    min={1}
                    value={marks}
                    onChange={(e) => setMarks(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Question Text *</label>
                <textarea
                  rows={2}
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Code Snippet (optional)
                </label>
                <textarea
                  rows={3}
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  placeholder="Optional Python/Java/JS code snippet"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-mono"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-600">
                  Options (select the correct answer)
                </label>
                {options.map((opt, idx) => (
                  <div key={opt.option_label} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOpt"
                      checked={opt.is_correct}
                      onChange={() => setCorrectIndex(idx)}
                      className="text-blue-600"
                    />
                    <span className="w-6 text-xs font-bold text-slate-700">{opt.option_label}.</span>
                    <input
                      type="text"
                      value={opt.option_text}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOptions((prev) =>
                          prev.map((o, i) => (i === idx ? { ...o, option_text: val } : o))
                        );
                      }}
                      required
                      placeholder={`Option ${opt.option_label}`}
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Explanation</label>
                <textarea
                  rows={2}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-navy-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-600"
                >
                  {saving ? "Saving..." : "Save Question"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete Question"
        message="Delete this question from the test?"
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </DashboardLayout>
  );
};
