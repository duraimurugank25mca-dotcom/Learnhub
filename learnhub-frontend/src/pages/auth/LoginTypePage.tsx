import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export const LoginTypePage: React.FC = () => {
  const { selectedCollege } = useAuth();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);

  if (!selectedCollege) {
    return <Navigate to="/select-college" replace />;
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Brand Panel */}
      <aside className="lg:col-span-5 bg-[#0B1739] text-white p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight leading-none">LearnHub</div>
              <div className="text-[11px] text-slate-300 mt-1">Learn · Practice · Grow</div>
            </div>
          </Link>

          <div className="mt-5 lg:mt-14">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.15]">
              Role-Based
              <br className="hidden lg:inline" />{" "}
              Campus Portal
            </h1>
            <p className="hidden sm:block mt-3 lg:mt-4 text-sm text-slate-300 leading-relaxed max-w-md">
              Dedicated workspaces for students preparing for placements and administrators managing academic operations.
            </p>
          </div>

          <div className="hidden lg:block mt-8 rounded-2xl bg-[#13224d] border border-white/10 p-3 overflow-hidden max-w-md">
            {!imgError ? (
              <img
                src="/images/hero-students.png"
                alt="Students and faculty accessing digital campus tools"
                onError={() => setImgError(true)}
                className="w-full h-48 object-cover rounded-xl opacity-90"
              />
            ) : (
              <div className="w-full h-48 rounded-xl flex flex-col items-center justify-center text-center p-6">
                <Users className="h-10 w-10 text-blue-400 mb-2" />
                <p className="text-xs font-medium text-slate-200">
                  Students and faculty accessing digital campus tools
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="hidden lg:flex mt-10 pt-6 border-t border-white/10 items-center justify-between text-xs text-slate-400 max-w-md">
          <span>ISO 27001 Secured Campus Auth</span>
          <span className="text-sky-400 font-semibold">v2.4 Enterprise</span>
        </div>
      </aside>

      {/* Right Portal Selection Panel */}
      <main className="lg:col-span-7 bg-[#F8FAFC] flex flex-col justify-center px-6 sm:px-10 lg:px-14 py-10">
        <div className="max-w-lg w-full mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <button
              type="button"
              onClick={() => navigate("/select-college")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Change College</span>
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm">
              <Building2 className="h-3.5 w-3.5 text-blue-600" />
              <span className="truncate max-w-[220px]">{selectedCollege.name}</span>
            </span>
          </div>

          <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 mb-4">
            Step 2 of 3 · Choose Portal
          </span>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            How are you signing in?
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Select your account type to proceed to the appropriate authentication screen.
          </p>

          <div className="mt-7 space-y-4">
            {/* Student Card */}
            <button
              type="button"
              onClick={() => navigate("/login?type=student")}
              className="w-full text-left group rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-blue-500 transition-all flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Student</h3>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    Access enrolled courses, aptitude &amp; technical assessments, resume builder, and certificates.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition shrink-0" />
            </button>

            {/* Admin Card */}
            <button
              type="button"
              onClick={() => navigate("/login?type=admin")}
              className="w-full text-left group rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-purple-500 transition-all flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="h-11 w-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Admin</h3>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    Manage assigned college students, courses, lessons, tests, and permitted reports.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-purple-600 group-hover:translate-x-0.5 transition shrink-0" />
            </button>
          </div>

          <div className="mt-6 text-center text-xs text-slate-500">
            Central Platform Governance?{" "}
            <Link to="/superadmin/login" className="font-semibold text-indigo-600 hover:underline">
              Super Admin Login
            </Link>
          </div>

          <p className="mt-8 text-center text-xs text-slate-400">
            Need help accessing your campus account? Contact your department placement coordinator.
          </p>
        </div>
      </main>
    </div>
  );
};
