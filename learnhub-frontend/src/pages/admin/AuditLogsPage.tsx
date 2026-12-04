import React, { useCallback, useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { AuditLogItem } from "../../types";

export const AuditLogsPage: React.FC = () => {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get<AuditLogItem[]>("/superadmin/audit-logs", {
        params: {
          actor_role: roleFilter || undefined,
          action: actionFilter.trim() || undefined,
        },
      });
      setLogs(res.data);
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to load audit logs"), "error");
    } finally {
      setLoading(false);
    }
  }, [roleFilter, actionFilter, showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <DashboardLayout title="Security Audit Logs">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 mb-6 flex flex-wrap gap-3">
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Roles</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          <option value="ADMIN">ADMIN</option>
          <option value="STUDENT">STUDENT</option>
        </select>
        <input
          type="text"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          placeholder="Filter by action (e.g. auth.login)..."
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm flex-1 min-w-[200px] max-w-sm"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading audit logs..." />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No Audit Events"
          description="Security events, logins, and administrative actions will appear here."
        />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Resource</th>
                  <th className="px-4 py-3">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-500">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {log.actor_email || "System"}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700">
                        {log.actor_role || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-800">{log.action}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {log.resource_type} {log.resource_id ? `#${log.resource_id}` : ""}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-400">{log.ip_address || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
