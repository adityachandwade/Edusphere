// src/pages/CourseDetail.js
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import FeatureLayout from "../layouts/FeatureLayout";

function getInstructorName(course) {
  return course.instructor?.name || course.instructorId?.name || "Unknown";
}

function isYouTubeUrl(url) {
  return url && (url.includes("youtube.com") || url.includes("youtu.be"));
}

function youtubeEmbedUrl(url) {
  try {
    if (url.includes("youtu.be/")) {
      const id = url.split("youtu.be/")[1].split(/[?&]/)[0];
      return `https://www.youtube.com/embed/${id}`;
    }
    if (url.includes("watch?v=")) {
      const id = new URL(url).searchParams.get("v");
      return `https://www.youtube.com/embed/${id}`;
    }
  } catch (e) {
    return null;
  }
  return null;
}

function CourseDetail() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourse = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`http://localhost:5001/api/courses/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        console.log("Fetched course detail:", res.data);
        setCourse(res.data.course || res.data);
      } catch (err) {
        console.error("Error fetching course:", err.response?.data || err);
      } finally {
        setLoading(false);
      }
    };
    fetchCourse();
  }, [id]);

  if (loading) return <FeatureLayout>Loading course...</FeatureLayout>;
  if (!course) return <FeatureLayout>Course not found.</FeatureLayout>;

  return (
    <FeatureLayout>
      <h1 className="text-3xl font-bold mb-4">{course.title}</h1>
      <p className="mb-4">{course.description}</p>
      <p className="text-gray-500 mb-4">
        Instructor: {getInstructorName(course)}
      </p>

      {/* 🎥 VIDEOS */}
      <div className="mt-6">
        <h3 className="text-xl font-bold mb-2">🎥 Videos</h3>
        {Array.isArray(course.videoUrls) && course.videoUrls.length > 0 ? (
          <div className="space-y-4">
            {course.videoUrls.map((v, idx) => {
              const url = typeof v === "string" ? v : v.url || v.videoUrl;
              if (!url) return null;

              if (isYouTubeUrl(url)) {
                const embed = youtubeEmbedUrl(url);
                if (embed) {
                  return (
                    <div key={idx} className="w-full aspect-w-16 aspect-h-9">
                      <iframe
                        src={embed}
                        title={`video-${idx}`}
                        frameBorder="0"
                        allowFullScreen
                        className="w-full h-64 rounded-lg"
                      />
                    </div>
                  );
                }
              }

              const finalUrl = url.startsWith("http")
                ? url
                : `http://localhost:5001/${url.replace(/^\/+/, "")}`;

              return (
                <div key={idx}>
                  <video controls src={finalUrl} className="w-full rounded-lg mt-2">
                    Your browser does not support the video tag.
                  </video>
                  <a
                    href={finalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline block mt-1"
                  >
                    Open Video {idx + 1}
                  </a>
                </div>
              );
            })}
          </div>
        ) : (
          <p>No videos available</p>
        )}
      </div>

      {/* 🔗 RESOURCES */}
      <div className="mt-6">
        <h3 className="text-xl font-bold mb-2">🔗 Resources</h3>
        {Array.isArray(course.resourceLinks) && course.resourceLinks.length > 0 ? (
          <ul className="list-disc ml-6">
            {course.resourceLinks.map((r, idx) => {
              const link =
                typeof r === "string"
                  ? r
                  : r.url || r.link || r.resourceLink || "";
              if (!link) return null;

              const finalLink = link.startsWith("http")
                ? link
                : `http://localhost:5001/${link.replace(/^\/+/, "")}`;

              return (
                <li key={idx}>
                  <a
                    href={finalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 underline"
                  >
                    Resource {idx + 1}
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>No resources available</p>
        )}
      </div>

      {/* 📂 FILES (with local fallback) */}
      <div className="mt-6">
        <h3 className="text-xl font-bold mb-2">📂 Files</h3>
        {course.thumbnail ? (
          (() => {
            const filePath = course.thumbnail.startsWith("http")
              ? course.thumbnail
              : `http://localhost:5001/${course.thumbnail.replace(/^\/+/, "")}`;

            return (
              <div className="mt-4">
                {window.location.hostname === "localhost" ? (
                  <a
                    href={filePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-600 underline"
                  >
                    📂 Open File (Download / View)
                  </a>
                ) : (
                  <iframe
                    src={`https://docs.google.com/gview?url=${filePath}&embedded=true`}
                    title="Document Preview"
                    width="100%"
                    height="500px"
                    className="border rounded-lg shadow"
                  ></iframe>
                )}
              </div>
            );
          })()
        ) : (
          <p>No files uploaded</p>
        )}
      </div>
    </FeatureLayout>
  );
}

export default CourseDetail;
