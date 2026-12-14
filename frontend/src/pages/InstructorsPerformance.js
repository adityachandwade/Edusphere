import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { FiBriefcase, FiChevronRight } from "react-icons/fi";
import { PageHeader, SearchBox, Avatar, EmptyState, userHandle } from "../components/ui";
import { chip } from "../components/StudentReport";
import { API_URL } from "../apiConfig";

function InstructorsPerformance() {
  const navigate = useNavigate();
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/performance/instructors`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setInstructors(res.data);
      } catch (err) {
        toast.error("Failed to load instructors");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const q = query.trim().toLowerCase();
  const rows = instructors.filter((i) => `${i.name} ${i.username}`.toLowerCase().includes(q));

  return (
    <>
      <PageHeader
        title="Instructor performance"
        subtitle="Workload, grading and results for each instructor."
        action={<SearchBox value={query} onChange={setQuery} placeholder="Search instructors..." />}
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="card p-5 animate-pulse h-36" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={FiBriefcase}
          title={instructors.length === 0 ? "No instructors yet" : "No matches"}
          text={
            instructors.length === 0
              ? "Add an instructor from Manage users."
              : "Try a different search."
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rows.map((i) => (
            <button
              key={i._id}
              onClick={() => navigate(`/admin/instructors/${i._id}`)}
              className="card p-5 text-left transition-all hover:shadow-md hover:-translate-y-0.5 hover:border-indigo-200"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={i.name} className="w-11 h-11" />
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{i.name}</p>
                    <p className="text-xs text-slate-500 truncate">{userHandle(i)}</p>
                  </div>
                </div>
                <FiChevronRight className="text-slate-300 shrink-0" size={18} />
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 py-2">
                  <p className="text-lg font-bold text-slate-800">{i.courses}</p>
                  <p className="text-[11px] text-slate-500">Courses</p>
                </div>
                <div className="rounded-xl bg-slate-50 py-2">
                  <p className="text-lg font-bold text-slate-800">{i.students}</p>
                  <p className="text-[11px] text-slate-500">Students</p>
                </div>
                <div className={`rounded-xl py-2 ${i.pending > 0 ? "bg-amber-50" : "bg-slate-50"}`}>
                  <p className={`text-lg font-bold ${i.pending > 0 ? "text-amber-700" : "text-slate-800"}`}>{i.pending}</p>
                  <p className="text-[11px] text-slate-500">To grade</p>
                </div>
                <div className={`rounded-xl py-2 ${chip(i.averageGrade)}`}>
                  <p className="text-lg font-bold">{i.averageGrade != null ? `${i.averageGrade}%` : "—"}</p>
                  <p className="text-[11px] opacity-80">Avg grade</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export default InstructorsPerformance;