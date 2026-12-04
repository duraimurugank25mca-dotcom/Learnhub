import React, { useEffect, useMemo, useState } from "react";
import { Building2, Edit2, Eye, Plus, Power, Search, Trash2, Upload, X } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { CollegeWithStats } from "../../types";

export const CollegesPage: React.FC = () => {
  const { showToast } = useToast();
  const [colleges, setColleges] = useState<CollegeWithStats[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(30);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CollegeWithStats | null>(null);
  const [detailCollege, setDetailCollege] = useState<CollegeWithStats | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{ college: CollegeWithStats; hard: boolean } | null>(null);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadColleges = async () => {
    try {
      setLoading(true);
      const res = await api.get<CollegeWithStats[]>("/admin/colleges");
      setColleges(res.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadColleges();
  }, []);

  const filteredColleges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return colleges;
    return colleges.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.address ?? "").toLowerCase().includes(q)
    );
  }, [colleges, searchQuery]);

  const visibleColleges = useMemo(
    () => filteredColleges.slice(0, visibleLimit),
    [filteredColleges, visibleLimit]
  );

  const openCreate = () => {
    setEditing(null);
    setName("");
    setCode("");
    setAddress("");
    setDescription("");
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (col: CollegeWithStats) => {
    setEditing(col);
    setName(col.name);
    setCode(col.code);
    setAddress(col.address || "");
    setDescription(col.description || "");
    setIsActive(col.is_active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editing) {
        await api.put(`/admin/colleges/${editing.id}`, {
          name,
          code,
          address: address || null,
          description: description || null,
          is_active: isActive,
        });
        showToast("College updated successfully", "success");
      } else {
        await api.post("/admin/colleges", {
          name,
          code,
          address: address || null,
          description: description || null,
          is_active: isActive,
        });
        showToast("College added successfully", "success");
      }
      setModalOpen(false);
      await loadColleges();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadLogo = async (collegeId: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    try {
      await api.post(`/admin/colleges/${collegeId}/logo`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      showToast("College logo uploaded", "success");
      await loadColleges();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDeleteOrDeactivate = async () => {
    if (!confirmTarget) return;
    try {
      await api.delete(
        `/admin/colleges/${confirmTarget.college.id}?hard_delete=${confirmTarget.hard}`
      );
      showToast(
        confirmTarget.hard ? "College deleted" : "College deactivated",
        "success"
      );
      setConfirmTarget(null);
      await loadColleges();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <DashboardLayout title="College Management">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-sm text-slate-600">
            Manage partner institutions, upload logos, and monitor college-wise student enrollment.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-navy-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 transition shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Add College</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading colleges..." />
      ) : (
        <div>
          <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative max-w-md w-full">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleLimit(30);
                }}
                placeholder="Search colleges by name, code, or district..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="text-xs font-medium text-slate-500">
              Showing {visibleColleges.length} of {filteredColleges.length} institutions
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleColleges.map((col) => (
              <div
                key={col.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {col.logo_url ? (
                        <img
                          src={col.logo_url}
                          alt={col.name}
                          className="h-12 w-12 rounded-xl object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-xl bg-navy-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {col.code.slice(0, 4)}
                        </div>
                      )}
                    <div>
                      <span className="text-xs font-bold text-blue-600">{col.code}</span>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">{col.name}</h3>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      col.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {col.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <p className="mt-3 text-xs text-slate-500 line-clamp-2">
                  {col.description || "No description added."}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div>
                    <div className="text-lg font-bold text-slate-900">{col.student_count}</div>
                    <div className="text-[11px] text-slate-500">Students</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900">{col.enrollment_count}</div>
                    <div className="text-[11px] text-slate-500">Enrollments</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900">{col.test_attempt_count}</div>
                    <div className="text-[11px] text-slate-500">Tests</div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadLogo(col.id, f);
                    }}
                  />
                </label>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setDetailCollege(col)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    title="View details"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => openEdit(col)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                    title="Edit"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  {col.is_active && (
                    <button
                      onClick={() => setConfirmTarget({ college: col, hard: false })}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                      title="Deactivate"
                    >
                      <Power className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => setConfirmTarget({ college: col, hard: true })}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                    title="Delete permanently"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          </div>
          {filteredColleges.length > visibleLimit && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 30)}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
              >
                Load More ({filteredColleges.length - visibleLimit} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  {editing ? "Edit College" : "Add New College"}
                </h2>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">College Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Code *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    required
                    placeholder="KSR"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm uppercase"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Address / Location</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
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
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Active Institution</span>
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
                  className="rounded-xl bg-navy-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create College"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {detailCollege && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">{detailCollege.name}</h3>
              <button onClick={() => setDetailCollege(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm text-slate-600">
              <p><strong>Code:</strong> {detailCollege.code}</p>
              <p><strong>Address:</strong> {detailCollege.address || "N/A"}</p>
              <p><strong>Status:</strong> {detailCollege.is_active ? "Active" : "Inactive"}</p>
              <p><strong>Registered Students:</strong> {detailCollege.student_count} ({detailCollege.active_student_count} active)</p>
              <p><strong>Course Enrollments:</strong> {detailCollege.enrollment_count}</p>
              <p><strong>Test Attempts:</strong> {detailCollege.test_attempt_count}</p>
              <p className="pt-2">{detailCollege.description}</p>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title={confirmTarget?.hard ? "Delete College Permanently" : "Deactivate College"}
        message={
          confirmTarget?.hard
            ? `Permanently delete ${confirmTarget.college.name}? This only succeeds if no students are registered under it.`
            : `Deactivate ${confirmTarget?.college.name}? Students from this college will not be able to log in while inactive.`
        }
        confirmLabel={confirmTarget?.hard ? "Delete" : "Deactivate"}
        onConfirm={handleDeleteOrDeactivate}
        onCancel={() => setConfirmTarget(null)}
      />
    </DashboardLayout>
  );
};
