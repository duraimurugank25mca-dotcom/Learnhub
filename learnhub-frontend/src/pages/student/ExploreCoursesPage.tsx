import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Clock, Layers, Search, UserCheck } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { Category, Course } from "../../types";

export const ExploreCoursesPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("");
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<number | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCat) params.set("category_id", selectedCat);
      if (search.trim()) params.set("search", search.trim());
      const [cRes, catRes] = await Promise.all([
        api.get<Course[]>(`/courses?${params.toString()}`),
        api.get<Category[]>("/categories"),
      ]);
      setCourses(cRes.data);
      setCategories(catRes.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [selectedCat]);

  const handleEnroll = async (courseId: number) => {
    try {
      setEnrollingId(courseId);
      await api.post(`/courses/${courseId}/enroll`);
      showToast("Enrolled in course! Happy learning.", "success");
      navigate(`/student/learn/${courseId}`);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <DashboardLayout title="Explore Courses">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              placeholder="Search courses, instructors, skills..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm"
            />
          </div>
          <select
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <button
            onClick={load}
            className="rounded-xl bg-navy-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600"
          >
            Search
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading course marketplace..." />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No Courses Found"
          description="Try clearing your search or selecting a different category."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <div
              key={course.id}
              className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col justify-between"
            >
              <div>
                <Link to={`/student/courses/${course.id}`} className="block relative h-44 bg-gradient-to-br from-navy-800 to-blue-700">
                  {course.thumbnail_url ? (
                    <img
                      src={course.thumbnail_url}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center text-white/80 p-4 text-center">
                      <BookOpen className="h-10 w-10 mb-2" />
                      <span className="text-xs font-semibold uppercase tracking-wider">
                        {course.category_name || "LearnHub Course"}
                      </span>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-bold text-navy-800 shadow-sm">
                    {course.level}
                  </span>
                </Link>

                <div className="p-5">
                  <div className="text-xs font-semibold text-blue-600">
                    {course.category_name || "Skill Course"}
                  </div>
                  <Link
                    to={`/student/courses/${course.id}`}
                    className="mt-1 block text-base font-bold text-slate-900 hover:text-blue-700 line-clamp-2"
                  >
                    {course.title}
                  </Link>
                  <p className="mt-1.5 text-xs text-slate-500 line-clamp-2">
                    {course.subtitle || course.description}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
                    <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                    <span>{course.instructor_name}</span>
                  </div>

                  <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5" />
                      {course.lesson_count} lessons
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {course.duration_minutes} mins
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-5 py-4 border-t border-slate-100 flex items-center gap-2.5">
                <Link
                  to={`/student/courses/${course.id}`}
                  className="flex-1 rounded-xl border border-slate-200 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Details
                </Link>
                {course.is_enrolled ? (
                  <Link
                    to={`/student/learn/${course.id}`}
                    className="flex-1 rounded-xl bg-emerald-600 py-2 text-center text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Continue
                  </Link>
                ) : (
                  <button
                    onClick={() => handleEnroll(course.id)}
                    disabled={enrollingId === course.id}
                    className="flex-1 rounded-xl bg-navy-600 py-2 text-xs font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
                  >
                    {enrollingId === course.id ? "Enrolling..." : "Enroll Free"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
