import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Briefcase,
  Building2,
  ClipboardCheck,
  Cloud,
  Code2,
  Database,
  FileText,
  Globe,
  GraduationCap,
  PlayCircle,
  Sparkles,
  Users,
} from "lucide-react";
import { api } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { getHomeDashboard } from "../../components/auth/ProtectedRoute";
import { Category, College } from "../../types";

const FEATURE_CARDS = [
  {
    title: "Multi-College Isolation",
    description:
      "Dedicated student portals for KSR, JKKM, JKKN, and 3,000+ Tamil Nadu campuses managed from a single central hub.",
    icon: Building2,
    iconBg: "bg-indigo-50 text-indigo-600",
  },
  {
    title: "Structured Video Courses",
    description:
      "Sectioned lessons, downloadable study PDFs, progress tracking, and verified completion certificates.",
    icon: PlayCircle,
    iconBg: "bg-violet-50 text-violet-600",
  },
  {
    title: "Timed Assessments",
    description:
      "Aptitude, logical reasoning, verbal, and coding exams with instant analytics and answer review.",
    icon: ClipboardCheck,
    iconBg: "bg-amber-50 text-amber-600",
  },
  {
    title: "Graduate Resume Builder",
    description:
      "Live split-screen editor with Modern, Classic, and Minimal templates ready for A4 PDF export.",
    icon: FileText,
    iconBg: "bg-emerald-50 text-emerald-600",
  },
];

const FALLBACK_CATEGORIES = [
  { name: "Programming", count: 24, icon: Code2, color: "bg-indigo-50 text-indigo-600" },
  { name: "Web Development", count: 18, icon: Globe, color: "bg-violet-50 text-violet-600" },
  { name: "Database & SQL", count: 12, icon: Database, color: "bg-sky-50 text-sky-600" },
  { name: "Cloud Computing", count: 10, icon: Cloud, color: "bg-cyan-50 text-cyan-600" },
  { name: "Data Analytics", count: 14, icon: BarChart3, color: "bg-emerald-50 text-emerald-600" },
  { name: "Artificial Intelligence", count: 11, icon: BrainCircuit, color: "bg-purple-50 text-purple-600" },
  { name: "Soft Skills", count: 15, icon: Users, color: "bg-amber-50 text-amber-600" },
  { name: "Interview Prep", count: 16, icon: Briefcase, color: "bg-rose-50 text-rose-600" },
];

export const LandingPage: React.FC = () => {
  const { user, setSelectedCollege } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [heroImgError, setHeroImgError] = useState(false);

  useEffect(() => {
    api
      .get<Category[]>("/categories")
      .then((res) => setCategories(res.data))
      .catch(() => {});
    api
      .get<College[]>("/colleges")
      .then((res) => setColleges(res.data))
      .catch(() => {});
  }, []);

  const handleAdminPortal = () => {
    if (user) {
      navigate(getHomeDashboard(user.role));
      return;
    }
    navigate("/superadmin/login");
  };

  const categoryCards =
    categories.length >= 4
      ? categories.slice(0, 8).map((cat, idx) => {
          const fallback = FALLBACK_CATEGORIES[idx % FALLBACK_CATEGORIES.length];
          return {
            name: cat.name,
            count: cat.course_count || fallback.count,
            icon: fallback.icon,
            color: fallback.color,
          };
        })
      : FALLBACK_CATEGORIES;

  return (
    <div id="home" className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl brand-gradient text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                LearnHub
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                Learn • Practice • Grow
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#home" className="hover:text-indigo-600 transition-colors">
              Home
            </a>
            <a href="#features" className="hover:text-indigo-600 transition-colors">
              Features
            </a>
            <a href="#courses" className="hover:text-indigo-600 transition-colors">
              Courses
            </a>
            <a href="#about" className="hover:text-indigo-600 transition-colors">
              About
            </a>
            <a href="#contact" className="hover:text-indigo-600 transition-colors">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to={getHomeDashboard(user.role)}
                className="inline-flex items-center gap-1.5 rounded-xl brand-gradient px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/select-college"
                  className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  Select College
                </Link>
                <Link
                  to="/select-college"
                  className="inline-flex items-center gap-1.5 rounded-xl brand-gradient px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
                >
                  <span>Login</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#f8f7ff] via-white to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-brand-100 px-3.5 py-1 text-xs font-semibold text-indigo-700 mb-5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <span>Centralized Multi-College LMS</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
              One unified campus for courses, assessments, and career readiness.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              LearnHub connects partner colleges like KSR, JKKM, JKKN, and campuses across Tamil Nadu with industry-aligned courses, timed mock exams, and an ATS-ready resume builder—all under one roof.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/select-college"
                className="inline-flex items-center gap-2 rounded-xl brand-gradient px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:opacity-95 transition"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#courses"
                className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
              >
                Explore Courses
              </a>
            </div>

            <div className="mt-10 pt-8 border-t border-slate-100 grid grid-cols-3 gap-6 max-w-lg">
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">15,400+</div>
                <div className="text-xs font-medium text-slate-500 mt-1">Active Students</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">120+</div>
                <div className="text-xs font-medium text-slate-500 mt-1">Curated Courses</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">94%</div>
                <div className="text-xs font-medium text-slate-500 mt-1">Placement Readiness</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-gradient-to-br from-[#ede9fe] via-[#f5f3ff] to-[#e0e7ff] p-4 sm:p-6 shadow-sm border border-indigo-100/80">
              <div className="rounded-2xl bg-white overflow-hidden shadow-sm border border-white">
                {!heroImgError ? (
                  <img
                    src="/images/hero-illustration.jpg"
                    alt="Students learning and collaborating on LearnHub"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-72 sm:h-80 object-cover"
                  />
                ) : (
                  <div className="w-full h-72 sm:h-80 flex flex-col items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50 p-6 text-center">
                    <GraduationCap className="h-16 w-16 text-indigo-600 mb-3" />
                    <div className="text-lg font-bold text-slate-900">Achieve Success Online</div>
                    <p className="text-xs text-slate-500 mt-1">Courses • Mock Tests • ATS Resumes</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Built for modern colleges and ambitious students
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-500">
              Centralized administration meets personalized student learning paths.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all"
                >
                  <div
                    className={`h-11 w-11 rounded-xl flex items-center justify-center mb-5 ${card.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{card.title}</h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
                    {card.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Explore Course Categories */}
      <section id="courses" className="py-16 bg-[#f8f9fc] border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Explore Course Categories
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Job-ready tracks curated for engineering, arts, and science undergraduates.
              </p>
            </div>
            <Link
              to="/select-college"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <span>View Full Catalog</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categoryCards.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.name}
                  to="/select-college"
                  className="group rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm hover:shadow-md hover:border-indigo-200 transition flex items-center gap-3.5"
                >
                  <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${cat.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition truncate">
                      {cat.name}
                    </div>
                    <div className="text-xs text-slate-500">{cat.count} Courses</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section id="about" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl brand-gradient p-8 sm:p-12 text-white shadow-xl shadow-indigo-500/15 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Ready to launch your campus learning journey?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-indigo-100 max-w-2xl">
                Select your college to sign in as a student, or access the Central Super Admin console.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/select-college"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 hover:bg-indigo-50 transition shadow-sm"
              >
                <span>Select Your College</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleAdminPortal}
                className="inline-flex items-center rounded-xl bg-white/15 border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/25 transition"
              >
                Admin Portal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="mt-auto bg-navy-900 text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg brand-gradient text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">LearnHub</div>
              <div className="text-[11px] text-slate-400">Learn • Practice • Grow</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <a href="#features" className="hover:text-white transition">
              Features
            </a>
            <a href="#courses" className="hover:text-white transition">
              Courses
            </a>
            <Link to="/select-college" className="hover:text-white transition">
              Partner Colleges
            </Link>
            <a href="mailto:support@learnhub.edu.in" className="hover:text-white transition">
              support@learnhub.edu.in
            </a>
          </div>

          <div className="text-xs text-slate-400">
            © {new Date().getFullYear()} LearnHub LMS. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};
