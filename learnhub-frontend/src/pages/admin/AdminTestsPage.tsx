import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  ClipboardCheck,
  Edit2,
  Eye,
  EyeOff,
  Globe,
  HelpCircle,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { College, SampleTestPreset, TestCategory, TestItem } from "../../types";

const CATEGORIES: TestCategory[] = [
  "APTITUDE",
  "LOGICAL REASONING",
  "VERBAL ABILITY",
  "TECHNICAL",
  "PROGRAMMING",
];

const FILTER_TABS: { label: string; value: string }[] = [
  { label: "All Tests", value: "" },
  { label: "Aptitude & Technical", value: "APTITUDE,TECHNICAL" },
  { label: "APTITUDE", value: "APTITUDE" },
  { label: "LOGICAL REASONING", value: "LOGICAL REASONING" },
  { label: "VERBAL ABILITY", value: "VERBAL ABILITY" },
  { label: "TECHNICAL", value: "TECHNICAL" },
  { label: "PROGRAMMING", value: "PROGRAMMING" },
];

const APTITUDE_CATEGORIES = new Set<TestCategory>(["APTITUDE", "LOGICAL REASONING", "VERBAL ABILITY"]);
const TECHNICAL_CATEGORIES = new Set<TestCategory>(["TECHNICAL", "PROGRAMMING"]);

export const AdminTestsPage: React.FC = () => {
  const { showToast } = useToast();
  const [tests, setTests] = useState<TestItem[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TestItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<TestItem | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TestCategory>("APTITUDE");
  const [subcategory, setSubcategory] = useState("");
  const [collegeId, setCollegeId] = useState<string>("");
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [passingMarks, setPassingMarks] = useState(2);
  const [instructions, setInstructions] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  // Sample Aptitude & Technical Tests Modal state
  const [sampleModalOpen, setSampleModalOpen] = useState(false);
  const [samplePresets, setSamplePresets] = useState<SampleTestPreset[]>([]);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [selectedSampleKeys, setSelectedSampleKeys] = useState<string[]>([]);
  const [sampleCollegeId, setSampleCollegeId] = useState<string>("");
  const [samplePublish, setSamplePublish] = useState(true);
  const [sampleReplace, setSampleReplace] = useState(false);
  const [seedingSamples, setSeedingSamples] = useState(false);

  const load = async (activeFilter = categoryFilter) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (activeFilter) params.set("category", activeFilter);
      const query = params.toString();
      const res = await api.get<TestItem[]>(`/admin/tests${query ? `?${query}` : ""}`);
      setTests(res.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api
      .get<College[]>("/admin/colleges")
      .then((res) => setColleges(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load(categoryFilter);
  }, [categoryFilter]);

  const loadSamplePresets = async (targetCollegeId: string) => {
    try {
      setSampleLoading(true);
      const params = new URLSearchParams();
      if (targetCollegeId) params.set("college_id", targetCollegeId);
      const query = params.toString();
      const res = await api.get<SampleTestPreset[]>(`/admin/tests/samples${query ? `?${query}` : ""}`);
      setSamplePresets(res.data);
      const notExisting = res.data.filter((p) => !p.already_exists).map((p) => p.key);
      setSelectedSampleKeys(notExisting.length > 0 ? notExisting : res.data.map((p) => p.key));
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSampleLoading(false);
    }
  };

  const openSampleModal = () => {
    setSampleCollegeId("");
    setSamplePublish(true);
    setSampleReplace(false);
    setSampleModalOpen(true);
    loadSamplePresets("");
  };

  const handleSampleCollegeChange = (val: string) => {
    setSampleCollegeId(val);
    loadSamplePresets(val);
  };

  const toggleSampleKey = (key: string) => {
    setSelectedSampleKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSeedSamples = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSampleKeys.length === 0) {
      showToast("Select at least one sample test to set", "error");
      return;
    }
    try {
      setSeedingSamples(true);
      const res = await api.post<TestItem[]>("/admin/tests/samples", {
        sample_keys: selectedSampleKeys,
        college_id: sampleCollegeId ? Number(sampleCollegeId) : null,
        is_published: samplePublish,
        replace_existing: sampleReplace,
      });
      if (res.data.length === 0) {
        showToast("Selected sample tests already exist (enable 'Replace existing' to overwrite)", "info");
      } else {
        showToast(
          `Set ${res.data.length} sample test${res.data.length > 1 ? "s" : ""} for ${
            sampleCollegeId ? "selected college" : "all colleges"
          }`,
          "success"
        );
      }
      setSampleModalOpen(false);
      await load(categoryFilter);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSeedingSamples(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setDescription("");
    setCategory("APTITUDE");
    setSubcategory("");
    setCollegeId("");
    setDurationMinutes(20);
    setPassingMarks(2);
    setInstructions("");
    setIsPublished(true);
    setModalOpen(true);
  };

  const openEdit = (t: TestItem) => {
    setEditing(t);
    setTitle(t.title);
    setDescription(t.description || "");
    setCategory(t.category);
    setSubcategory(t.subcategory || "");
    setCollegeId(t.college_id ? String(t.college_id) : "");
    setDurationMinutes(t.duration_minutes);
    setPassingMarks(t.passing_marks);
    setInstructions(t.instructions || "");
    setIsPublished(t.is_published);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      title,
      description: description || null,
      category,
      subcategory: subcategory || null,
      college_id: collegeId ? Number(collegeId) : null,
      duration_minutes: Number(durationMinutes),
      passing_marks: Number(passingMarks),
      instructions: instructions || null,
      is_published: isPublished,
    };
    try {
      setSaving(true);
      if (editing) {
        await api.put(`/admin/tests/${editing.id}`, body);
        showToast("Test updated", "success");
      } else {
        await api.post("/admin/tests", body);
        showToast("Test created", "success");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (t: TestItem) => {
    try {
      await api.put(`/admin/tests/${t.id}`, { is_published: !t.is_published });
      showToast(t.is_published ? "Test unpublished" : "Test published", "success");
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/admin/tests/${confirmDelete.id}`);
      showToast("Test deleted", "success");
      setConfirmDelete(null);
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <DashboardLayout title="Test Management">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="text-sm text-slate-600">
          Create and publish Aptitude, Reasoning, Verbal, Technical, and Programming assessments for students across all colleges.
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={openSampleModal}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100 transition"
          >
            <Sparkles className="h-4 w-4" />
            <span>Set Sample Aptitude & Technical</span>
          </button>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Create Test</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value || "ALL"}
            onClick={() => setCategoryFilter(tab.value)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              categoryFilter === tab.value
                ? "bg-navy-600 text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading tests..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tests.map((t) => (
            <div key={t.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                    {t.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      t.is_published ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {t.is_published ? "Published" : "Draft"}
                  </span>
                </div>
                <div className="mt-2">
                  {t.college_id ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                      <Building2 className="h-3 w-3" />
                      {t.college_code || t.college_name || `College #${t.college_id}`}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                      <Globe className="h-3 w-3" />
                      All Colleges
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">{t.title}</h3>
                {t.subcategory && <p className="text-xs text-slate-500 mt-0.5">{t.subcategory}</p>}
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{t.question_count}</div>
                    <div className="text-slate-500">Questions</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">{t.total_marks}</div>
                    <div className="text-slate-500">Marks</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">{t.duration_minutes}m</div>
                    <div className="text-slate-500">Duration</div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to={`/admin/questions?testId=${t.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>Questions</span>
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => togglePublish(t)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    title={t.is_published ? "Unpublish" : "Publish"}
                  >
                    {t.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => openEdit(t)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setConfirmDelete(t)}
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
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">{editing ? "Edit Test" : "Create Test"}</h2>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Test Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TestCategory)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Subcategory / Topics</label>
                  <input
                    type="text"
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    placeholder="Percentage, Profit & Loss"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Target College</label>
                <select
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">All Colleges (Available to students in every college)</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Duration (mins)</label>
                  <input
                    type="number"
                    min={1}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Passing Marks</label>
                  <input
                    type="number"
                    min={0}
                    value={passingMarks}
                    onChange={(e) => setPassingMarks(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Instructions</label>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Publish Test</span>
              </label>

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
                  {saving ? "Saving..." : "Save Test"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Set Sample Aptitude & Technical Tests Modal */}
      {sampleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-600" />
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Set Sample Aptitude & Technical Tests
                  </h2>
                  <p className="text-xs text-slate-500">
                    Quickly publish ready-made Aptitude and Technical assessments with questions for students across all colleges.
                  </p>
                </div>
              </div>
              <button onClick={() => setSampleModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSeedSamples} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Target Colleges
                  </label>
                  <select
                    value={sampleCollegeId}
                    onChange={(e) => handleSampleCollegeChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">All Colleges (Global for all students)</option>
                    {colleges.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.code} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col justify-end gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={samplePublish}
                      onChange={(e) => setSamplePublish(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>Publish immediately for students</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={sampleReplace}
                      onChange={(e) => setSampleReplace(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>Replace existing sample tests with same title</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSampleKeys(samplePresets.map((p) => p.key))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Select All ({samplePresets.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedSampleKeys(
                      samplePresets.filter((p) => APTITUDE_CATEGORIES.has(p.category)).map((p) => p.key)
                    )
                  }
                  className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Aptitude Only
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedSampleKeys(
                      samplePresets.filter((p) => TECHNICAL_CATEGORIES.has(p.category)).map((p) => p.key)
                    )
                  }
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  Technical Only
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSampleKeys([])}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Clear
                </button>
              </div>

              {sampleLoading ? (
                <LoadingSpinner label="Loading sample presets..." />
              ) : (
                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {samplePresets.map((preset) => {
                    const checked = selectedSampleKeys.includes(preset.key);
                    return (
                      <label
                        key={preset.key}
                        className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition ${
                          checked
                            ? "border-blue-300 bg-blue-50/40"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSampleKey(preset.key)}
                          className="mt-1 rounded border-slate-300 text-blue-600"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                              {preset.category}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {preset.question_count} Qs · {preset.total_marks} Marks · {preset.duration_minutes}m
                            </span>
                            {preset.already_exists && (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                Already Added
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-semibold text-slate-900 mt-1">{preset.title}</div>
                          <div className="text-xs text-slate-500">{preset.subcategory}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  {selectedSampleKeys.length} test{selectedSampleKeys.length === 1 ? "" : "s"} selected
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSampleModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={seedingSamples || selectedSampleKeys.length === 0}
                    className="rounded-xl bg-navy-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-60"
                  >
                    {seedingSamples ? "Setting Sample Tests..." : "Set Sample Tests"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete Test"
        message={`Delete "${confirmDelete?.title}" and all its questions and attempts?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </DashboardLayout>
  );
};
