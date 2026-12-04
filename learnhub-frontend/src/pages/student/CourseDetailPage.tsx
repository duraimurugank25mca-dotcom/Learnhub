import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BookOpen, CheckCircle2, Clock, Layers, Lock, PlayCircle, UserCheck } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { CourseDetail } from "../../types";

export const CourseDetailPage: React.FC = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await api.get<CourseDetail>(`/courses/${courseId}`);
        setCourse(res.data);
      } catch (err) {
        showToast(getErrorMessage(err), "error");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [courseId]);

  const handleEnroll = async () => {
    if (!course) return;
    try {
      setEnrolling(true);
      await api.post(`/courses/${course.id}/enroll`);
      showToast("Enrolled successfully!", "success");
      navigate(`/student/learn/${course.id}`);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setEnrolling(false);
    }
  };

  if (loading || !course) {
    return (
      <DashboardLayout title="Course Details">
        <LoadingSpinner label="Loading course curriculum..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={course.title}>
      <div className="space-y-6">
        {/* Hero */}
        <div className="rounded-2xl bg-navy-900 text-white p-6 sm:p-8 shadow-md grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-blue-500/30 px-3 py-1 text-blue-100">
                {course.category_name || "Course"}
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1">{course.level}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{course.title}</h1>
            {course.subtitle && <p className="text-sm text-blue-100">{course.subtitle}</p>}
            <p className="text-sm text-slate-300 leading-relaxed">{course.description}</p>

            <div className="pt-2 flex flex-wrap items-center gap-5 text-xs text-blue-100">
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="h-4 w-4" />
                Instructor: <strong>{course.instructor_name}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-4 w-4" />
                {course.section_count} sections • {course.lesson_count} lessons
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {course.duration_minutes} mins
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-white text-slate-900 p-5 shadow-lg space-y-4">
            {course.thumbnail_url ? (
              <img
                src={course.thumbnail_url}
                alt={course.title}
                className="h-36 w-full rounded-xl object-cover"
              />
            ) : (
              <div className="h-36 w-full rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                <BookOpen className="h-10 w-10" />
              </div>
            )}

            {course.is_enrolled ? (
              <button
                onClick={() => navigate(`/student/learn/${course.id}`)}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 transition"
              >
                Continue Learning ({course.progress_percent}%)
              </button>
            ) : (
              <button
                onClick={handleEnroll}
                disabled={enrolling}
                className="w-full rounded-xl bg-navy-600 py-3 text-sm font-bold text-white hover:bg-blue-600 transition disabled:opacity-50"
              >
                {enrolling ? "Enrolling..." : "Enroll in Course"}
              </button>
            )}
          </div>
        </div>

        {/* Preview Video Modal */}
        {previewUrl && (
          <div className="rounded-2xl bg-black p-4 shadow-md">
            <div className="flex justify-between items-center text-white mb-2 text-sm">
              <span>Lesson Preview</span>
              <button onClick={() => setPreviewUrl(null)} className="text-xs underline">
                Close Preview
              </button>
            </div>
            <video src={previewUrl} controls autoPlay className="w-full max-h-[400px] rounded-xl" />
          </div>
        )}

        {/* Objectives */}
        {course.learning_objectives.length > 0 && (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4">What You'll Learn</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {course.learning_objectives.map((obj, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Curriculum */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Course Curriculum</h2>
          <div className="space-y-4">
            {course.sections.map((sec, sIdx) => (
              <div key={sec.id} className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="bg-slate-50 px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-blue-600">Section {sIdx + 1}</span>
                    <h3 className="text-sm font-bold text-slate-900">{sec.title}</h3>
                  </div>
                  <span className="text-xs text-slate-500">{sec.lessons.length} lessons</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {sec.lessons.map((les) => (
                    <div key={les.id} className="px-5 py-3 flex items-center justify-between gap-4 text-sm">
                      <div className="flex items-center gap-3">
                        {les.is_preview || course.is_enrolled ? (
                          <PlayCircle className="h-4 w-4 text-blue-600 shrink-0" />
                        ) : (
                          <Lock className="h-4 w-4 text-slate-400 shrink-0" />
                        )}
                        <span className="text-slate-800 font-medium">{les.title}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        {les.is_preview && les.video_url && (
                          <button
                            onClick={() => setPreviewUrl(les.video_url || null)}
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            Preview
                          </button>
                        )}
                        <span>{Math.max(1, Math.round(les.duration_seconds / 60))}m</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
