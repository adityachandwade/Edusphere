import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import {
  FiPlus, FiEdit2, FiTrash2, FiFileText, FiHelpCircle, FiFolder, FiBookOpen, FiX,
} from "react-icons/fi";
import CourseCard from "../components/CourseCard";
import { PageHeader, SearchBox, EmptyState, CardSkeleton } from "../components/ui";
import { API_URL } from "../apiConfig";
import { SUBJECT_CHOICES } from "../utils/subjects";
import { useConfirm } from "../context/ConfirmContext";

const emptyForm = { title: "", description: "", subject: "", videoUrl: "", resourceLink: "" };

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
  const confirm = useConfirm();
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

  // Prefill the form when ?edit=<id> is present
  useEffect(() => {
    if (editCourseId && courses.length > 0) {
      const found = courses.find((c) => c._id === editCourseId);
      if (found) {
        setEditingCourse(found);
        setShowForm(true);
        setFormData({ ...emptyForm, title: found.title || "", description: found.description || "", subject: found.subject || "" });
        setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      }
    }
  }, [editCourseId, courses]);

  const handleChange = (e) => setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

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
      data.append("subject", formData.subject || "Other");
      if (formData.videoUrl) data.append("videoUrls", JSON.stringify([formData.videoUrl]));
      if (formData.resourceLink) data.append("resourceLinks", JSON.stringify([formData.resourceLink]));

      const headers = { Authorization: `Bearer ${token}` };
      let saved;
      if (editingCourse) {
        saved = await axios.put(`${API_URL}/api/courses/${editingCourse._id}`, data, { headers });
      } else {
        saved = await axios.post(`${API_URL}/api/courses/create`, data, { headers });
      }
      toast.success(`${editingCourse ? "Course updated" : "Course created"} in ${saved.data?.course?.subject || "Other"}`);
      closeForm();
      fetchCourses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error creating/updating course!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirm({ title: "Delete this course?", message: "Its assignments, quizzes, notes and enrollments will be removed too.", confirmLabel: "Delete course", danger: true }))) return;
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
        subtitle="Create courses, upload notes and manage assignments and quizzes."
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
              <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
              <select name="subject" value={formData.subject} onChange={handleChange} required className="input">
                <option value="" disabled>Choose a subject</option>
                {SUBJECT_CHOICES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
              <input name="title" value={formData.title} onChange={handleChange} placeholder="e.g. Class 10 Mathematics" required className="input" />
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

            <p className="md:col-span-2 text-xs text-slate-500">
              The course cover is created automatically from its title. After creating the course, use the
              Materials button on its card to upload notes.
            </p>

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
          action={
            !showForm && (
              <button onClick={() => setShowForm(true)} className="btn-primary">
                <FiPlus size={16} /> New course
              </button>
            )
          }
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
                  <button onClick={() => navigate(`/instructor/materials/${c._id}`)} className="btn-primary !px-3 !py-1.5">
                    <FiFolder size={14} /> Materials
                  </button>
                  <button onClick={() => navigate(`/instructor/courses?edit=${c._id}`)} className="btn-secondary !px-3 !py-1.5">
                    <FiEdit2 size={14} /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(c._id)}
                    className="btn-secondary !px-3 !py-1.5 !text-red-600 hover:!bg-red-50"
                    aria-label="Delete course"
                  >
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