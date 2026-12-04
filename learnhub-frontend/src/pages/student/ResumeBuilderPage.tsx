import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  ImagePlus,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { ResumeLivePreview } from "../../components/resume/ResumeLivePreview";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import {
  LanguageItem,
  ReferenceInfo,
  Resume,
  ResumeEducation,
  ResumeInternship,
  ResumeSkill,
  ResumeTemplateItem,
  ResumeTemplateName,
} from "../../types";

type Step = 1 | 2 | 3 | 4;

const STEPS: { step: Step; label: string }[] = [
  { step: 1, label: "Select Template" },
  { step: 2, label: "Enter Details" },
  { step: 3, label: "View Resume" },
  { step: 4, label: "Download Resume" },
];

export const ResumeBuilderPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [templates, setTemplates] = useState<ResumeTemplateItem[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [templateName, setTemplateName] = useState<ResumeTemplateName>("classic");
  const [selectedTemplateLabel, setSelectedTemplateLabel] = useState("Classic Clean");
  const [savedResumeId, setSavedResumeId] = useState<number | null>(null);

  // Resume Details Form State
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [careerObjective, setCareerObjective] = useState("");

  const [internships, setInternships] = useState<ResumeInternship[]>([
    { company_name: "", role: "", duration: "", description: "", order_index: 1 },
  ]);
  const [education, setEducation] = useState<ResumeEducation[]>([
    { institution_name: "", degree: "", department: "", year_of_passing: "", score: "", order_index: 1 },
  ]);
  const [skills, setSkills] = useState<ResumeSkill[]>([
    { category: "other", skill_name: "", proficiency: "Advanced", order_index: 1 },
  ]);
  const [languages, setLanguages] = useState<LanguageItem[]>([
    { language: "English", proficiency: "Fluent" },
  ]);
  const [referenceInfo, setReferenceInfo] = useState<ReferenceInfo>({
    name: "",
    role: "",
    phone: "",
    email: "",
  });

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        setLoading(true);
        const res = await api.get<ResumeTemplateItem[]>("/resume-templates");
        setTemplates(res.data);
      } catch (err) {
        showToast(getErrorMessage(err), "error");
      } finally {
        setLoading(false);
      }
    };
    loadTemplates();
  }, [showToast]);

  const handleSelectTemplate = (tpl: ResumeTemplateItem) => {
    setSelectedTemplateId(tpl.id);
    setTemplateName(tpl.template_name);
    setSelectedTemplateLabel(tpl.role_label);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Please choose an image smaller than 2 MB.", "info");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const saveResume = async (): Promise<number | null> => {
    if (!fullName.trim() || !email.trim()) {
      showToast("Please enter your full name and email address.", "info");
      return null;
    }

    const payload = {
      title: title.trim() || `${fullName.trim()} Resume`,
      template_id: selectedTemplateId,
      template_name: templateName,
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || null,
      address: address.trim() || null,
      linkedin_url: null,
      github_url: null,
      portfolio_url: templateName === "executive" ? portfolioUrl.trim() || null : null,
      photo_url: templateName === "executive" ? photoUrl || null : null,
      career_objective: careerObjective.trim() || null,
      languages:
        templateName === "executive"
          ? languages.filter((l) => l.language.trim())
          : [],
      reference_info:
        templateName === "executive" &&
        (referenceInfo.name?.trim() ||
          referenceInfo.role?.trim() ||
          referenceInfo.phone?.trim() ||
          referenceInfo.email?.trim())
          ? {
              name: referenceInfo.name?.trim() || null,
              role: referenceInfo.role?.trim() || null,
              phone: referenceInfo.phone?.trim() || null,
              email: referenceInfo.email?.trim() || null,
            }
          : null,
      education: education
        .filter((e) => e.institution_name.trim() || e.degree.trim())
        .map((e, idx) => ({
          ...e,
          institution_name: e.institution_name.trim() || "Institution",
          degree: e.degree.trim() || "Degree",
          order_index: idx + 1,
        })),
      skills: skills
        .filter((s) => s.skill_name.trim())
        .map((s, idx) => ({
          category: "other",
          skill_name: s.skill_name.trim(),
          proficiency: "Advanced",
          order_index: idx + 1,
        })),
      internships: internships
        .filter((it) => it.company_name.trim() || it.role.trim())
        .map((it, idx) => ({
          ...it,
          company_name: it.company_name.trim() || "Company",
          role: it.role.trim() || "Role",
          order_index: idx + 1,
        })),
      projects: [],
      certifications: [],
      achievements: [],
    };

    try {
      setSaving(true);
      if (savedResumeId) {
        const res = await api.put<Resume>(`/resumes/${savedResumeId}`, payload);
        setSavedResumeId(res.data.id);
        return res.data.id;
      } else {
        const res = await api.post<Resume>("/resumes", payload);
        setSavedResumeId(res.data.id);
        return res.data.id;
      }
    } catch (err) {
      showToast(getErrorMessage(err), "error");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleGoToView = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = await saveResume();
    if (!id) return;
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDownloadPdf = async () => {
    let targetId = savedResumeId;
    if (!targetId) {
      targetId = await saveResume();
    }
    if (!targetId) return;

    try {
      setDownloading(true);
      const res = await api.get(`/resumes/${targetId}/pdf`, { responseType: "blob" });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = blobUrl;
      const safeName = (fullName || "resume").replace(/[^a-z0-9-_]/gi, "_");
      a.download = `${safeName}_Resume.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
      showToast("Resume PDF downloaded.", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setDownloading(false);
    }
  };

  const handleReset = () => {
    setSavedResumeId(null);
    setSelectedTemplateId(null);
    setTitle("");
    setAddress("");
    setPortfolioUrl("");
    setPhotoUrl("");
    setCareerObjective("");
    setInternships([{ company_name: "", role: "", duration: "", description: "", order_index: 1 }]);
    setEducation([
      { institution_name: "", degree: "", department: "", year_of_passing: "", score: "", order_index: 1 },
    ]);
    setSkills([{ category: "other", skill_name: "", proficiency: "Advanced", order_index: 1 }]);
    setLanguages([{ language: "English", proficiency: "Fluent" }]);
    setReferenceInfo({ name: "", role: "", phone: "", email: "" });
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) {
    return (
      <DashboardLayout title="Resume Builder">
        <LoadingSpinner label="Loading resume templates..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Resume Builder">
      <div className="max-w-5xl mx-auto">
        {/* 4-Step Process Bar */}
        <div className="mb-6 rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {STEPS.map((item) => {
              const isCurrent = step === item.step;
              const isDone = step > item.step;
              return (
                <div
                  key={item.step}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                    isCurrent
                      ? "border-blue-600 bg-blue-50/70"
                      : isDone
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-slate-200 bg-slate-50/50"
                  }`}
                >
                  <div
                    className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      isCurrent
                        ? "bg-blue-600 text-white"
                        : isDone
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : item.step}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Step {item.step}
                    </div>
                    <div
                      className={`text-xs font-bold truncate ${
                        isCurrent ? "text-blue-900" : isDone ? "text-emerald-800" : "text-slate-600"
                      }`}
                    >
                      {item.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* STEP 1: Select Template */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <h1 className="text-lg font-extrabold text-slate-900">1. Select a Resume Template</h1>
              <p className="text-sm text-slate-500 mt-1">
                Choose one of the available resume templates below to enter your details.
              </p>

              {templates.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  No resume templates are available right now. Please contact your Super Admin.
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {templates.map((tpl) => {
                    const isSelected = selectedTemplateId === tpl.id;
                    return (
                      <div
                        key={tpl.id}
                        className={`rounded-2xl border overflow-hidden bg-white transition flex flex-col justify-between ${
                          isSelected
                            ? "border-blue-600 ring-2 ring-blue-500/20 shadow-md"
                            : "border-slate-200 hover:border-blue-300 shadow-sm hover:shadow-md"
                        }`}
                      >
                        {/* Mini Visual Preview Thumbnail */}
                        <div className="bg-slate-100 p-4 border-b border-slate-200 overflow-hidden h-[340px] relative">
                          <div className="origin-top-left scale-[0.44] w-[227%] pointer-events-none select-none">
                            <ResumeLivePreview
                              title={tpl.title}
                              templateName={tpl.template_name}
                              fullName={tpl.sample_full_name}
                              email={tpl.sample_email}
                              phone={tpl.sample_phone || ""}
                              address={tpl.address || ""}
                              portfolioUrl={tpl.portfolio_url || ""}
                              careerObjective={tpl.career_objective || ""}
                              education={tpl.education}
                              skills={tpl.skills}
                              internships={tpl.internships}
                              languages={tpl.languages}
                              referenceInfo={tpl.reference_info}
                            />
                          </div>
                        </div>

                        <div className="p-5 flex items-center justify-between gap-4">
                          <div>
                            <span className="inline-block rounded-md bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                              {tpl.badge}
                            </span>
                            <h2 className="text-base font-bold text-slate-900 mt-1.5">
                              {tpl.role_label}
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectTemplate(tpl)}
                            className="inline-flex items-center gap-1.5 rounded-xl brand-gradient px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition shrink-0"
                          >
                            <span>Select</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Enter Details */}
        {step === 2 && (
          <form onSubmit={handleGoToView} className="space-y-5">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-extrabold text-slate-900">2. Enter Resume Details</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Selected Template: <strong className="text-blue-700">{selectedTemplateLabel}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Change Template</span>
              </button>
            </div>

            {/* Personal & Contact Information */}
            <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Personal &amp; Contact Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Sebastian Bennett"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Job Title / Role
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Software Developer / Marketing Manager"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className={templateName === "executive" ? "" : "sm:col-span-2"}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Address / City</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="City, State"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                {templateName === "executive" && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Website / Portfolio
                      </label>
                      <input
                        type="text"
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        placeholder="www.yourwebsite.com"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Profile Photo (Optional)
                      </label>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer">
                          <ImagePlus className="h-4 w-4 text-blue-600" />
                          <span>{photoUrl ? "Change Photo" : "Upload Photo"}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handlePhotoUpload}
                            className="hidden"
                          />
                        </label>
                        {photoUrl && (
                          <button
                            type="button"
                            onClick={() => setPhotoUrl("")}
                            className="text-xs font-semibold text-rose-600 hover:underline"
                          >
                            Remove Photo
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* About Me / Profile */}
            <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                {templateName === "executive" ? "Profile Summary" : "About Me"}
              </h2>
              <textarea
                rows={3}
                value={careerObjective}
                onChange={(e) => setCareerObjective(e.target.value)}
                placeholder="Write a concise summary about your background, strengths, and goals..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </section>

            {/* Education */}
            <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Education</h2>
                <button
                  type="button"
                  onClick={() =>
                    setEducation((prev) => [
                      ...prev,
                      {
                        institution_name: "",
                        degree: "",
                        department: "",
                        year_of_passing: "",
                        score: "",
                        order_index: prev.length + 1,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Education</span>
                </button>
              </div>
              {education.map((edu, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-3.5 space-y-2.5 bg-slate-50/50">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) => {
                        const copy = [...education];
                        copy[idx].degree = e.target.value;
                        setEducation(copy);
                      }}
                      placeholder="Degree / Course (e.g. B.E. Computer Science)"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    />
                    <input
                      type="text"
                      value={edu.institution_name}
                      onChange={(e) => {
                        const copy = [...education];
                        copy[idx].institution_name = e.target.value;
                        setEducation(copy);
                      }}
                      placeholder="University / College Name"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    />
                    <input
                      type="text"
                      value={edu.year_of_passing || ""}
                      onChange={(e) => {
                        const copy = [...education];
                        copy[idx].year_of_passing = e.target.value;
                        setEducation(copy);
                      }}
                      placeholder="Duration / Year (e.g. 2022 - 2026)"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    />
                    <input
                      type="text"
                      value={edu.score || ""}
                      onChange={(e) => {
                        const copy = [...education];
                        copy[idx].score = e.target.value;
                        setEducation(copy);
                      }}
                      placeholder="GPA / Score (e.g. 8.8 CGPA)"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    />
                    <input
                      type="text"
                      value={edu.department || ""}
                      onChange={(e) => {
                        const copy = [...education];
                        copy[idx].department = e.target.value;
                        setEducation(copy);
                      }}
                      placeholder="Department or short description"
                      className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    />
                  </div>
                  {education.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setEducation((prev) => prev.filter((_, i) => i !== idx))}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              ))}
            </section>

            {/* Work Experience */}
            <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Work Experience
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setInternships((prev) => [
                      ...prev,
                      {
                        company_name: "",
                        role: "",
                        duration: "",
                        description: "",
                        order_index: prev.length + 1,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Experience</span>
                </button>
              </div>
              {internships.map((it, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-3.5 space-y-2.5 bg-slate-50/50">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={it.company_name}
                      onChange={(e) => {
                        const copy = [...internships];
                        copy[idx].company_name = e.target.value;
                        setInternships(copy);
                      }}
                      placeholder="Company Name"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    />
                    <input
                      type="text"
                      value={it.role}
                      onChange={(e) => {
                        const copy = [...internships];
                        copy[idx].role = e.target.value;
                        setInternships(copy);
                      }}
                      placeholder="Job Role / Title"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    />
                    <input
                      type="text"
                      value={it.duration || ""}
                      onChange={(e) => {
                        const copy = [...internships];
                        copy[idx].duration = e.target.value;
                        setInternships(copy);
                      }}
                      placeholder="Duration (e.g. 2024 - Present)"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={it.description || ""}
                    onChange={(e) => {
                      const copy = [...internships];
                      copy[idx].description = e.target.value;
                      setInternships(copy);
                    }}
                    placeholder="Key responsibilities & impact (use new lines for bullet points)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                  />
                  {internships.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setInternships((prev) => prev.filter((_, i) => i !== idx))}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              ))}
            </section>

            {/* Skills */}
            <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Skills</h2>
                <button
                  type="button"
                  onClick={() =>
                    setSkills((prev) => [
                      ...prev,
                      {
                        category: "other",
                        skill_name: "",
                        proficiency: "Advanced",
                        order_index: prev.length + 1,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Skill</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {skills.map((sk, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={sk.skill_name}
                      onChange={(e) => {
                        const copy = [...skills];
                        copy[idx].skill_name = e.target.value;
                        setSkills(copy);
                      }}
                      placeholder={`Skill ${idx + 1}`}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    />
                    {skills.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSkills((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 hover:text-rose-700 p-1"
                        title="Remove skill"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Languages & Reference (Executive template only) */}
            {templateName === "executive" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                      Languages
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setLanguages((prev) => [...prev, { language: "", proficiency: "Fluent" }])
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {languages.map((l, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={l.language}
                          onChange={(e) => {
                            const copy = [...languages];
                            copy[idx].language = e.target.value;
                            setLanguages(copy);
                          }}
                          placeholder="Language"
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                        <input
                          type="text"
                          value={l.proficiency}
                          onChange={(e) => {
                            const copy = [...languages];
                            copy[idx].proficiency = e.target.value;
                            setLanguages(copy);
                          }}
                          placeholder="Proficiency"
                          className="w-32 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                        {languages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setLanguages((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-rose-500 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Reference (Optional)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={referenceInfo.name || ""}
                      onChange={(e) => setReferenceInfo({ ...referenceInfo, name: e.target.value })}
                      placeholder="Reference Name"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <input
                      type="text"
                      value={referenceInfo.role || ""}
                      onChange={(e) => setReferenceInfo({ ...referenceInfo, role: e.target.value })}
                      placeholder="Company / Title"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <input
                      type="text"
                      value={referenceInfo.phone || ""}
                      onChange={(e) => setReferenceInfo({ ...referenceInfo, phone: e.target.value })}
                      placeholder="Phone"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <input
                      type="email"
                      value={referenceInfo.email || ""}
                      onChange={(e) => setReferenceInfo({ ...referenceInfo, email: e.target.value })}
                      placeholder="Email"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                </section>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl brand-gradient px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition shadow-sm"
              >
                <Eye className="h-4 w-4" />
                <span>{saving ? "Saving..." : "Next: View Resume"}</span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: View Resume */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-extrabold text-slate-900">3. View Your Resume</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review your formatted A4 resume before proceeding to download.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Edit Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep(4);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl brand-gradient px-5 py-2 text-sm font-semibold text-white hover:opacity-95 transition shadow-sm"
                >
                  <span>Next: Download Resume</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-w-3xl mx-auto">
              <ResumeLivePreview
                title={title}
                templateName={templateName}
                fullName={fullName}
                email={email}
                phone={phone}
                address={address}
                portfolioUrl={portfolioUrl}
                photoUrl={photoUrl}
                careerObjective={careerObjective}
                education={education}
                skills={skills}
                internships={internships}
                languages={languages}
                referenceInfo={referenceInfo}
              />
            </div>
          </div>
        )}

        {/* STEP 4: Download Resume */}
        {step === 4 && (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 shadow-sm text-center max-w-2xl mx-auto">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">4. Your Resume Is Ready</h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Download your resume as an A4 PDF using the <strong>{selectedTemplateLabel}</strong> template.
            </p>

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left flex items-center gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 truncate">
                  {fullName || "My Resume"} {title ? `— ${title}` : ""}
                </div>
                <div className="text-xs text-slate-500">Template: {selectedTemplateLabel}</div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloading}
                className="inline-flex items-center gap-2 rounded-xl brand-gradient px-6 py-3 text-sm font-semibold text-white hover:opacity-95 transition shadow-sm"
              >
                <Download className="h-4 w-4" />
                <span>{downloading ? "Generating PDF..." : "Download Resume PDF"}</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Eye className="h-4 w-4" />
                <span>View Resume</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Create Another</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
