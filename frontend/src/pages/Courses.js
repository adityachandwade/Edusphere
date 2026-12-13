import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiBookOpen } from "react-icons/fi";
import CourseCard from "../components/CourseCard";
import { PageHeader, SearchBox, EmptyState, CardSkeleton } from "../components/ui";
import { API_URL } from "../apiConfig";

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const headers = authHeaders();
        const [all, mine] = await Promise.all([
          axios.get(`${API_URL}/api/courses`, { headers }),
          axios.get(`${API_URL}/api/enrollments/my-courses`, { headers }),
        ]);
        const allCourses = Array.isArray(all.data) ? all.data : all.data.courses || [];
        const enrolledIds = new Set(
          (mine.data || []).map((e) => String(e.courseId?._id || e.courseId))
        );
        setCourses(allCourses.filter((c) => !enrolledIds.has(String(c._id))));
      } catch (err) {
        console.error("Error loading courses:", err);
        toast.error("Failed to load courses");
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleEnroll = async (courseId) => {
    try {
      setEnrolling(courseId);
      await axios.post(
        `${API_URL}/api/enrollments/courses/${courseId}/enroll`,
        {},
        { headers: authHeaders() }
      );
      toast.success("Enrolled! Find it under My Enrollments.");
      setCourses((prev) => prev.filter((c) => c._id !== courseId));
    } catch (err) {
      toast.error(err.response?.data?.message || "Enrollment failed");
      if (err.response?.status === 400) {
        setCourses((prev) => prev.filter((c) => c._id !== courseId));
      }
    } finally {
      setEnrolling(null);
    }
  };

  const q = query.trim().toLowerCase();
  const visible = courses.filter((c) =>
    `${c.title} ${c.description}`.toLowerCase().includes(q)
  );

  return (
    <>
      <PageHeader
        title="Browse courses"
        subtitle="Find something new to learn and enroll in one click."
        action={<SearchBox value={query} onChange={setQuery} placeholder="Search courses..." />}
      />

      {loading ? (
        <CardSkeleton />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={FiBookOpen}
          title="No new courses right now"
          text="You've joined everything that's available. Check back later for new courses."
          action={<Link to="/my-enrollments" className="btn-primary">Go to my enrollments</Link>}
        />
      ) : visible.length === 0 ? (
        <EmptyState icon={FiBookOpen} title="No matching courses" text={`Nothing matches "${query}".`} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visible.map((course) => (
            <CourseCard
              key={course._id}
              course={course}
              footer={
                <div className="flex gap-2">
                  <Link to={`/courses/${course._id}`} className="btn-secondary flex-1">
                    Details
                  </Link>
                  <button
                    onClick={() => handleEnroll(course._id)}
                    disabled={enrolling === course._id}
                    className="btn-primary flex-1"
                  >
                    {enrolling === course._id ? "Enrolling..." : "Enroll"}
                  </button>
                </div>
              }
            />
          ))}
        </div>
      )}
    </>
  );
}

export default Courses;