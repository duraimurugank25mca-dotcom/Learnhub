import React, { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { CollegeWithStats, TestResultSummary } from "../../types";

export const AdminTestResultsPage: React.FC = () => {
  const { showToast } = useToast();
  const [results, setResults] = useState<TestResultSummary[]>([]);
  const [colleges, setColleges] = useState<CollegeWithStats[]>([]);
  const [collegeId, setCollegeId] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (collegeId) params.set("college_id", collegeId);
      if (category) params.set("category", category);
      const [rRes, cRes] = await Promise.all([
        api.get<TestResultSummary[]>(`/admin/test-results?${params.toString()}`),
        api.get<CollegeWithStats[]>("/admin/colleges"),
      ]);
      setResults(rRes.data);
      setColleges(cRes.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [collegeId, category]);

  const filterDropdownColleges = useMemo(() => {
    const active = colleges.filter(
      (c) => c.student_count > 0 || c.test_attempt_count > 0 || String(c.id) === collegeId
    );
    return active.length > 0 ? active : colleges.slice(0, 50);
  }, [colleges, collegeId]);

  return (
    <DashboardLayout title="Student Test Results">
      <div className="flex flex-wrap gap-3 mb-6">
        <select
          value={collegeId}
          onChange={(e) => setCollegeId(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Colleges</option>
          {filterDropdownColleges.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Categories</option>
          <option value="APTITUDE">APTITUDE</option>
          <option value="LOGICAL REASONING">LOGICAL REASONING</option>
          <option value="VERBAL ABILITY">VERBAL ABILITY</option>
          <option value="TECHNICAL">TECHNICAL</option>
          <option value="PROGRAMMING">PROGRAMMING</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading results..." />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">College</th>
                  <th className="px-5 py-3">Test</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Score</th>
                  <th className="px-5 py-3">Result</th>
                  <th className="px-5 py-3">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                      No test submissions found yet.
                    </td>
                  </tr>
                ) : (
                  results.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">{r.student_name}</td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                          {r.college_code}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-800">{r.test_title}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">{r.category}</td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {r.score}/{r.total_marks} ({r.percentage}%)
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            r.passed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {r.passed ? "Passed" : "Failed"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {r.submitted_at ? new Date(r.submitted_at).toLocaleString() : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

interface ReportData {
  category_performance: {
    category: string;
    attempts: number;
    passed: number;
    pass_rate: number;
    average_percentage: number;
  }[];
  course_engagement: {
    course_id: number;
    title: string;
    is_published: boolean;
    enrollments: number;
    completions: number;
    completion_rate: number;
  }[];
}

export const AdminReportsPage: React.FC = () => {
  const { showToast } = useToast();
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<ReportData>("/admin/reports");
        setData(res.data);
      } catch (err) {
        showToast(getErrorMessage(err), "error");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <DashboardLayout title="Platform Reports & Analytics">
      {loading || !data ? (
        <LoadingSpinner label="Generating reports..." />
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">Assessment Category Performance</h2>
            <div className="space-y-4">
              {data.category_performance.map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-slate-800">{cat.category}</span>
                    <span className="text-slate-600">
                      {cat.attempts} attempts • Pass Rate: <strong>{cat.pass_rate}%</strong> • Avg:{" "}
                      <strong>{cat.average_percentage}%</strong>
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${Math.min(100, cat.average_percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Course Engagement & Completion</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Course</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Enrollments</th>
                    <th className="px-6 py-3">Completions</th>
                    <th className="px-6 py-3">Completion Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.course_engagement.map((c) => (
                    <tr key={c.course_id}>
                      <td className="px-6 py-3.5 font-semibold text-slate-900">{c.title}</td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            c.is_published ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {c.is_published ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">{c.enrollments}</td>
                      <td className="px-6 py-3.5">{c.completions}</td>
                      <td className="px-6 py-3.5 font-semibold text-blue-700">{c.completion_rate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
