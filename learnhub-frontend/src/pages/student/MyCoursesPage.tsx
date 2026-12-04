import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, PlayCircle } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { Enrollment } from "../../types";

export const MyCoursesPage: React.FC = () => {
  const { showToast } = useToast();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<Enrollment[]>("/my-courses");
        setEnrollments(res.data);
      } catch (err) {
        showToast(getErrorMessage(err), "error");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <DashboardLayout title="My Courses">
      {loading ? (
        <LoadingSpinner label="Loading your enrolled courses..." />
      ) : enrollments.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No Enrolled Courses Yet"
          description="You are not enrolled in any courses yet. You can still practice Aptitude & Technical tests."
          action={
            <Link
              to="/student/tests"
              className="inline-flex rounded-xl bg-navy-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
            >
              Go to Tests &amp; Assessments
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enrollments.map((enr) => (
            <div
              key={enr.id}
              className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="relative h-40 bg-gradient-to-br from-navy-800 to-blue-700 flex items-center justify-center">
                  {enr.course.thumbnail_url ? (
                    <img
                      src={enr.course.thumbnail_url}
                      alt={enr.course.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <BookOpen className="h-10 w-10 text-white/75" />
                  )}
                  {enr.is_completed && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-bold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Completed
                    </span>
                  )}
                </div>
                <div className="p-5">
                  <div className="text-xs font-semibold text-blue-600">
                    {enr.course.category_name || "Course"}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900 line-clamp-2">
                    {enr.course.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">By {enr.course.instructor_name}</p>

                  <div className="mt-4">
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-600">Progress</span>
                      <span className="text-blue-600">{enr.progress_percent}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${enr.is_completed ? "bg-emerald-500" : "bg-blue-600"
                          }`}
                        style={{ width: `${Math.min(100, enr.progress_percent)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 py-4 border-t border-slate-100">
                <Link
                  to={`/student/learn/${enr.course_id}`}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-navy-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 transition"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>{enr.is_completed ? "Review Course" : "Continue Learning"}</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
