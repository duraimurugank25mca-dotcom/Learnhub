import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Download,
  PlayCircle,
  Video,
} from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { CourseDetail, Lesson } from "../../types";

export const CoursePlayerPage: React.FC = () => {
  const { courseId } = useParams();
  const { showToast } = useToast();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  const flatLessons = useMemo(() => {
    if (!course) return [];
    return course.sections.flatMap((s) => s.lessons);
  }, [course]);

  const loadCourse = async (keepLessonId?: number) => {
    try {
      const res = await api.get<CourseDetail>(`/courses/${courseId}`);
      setCourse(res.data);
      const all = res.data.sections.flatMap((s) => s.lessons);
      if (all.length > 0) {
        const targetId = keepLessonId || res.data.last_lesson_id || all[0].id;
        const found = all.find((l) => l.id === targetId) || all[0];
        setActiveLesson(found);
      }
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourse();
  }, [courseId]);

  const selectLesson = async (lesson: Lesson) => {
    try {
      const res = await api.get<Lesson>(`/lessons/${lesson.id}`);
      setActiveLesson(res.data);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleToggleComplete = async () => {
    if (!activeLesson) return;
    try {
      setMarking(true);
      const nextCompleted = !activeLesson.is_completed;
      const res = await api.post<{
        progress_percent: number;
        is_completed: boolean;
        certificate_code?: string;
      }>(`/lessons/${activeLesson.id}/complete`, {
        is_completed: nextCompleted,
        watched_seconds: activeLesson.duration_seconds,
      });
      showToast(
        nextCompleted ? "Lesson marked as completed!" : "Lesson marked incomplete",
        "success"
      );
      if (res.data.is_completed && res.data.certificate_code) {
        showToast(
          `Congratulations! Course completed! Certificate ${res.data.certificate_code} issued.`,
          "success"
        );
      }
      await loadCourse(activeLesson.id);
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setMarking(false);
    }
  };

  const currentIdx = activeLesson ? flatLessons.findIndex((l) => l.id === activeLesson.id) : -1;
  const prevLesson = currentIdx > 0 ? flatLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < flatLessons.length - 1 ? flatLessons[currentIdx + 1] : null;

  if (loading || !course) {
    return (
      <DashboardLayout title="Course Player">
        <LoadingSpinner label="Loading classroom..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={course.title}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/student/my-courses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Courses</span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="text-xs font-semibold text-slate-600">
            Course Progress: <span className="text-blue-600">{course.progress_percent}%</span>
          </div>
          {course.is_completed && (
            <Link
              to="/student/certificates"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700"
            >
              <Award className="h-3.5 w-3.5" />
              <span>Certificate Unlocked</span>
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video & Lesson Content */}
        <div className="lg:col-span-2 space-y-4">
          {!activeLesson ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-slate-500">
              No lessons are published in this course yet.
            </div>
          ) : (
            <>
              <div className="rounded-2xl bg-slate-900 overflow-hidden shadow-md aspect-video flex items-center justify-center">
                {activeLesson.video_url ? (
                  <video
                    key={activeLesson.id}
                    src={activeLesson.video_url}
                    controls
                    className="w-full h-full"
                  />
                ) : (
                  <div className="text-center text-slate-300 px-6">
                    <Video className="h-12 w-12 mx-auto mb-3 text-blue-400" />
                    <h3 className="text-lg font-bold text-white">{activeLesson.title}</h3>
                    <p className="mt-1 text-xs text-slate-400 max-w-md mx-auto">
                      Video file has not been uploaded for this lesson yet. Review the lesson notes below and mark it completed when done.
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">{activeLesson.title}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Duration: {Math.max(1, Math.round(activeLesson.duration_seconds / 60))} mins
                    </p>
                  </div>
                  <button
                    onClick={handleToggleComplete}
                    disabled={marking}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      activeLesson.is_completed
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                        : "bg-navy-600 text-white hover:bg-blue-600"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {activeLesson.is_completed ? "Completed ✓" : "Mark Lesson Completed"}
                    </span>
                  </button>
                </div>

                {activeLesson.description && (
                  <p className="text-sm text-slate-600 leading-relaxed">{activeLesson.description}</p>
                )}

                {activeLesson.material_url && (
                  <a
                    href={activeLesson.material_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Study Material</span>
                  </a>
                )}

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => prevLesson && selectLesson(prevLesson)}
                    disabled={!prevLesson}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Previous Lesson</span>
                  </button>
                  <button
                    onClick={() => nextLesson && selectLesson(nextLesson)}
                    disabled={!nextLesson}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
                  >
                    <span>Next Lesson</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Curriculum Sidebar */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden h-fit">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-bold text-slate-900">Course Curriculum</h3>
            <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${Math.min(100, course.progress_percent)}%` }}
              />
            </div>
          </div>

          <div className="max-h-[600px] overflow-y-auto divide-y divide-slate-100">
            {course.sections.map((sec, sIdx) => (
              <div key={sec.id}>
                <div className="px-4 py-2.5 bg-slate-50/70 text-xs font-bold text-slate-700">
                  Section {sIdx + 1}: {sec.title}
                </div>
                <div>
                  {sec.lessons.map((les) => {
                    const isActive = activeLesson?.id === les.id;
                    return (
                      <button
                        key={les.id}
                        onClick={() => selectLesson(les)}
                        className={`w-full text-left px-4 py-3 flex items-start gap-2.5 text-xs transition ${
                          isActive
                            ? "bg-blue-50 text-blue-900 font-semibold border-l-4 border-blue-600"
                            : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        {les.is_completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : isActive ? (
                          <PlayCircle className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-4 w-4 text-slate-300 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <div>{les.title}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {Math.max(1, Math.round(les.duration_seconds / 60))}m
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
