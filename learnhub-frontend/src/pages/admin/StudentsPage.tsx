import React, { useEffect, useMemo, useState } from "react";
import { Edit2, Eye, Plus, Power, Search, Trash2, UserPlus, X } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { CollegeWithStats, User } from "../../types";

export const StudentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [students, setStudents] = useState<User[]>([]);
  const [colleges, setColleges] = useState<CollegeWithStats[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [collegeFilter, setCollegeFilter] = useState<string>("");
  const [modalCollegeSearch, setModalCollegeSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [viewStudent, setViewStudent] = useState<User | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{ student: User; hard: boolean } | null>(null);

  const [collegeId, setCollegeId] = useState<string>("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [rollId, setRollId] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("");
  const [phone, setPhone] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (collegeFilter) params.set("college_id", collegeFilter);
      if (search.trim()) params.set("search", search.trim());
      const [sRes, cRes] = await Promise.all([
        api.get<User[]>(`/admin/students?${params.toString()}`),
        api.get<CollegeWithStats[]>("/admin/colleges"),
      ]);
      setStudents(sRes.data);
      setColleges(cRes.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [collegeFilter]);

  const filterDropdownColleges = useMemo(() => {
    const withStudents = colleges.filter((c) => c.student_count > 0 || String(c.id) === collegeFilter);
    return withStudents.length > 0 ? withStudents : colleges.slice(0, 50);
  }, [colleges, collegeFilter]);

  const modalFilteredColleges = useMemo(() => {
    const q = modalCollegeSearch.trim().toLowerCase();
    const list = q
      ? colleges.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q))
      : colleges;
    const sliced = list.slice(0, 80);
    if (collegeId && !sliced.some((c) => String(c.id) === collegeId)) {
      const current = colleges.find((c) => String(c.id) === collegeId);
      if (current) return [current, ...sliced];
    }
    return sliced;
  }, [colleges, modalCollegeSearch, collegeId]);

  const openCreate = () => {
    setEditing(null);
    setModalCollegeSearch("");
    setCollegeId(colleges[0]?.id ? String(colleges[0].id) : "");
    setFullName("");
    setEmail("");
    setRollId("");
    setPassword("");
    setDepartment("");
    setYearOfStudy("");
    setPhone("");
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (st: User) => {
    setEditing(st);
    setCollegeId(st.college_id ? String(st.college_id) : "");
    setFullName(st.full_name);
    setEmail(st.email);
    setRollId(st.college_roll_id || "");
    setPassword("");
    setDepartment(st.department || "");
    setYearOfStudy(st.year_of_study || "");
    setPhone(st.phone || "");
    setIsActive(st.is_active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      if (editing) {
        const body: Record<string, unknown> = {
          college_id: Number(collegeId),
          full_name: fullName,
          email,
          college_roll_id: rollId,
          department: department || null,
          year_of_study: yearOfStudy || null,
          phone: phone || null,
          is_active: isActive,
        };
        if (password.trim()) body.password = password;
        await api.put(`/admin/students/${editing.id}`, body);
        showToast("Student updated", "success");
      } else {
        await api.post("/admin/students", {
          college_id: Number(collegeId),
          full_name: fullName,
          email,
          college_roll_id: rollId,
          password,
          department: department || null,
          year_of_study: yearOfStudy || null,
          phone: phone || null,
          is_active: isActive,
        });
        showToast("Student registered", "success");
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmTarget) return;
    try {
      await api.delete(
        `/admin/students/${confirmTarget.student.id}?hard_delete=${confirmTarget.hard}`
      );
      showToast(confirmTarget.hard ? "Student deleted" : "Student deactivated", "success");
      setConfirmTarget(null);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <DashboardLayout title="Student Management">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadData()}
              placeholder="Search name, email, roll ID..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm"
            />
          </div>
          <select
            value={collegeFilter}
            onChange={(e) => setCollegeFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            <option value="">All Colleges</option>
            {filterDropdownColleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
          <button
            onClick={loadData}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Search
          </button>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-navy-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 transition"
        >
          <Plus className="h-4 w-4" />
          <span>Add Student</span>
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading students..." />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">College</th>
                  <th className="px-5 py-3">Roll ID</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      No students matched your filters.
                    </td>
                  </tr>
                ) : (
                  students.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{st.full_name}</div>
                        <div className="text-xs text-slate-500">{st.email}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                          {st.college_code}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{st.college_roll_id}</td>
                      <td className="px-5 py-3.5 text-slate-600">
                        <div>{st.department || "—"}</div>
                        <div className="text-xs text-slate-400">{st.year_of_study}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            st.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {st.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setViewStudent(st)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                            title="View profile"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEdit(st)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                            title="Edit"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          {st.is_active && (
                            <button
                              onClick={() => setConfirmTarget({ student: st, hard: false })}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                              title="Deactivate"
                            >
                              <Power className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => setConfirmTarget({ student: st, hard: true })}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  {editing ? "Edit Student" : "Register New Student"}
                </h2>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">College *</label>
                <input
                  type="text"
                  value={modalCollegeSearch}
                  onChange={(e) => setModalCollegeSearch(e.target.value)}
                  placeholder="Filter college by name or code..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs mb-1.5 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                <select
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                >
                  {modalFilteredColleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">College Roll ID *</label>
                  <input
                    type="text"
                    value={rollId}
                    onChange={(e) => setRollId(e.target.value.toUpperCase())}
                    required
                    placeholder="KSR2026002"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {editing ? "New Password (optional)" : "Password *"}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required={!editing}
                    minLength={6}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Department</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Computer Science"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Year</label>
                  <input
                    type="text"
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(e.target.value)}
                    placeholder="Final Year"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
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
                <span>Account Active</span>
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
                  {saving ? "Saving..." : editing ? "Save Changes" : "Register Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Profile View Modal */}
      {viewStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">{viewStudent.full_name}</h3>
              <button onClick={() => setViewStudent(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm text-slate-600">
              <p><strong>College:</strong> {viewStudent.college_name} ({viewStudent.college_code})</p>
              <p><strong>College Roll ID:</strong> {viewStudent.college_roll_id}</p>
              <p><strong>Email:</strong> {viewStudent.email}</p>
              <p><strong>Department:</strong> {viewStudent.department || "—"}</p>
              <p><strong>Year of Study:</strong> {viewStudent.year_of_study || "—"}</p>
              <p><strong>Phone:</strong> {viewStudent.phone || "—"}</p>
              <p><strong>Status:</strong> {viewStudent.is_active ? "Active" : "Inactive"}</p>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title={confirmTarget?.hard ? "Delete Student Account" : "Deactivate Student Account"}
        message={
          confirmTarget?.hard
            ? `Permanently delete ${confirmTarget.student.full_name} and all their enrollments, resumes, and test attempts?`
            : `Deactivate ${confirmTarget?.student.full_name}? They will no longer be able to log in.`
        }
        confirmLabel={confirmTarget?.hard ? "Delete" : "Deactivate"}
        onConfirm={handleDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </DashboardLayout>
  );
};
