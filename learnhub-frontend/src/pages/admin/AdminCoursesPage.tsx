import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Edit2, Eye, EyeOff, Layers, Plus, Trash2, Upload, X } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { Category, Course } from "../../types";

export const AdminCoursesPage: React.FC = () => {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Course | null>(null);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructorName, setInstructorName] = useState("");
  const [instructorBio, setInstructorBio] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [level, setLevel] = useState("Beginner");
  const [objectivesText, setObjectivesText] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [cRes, catRes] = await Promise.all([
        api.get<Course[]>("/admin/courses"),
        api.get<Category[]>("/categories"),
      ]);
      setCourses(cRes.data);
      setCategories(catRes.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setSubtitle("");
    setDescription("");
    setInstructorName("");
    setInstructorBio("");
    setCategoryId(categories[0]?.id ? String(categories[0].id) : "");
    setLevel("Beginner");
    setObjectivesText("");
    setIsPublished(true);
    setModalOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setTitle(course.title);
    setSubtitle(course.subtitle || "");
    setDescription(course.description || "");
    setInstructorName(course.instructor_name);
    setInstructorBio(course.instructor_bio || "");
    setCategoryId(course.category_id ? String(course.category_id) : "");
    setLevel(course.level);
    setObjectivesText((course.learning_objectives || []).join("\n"));
    setIsPublished(course.is_published);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const learning_objectives = objectivesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const body = {
      title,
      subtitle: subtitle || null,
      description: description || null,
      instructor_name: instructorName,
      instructor_bio: instructorBio || null,
      category_id: categoryId ? Number(categoryId) : null,
      level,
      learning_objectives,
      is_published: isPublished,
    };

    try {
      setSaving(true);
      if (editing) {
        await api.put(`/admin/courses/${editing.id}`, body);
        showToast("Course updated", "success");
      } else {
        await api.post("/admin/courses", body);
        showToast("Course created", "success");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (course: Course) => {
    try {
      await api.put(`/admin/courses/${course.id}`, { is_published: !course.is_published });
      showToast(course.is_published ? "Course unpublished" : "Course published", "success");
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleThumbnailUpload = async (courseId: number, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    try {
      await api.post(`/admin/courses/${courseId}/thumbnail`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      showToast("Thumbnail updated", "success");
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/admin/courses/${confirmDelete.id}`);
      showToast("Course deleted", "success");
      setConfirmDelete(null);
      await load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <DashboardLayout title="Course Management">
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-slate-600">Create courses, upload thumbnails, and manage curriculum publishing.</p>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-navy-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
        >
          <Plus className="h-4 w-4" />
          <span>Create Course</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading courses..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => (
            <div
              key={course.id}
              className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="relative h-40 bg-gradient-to-br from-navy-800 to-blue-700 flex items-center justify-center">
                  {course.thumbnail_url ? (
                    <img
                      src={course.thumbnail_url}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <BookOpen className="h-12 w-12 text-white/70" />
                  )}
                  <span
                    className={`absolute top-3 right-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      course.is_published
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-800/80 text-slate-100"
                    }`}
                  >
                    {course.is_published ? "Published" : "Draft"}
                  </span>
                </div>

                <div className="p-5">
                  <div className="text-xs font-semibold text-blue-600">
                    {course.category_name || "Uncategorized"} • {course.level}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900 line-clamp-2">{course.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">By {course.instructor_name}</p>
                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                    <span>{course.section_count} sections</span>
                    <span>•</span>
                    <span>{course.lesson_count} lessons</span>
                    <span>•</span>
                    <span>{course.enrollment_count} enrolled</span>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Thumb</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleThumbnailUpload(course.id, f);
                      }}
                    />
                  </label>
                  <Link
                    to={`/admin/sections?courseId=${course.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-navy-700"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Curriculum</span>
                  </Link>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => togglePublish(course)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    title={course.is_published ? "Unpublish" : "Publish"}
                  >
                    {course.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => openEdit(course)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setConfirmDelete(course)}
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
                {editing ? "Edit Course" : "Create Course"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Course Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Level</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Instructor Name *</label>
                  <input
                    type="text"
                    value={instructorName}
                    onChange={(e) => setInstructorName(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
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
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Learning Objectives (one per line)
                </label>
                <textarea
                  rows={3}
                  value={objectivesText}
                  onChange={(e) => setObjectivesText(e.target.value)}
                  placeholder="Build REST APIs&#10;Deploy PostgreSQL databases"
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
                <span>Publish Course Immediately</span>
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
                  {saving ? "Saving..." : "Save Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete Course"
        message={`Delete "${confirmDelete?.title}" and all its sections and lessons?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </DashboardLayout>
  );
};
