import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { FiPlus, FiEdit2, FiTrash2, FiFileText, FiBookOpen, FiX, FiHelpCircle } from "react-icons/fi";
import CourseCard from "../components/CourseCard";
import { PageHeader, SearchBox, EmptyState, CardSkeleton } from "../components/ui";
import { API_URL } from "../apiConfig";

const emptyForm = { title: "", description: "", thumbnail: null, videoUrl: "", resourceLink: "" };

function ManageCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [query, setQuery] = useState("");

  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const location = useLocation();
  const editCourseId = new URLSearchParams(location.search).get("edit");
  const formRef = useRef(null);

  const fetchCourses = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/api/courses/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCourses(Array.isArray(res.data) ? res.data : res.data?.courses || []);
    } catch (err) {
      toast.error("Failed to load courses!");
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Prefill form when ?edit=<id> is present
  useEffect(() => {
    if (editCourseId && courses.length > 0) {
      const found = courses.find((c) => c._id === editCourseId);
      if (found) {
        setEditingCourse(found);
        setShowForm(true);
        setFormData({ ...emptyForm, title: found.title || "", description: found.description || "" });
        setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      }
    }
  }, [editCourseId, courses]);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files) setFormData((prev) => ({ ...prev, thumbnail: files[0] || null }));
    else setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingCourse(null);
    setFormData(emptyForm);
    if (editCourseId) navigate("/instructor/courses");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;
    setSubmitting(true);
    try {
      const data = new FormData();
      data.append("title", formData.title);
      data.append("description", formData.description);
      if (formData.thumbnail) data.append("thumbnail", formData.thumbnail);
      if (formData.videoUrl) data.append("videoUrls", JSON.stringify([formData.videoUrl]));
      if (formData.resourceLink) data.append("resourceLinks", JSON.stringify([formData.resourceLink]));

      const headers = { Authorization: `Bearer ${token}` };
      if (editingCourse) {
        await axios.put(`${API_URL}/api/courses/${editingCourse._id}`, data, { headers });
        toast.success("Course updated!");
      } else {
        await axios.post(`${API_URL}/api/courses/create`, data, { headers });
        toast.success("Course created!");
      }
      closeForm();
      fetchCourses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error creating/updating course!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this course? Its assignments and enrollments will be removed too.")) return;
    try {
      await axios.delete(`${API_URL}/api/courses/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Course deleted!");
      fetchCourses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete course!");
    }
  };
  const q = query.trim().toLowerCase();
  const visibleCourses = courses.filter((c) => `${c.title} ${c.description}`.toLowerCase().includes(q));
  return (
    <>
      <PageHeader
        title="My courses"
        subtitle="Create courses, edit them and manage their assignments."
        action={
          !showForm && (
            <button onClick={() => setShowForm(true)} className="btn-primary">
              <FiPlus size={16} /> New course
            </button>
          )
        }
      />

      {showForm && (
        <div ref={formRef} className="card p-5 sm:p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-800">
              {editingCourse ? "Edit course" : "New course"}
            </h3>
            <button onClick={closeForm} className="text-slate-400 hover:text-slate-600" aria-label="Close form">
              <FiX size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
              <input name="title" value={formData.title} onChange={handleChange} placeholder="e.g. Intro to Python" required className="input" />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
              <textarea name="description" rows="3" value={formData.description} onChange={handleChange} placeholder="What will students learn?" required className="input" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Video URL (optional)</label>
              <input name="videoUrl" value={formData.videoUrl} onChange={handleChange} placeholder="https://youtube.com/..." className="input" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Resource link (optional)</label>
              <input name="resourceLink" value={formData.resourceLink} onChange={handleChange} placeholder="https://..." className="input" />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Thumbnail {editingCourse && "(leave empty to keep the current one)"}
              </label>
              <input
                type="file"
                name="thumbnail"
                accept="image/*"
                onChange={handleChange}
                className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
              />
            </div>

            <div className="md:col-span-2 flex gap-3">
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Saving..." : editingCourse ? "Update course" : "Create course"}
              </button>
              <button type="button" onClick={closeForm} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}
      {!loading && courses.length > 0 && (
        <div className="mb-4">
          <SearchBox value={query} onChange={setQuery} placeholder="Search your courses..." />
        </div>
      )}
      {loading ? (
        <CardSkeleton count={3} />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={FiBookOpen}
          title="No courses yet"
          text="Create your first course and students can start enrolling."
          action={!showForm && <button onClick={() => setShowForm(true)} className="btn-primary"><FiPlus size={16} /> New course</button>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleCourses.map((c) => (
            <CourseCard
              key={c._id}
              course={c}
              footer={
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => navigate(`/instructor/assignments/${c._id}`)} className="btn-primary !px-3 !py-1.5">
                    <FiFileText size={14} /> Assignments
                  </button>
                  <button onClick={() => navigate(`/instructor/quizzes/${c._id}`)} className="btn-primary !px-3 !py-1.5">
                    <FiHelpCircle size={14} /> Quizzes
                  </button>
                  <button onClick={() => navigate(`/instructor/courses?edit=${c._id}`)} className="btn-secondary !px-3 !py-1.5">
                    <FiEdit2 size={14} /> Edit
                  </button>
                  <button onClick={() => handleDelete(c._id)} className="btn-secondary !px-3 !py-1.5 !text-red-600 hover:!bg-red-50" aria-label="Delete course">
                    <FiTrash2 size={14} />
                  </button>
                </div>
              }
            />
          ))}
        </div>
      )}
      {!loading && courses.length > 0 && visibleCourses.length === 0 && (
        <p className="text-sm text-slate-500 text-center py-10">No courses match "{query}".</p>
      )}
    </>
  );
}

export default ManageCourses;