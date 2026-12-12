import { API_URL } from "../apiConfig";
// src/pages/ManageCourses.js
import React, { useEffect, useState, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import FeatureLayout from "../layouts/FeatureLayout";
import { toast } from "react-toastify";

function ManageCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    thumbnail: null, // file only
    videoUrl: "",
    resourceLink: "",
  });

  const token = localStorage.getItem("token");
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const editCourseId = queryParams.get("edit");

  // ✅ Fetch instructor's own courses
  const fetchCourses = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/api/courses/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Backend returns array directly (no success field)
      if (Array.isArray(res.data)) {
        setCourses(res.data);
      } else if (res.data.success && res.data.courses) {
        setCourses(res.data.courses);
      } else {
        setCourses([]);
      }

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

  // ✅ Prefill form in edit mode
  useEffect(() => {
    if (editCourseId && courses.length > 0) {
      const found = courses.find((c) => c._id === editCourseId);
      if (found) {
        setEditingCourse(found);
        setFormData({
          title: found.title || "",
          description: found.description || "",
          thumbnail: null,
          videoUrl: "",
          resourceLink: "",
        });
      }
    }
  }, [editCourseId, courses]);

  // ✅ Input Handler
  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files) {
      setFormData((prev) => ({ ...prev, thumbnail: files[0] }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  // ✅ Create / Update Course
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;

    setSubmitting(true);

    try {
      const data = new FormData();
      data.append("title", formData.title);
      data.append("description", formData.description);

      if (formData.thumbnail) {
        data.append("thumbnail", formData.thumbnail);
      }

      if (formData.videoUrl) {
        data.append("videoUrls", JSON.stringify([formData.videoUrl]));
      }
      if (formData.resourceLink) {
        data.append("resourceLinks", JSON.stringify([formData.resourceLink]));
      }

      if (editingCourse) {
        await axios.put(
          `${API_URL}/api/courses/${editingCourse._id}`,
          data,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );
        toast.success("Course updated!");
      } else {
        await axios.post(`${API_URL}/api/courses/create`, data, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        });
        toast.success("Course created!");
      }

      setEditingCourse(null);
      setFormData({
        title: "",
        description: "",
        thumbnail: null,
        videoUrl: "",
        resourceLink: "",
      });
      fetchCourses();
      navigate("/instructor/courses");
    } catch (err) {
      toast.error("Error creating/updating course!");
    } finally {
      setSubmitting(false);
    }
  };

  // ✅ Edit
  const handleEdit = (course) => {
    navigate(`/instructor/courses?edit=${course._id}`);
  };

  // ✅ Delete
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this course?")) return;
    try {
      await axios.delete(`${API_URL}/api/courses/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Course deleted!");
      fetchCourses();
    } catch (err) {
      toast.error("Failed to delete course!");
    }
  };

  return (
    <FeatureLayout showBackButton>
      <h2 className="text-2xl font-bold mb-4">📘 Manage Courses</h2>

      {/* Course Form */}
      <div className="bg-white p-6 rounded-xl shadow-md mb-6">
        <h3 className="text-lg font-semibold mb-3">
          {editingCourse ? "Edit Course" : "Add New Course"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="text" name="title" placeholder="Course Title" value={formData.title} onChange={handleChange} required className="border rounded-lg p-2 w-full" />

          <textarea name="description" placeholder="Course Description" value={formData.description} onChange={handleChange} required className="border rounded-lg p-2 w-full" />

          <input type="file" name="thumbnail" onChange={handleChange} className="border rounded-lg p-2 w-full" />

          <input type="text" name="videoUrl" placeholder="Add Video URL (optional)" value={formData.videoUrl} onChange={handleChange} className="border rounded-lg p-2 w-full" />

          <input type="text" name="resourceLink" placeholder="Add Resource Link (optional)" value={formData.resourceLink} onChange={handleChange} className="border rounded-lg p-2 w-full" />

          <button type="submit" disabled={submitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
            {submitting ? "Submitting..." : editingCourse ? "Update Course" : "Add Course"}
          </button>
        </form>
      </div>

      {/* Course List */}
      {loading ? (
        <p>Loading courses...</p>
      ) : courses.length === 0 ? (
        <p>No courses found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {courses.map((c) => (
            <div key={c._id} className="bg-blue-100 p-4 rounded-xl shadow">
              <img src={c.thumbnail || "https://via.placeholder.com/150"} alt={c.title} className="w-full h-40 object-cover rounded-lg mb-2" />
              <h4 className="font-semibold">{c.title}</h4>
              <p className="text-gray-700">{c.description}</p>

              <div className="mt-3 flex gap-2">
                <button onClick={() => handleEdit(c)} className="px-3 py-1 bg-yellow-500 text-white rounded-lg">Edit</button>
                <button onClick={() => handleDelete(c._id)} className="px-3 py-1 bg-red-600 text-white rounded-lg">Delete</button>
                <button onClick={() => navigate(`/instructor/assignments/${c._id}`)} className="px-3 py-1 bg-blue-600 text-white rounded-lg">Assignments</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </FeatureLayout>
  );
}

export default ManageCourses;
