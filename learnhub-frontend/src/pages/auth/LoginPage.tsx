import React, { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Shield,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { getHomeDashboard } from "../../components/auth/ProtectedRoute";
import { TokenResponse } from "../../types";

export const LoginPage: React.FC<{ defaultLoginType?: "superadmin" | "admin" | "student" }> = ({
  defaultLoginType,
}) => {
  const { selectedCollege, loginSuccess, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawType = searchParams.get("type") || defaultLoginType || "student";
  const loginType: "superadmin" | "admin" | "student" =
    rawType === "superadmin" ? "superadmin" : rawType === "admin" ? "admin" : "student";
  const isSuperAdmin = loginType === "superadmin";
  const isAdmin = loginType === "admin" || isSuperAdmin;

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [forgotStep, setForgotStep] = useState<"request" | "reset" | "done">("request");
  const [forgotBusy, setForgotBusy] = useState(false);
  const [devTokenHint, setDevTokenHint] = useState<string | null>(null);

  if (user) {
    if (user.must_change_password) {
      return <Navigate to="/change-password" replace />;
    }
    return <Navigate to={getHomeDashboard(user.role)} replace />;
  }

  if (!selectedCollege && !isAdmin) {
    return <Navigate to="/select-college" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password) {
      setError("Please enter your email or college ID and password.");
      return;
    }

    try {
      setSubmitting(true);
      const endpoint = isSuperAdmin
        ? "/auth/superadmin/login"
        : loginType === "admin"
          ? "/auth/admin/login"
          : "/auth/student/login";
      const res = await api.post<TokenResponse>(endpoint, {
        identifier: identifier.trim(),
        password,
        college_id: selectedCollege?.id ?? null,
        login_type: loginType,
        remember_me: rememberMe,
      });
      loginSuccess(res.data);
      showToast(`Welcome back, ${res.data.user.full_name}!`, "success");
      if (res.data.user.must_change_password) {
        navigate("/change-password", { replace: true });
      } else {
        navigate(getHomeDashboard(res.data.user.role), { replace: true });
      }
    } catch (err) {
      const msg = getErrorMessage(err, "Login failed. Please check your credentials.");
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setForgotBusy(true);
      const res = await api.post<{ message: string; dev_reset_token?: string }>(
        "/auth/forgot-password",
        {
          identifier: forgotIdentifier.trim(),
          college_id: selectedCollege?.id ?? null,
          login_type: loginType,
        }
      );
      showToast(res.data.message, "info");
      if (res.data.dev_reset_token) {
        setDevTokenHint(res.data.dev_reset_token);
        setResetToken(res.data.dev_reset_token);
      }
      setForgotStep("reset");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setForgotBusy(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setForgotBusy(true);
      const res = await api.post<{ message: string }>("/auth/reset-password", {
        token: resetToken.trim(),
        new_password: newPassword,
      });
      showToast(res.data.message, "success");
      setForgotStep("done");
      setDevTokenHint(null);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setForgotBusy(false);
    }
  };

  const closeForgotModal = () => {
    setForgotOpen(false);
    setForgotStep("request");
    setDevTokenHint(null);
  };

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
              <div className="text-[11px] text-slate-300 mt-1">
                {isAdmin ? "Enterprise Admin Console" : "Learn · Practice · Grow"}
              </div>
            </div>
          </Link>

          {isAdmin ? (
            <>
              <div className="mt-5 lg:mt-16">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.15]">
                  Central Campus
                  <br className="hidden lg:inline" />{" "}
                  Governance
                </h1>
                <p className="hidden sm:block mt-3 lg:mt-4 text-sm text-slate-300 leading-relaxed max-w-md">
                  Oversee partner colleges, manage student enrollments, publish curriculum modules, and monitor assessment performance.
                </p>
              </div>

              <div className="hidden lg:block mt-8 space-y-3 max-w-md">
                <div className="rounded-xl bg-[#13224d] border border-white/10 p-4 flex items-start gap-3">
                  <div className="h-9 w-9 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Multi-College Control</div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      Activate campuses, departments, and faculty roles.
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-[#13224d] border border-white/10 p-4 flex items-start gap-3">
                  <div className="h-9 w-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                    <BarChart3 className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Real-Time Placement Insights</div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      Track completion rates and test readiness across cohorts.
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="mt-5 lg:mt-16">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.15]">
                  Learn Today.
                  <br className="hidden lg:inline" />{" "}
                  Lead Tomorrow.
                </h1>
                <p className="hidden sm:block mt-3 lg:mt-4 text-sm text-slate-300 leading-relaxed max-w-md">
                  Pick up right where you left off across your enrolled courses, mock placement tests, and career resume builder.
                </p>
              </div>

              <div className="hidden lg:block mt-8 rounded-2xl bg-[#13224d] border border-white/10 p-5 max-w-md">
                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 rounded-full bg-blue-600/30 border border-blue-400/30 text-blue-200 flex items-center justify-center font-bold text-xs shrink-0">
                    DM
                  </div>
                  <div>
                    <p className="text-xs text-slate-200 leading-relaxed italic">
                      &ldquo;LearnHub helped me clear 3 technical rounds and build my resume in one afternoon.&rdquo;
                    </p>
                    <p className="mt-2 text-[11px] font-semibold text-slate-400">
                      Durai Murugan K · B.Sc. Computer Technology
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="hidden lg:flex mt-10 pt-6 border-t border-white/10 items-center gap-2 text-xs text-slate-400 max-w-md">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>
            {isAdmin
              ? "Audit-logged administrative session"
              : "Protected by campus Single Sign-On & TLS encryption"}
          </span>
        </div>
      </aside>

      {/* Right Sign-In Panel */}
      <main className="lg:col-span-7 bg-[#F8FAFC] flex flex-col justify-center px-6 sm:px-10 lg:px-14 py-10">
        <div className="max-w-md w-full mx-auto">
          <div className="flex items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={() => navigate("/login-type")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${isAdmin
                ? "bg-purple-50 border-purple-200 text-purple-700"
                : "bg-blue-50 border-blue-200 text-blue-700"
                }`}
            >
              {isAdmin ? <Shield className="h-3.5 w-3.5" /> : <Building2 className="h-3.5 w-3.5" />}
              <span className="truncate max-w-[200px]">
                {isSuperAdmin ? "Super Admin" : isAdmin ? (selectedCollege?.name || "Admin") : selectedCollege?.name}
              </span>
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {isSuperAdmin ? "Super Admin Sign In" : isAdmin ? "Admin Sign In" : "Student Sign In"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            {isAdmin
              ? "Sign in with your authorized LearnHub administrator credentials."
              : "Enter your Student ID or institutional email to open your dashboard."}
          </p>

          <div className="mt-6 rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 shadow-sm">
            {error && (
              <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isAdmin && selectedCollege && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    College Name
                  </label>
                  <input
                    type="text"
                    value={selectedCollege.name}
                    readOnly
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 font-medium focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isAdmin ? "Email" : "Student ID / Email"}
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={isAdmin ? "email" : "text"}
                    autoComplete={isAdmin ? "email" : "username"}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={isAdmin ? "admin@learnhub.edu" : "student@college.edu or KSR2026001"}
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-11 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                {isAdmin ? (
                  <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                    2FA Enabled
                  </span>
                ) : (
                  <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Remember me</span>
                  </label>
                )}

                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="font-semibold text-blue-600 hover:text-blue-700"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition shadow-sm disabled:opacity-60"
              >
                {isAdmin ? (
                  <>
                    <Shield className="h-4 w-4" />
                    <span>{submitting ? "Signing in..." : "Secure Login"}</span>
                  </>
                ) : (
                  <>
                    <span>{submitting ? "Signing in..." : "Sign In to Student Portal"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Password Recovery & Verification Modal (4-step UI) */}
      {forgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <KeyRound className="h-4 w-4" />
                </div>
                <span className="text-base font-bold text-slate-900">Password Recovery</span>
              </div>
              <button onClick={closeForgotModal} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 4-Step Pill Stepper */}
            <div className="grid grid-cols-4 gap-1.5 mb-6">
              {[
                { id: "request", label: "1. Email" },
                { id: "otp", label: "2. Token" },
                { id: "reset", label: "3. Reset" },
                { id: "done", label: "4. Done" },
              ].map((step, idx) => {
                const active =
                  (forgotStep === "request" && idx === 0) ||
                  (forgotStep === "reset" && (idx === 1 || idx === 2)) ||
                  (forgotStep === "done" && idx === 3);
                return (
                  <div
                    key={step.id}
                    className={`rounded-lg py-1.5 text-center text-[11px] font-bold border ${active
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-slate-50 text-slate-500 border-slate-200"
                      }`}
                  >
                    {step.label}
                  </div>
                );
              })}
            </div>

            {forgotStep === "request" ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Forgot your password?</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Enter your registered institutional email or College ID and we will generate a reset token.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Institutional Email or College ID
                  </label>
                  <input
                    type="text"
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder="student@college.edu or KSR2026001"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={forgotBusy}
                  className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {forgotBusy ? "Generating..." : "Send Verification Code"}
                </button>
              </form>
            ) : forgotStep === "reset" ? (
              <form onSubmit={handleCompleteReset} className="space-y-4">
                {devTokenHint && (
                  <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-xs text-blue-800">
                    Development mode reset token: <code className="font-mono font-bold">{devTokenHint}</code>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Reset Token</label>
                  <input
                    type="text"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={6}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={forgotBusy}
                  className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {forgotBusy ? "Updating..." : "Update Password"}
                </button>
              </form>
            ) : (
              <div className="text-center py-4 space-y-3">
                <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
                <h3 className="text-lg font-bold text-slate-900">Password Updated!</h3>
                <p className="text-xs text-slate-500">
                  Your password has been reset successfully. You can now sign in with your new password.
                </p>
                <button
                  type="button"
                  onClick={closeForgotModal}
                  className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Back to Login
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
