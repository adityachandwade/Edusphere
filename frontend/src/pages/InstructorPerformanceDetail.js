import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import {
  FiArrowLeft, FiBookOpen, FiUsers, FiClock, FiAward,
  FiFileText, FiSend, FiHelpCircle, FiTrendingUp,
} from "react-icons/fi";
import { Avatar, StatCard, EmptyState, userHandle } from "../components/ui";
import { chip } from "../components/StudentReport";
import { API_URL } from "../apiConfig";

const pctText = (v) => (v != null ? `${v}%` : "—");

function InstructorPerformanceDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/performance/instructors/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load this instructor");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const back = (
    <Link to="/admin/instructors" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 mb-4">
      <FiArrowLeft size={16} /> All instructors
    </Link>
  );

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-16 rounded-2xl bg-slate-200" />
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <>
        {back}
        <div className="card p-10 text-center text-slate-500">{error}</div>
      </>
    );
  }

  return (
    <>
      {back}
      <div className="card p-5 mb-6 flex items-center gap-4">
        <Avatar name={data.instructor.name} className="w-14 h-14 text-xl" />
        <div>
          <h2 className="text-xl font-bold text-slate-800">{data.instructor.name}</h2>
          <p className="text-sm text-slate-500">{userHandle(data.instructor)}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Courses" value={data.courses} icon={FiBookOpen} tone="indigo" />
        <StatCard label="Students" value={data.students} icon={FiUsers} tone="amber" />
        <StatCard label="Waiting to be graded" value={data.pending} icon={FiClock} tone={data.pending > 0 ? "rose" : "green"} />
        <StatCard label="Average grade given" value={pctText(data.averageGrade)} icon={FiAward} tone="violet" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Assignments created" value={data.assignments} icon={FiFileText} tone="sky" />
        <StatCard label="Submissions received" value={data.submissions} icon={FiSend} tone="green" />
        <StatCard label="Quizzes created" value={data.quizzes} icon={FiHelpCircle} tone="amber" />
        <StatCard label="Average quiz score" value={pctText(data.quizAverage)} icon={FiTrendingUp} tone="violet" />
      </div>

      {data.perCourse.length === 0 ? (
        <EmptyState icon={FiBookOpen} title="No courses yet" text="This instructor hasn't created any courses." />
      ) : (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-800">By course</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Course</th>
                  <th className="px-5 py-3 font-semibold">Students</th>
                  <th className="px-5 py-3 font-semibold">Assignments</th>
                  <th className="px-5 py-3 font-semibold">Submissions</th>
                  <th className="px-5 py-3 font-semibold">To grade</th>
                  <th className="px-5 py-3 font-semibold">Avg grade</th>
                  <th className="px-5 py-3 font-semibold">Quizzes</th>
                  <th className="px-5 py-3 font-semibold">Avg quiz</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.perCourse.map((c) => (
                  <tr key={String(c.courseId)}>
                    <td className="px-5 py-3 font-medium text-slate-800">{c.title}</td>
                    <td className="px-5 py-3 text-slate-600">{c.students}</td>
                    <td className="px-5 py-3 text-slate-600">{c.assignments}</td>
                    <td className="px-5 py-3 text-slate-600">{c.submissions}</td>
                    <td className="px-5 py-3">
                      {c.pending > 0 ? (
                        <span className="badge bg-amber-50 text-amber-700">{c.pending}</span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3"><span className={`badge ${chip(c.averageGrade)}`}>{pctText(c.averageGrade)}</span></td>
                    <td className="px-5 py-3 text-slate-600">{c.quizzes}</td>
                    <td className="px-5 py-3"><span className={`badge ${chip(c.quizAverage)}`}>{pctText(c.quizAverage)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

export default InstructorPerformanceDetail;