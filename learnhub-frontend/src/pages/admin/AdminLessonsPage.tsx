import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowUp, Edit2, FileText, Plus, Trash2, Upload, Video, X } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { Course, CourseDetail, Lesson } from "../../types";

export const AdminLessonsPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState(searchParams.get("courseId") || "");
  const [courseDetail, setCourseDetail] = useState<CourseDetail | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState(searchParams.get("sectionId") || "");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Lesson | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [durationSeconds, setDurationSeconds] = useState(300);
  const [isPreview, setIsPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        const res = await api.get<Course[]>("/admin/courses");
        setCourses(res.data);
        if (!selectedCourseId && res.data.length > 0) {
          setSelectedCourseId(String(res.data[0].id));
        }
      } catch (err) {
        showToast(getErrorMessage(err), "error");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const loadDetail = async (cid: string) => {
    if (!cid) return;
    try {
      const res = await api.get<CourseDetail>(`/courses/${cid}`);
      setCourseDetail(res.data);
      if (
        res.data.sections.length > 0 &&
        !res.data.sections.some((s) => String(s.id) === selectedSectionId)
      ) {
        setSelectedSectionId(String(res.data.sections[0].id));
      }
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  useEffect(() => {
    if (selectedCourseId) loadDetail(selectedCourseId);
  }, [selectedCourseId]);

  const currentSection = courseDetail?.sections.find((s) => String(s.id) === selectedSectionId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editing) {
        await api.put(`/admin/lessons/${editing.id}`, {
          title,
          description: description || null,
          video_url: videoUrl || null,
          duration_seconds: Number(durationSeconds),
          is_preview: isPreview,
        });
        showToast("Lesson updated", "success");
      } else {
        await api.post("/admin/lessons", {
          section_id: Number(selectedSectionId),
          title,
          description: description || null,
          video_url: videoUrl || null,
          duration_seconds: Number(durationSeconds),
          is_preview: isPreview,
        });
        showToast("Lesson created", "success");
      }
      setModalOpen(false);
      await loadDetail(selectedCourseId);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (lessonId: number, type: "video" | "material", file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    try {
      showToast(`Uploading ${type}...`, "info");
      await api.post(`/admin/lessons/${lessonId}/upload-${type}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      showToast(`${type === "video" ? "Video" : "Study material"} uploaded`, "success");
      await loadDetail(selectedCourseId);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const moveLesson = async (index: number, dir: -1 | 1) => {
    if (!currentSection) return;
    const list = [...currentSection.lessons];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    try {
      await api.put(`/admin/sections/${currentSection.id}/lessons/reorder`, {
        ordered_ids: list.map((l) => l.id),
      });
      await loadDetail(selectedCourseId);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/admin/lessons/${confirmDelete.id}`);
      showToast("Lesson deleted", "success");
      setConfirmDelete(null);
      await loadDetail(selectedCourseId);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <DashboardLayout title="Lesson Management">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          <select
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            {(courseDetail?.sections || []).map((s, idx) => (
              <option key={s.id} value={s.id}>
                Section {idx + 1}: {s.title}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => {
            setEditing(null);
            setTitle("");
            setDescription("");
            setVideoUrl("");
            setDurationSeconds(300);
            setIsPreview(false);
            setModalOpen(true);
          }}
          disabled={!selectedSectionId}
          className="inline-flex items-center gap-2 rounded-xl bg-navy-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Add Lesson</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading lessons..." />
      ) : !currentSection ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
          Select or create a section first under Section Management.
        </div>
      ) : currentSection.lessons.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
          No lessons in "{currentSection.title}". Add a video lesson to get started.
        </div>
      ) : (
        <div className="space-y-3">
          {currentSection.lessons.map((les, idx) => (
            <div
              key={les.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-blue-600">Lesson {idx + 1}</span>
                  {les.is_preview && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      Free Preview
                    </span>
                  )}
                  <span className="text-xs text-slate-400">
                    {Math.floor(les.duration_seconds / 60)}m {les.duration_seconds % 60}s
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">{les.title}</h3>
                {les.description && <p className="text-xs text-slate-500 mt-0.5">{les.description}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  <span className={les.video_url ? "text-emerald-600 font-medium" : "text-slate-400"}>
                    {les.video_url ? "✓ Video attached" : "No video uploaded"}
                  </span>
                  <span className={les.material_url ? "text-blue-600 font-medium" : "text-slate-400"}>
                    {les.material_url ? "✓ Study material attached" : "No study material"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Video className="h-3.5 w-3.5 text-blue-600" />
                  <span>Upload Video</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/ogg,video/quicktime"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(les.id, "video", f);
                    }}
                  />
                </label>

                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <FileText className="h-3.5 w-3.5 text-navy-600" />
                  <span>Material</span>
                  <input
                    type="file"
                    accept=".pdf,.txt,.md,.zip,.docx,.pptx"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(les.id, "material", f);
                    }}
                  />
                </label>

                <button
                  onClick={() => moveLesson(idx, -1)}
                  disabled={idx === 0}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  onClick={() => moveLesson(idx, 1)}
                  disabled={idx === currentSection.lessons.length - 1}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setEditing(les);
                    setTitle(les.title);
                    setDescription(les.description || "");
                    setVideoUrl(les.video_url || "");
                    setDurationSeconds(les.duration_seconds);
                    setIsPreview(les.is_preview);
                    setModalOpen(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setConfirmDelete(les)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">{editing ? "Edit Lesson" : "Add Lesson"}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Lesson Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Duration (seconds)</label>
                  <input
                    type="number"
                    min={0}
                    value={durationSeconds}
                    onChange={(e) => setDurationSeconds(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Video URL (optional)</label>
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="Or upload video file after saving"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isPreview}
                  onChange={(e) => setIsPreview(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Allow Free Preview before enrollment</span>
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
                  {saving ? "Saving..." : "Save Lesson"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete Lesson"
        message={`Delete lesson "${confirmDelete?.title}"?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </DashboardLayout>
  );
};
