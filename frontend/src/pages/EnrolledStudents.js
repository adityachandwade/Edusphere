import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FiTrash2, FiUsers } from "react-icons/fi";
import { PageHeader, SearchBox, Avatar, EmptyState, userHandle } from "../components/ui";

import { API_URL } from "../apiConfig";
import { useConfirm } from "../context/ConfirmContext";

function EnrolledStudents() {
  const token = localStorage.getItem("token");
  const confirm = useConfirm();
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/enrollments/instructor`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEnrollments(res.data);
      } catch (err) {
        toast.error("Failed to load students");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const handleRemove = async (enrollment) => {
    const name = enrollment.studentId?.name || "this student";
    if (!(await confirm({ title: `Remove ${name}?`, message: "They'll be removed from this course.", confirmLabel: "Remove", danger: true }))) return;
    try {
      await axios.delete(`${API_URL}/api/enrollments/instructor/${enrollment._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Student removed");
      setEnrollments((prev) => prev.filter((en) => en._id !== enrollment._id));
    } catch (err) {
      toast.error("Failed to remove student");
    }
  };

  const q = query.trim().toLowerCase();
  const visible = enrollments.filter((e) =>
    `${e.studentId?.name} ${e.studentId?.username} ${e.courseId?.title}`.toLowerCase().includes(q)
  );

  return (
    <>
      <PageHeader
        title="Enrolled students"
        subtitle="Everyone enrolled in your courses."
        action={<SearchBox value={query} onChange={setQuery} placeholder="Search student or course..." />}
      />

      {loading ? (
        <div className="card p-6 animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-10 bg-slate-100 rounded-xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={FiUsers}
          title={enrollments.length === 0 ? "No students yet" : "No matches"}
          text={
            enrollments.length === 0
              ? "Students will show up here once they enroll in your courses."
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
                  <th className="px-5 py-3 font-semibold">Course</th>
                  <th className="px-5 py-3 font-semibold">Enrolled</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((e) => (
                  <tr key={e._id} className="hover:bg-slate-50/70">
                    <td className="cell-primary px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={e.studentId?.name || "?"} />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800">{e.studentId?.name}</p>
                          <p className="text-xs text-slate-500 break-all">{userHandle(e.studentId)}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Course" className="px-5 py-3">
                      <span className="badge bg-indigo-50 text-indigo-700">{e.courseId?.title}</span>
                    </td>
                    <td data-label="Enrolled" className="px-5 py-3 text-slate-500">
                      {new Date(e.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => handleRemove(e)}
                        className="inline-grid place-items-center w-11 h-11 sm:w-9 sm:h-9 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        aria-label="Remove student"
                      >
                        <FiTrash2 size={16} />
                      </button>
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

export default EnrolledStudents;