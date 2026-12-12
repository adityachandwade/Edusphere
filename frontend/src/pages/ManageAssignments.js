import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import FeatureLayout from "../layouts/FeatureLayout";
import { API_URL } from "../apiConfig";

const ManageCourses = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem("token");
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    thumbnail: null,
    videoUrls: [""],
    resourceLinks: [""],
  });

  const fetchCourses = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/courses/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCourses(Array.isArray(res.data) ? res.data : res.data?.courses || []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load your courses");
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Handle Input Change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Handle File Input
  const handleFileChange = (e) => {
    setForm((prev) => ({ ...prev, thumbnail: e.target.files[0] }));
  };

  // Handle Dynamic Fields
  const handleArrayChange = (index, value, field) => {
    const updated = [...form[field]];
    updated[index] = value;
    setForm((prev) => ({ ...prev, [field]: updated }));
  };

  const addField = (field) => {
    setForm((prev) => ({ ...prev, [field]: [...prev[field], ""] }));
  };

  const removeField = (field, index) => {
    const updated = [...form[field]];
    if (updated.length > 1) {
      updated.splice(index, 1);
      setForm((prev) => ({ ...prev, [field]: updated }));
    }
  };

  // Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (!form.title || !form.description || !form.category) {
      toast.error("All fields are required");
      setLoading(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append("title", form.title);
      formData.append("description", form.description);
      formData.append("category", form.category);
      if (form.thumbnail) formData.append("thumbnail", form.thumbnail);

      form.videoUrls
        .filter((url) => url.trim() !== "")
        .forEach((url) => formData.append("videoUrls[]", url.trim()));

      form.resourceLinks
        .filter((url) => url.trim() !== "")
        .forEach((url) => formData.append("resourceLinks[]", url.trim()));

      const res = await axios.post(`${API_URL}/api/courses/create`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success("Course created successfully!");
      setForm({
        title: "",
        description: "",
        category: "",
        thumbnail: null,
        videoUrls: [""],
        resourceLinks: [""],
      });
      fetchCourses();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Course creation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FeatureLayout>
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-4">Manage Courses</h1>

        {/* Course Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white shadow-md rounded p-6 mb-6"
          encType="multipart/form-data"
        >
          <input
            type="text"
            name="title"
            placeholder="Course Title"
            className="w-full border p-2 rounded mb-3"
            value={form.title}
            onChange={handleChange}
          />
          <textarea
            name="description"
            placeholder="Course Description"
            className="w-full border p-2 rounded mb-3"
            rows="3"
            value={form.description}
            onChange={handleChange}
          />
          <input
            type="text"
            name="category"
            placeholder="Category"
            className="w-full border p-2 rounded mb-3"
            value={form.category}
            onChange={handleChange}
          />
          <input
            type="file"
            className="w-full border p-2 rounded mb-3"
            onChange={handleFileChange}
            accept="image/*"
          />

          {/* Dynamic Video URLs */}
          <label className="font-semibold">Video URLs:</label>
          {form.videoUrls.map((url, idx) => (
            <div className="flex gap-2 mb-2" key={idx}>
              <input
                type="text"
                value={url}
                onChange={(e) =>
                  handleArrayChange(idx, e.target.value, "videoUrls")
                }
                className="w-full border p-2 rounded"
                placeholder="Enter video URL"
              />
              <button
                type="button"
                className="px-2 bg-red-500 text-white rounded"
                onClick={() => removeField("videoUrls", idx)}
              >
                -
              </button>
            </div>
          ))}
          <button
            type="button"
            className="mb-4 px-4 py-1 bg-blue-500 text-white rounded"
            onClick={() => addField("videoUrls")}
          >
            + Add Video
          </button>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 text-white p-2 rounded"
          >
            {loading ? "Creating..." : "Create Course"}
          </button>
        </form>

        {/* Display Courses */}
        <h2 className="text-xl font-semibold mb-2">Your Courses</h2>
        {courses.length === 0 ? (
          <p>No courses found.</p>
        ) : (
          <ul className="space-y-3">
            {courses.map((course) => (
              <li
                key={course._id}
                className="p-4 bg-gray-100 rounded shadow-sm"
              >
                <h3 className="font-bold">{course.title}</h3>
                <p>{course.description}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </FeatureLayout>
  );
};

export default ManageCourses;
