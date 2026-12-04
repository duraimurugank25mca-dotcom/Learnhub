import React from "react";
import {
  Briefcase,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import {
  LanguageItem,
  ReferenceInfo,
  ResumeEducation,
  ResumeInternship,
  ResumeSkill,
  ResumeTemplateName,
} from "../../types";

interface ResumeLivePreviewProps {
  title: string;
  templateName: ResumeTemplateName;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  portfolioUrl?: string;
  photoUrl?: string;
  careerObjective: string;
  education: ResumeEducation[];
  skills: ResumeSkill[];
  internships: ResumeInternship[];
  languages: LanguageItem[];
  referenceInfo?: ReferenceInfo | null;
}

export const ResumeLivePreview: React.FC<ResumeLivePreviewProps> = ({
  title,
  templateName,
  fullName,
  email,
  phone,
  address,
  portfolioUrl = "",
  photoUrl = "",
  careerObjective,
  education,
  skills,
  internships,
  languages,
  referenceInfo,
}) => {
  const validEdu = education.filter((e) => e.institution_name.trim() || e.degree.trim());
  const validExp = internships.filter((it) => it.company_name.trim() || it.role.trim());
  const validSkills = skills.filter((s) => s.skill_name.trim());
  const validLangs = languages.filter((l) => l.language.trim());
  const hasRef =
    referenceInfo &&
    Boolean(
      referenceInfo.name?.trim() ||
        referenceInfo.role?.trim() ||
        referenceInfo.phone?.trim() ||
        referenceInfo.email?.trim()
    );

  const initials =
    (fullName || "U")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "U";

  if (templateName === "executive") {
    return (
      <div className="bg-white border border-slate-300 shadow-lg rounded-md overflow-hidden min-h-[820px] flex flex-col text-slate-800 font-sans">
        {/* Top Navy Header Banner */}
        <div className="bg-[#203347] text-white grid grid-cols-12 items-center relative min-h-[128px]">
          <div className="col-span-4 flex justify-center relative">
            <div className="w-28 h-28 rounded-full border-4 border-white shadow-md overflow-hidden bg-[#334E68] flex items-center justify-center translate-y-6 z-10">
              {photoUrl ? (
                <img src={photoUrl} alt={fullName || "Profile"} className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-bold tracking-wider text-white">{initials}</span>
              )}
            </div>
          </div>
          <div className="col-span-8 px-8 py-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-wide leading-tight">
              {fullName || "RICHARD SANCHEZ"}
            </h1>
            {title && (
              <p className="text-xs sm:text-sm uppercase tracking-[0.14em] text-slate-200 mt-1">
                {title}
              </p>
            )}
          </div>
        </div>

        {/* Two-Column Body */}
        <div className="grid grid-cols-12 flex-1">
          {/* Left Light Gray Sidebar */}
          <aside className="col-span-4 bg-[#E5E7EB] px-5 pt-12 pb-8 space-y-6 text-[11px]">
            {/* Contact */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#203347] border-b border-slate-400 pb-1 mb-2.5">
                Contact
              </h3>
              <div className="space-y-2 text-slate-700 break-words">
                {phone && (
                  <div className="flex items-start gap-2">
                    <Phone className="h-3.5 w-3.5 text-[#203347] shrink-0 mt-0.5" />
                    <span>{phone}</span>
                  </div>
                )}
                {email && (
                  <div className="flex items-start gap-2">
                    <Mail className="h-3.5 w-3.5 text-[#203347] shrink-0 mt-0.5" />
                    <span>{email}</span>
                  </div>
                )}
                {address && (
                  <div className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 text-[#203347] shrink-0 mt-0.5" />
                    <span>{address}</span>
                  </div>
                )}
                {portfolioUrl && (
                  <div className="flex items-start gap-2">
                    <Globe className="h-3.5 w-3.5 text-[#203347] shrink-0 mt-0.5" />
                    <span>{portfolioUrl}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Skills */}
            {validSkills.length > 0 && (
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#203347] border-b border-slate-400 pb-1 mb-2.5">
                  Skills
                </h3>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4">
                  {validSkills.map((sk, idx) => (
                    <li key={idx}>{sk.skill_name}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Languages */}
            {validLangs.length > 0 && (
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#203347] border-b border-slate-400 pb-1 mb-2.5">
                  Languages
                </h3>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4">
                  {validLangs.map((l, idx) => (
                    <li key={idx}>
                      {l.language}
                      {l.proficiency ? ` (${l.proficiency})` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Reference */}
            {hasRef && (
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#203347] border-b border-slate-400 pb-1 mb-2.5">
                  Reference
                </h3>
                <div className="space-y-0.5 text-slate-700">
                  {referenceInfo?.name && (
                    <div className="font-bold text-slate-900">{referenceInfo.name}</div>
                  )}
                  {referenceInfo?.role && <div className="text-slate-600">{referenceInfo.role}</div>}
                  {referenceInfo?.phone && (
                    <div className="pt-1">
                      <span className="font-semibold text-slate-800">Phone:</span> {referenceInfo.phone}
                    </div>
                  )}
                  {referenceInfo?.email && (
                    <div>
                      <span className="font-semibold text-slate-800">Email:</span> {referenceInfo.email}
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>

          {/* Right White Main Content */}
          <div className="col-span-8 p-7 space-y-6 bg-white">
            {/* Profile */}
            {careerObjective && (
              <div>
                <div className="flex items-center gap-2.5 border-b border-slate-300 pb-1.5 mb-2.5">
                  <span className="h-6 w-6 rounded-full bg-[#203347] text-white flex items-center justify-center shrink-0">
                    <User className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#203347]">
                    Profile
                  </h3>
                </div>
                <p className="text-[11.5px] leading-relaxed text-slate-600">{careerObjective}</p>
              </div>
            )}

            {/* Work Experience */}
            {validExp.length > 0 && (
              <div>
                <div className="flex items-center gap-2.5 border-b border-slate-300 pb-1.5 mb-3">
                  <span className="h-6 w-6 rounded-full bg-[#203347] text-white flex items-center justify-center shrink-0">
                    <Briefcase className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#203347]">
                    Work Experience
                  </h3>
                </div>
                <div className="relative pl-5 border-l-2 border-slate-300 ml-3 space-y-4">
                  {validExp.map((it, idx) => (
                    <div key={idx} className="relative">
                      <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-white border-2 border-[#203347]" />
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{it.company_name}</span>
                        {it.duration && (
                          <span className="text-[11px] font-medium text-slate-500 shrink-0">
                            {it.duration}
                          </span>
                        )}
                      </div>
                      {it.role && (
                        <div className="text-[11.5px] font-medium text-slate-700 mt-0.5">{it.role}</div>
                      )}
                      {it.description && (
                        <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600 list-disc pl-4">
                          {it.description
                            .split(/\r?\n/)
                            .map((line) => line.replace(/^[•\-]\s*/, "").trim())
                            .filter(Boolean)
                            .map((line, lineIdx) => (
                              <li key={lineIdx}>{line}</li>
                            ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education */}
            {validEdu.length > 0 && (
              <div>
                <div className="flex items-center gap-2.5 border-b border-slate-300 pb-1.5 mb-3">
                  <span className="h-6 w-6 rounded-full bg-[#203347] text-white flex items-center justify-center shrink-0">
                    <GraduationCap className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#203347]">
                    Education
                  </h3>
                </div>
                <div className="relative pl-5 border-l-2 border-slate-300 ml-3 space-y-3.5">
                  {validEdu.map((edu, idx) => (
                    <div key={idx} className="relative">
                      <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-white border-2 border-[#203347]" />
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{edu.degree}</span>
                        {edu.year_of_passing && (
                          <span className="text-[11px] font-medium text-slate-500 shrink-0">
                            {edu.year_of_passing}
                          </span>
                        )}
                      </div>
                      {(edu.department || edu.institution_name) && (
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {[edu.department, edu.institution_name].filter(Boolean).join(" | ")}
                        </div>
                      )}
                      {edu.score && (
                        <div className="text-[11px] text-slate-700 mt-0.5">
                          <span className="font-semibold">GPA:</span> {edu.score}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Template 1: Classic Clean (Single-column minimalist with bottom charcoal bar)
  return (
    <div className="bg-white border border-slate-300 shadow-lg rounded-md overflow-hidden min-h-[820px] flex flex-col justify-between text-slate-800 font-sans">
      <div className="p-9 space-y-6">
        {/* Centered Header */}
        <header className="text-center">
          <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-[0.08em] text-[#222222]">
            {fullName || "SEBASTIAN BENNETT"}
          </h1>
          {title && <p className="text-sm text-slate-600 mt-1">{title}</p>}

          {(phone || email || address) && (
            <div className="mt-4 py-2.5 border-y border-slate-300 flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 text-[11px] text-slate-700">
              {phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-800" />
                  <span>{phone}</span>
                </span>
              )}
              {email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-800" />
                  <span>{email}</span>
                </span>
              )}
              {address && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-800" />
                  <span>{address}</span>
                </span>
              )}
            </div>
          )}
        </header>

        {/* About Me */}
        {careerObjective && (
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#222222] border-b border-slate-300 pb-1 mb-2.5">
              About Me
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">{careerObjective}</p>
          </section>
        )}

        {/* Education */}
        {validEdu.length > 0 && (
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#222222] border-b border-slate-300 pb-1 mb-2.5">
              Education
            </h2>
            <div className="space-y-3.5 text-xs">
              {validEdu.map((edu, idx) => (
                <div key={idx}>
                  <div className="text-slate-500">
                    {[edu.institution_name, edu.year_of_passing].filter(Boolean).join(" | ")}
                  </div>
                  <div className="font-bold text-slate-900 mt-0.5">{edu.degree}</div>
                  {(edu.department || edu.score) && (
                    <p className="text-slate-600 mt-0.5 leading-relaxed">
                      {[edu.department, edu.score ? `GPA: ${edu.score}` : ""].filter(Boolean).join(" — ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Work Experience */}
        {validExp.length > 0 && (
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#222222] border-b border-slate-300 pb-1 mb-2.5">
              Work Experience
            </h2>
            <div className="space-y-3.5 text-xs">
              {validExp.map((it, idx) => (
                <div key={idx}>
                  <div className="text-slate-500">
                    {[it.company_name, it.duration].filter(Boolean).join(" | ")}
                  </div>
                  <div className="font-bold text-slate-900 mt-0.5">{it.role}</div>
                  {it.description && (
                    <p className="text-slate-600 mt-0.5 leading-relaxed whitespace-pre-line">
                      {it.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Skills (3-column grid) */}
        {validSkills.length > 0 && (
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#222222] border-b border-slate-300 pb-1 mb-2.5">
              Skills
            </h2>
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-1.5 text-xs text-slate-700 list-disc pl-4">
              {validSkills.map((sk, idx) => (
                <li key={idx}>{sk.skill_name}</li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Bottom Charcoal Accent Bar */}
      <div className="h-3.5 w-full bg-[#595959]" />
    </div>
  );
};
