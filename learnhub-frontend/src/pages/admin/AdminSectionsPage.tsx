import React, { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Edit2, Layers, Plus, Trash2, X } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { Course, CourseDetail, Section } from "../../types";

export const AdminSectionsPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    searchParams.get("courseId") || ""
  );
  const [courseDetail, setCourseDetail] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Section | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Section | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const loadCourses = async () => {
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

  const loadDetail = async (cid: string) => {
    if (!cid) return;
    try {
      const res = await api.get<CourseDetail>(`/courses/${cid}`);
      setCourseDetail(res.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      setSearchParams({ courseId: selectedCourseId });
      loadDetail(selectedCourseId);
    }
  }, [selectedCourseId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editing) {
        await api.put(`/admin/sections/${editing.id}`, { title, description });
        showToast("Section updated", "success");
      } else {
        await api.post("/admin/sections", {
          course_id: Number(selectedCourseId),
          title,
          description,
        });
        showToast("Section added", "success");
      }
      setModalOpen(false);
      await loadDetail(selectedCourseId);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const moveSection = async (index: number, dir: -1 | 1) => {
    if (!courseDetail) return;
    const list = [...courseDetail.sections];
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(targetIdx, 0, moved);
    try {
      await api.put(`/admin/courses/${courseDetail.id}/sections/reorder`, {
        ordered_ids: list.map((s) => s.id),
      });
      await loadDetail(selectedCourseId);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/admin/sections/${confirmDelete.id}`);
      showToast("Section deleted", "success");
      setConfirmDelete(null);
      await loadDetail(selectedCourseId);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <DashboardLayout title="Section Management">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 flex-1">
          <label className="text-sm font-semibold text-slate-700 shrink-0">Course:</label>
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm max-w-md w-full"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => {
            setEditing(null);
            setTitle("");
            setDescription("");
            setModalOpen(true);
          }}
          disabled={!selectedCourseId}
          className="inline-flex items-center gap-2 rounded-xl bg-navy-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Add Section</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading sections..." />
      ) : !courseDetail || courseDetail.sections.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-slate-500">
          <Layers className="h-10 w-10 mx-auto mb-2 text-slate-400" />
          <p className="text-sm">No sections yet for this course. Click "Add Section" to build curriculum.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {courseDetail.sections.map((sec, idx) => (
            <div
              key={sec.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex items-center justify-between gap-4"
            >
              <div>
                <div className="text-xs font-bold text-blue-600">Section {idx + 1}</div>
                <h3 className="text-base font-bold text-slate-900">{sec.title}</h3>
                {sec.description && <p className="text-sm text-slate-500 mt-0.5">{sec.description}</p>}
                <Link
                  to={`/admin/lessons?courseId=${courseDetail.id}&sectionId=${sec.id}`}
                  className="inline-block mt-2 text-xs font-semibold text-blue-600 hover:underline"
                >
                  {sec.lessons.length} lessons • Manage Lessons →
                </Link>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === courseDetail.sections.length - 1}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setEditing(sec);
                    setTitle(sec.title);
                    setDescription(sec.description || "");
                    setModalOpen(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setConfirmDelete(sec)}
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
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editing ? "Edit Section" : "Add Section"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Section Title *</label>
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
              <div className="flex justify-end gap-3">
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
                  {saving ? "Saving..." : "Save Section"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete Section"
        message={`Delete section "${confirmDelete?.title}" and all lessons inside it?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </DashboardLayout>
  );
};
