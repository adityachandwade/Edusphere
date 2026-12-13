import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { PageHeader } from "../components/ui";
import StudentReport from "../components/StudentReport";
import { API_URL } from "../apiConfig";

function MyPerformance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/performance/me`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setData(res.data);
      } catch (err) {
        toast.error("Failed to load your performance");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-slate-200" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  return (
    <>
      <PageHeader title="My performance" subtitle="Your grades, quiz scores and progress across all courses." />
      <StudentReport
        data={data}
        emptyTitle="Nothing to show yet"
        emptyText="Enroll in a course and complete some assignments or quizzes to see your progress here."
        emptyAction={<Link to="/courses" className="btn-primary">Browse courses</Link>}
      />
    </>
  );
}

export default MyPerformance;