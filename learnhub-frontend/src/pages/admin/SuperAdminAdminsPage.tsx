import React, { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Check,
  Copy,
  Edit2,
  KeyRound,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  X,
} from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { AdminAccount, College, PermissionItem } from "../../types";

export const SuperAdminAdminsPage: React.FC = () => {
  const { showToast } = useToast();
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [collegeFilter, setCollegeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "inactive">("");

  // Create / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminAccount | null>(null);
  const [modalCollegeSearch, setModalCollegeSearch] = useState("");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    is_active: true,
    college_ids: [] as number[],
    permission_codes: [
      "dashboard.view",
      "students.view",
      "students.create",
      "students.update",
      "courses.create",
      "courses.update",
      "lessons.create",
      "tests.create",
      "reports.view",
    ] as string[],
  });
  const [saving, setSaving] = useState(false);

  // Assign Colleges modal
  const [collegeModalAdmin, setCollegeModalAdmin] = useState<AdminAccount | null>(null);
  const [selectedCollegeIds, setSelectedCollegeIds] = useState<number[]>([]);

  // Assign Permissions modal
  const [permModalAdmin, setPermModalAdmin] = useState<AdminAccount | null>(null);
  const [selectedPermCodes, setSelectedPermCodes] = useState<string[]>([]);

  // Temp password modal
  const [tempCreds, setTempCreds] = useState<{ title: string; email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [aRes, cRes, pRes] = await Promise.all([
        api.get<AdminAccount[]>("/superadmin/admins", {
          params: {
            search: search.trim() || undefined,
            college_id: collegeFilter || undefined,
            is_active:
              statusFilter === "active" ? true : statusFilter === "inactive" ? false : undefined,
          },
        }),
        api.get<College[]>("/colleges"),
        api.get<PermissionItem[]>("/superadmin/permissions"),
      ]);
      setAdmins(aRes.data);
      setColleges(cRes.data);
      setPermissions(pRes.data);
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to load Admin accounts"), "error");
    } finally {
      setLoading(false);
    }
  }, [search, collegeFilter, statusFilter, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setModalCollegeSearch("");
    setForm({
      full_name: "",
      email: "",
      phone: "",
      password: "",
      is_active: true,
      college_ids: colleges[0]?.id ? [colleges[0].id] : [],
      permission_codes: [
        "dashboard.view",
        "students.view",
        "students.create",
        "students.update",
        "courses.create",
        "courses.update",
        "lessons.create",
        "tests.create",
        "reports.view",
      ],
    });
    setModalOpen(true);
  };

  const openEdit = (a: AdminAccount) => {
    setEditing(a);
    setForm({
      full_name: a.full_name,
      email: a.email,
      phone: a.phone || "",
      password: "",
      is_active: a.is_active,
      college_ids: a.assigned_colleges.map((c) => c.id),
      permission_codes: a.permissions,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing && form.college_ids.length === 0) {
      showToast("Please select at least one college for this Admin", "error");
      return;
    }
    try {
      setSaving(true);
      if (editing) {
        await api.put(`/superadmin/admins/${editing.id}`, {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          is_active: form.is_active,
        });
        showToast("Admin updated", "success");
      } else {
        const res = await api.post<AdminAccount>("/superadmin/admins", {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          password: form.password.trim() || undefined,
          college_ids: form.college_ids,
          permission_codes: form.permission_codes,
          is_active: form.is_active,
        });
        showToast("Admin account created", "success");
        if (res.data.temporary_password) {
          setTempCreds({
            title: `Credentials for ${res.data.full_name}`,
            email: res.data.email,
            password: res.data.temporary_password,
          });
        }
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (a: AdminAccount) => {
    try {
      await api.put(`/superadmin/admins/${a.id}`, { is_active: !a.is_active });
      showToast(`${a.full_name} ${a.is_active ? "deactivated" : "activated"}`, "success");
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleResetPassword = async (a: AdminAccount) => {
    try {
      const res = await api.post<{ admin_id: number; temporary_password: string }>(
        `/superadmin/admins/${a.id}/reset-password`
      );
      setTempCreds({
        title: `Password Reset for ${a.full_name}`,
        email: a.email,
        password: res.data.temporary_password,
      });
      showToast("Temporary password generated", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const saveColleges = async () => {
    if (!collegeModalAdmin) return;
    try {
      setSaving(true);
      await api.put(`/superadmin/admins/${collegeModalAdmin.id}/colleges`, {
        college_ids: selectedCollegeIds,
      });
      showToast("Assigned colleges updated", "success");
      setCollegeModalAdmin(null);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const savePermissions = async () => {
    if (!permModalAdmin) return;
    try {
      setSaving(true);
      await api.put(`/superadmin/admins/${permModalAdmin.id}/permissions`, {
        permission_codes: selectedPermCodes,
      });
      showToast("Permissions updated", "success");
      setPermModalAdmin(null);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const activeCount = admins.filter((a) => a.is_active).length;

  return (
    <DashboardLayout title="Admin Management">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500 uppercase">Total Admins</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{admins.length}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500 uppercase">Active Admins</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">{activeCount}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500 uppercase">Inactive Admins</div>
          <div className="text-2xl font-extrabold text-rose-600 mt-1">{admins.length - activeCount}</div>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search admin name or email..."
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={collegeFilter}
            onChange={(e) => setCollegeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Colleges</option>
            {colleges.slice(0, 100).map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "" | "active" | "inactive")}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl brand-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Create Admin
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading Admin accounts..." />
      ) : admins.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No Admin Accounts Found"
          description="Create an Admin account, assign colleges, and grant granular permissions."
        />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Assigned Colleges</th>
                  <th className="px-4 py-3">Permissions</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admins.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{a.full_name}</div>
                      <div className="text-xs text-slate-500">{a.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {a.assigned_colleges.length === 0 ? (
                          <span className="text-xs text-slate-400">None</span>
                        ) : (
                          a.assigned_colleges.map((c) => (
                            <span
                              key={c.id}
                              className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700"
                            >
                              {c.code}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {a.permissions.length} permission(s)
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          a.is_active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {a.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {a.last_login_at ? new Date(a.last_login_at).toLocaleString() : "Never"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => {
                            setCollegeModalAdmin(a);
                            setSelectedCollegeIds(a.assigned_colleges.map((c) => c.id));
                          }}
                          title="Assign Colleges"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Building2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setPermModalAdmin(a);
                            setSelectedPermCodes(a.permissions);
                          }}
                          title="Assign Permissions"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-purple-50 hover:text-purple-600"
                        >
                          <Shield className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEdit(a)}
                          title="Edit"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleResetPassword(a)}
                          title="Reset Password"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-600"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleToggleActive(a)}
                          className={`rounded-lg px-2 py-1 text-xs font-semibold ${
                            a.is_active ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {a.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editing ? "Edit Admin Account" : "Create Admin Account"}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              {!editing && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select College(s) *
                  </label>
                  <input
                    type="text"
                    value={modalCollegeSearch}
                    onChange={(e) => setModalCollegeSearch(e.target.value)}
                    placeholder="Search college by name or code (e.g. KSR, JKKM)..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm mb-2"
                  />
                  {form.college_ids.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {form.college_ids.map((cid) => {
                        const col = colleges.find((c) => c.id === cid);
                        if (!col) return null;
                        return (
                          <span
                            key={cid}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700"
                          >
                            {col.code} — {col.name}
                            <button
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  college_ids: form.college_ids.filter((id) => id !== cid),
                                })
                              }
                              className="hover:text-indigo-900"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                  <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                    {colleges
                      .filter((c) => {
                        const q = modalCollegeSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          c.name.toLowerCase().includes(q) ||
                          c.code.toLowerCase().includes(q)
                        );
                      })
                      .slice(0, 60)
                      .map((c) => {
                        const checked = form.college_ids.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            className="flex items-center gap-2.5 px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  college_ids: e.target.checked
                                    ? [...form.college_ids, c.id]
                                    : form.college_ids.filter((id) => id !== c.id),
                                })
                              }
                            />
                            <span className="font-bold text-indigo-700 shrink-0">{c.code}</span>
                            <span className="text-slate-700 truncate">{c.name}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              {!editing && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password (leave blank to auto-generate)
                  </label>
                  <input
                    type="text"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Enter password for this college admin..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              )}
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                Account Active
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl brand-gradient px-4 py-2 text-sm font-semibold text-white"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Colleges Modal */}
      {collegeModalAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900">
                Assign Colleges — {collegeModalAdmin.full_name}
              </h3>
              <button onClick={() => setCollegeModalAdmin(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 mb-4">
              {colleges.slice(0, 100).map((c) => (
                <label key={c.id} className="flex items-center gap-2.5 px-3 py-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedCollegeIds.includes(c.id)}
                    onChange={() =>
                      setSelectedCollegeIds((prev) =>
                        prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                      )
                    }
                  />
                  <span className="font-bold text-indigo-700">{c.code}</span>
                  <span className="text-slate-700 truncate">{c.name}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setCollegeModalAdmin(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={saveColleges}
                disabled={saving}
                className="rounded-xl brand-gradient px-4 py-2 text-sm font-semibold text-white"
              >
                Save Colleges
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Permissions Modal */}
      {permModalAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900">
                Assign Permissions — {permModalAdmin.full_name}
              </h3>
              <button onClick={() => setPermModalAdmin(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 mb-4">
              {permissions.map((p) => (
                <label key={p.id} className="flex items-start gap-2.5 px-3 py-2.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPermCodes.includes(p.code)}
                    onChange={() =>
                      setSelectedPermCodes((prev) =>
                        prev.includes(p.code) ? prev.filter((x) => x !== p.code) : [...prev, p.code]
                      )
                    }
                    className="mt-0.5"
                  />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {p.name} <code className="text-[10px] text-indigo-600 ml-1">{p.code}</code>
                    </div>
                    {p.description && <div className="text-slate-500">{p.description}</div>}
                  </div>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setPermModalAdmin(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={savePermissions}
                disabled={saving}
                className="rounded-xl brand-gradient px-4 py-2 text-sm font-semibold text-white"
              >
                Save Permissions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Temp Credentials Modal */}
      {tempCreds && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900 mb-2">{tempCreds.title}</h3>
            <p className="text-xs text-slate-500 mb-4">
              Share these credentials securely. Password change is required on first login.
            </p>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
              <div>
                Email: <strong>{tempCreds.email}</strong>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  Password:{" "}
                  <code className="rounded bg-amber-100 px-2 py-0.5 font-mono font-bold text-amber-900">
                    {tempCreds.password}
                  </code>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(tempCreds.password);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setTempCreds(null)}
                className="rounded-xl brand-gradient px-4 py-2 text-sm font-semibold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
