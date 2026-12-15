import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiBookOpen } from "react-icons/fi";
import CourseCard from "../components/CourseCard";
import { PageHeader, SearchBox, EmptyState, CardSkeleton } from "../components/ui";
import { SUBJECT_LIST, SUBJECT_META } from "../utils/subjects";
import { API_URL } from "../apiConfig";

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });
const subjectOf = (c) => (SUBJECT_LIST.includes(c.subject) ? c.subject : "Other");

function SubjectTile({ subject }) {
  const m = SUBJECT_META[subject] || SUBJECT_META.Other;
  const Icon = m.Icon;
  return (
    <span className={`grid place-items-center w-11 h-11 rounded-2xl shrink-0 ${m.tile}`}>
      {m.glyph ? <span className="text-xl font-semibold leading-none">{m.glyph}</span> : <Icon size={20} />}
    </span>
  );
}

function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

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
  const matching = courses.filter((c) => `${c.title} ${c.description}`.toLowerCase().includes(q));
  const countFor = (s) => (s === "All" ? matching.length : matching.filter((c) => subjectOf(c) === s).length);

  const hasOther = courses.some((c) => subjectOf(c) === "Other");
  const chips = ["All", ...SUBJECT_LIST, ...(hasOther ? ["Other"] : [])];

  const groups = [...SUBJECT_LIST, "Other"]
    .map((s) => ({ subject: s, items: matching.filter((c) => subjectOf(c) === s) }))
    .filter((g) => g.items.length > 0 && (filter === "All" || g.subject === filter));

  return (
    <>
      <PageHeader
        title="Browse courses"
        subtitle="Find a subject and enroll in one tap."
        action={<SearchBox value={query} onChange={setQuery} placeholder="Search courses..." />}
      />

      {!loading && courses.length > 0 && (
        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 mb-6 flex gap-2 overflow-x-auto pb-1">
          {chips.map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                filter === s
                  ? "bg-indigo-600 text-white shadow-[0_8px_16px_-8px_rgba(79,70,229,0.8)]"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {s} <span className={filter === s ? "text-indigo-200" : "text-slate-400"}>{countFor(s)}</span>
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <CardSkeleton />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={FiBookOpen}
          title="No new courses right now"
          text="You've joined everything that's available. Check back later for new courses."
          action={<Link to="/my-enrollments" className="btn-primary">Go to my enrollments</Link>}
        />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={FiBookOpen}
          title="No matching courses"
          text={query ? `Nothing matches "${query}".` : "There are no courses in this subject yet."}
        />
      ) : (
        <div className="space-y-10">
          {groups.map((g) => (
            <section key={g.subject}>
              <div className="flex items-center gap-3 mb-4">
                <SubjectTile subject={g.subject} />
                <div>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">{g.subject}</h3>
                  <p className="text-xs text-slate-500">
                    {g.items.length} course{g.items.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {g.items.map((course) => (
                  <CourseCard
                    key={course._id}
                    course={course}
                    to={`/courses/${course._id}`}
                    footer={
                      <button
                        onClick={() => handleEnroll(course._id)}
                        disabled={enrolling === course._id}
                        className="btn-primary w-full"
                      >
                        {enrolling === course._id ? "Enrolling..." : "Enroll"}
                      </button>
                    }
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export default Courses;