import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { FiArrowLeft } from "react-icons/fi";
import { Avatar, userHandle } from "../components/ui";
import StudentReport from "../components/StudentReport";
import { API_URL } from "../apiConfig";

function StudentPerformanceDetail() {
  const { id } = useParams();
  const base = localStorage.getItem("userRole") === "admin" ? "/admin" : "/instructor";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/performance/students/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load this student");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const back = (
    <Link to={`${base}/students`} className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 mb-4">
      <FiArrowLeft size={16} /> All students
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
        <Avatar name={data.student.name} className="w-14 h-14 text-xl" />
        <div>
          <h2 className="text-xl font-bold text-slate-800">{data.student.name}</h2>
          <p className="text-sm text-slate-500">
            {userHandle(data.student)}
            {data.student.studentClass ? ` · ${data.student.studentClass}` : ""}
          </p>
        </div>
      </div>
      <StudentReport
        data={data}
        emptyTitle="No data yet"
        emptyText="This student isn't enrolled in any of your courses yet."
      />
    </>
  );
}

export default StudentPerformanceDetail;