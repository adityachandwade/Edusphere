import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiLayers } from "react-icons/fi";
import CourseCard from "../components/CourseCard";
import { PageHeader, SearchBox, EmptyState, CardSkeleton } from "../components/ui";
import { API_URL } from "../apiConfig";
import { useConfirm } from "../context/ConfirmContext";

function MyEnrollments() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const confirm = useConfirm();
  const token = localStorage.getItem("token");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/enrollments/my-courses`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const list = (res.data || []).map((e) => e.courseId || e).filter((c) => c && c.title);
        setCourses(list);
      } catch (err) {
        if (err.response?.status !== 404) toast.error("Failed to load your courses.");
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const handleUnenroll = async (course) => {
    if (!(await confirm({ title: "Unenroll from this course?", message: course.title, confirmLabel: "Unenroll", danger: true }))) return;
    try {
      await axios.delete(`${API_URL}/api/enrollments/${course._id}/unenroll`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Unenrolled");
      setCourses((prev) => prev.filter((c) => c._id !== course._id));
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.msg || "Failed to unenroll");
    }
  };

  const q = query.trim().toLowerCase();
  const visible = courses.filter((c) => `${c.title} ${c.description}`.toLowerCase().includes(q));

  return (
    <>
      <PageHeader
        title="My enrollments"
        subtitle="Courses you've joined."
        action={
          <div className="flex w-full sm:w-auto flex-col sm:flex-row gap-2">
            <SearchBox value={query} onChange={setQuery} placeholder="Search my courses..." />
            <Link to="/courses" className="btn-secondary">Find more courses</Link>
          </div>
        }
      />

      {loading ? (
        <CardSkeleton count={3} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={FiLayers}
          title="You haven't enrolled in any courses yet"
          text="Browse the catalog and join your first course."
          action={<Link to="/courses" className="btn-primary">Browse courses</Link>}
        />
      ) : visible.length === 0 ? (
        <EmptyState icon={FiLayers} title="No matching courses" text={`Nothing matches "${query}".`} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visible.map((course) => (
            <CourseCard
              key={course._id}
              course={course}
              to={`/courses/${course._id}`}
              footer={
                <button
                  onClick={() => handleUnenroll(course)}
                  className="btn-secondary w-full !text-red-600 hover:!bg-red-50"
                >
                  Unenroll
                </button>
              }
            />
          ))}
        </div>
      )}
    </>
  );
}

export default MyEnrollments;