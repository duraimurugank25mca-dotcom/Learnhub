import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, GraduationCap, Printer } from "lucide-react";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useToast } from "../../context/ToastContext";
import { api, getErrorMessage } from "../../services/api";
import { Certificate } from "../../types";

export const CertificatesPage: React.FC = () => {
  const { showToast } = useToast();
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<Certificate[]>("/certificates");
        setCerts(res.data);
      } catch (err) {
        showToast(getErrorMessage(err), "error");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <DashboardLayout title="My Certificates">
      {loading ? (
        <LoadingSpinner label="Loading certificates..." />
      ) : certs.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No Certificates Yet"
          description="Complete 100% of lessons in any enrolled course to earn your verified completion certificate."
          action={
            <Link
              to="/student/my-courses"
              className="inline-flex rounded-xl bg-navy-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
            >
              Go to My Courses
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {certs.map((cert) => (
            <div
              key={cert.id}
              className="rounded-2xl bg-white border-2 border-blue-200 p-7 shadow-sm relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-navy-700 font-extrabold text-sm">
                  <GraduationCap className="h-5 w-5 text-blue-600" />
                  <span>LEARNHUB CERTIFICATE</span>
                </div>
                <button
                  onClick={() => window.print()}
                  className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
              </div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Presented to</p>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-1">{cert.student_name}</h2>
              <p className="text-xs text-blue-600 font-semibold">{cert.college_name}</p>

              <p className="mt-4 text-sm text-slate-600">
                For successfully completing all requirements of the course:
              </p>
              <h3 className="mt-1 text-lg font-bold text-navy-800">{cert.course_title}</h3>
              <p className="text-xs text-slate-500 mt-1">Instructor: {cert.instructor_name}</p>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Issued: {new Date(cert.issued_at).toLocaleDateString()}</span>
                <span className="font-mono font-bold text-slate-700">{cert.certificate_code}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
