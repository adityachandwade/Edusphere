// src/pages/student/MyCourses.js
import React, { useEffect, useState } from "react";
import axios from "axios";
import FeatureLayout from "../../layouts/FeatureLayout";

function MyCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get("http://localhost:5000/api/courses", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCourses(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  return (
    <FeatureLayout showBackButton={true}>
      <h2 className="text-2xl font-bold mb-4">📚 My Courses</h2>
      {loading ? (
        <p>Loading courses...</p>
      ) : courses.length === 0 ? (
        <p>You are not enrolled in any courses yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((course) => (
            <div key={course._id} className="p-4 bg-white rounded shadow">
              <h3 className="font-semibold">{course.title}</h3>
              <p className="text-gray-600">{course.description}</p>
            </div>
          ))}
        </div>
      )}
    </FeatureLayout>
  );
}

export default MyCourses;
