import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { FiUsers, FiChevronRight } from "react-icons/fi";
import { PageHeader, SearchBox, Avatar, EmptyState, userHandle } from "../components/ui";
import { chip } from "../components/StudentReport";
import { API_URL } from "../apiConfig";

function StudentsPerformance() {
  const navigate = useNavigate();
  const isAdmin = localStorage.getItem("userRole") === "admin";
  const base = isAdmin ? "/admin" : "/instructor";

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("name");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/performance/students`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setStudents(res.data);
      } catch (err) {
        toast.error("Failed to load students");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const q = query.trim().toLowerCase();
  const rows = students
    .filter((s) => `${s.name} ${s.username}`.toLowerCase().includes(q))
    .sort((a, b) => {
      if (sort === "lowest") return (a.overallAverage ?? 101) - (b.overallAverage ?? 101);
      if (sort === "overdue") return (b.missing || 0) - (a.missing || 0);
      return a.name.localeCompare(b.name);
    });

  return (
    <>
      <PageHeader
        title="Student performance"
        subtitle={isAdmin ? "Every student at the centre." : "Students enrolled in your courses."}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <SearchBox value={query} onChange={setQuery} placeholder="Search name or username..." />
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="input !w-auto">
          <option value="name">Sort: name</option>
          <option value="lowest">Sort: lowest average first</option>
          <option value="overdue">Sort: most overdue first</option>
        </select>
      </div>

      {loading ? (
        <div className="card p-6 animate-pulse space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 bg-slate-100 rounded-xl" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={FiUsers}
          title={students.length === 0 ? "No students yet" : "No matches"}
          text={
            students.length === 0
              ? "Students will appear here once they enroll in a course."
              : "Try a different search."
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-cards min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Courses</th>
                  <th className="px-5 py-3 font-semibold">Assignments</th>
                  <th className="px-5 py-3 font-semibold">Quizzes</th>
                  <th className="px-5 py-3 font-semibold">Completion</th>
                  <th className="px-5 py-3 font-semibold">Overdue</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((s) => (
                  <tr
                    key={s._id}
                    onClick={() => navigate(`${base}/students/${s._id}`)}
                    className="cursor-pointer hover:bg-slate-50/70 active:bg-slate-100"
                  >
                    <td className="cell-primary px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800">{s.name}</p>
                          <p className="text-xs text-slate-500 break-all">
                            {userHandle(s)}
                            {s.studentClass ? ` · ${s.studentClass}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Courses" className="px-5 py-3 text-slate-600">{s.courses ?? 0}</td>
                    <td data-label="Assignments" className="px-5 py-3">
                      <span className={`badge ${chip(s.overallAverage)}`}>
                        {s.overallAverage != null ? `${s.overallAverage}%` : "—"}
                      </span>
                    </td>
                    <td data-label="Quizzes" className="px-5 py-3">
                      <span className={`badge ${chip(s.quizAverage)}`}>
                        {s.quizAverage != null ? `${s.quizAverage}%` : "—"}
                      </span>
                    </td>
                    <td data-label="Completion" className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-indigo-500" style={{ width: `${s.completion || 0}%` }} />
                        </div>
                        <span className="text-xs text-slate-500">{s.completion || 0}%</span>
                      </div>
                    </td>
                    <td data-label="Overdue" className="px-5 py-3">
                      {s.missing > 0 ? (
                        <span className="badge bg-rose-50 text-rose-700">{s.missing} overdue</span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-300 hidden md:table-cell">
                      <FiChevronRight size={18} />
                    </td>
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

export default StudentsPerformance;