import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Check,
  GraduationCap,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { api, getErrorMessage } from "../../services/api";
import { College } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { getHomeDashboard } from "../../components/auth/ProtectedRoute";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";

const BADGE_PALETTES = [
  "bg-blue-50 text-blue-700",
  "bg-purple-50 text-purple-700",
  "bg-cyan-50 text-cyan-700",
  "bg-emerald-50 text-emerald-700",
];

export const CollegeSelectPage: React.FC = () => {
  const [colleges, setColleges] = useState<College[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [pickedCollege, setPickedCollege] = useState<College | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(24);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);
  const { setSelectedCollege, selectedCollege, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate(getHomeDashboard(user.role), { replace: true });
      return;
    }
    if (selectedCollege) {
      setPickedCollege(selectedCollege);
    }
    const fetchColleges = async () => {
      try {
        setLoading(true);
        const res = await api.get<College[]>("/colleges");
        setColleges(res.data);
        if (!selectedCollege && res.data.length > 0) {
          setPickedCollege(res.data[0]);
        }
      } catch (err) {
        setError(getErrorMessage(err, "Unable to load institutions."));
      } finally {
        setLoading(false);
      }
    };
    fetchColleges();
  }, [user, navigate, selectedCollege]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredColleges = useMemo(() => {
    if (!trimmedQuery) {
      return colleges.slice(0, 4);
    }
    const matches = colleges.filter((college) => {
      const name = college.name.toLowerCase();
      const code = college.code.toLowerCase();
      const address = (college.address ?? "").toLowerCase();
      return name.includes(trimmedQuery) || code.includes(trimmedQuery) || address.includes(trimmedQuery);
    });
    matches.sort((a, b) => {
      const aCodeExact = a.code.toLowerCase() === trimmedQuery ? 0 : 1;
      const bCodeExact = b.code.toLowerCase() === trimmedQuery ? 0 : 1;
      if (aCodeExact !== bCodeExact) return aCodeExact - bCodeExact;
      const aStarts = a.name.toLowerCase().startsWith(trimmedQuery) ? 0 : 1;
      const bStarts = b.name.toLowerCase().startsWith(trimmedQuery) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return a.name.localeCompare(b.name);
    });
    return matches;
  }, [colleges, trimmedQuery]);

  const visibleColleges = useMemo(
    () => filteredColleges.slice(0, visibleLimit),
    [filteredColleges, visibleLimit]
  );

  const getBadgeText = (college: College) => {
    if (college.code.length <= 5 && !college.code.includes("-")) {
      return college.code;
    }
    const letters = college.name
      .split(/\s+/)
      .filter((w) => w.length > 0 && !["of", "and", "for", "the", "in", "to"].includes(w.toLowerCase()))
      .map((w) => w[0].toUpperCase())
      .join("")
      .slice(0, 4);
    return letters || college.code.slice(0, 4);
  };

  const handleContinueToLogin = () => {
    if (!pickedCollege) return;
    setSelectedCollege(pickedCollege);
    navigate("/login-type");
  };

  const handleCentralAdminLogin = () => {
    const fallbackCollege = pickedCollege || colleges[0];
    if (fallbackCollege) {
      setSelectedCollege(fallbackCollege);
      navigate("/login?type=admin");
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Brand Panel */}
      <aside className="lg:col-span-5 bg-[#0B1739] text-white p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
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

          <div className="mt-10 sm:mt-14">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.15]">
              Your Campus
              <br />
              Career Launchpad
            </h1>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed max-w-md">
              Connect with your institution&apos;s courses, placement assessments, and verified resume tools in one unified portal.
            </p>
          </div>

          {/* Illustration Card */}
          <div className="mt-8 rounded-2xl bg-white/10 border border-white/10 p-3 backdrop-blur-sm overflow-hidden max-w-md">
            {!heroImgError ? (
              <img
                src="/images/hero-students.png"
                alt="Students collaborating on campus portal"
                onError={() => setHeroImgError(true)}
                className="w-full h-48 object-cover rounded-xl bg-slate-100"
              />
            ) : (
              <div className="w-full h-48 rounded-xl bg-[#13224d] flex flex-col items-center justify-center text-center p-6">
                <GraduationCap className="h-10 w-10 text-blue-400 mb-2" />
                <p className="text-xs font-medium text-slate-200">
                  Unified Campus Learning &amp; Placement Portal
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Stats */}
        <div className="mt-10 pt-6 border-t border-white/10 grid grid-cols-3 gap-4 max-w-md">
          <div>
            <div className="text-xl font-extrabold text-white">50+</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Partner Colleges</div>
          </div>
          <div>
            <div className="text-xl font-extrabold text-white">120K+</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Active Students</div>
          </div>
          <div>
            <div className="text-xl font-extrabold text-white">94%</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Placement Ready</div>
          </div>
        </div>
      </aside>

      {/* Right Selection Panel */}
      <main className="lg:col-span-7 bg-[#F8FAFC] flex flex-col justify-center px-6 sm:px-10 lg:px-14 py-10">
        <div className="max-w-xl w-full mx-auto">
          <div className="flex items-center justify-between gap-3 mb-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
              <Building2 className="h-3.5 w-3.5" />
              Step 1 of 3 · Institution Access
            </span>

            <button
              type="button"
              onClick={handleCentralAdminLogin}
              disabled={colleges.length === 0}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition disabled:opacity-50"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
              <span>Central Admin</span>
            </button>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Select your college
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Choose your affiliated campus to continue to the student or central admin login portal.
          </p>

          {/* Search Bar */}
          <div className="mt-6 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleLimit(24);
              }}
              placeholder="Search by college name, code, or city..."
              aria-label="Search college name"
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setVisibleLimit(24);
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* College List */}
          <div className="mt-5">
            {loading ? (
              <LoadingSpinner label="Loading participating colleges..." />
            ) : error ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-5 text-center">
                <p className="text-sm font-medium text-rose-800">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Retry
                </button>
              </div>
            ) : filteredColleges.length === 0 ? (
              <div className="rounded-xl bg-white border border-slate-200 p-8 text-center">
                <Search className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-slate-900">No Matching College Found</h3>
                <p className="mt-1 text-xs text-slate-500">
                  No institution matched &ldquo;{searchQuery.trim()}&rdquo;. Try another name or code.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mt-3 rounded-lg bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Clear Search
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {visibleColleges.map((college, idx) => {
                  const isSelected = pickedCollege?.id === college.id;
                  const badgeTone = BADGE_PALETTES[idx % BADGE_PALETTES.length];
                  return (
                    <button
                      key={college.id}
                      type="button"
                      onClick={() => setPickedCollege(college)}
                      className={`w-full text-left rounded-xl bg-white px-4 py-3.5 transition-all flex items-center justify-between gap-3 ${isSelected
                        ? "border-2 border-blue-600 shadow-sm ring-4 ring-blue-500/10"
                        : "border border-slate-200 hover:border-blue-300 hover:shadow-sm"
                        }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {college.logo_url ? (
                          <img
                            src={college.logo_url}
                            alt={college.name}
                            className="h-11 w-11 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div
                            className={`h-11 w-11 rounded-xl flex items-center justify-center font-extrabold text-xs tracking-tight shrink-0 ${badgeTone}`}
                          >
                            {getBadgeText(college)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {college.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 truncate">
                            <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                            <span className="truncate">
                              {college.address || "Tamil Nadu"} · {college.code}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div
                        className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 transition ${isSelected
                          ? "bg-blue-600 text-white"
                          : "border-2 border-slate-300 bg-white"
                          }`}
                      >
                        {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}

                {filteredColleges.length > visibleLimit && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((prev) => prev + 24)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Show More ({filteredColleges.length - visibleLimit} remaining)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Bottom Action Row */}
          <div className="mt-6 pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-500 truncate">
              {pickedCollege ? (
                <>
                  Selected: <strong className="text-slate-900">{pickedCollege.name}</strong>
                </>
              ) : (
                "Select a college to continue"
              )}
            </div>

            <button
              type="button"
              onClick={handleContinueToLogin}
              disabled={!pickedCollege}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition disabled:opacity-50 shrink-0"
            >
              <span>Select College</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
