import React, { useEffect, useMemo, useState } from "react";
import { BarChart3, Eye, FileText, Layers, Plus, Trash2, X } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { ResumeLivePreview } from "../../components/resume/ResumeLivePreview";
import { useToast } from "../../context/ToastContext";
import { RESUME_TEMPLATE_STYLES } from "../../data/resumeTemplates";
import { api, getErrorMessage } from "../../services/api";
import { ResumeTemplateItem, ResumeTemplateName } from "../../types";

function buildDefaultTemplatePayload(
  templateName: ResumeTemplateName,
  roleLabel: string,
  badge: string,
  title: string
) {
  if (templateName === "executive") {
    return {
      role_label: roleLabel.trim(),
      badge: badge.trim() || "Navy Banner & Sidebar",
      target_audience: "both" as const,
      title: title.trim() || "Marketing Manager",
      template_name: "executive" as const,
      sample_full_name: "Richard Sanchez",
      sample_email: "hello@reallygreatsite.com",
      sample_phone: "+123-456-7890",
      address: "123 Anywhere St., Any City",
      linkedin_url: "",
      github_url: "",
      portfolio_url: "www.reallygreatsite.com",
      career_objective:
        "Strategic and results-oriented professional with experience leading cross-functional teams, managing end-to-end initiatives, and delivering measurable growth.",
      education: [
        {
          institution_name: "Wardiere University",
          degree: "Master of Business Management",
          department: "School of Business",
          year_of_passing: "2029 - 2031",
          score: "3.8 / 4.0",
          order_index: 1,
        },
      ],
      skills: [
        { category: "other", skill_name: "Project Management", proficiency: "Advanced", order_index: 1 },
        { category: "other", skill_name: "Public Relations", proficiency: "Advanced", order_index: 2 },
        { category: "other", skill_name: "Teamwork", proficiency: "Advanced", order_index: 3 },
        { category: "other", skill_name: "Leadership", proficiency: "Advanced", order_index: 4 },
      ],
      internships: [
        {
          company_name: "Borcelle Studio",
          role: "Marketing Manager & Specialist",
          duration: "2030 - PRESENT",
          description:
            "Develop and execute comprehensive marketing strategies.\nLead and mentor a high-performing team to drive brand growth.",
          order_index: 1,
        },
      ],
      projects: [],
      certifications: [],
      achievements: [],
      languages: [
        { language: "English", proficiency: "Fluent" },
        { language: "Tamil", proficiency: "Native" },
      ],
      reference_info: {
        name: "Estelle Darcy",
        role: "Wardiere Inc. / CTO",
        phone: "123-456-7890",
        email: "hello@reallygreatsite.com",
      },
      is_active: true,
    };
  }

  return {
    role_label: roleLabel.trim(),
    badge: badge.trim() || "Single Column Minimalist",
    target_audience: "both" as const,
    title: title.trim() || "Professional Accountant",
    template_name: "classic" as const,
    sample_full_name: "Sebastian Bennett",
    sample_email: "hello@reallygreatsite.com",
    sample_phone: "+123-456-7890",
    address: "123 Anywhere St., Any City",
    linkedin_url: "",
    github_url: "",
    portfolio_url: "",
    career_objective:
      "Motivated and results-driven professional with a strong foundation in financial analysis, reporting, and cross-functional collaboration.",
    education: [
      {
        institution_name: "Borcelle University",
        degree: "B.Com Accounting & Finance",
        department: "Honors specialization in corporate accounting and financial modeling.",
        year_of_passing: "2026 - 2030",
        score: "3.8 GPA",
        order_index: 1,
      },
    ],
    skills: [
      { category: "other", skill_name: "Financial Analysis", proficiency: "Advanced", order_index: 1 },
      { category: "other", skill_name: "Public Speaking", proficiency: "Advanced", order_index: 2 },
      { category: "other", skill_name: "Budget Planning", proficiency: "Advanced", order_index: 3 },
      { category: "other", skill_name: "Project Management", proficiency: "Advanced", order_index: 4 },
      { category: "other", skill_name: "Problem Solving", proficiency: "Advanced", order_index: 5 },
      { category: "other", skill_name: "Team Leadership", proficiency: "Advanced", order_index: 6 },
    ],
    internships: [
      {
        company_name: "Rimberio Co.",
        role: "Senior Accountant",
        duration: "2033 - 2035",
        description:
          "Led monthly financial close processes, reconciled budgets, and improved audit readiness.",
        order_index: 1,
      },
    ],
    projects: [],
    certifications: [],
    achievements: [],
    languages: [],
    reference_info: null,
    is_active: true,
  };
}

export const AdminResumeTemplatesPage: React.FC = () => {
  const { showToast } = useToast();
  const [templates, setTemplates] = useState<ResumeTemplateItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [roleLabel, setRoleLabel] = useState("");
  const [badge, setBadge] = useState("");
  const [sampleTitle, setSampleTitle] = useState("");
  const [layoutStyle, setLayoutStyle] = useState<ResumeTemplateName>("classic");

  const [previewItem, setPreviewItem] = useState<ResumeTemplateItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ResumeTemplateItem | null>(null);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const res = await api.get<ResumeTemplateItem[]>("/admin/resume-templates");
      setTemplates(res.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const totalUses = useMemo(
    () => templates.reduce((sum, tpl) => sum + (tpl.usage_count || 0), 0),
    [templates]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleLabel.trim()) {
      showToast("Please enter a template name.", "info");
      return;
    }
    try {
      setSaving(true);
      const payload = buildDefaultTemplatePayload(layoutStyle, roleLabel, badge, sampleTitle);
      await api.post("/admin/resume-templates", payload);
      showToast("Resume template added.", "success");
      setAddOpen(false);
      setRoleLabel("");
      setBadge("");
      setSampleTitle("");
      setLayoutStyle("classic");
      loadTemplates();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.delete(`/admin/resume-templates/${confirmDelete.id}`);
      showToast("Template deleted.", "success");
      setConfirmDelete(null);
      loadTemplates();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <DashboardLayout title="Resume Templates">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Resume Templates &amp; Usage</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Add resume templates and monitor how many times each template is used.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl brand-gradient px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add Template</span>
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Templates
              </div>
              <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{templates.length}</div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Template Uses
              </div>
              <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{totalUses}</div>
            </div>
          </div>
        </div>

        {/* Template Usage List */}
        {loading ? (
          <LoadingSpinner label="Loading templates..." />
        ) : (
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Template Usage List</h2>
              <span className="text-xs text-slate-500">{templates.length} templates</span>
            </div>

            {templates.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No templates added yet. Click <strong>Add Template</strong> to add one.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Template Name</th>
                      <th className="px-5 py-3 font-semibold">Layout Style</th>
                      <th className="px-5 py-3 font-semibold">Templates Used</th>
                      <th className="px-5 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {templates.map((tpl) => {
                      const styleMeta = RESUME_TEMPLATE_STYLES.find((s) => s.id === tpl.template_name);
                      const count = tpl.usage_count || 0;
                      return (
                        <tr key={tpl.id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                <FileText className="h-4 w-4" />
                              </div>
                              <div>
                                <div className="font-bold text-slate-900">{tpl.role_label}</div>
                                <div className="text-xs text-slate-500">{tpl.badge}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                              <span
                                className={`h-2 w-2 rounded-full ${styleMeta?.accentClass || "bg-slate-600"
                                  }`}
                              />
                              <span>{styleMeta?.name || tpl.template_name}</span>
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                              {count} {count === 1 ? "time used" : "times used"}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewItem(tpl)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDelete(tpl)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Template Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Add Resume Template</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Template Name *
                </label>
                <input
                  type="text"
                  required
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                  placeholder="e.g. Classic Clean / Campus Executive"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Template Design *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {RESUME_TEMPLATE_STYLES.map((style) => {
                    const active = layoutStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setLayoutStyle(style.id)}
                        className={`text-left rounded-xl border p-3.5 transition ${active
                            ? "border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20"
                            : "border-slate-200 hover:border-blue-300"
                          }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`h-2.5 w-6 rounded-full ${style.accentClass}`} />
                          <span className="text-[11px] font-semibold text-slate-500">{style.tag}</span>
                        </div>
                        <div className="text-sm font-bold text-slate-900">{style.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Badge / Label
                  </label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="e.g. Minimalist ATS"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sample Role Subtitle
                  </label>
                  <input
                    type="text"
                    value={sampleTitle}
                    onChange={(e) => setSampleTitle(e.target.value)}
                    placeholder="e.g. Software Engineer"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl brand-gradient px-5 py-2 text-sm font-semibold text-white hover:opacity-95"
                >
                  {saving ? "Adding..." : "Add Template"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-100 rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-white px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">{previewItem.role_label}</h2>
                <p className="text-xs text-slate-500">
                  Used {previewItem.usage_count || 0}{" "}
                  {(previewItem.usage_count || 0) === 1 ? "time" : "times"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <ResumeLivePreview
                title={previewItem.title}
                templateName={previewItem.template_name}
                fullName={previewItem.sample_full_name}
                email={previewItem.sample_email}
                phone={previewItem.sample_phone || ""}
                address={previewItem.address || ""}
                portfolioUrl={previewItem.portfolio_url || ""}
                careerObjective={previewItem.career_objective || ""}
                education={previewItem.education}
                skills={previewItem.skills}
                internships={previewItem.internships}
                languages={previewItem.languages}
                referenceInfo={previewItem.reference_info}
              />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Template"
        message={`Are you sure you want to delete "${confirmDelete?.role_label}"?`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </DashboardLayout>
  );
};
