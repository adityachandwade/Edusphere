import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { FiArrowLeft, FiPlayCircle, FiLink, FiExternalLink, FiBookOpen } from "react-icons/fi";
import { Avatar } from "../components/ui";
import { API_URL, assetUrl } from "../apiConfig";

const isYouTubeUrl = (url) => url && (url.includes("youtube.com") || url.includes("youtu.be"));

function youtubeEmbedUrl(url) {
  try {
    if (url.includes("youtu.be/")) {
      return `https://www.youtube.com/embed/${url.split("youtu.be/")[1].split(/[?&]/)[0]}`;
    }
    if (url.includes("watch?v=")) {
      return `https://www.youtube.com/embed/${new URL(url).searchParams.get("v")}`;
    }
  } catch (e) {
    return null;
  }
  return null;
}

const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${API_URL}/api/courses/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setCourse(res.data.course || res.data);
      } catch (err) {
        console.error("Error fetching course:", err.response?.data || err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const back = (
    <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 mb-4">
      <FiArrowLeft size={16} /> Back
    </button>
  );

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-64 rounded-2xl bg-slate-200" />
        <div className="h-8 w-1/2 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-100" />
      </div>
    );
  }

  if (!course) {
    return (
      <>
        {back}
        <div className="card p-10 text-center text-slate-500">Course not found.</div>
      </>
    );
  }

  const thumb = assetUrl(course.thumbnail);
  const instructor = course.instructor?.name || course.instructorId?.name || null;
  const videos = (Array.isArray(course.videoUrls) ? course.videoUrls : [])
    .map((v) => (typeof v === "string" ? v : v.url || v.videoUrl))
    .filter(Boolean);
  const resources = (Array.isArray(course.resourceLinks) ? course.resourceLinks : [])
    .map((r) => (typeof r === "string" ? r : r.url || r.link || r.resourceLink || ""))
    .filter(Boolean);

  return (
    <>
      {back}

      <div className="card overflow-hidden">
        <div className="h-48 sm:h-64 bg-gradient-to-br from-indigo-100 via-violet-100 to-sky-100">
          {thumb && !broken ? (
            <img src={thumb} alt={course.title} onError={() => setBroken(true)} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full grid place-items-center text-indigo-300">
              <FiBookOpen size={56} />
            </div>
          )}
        </div>
        <div className="p-6 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">{course.title}</h1>
          {instructor && (
            <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
              <Avatar name={instructor} className="w-7 h-7 text-xs" />
              Taught by <span className="font-medium text-slate-700">{instructor}</span>
            </div>
          )}
          <p className="mt-4 text-slate-600 whitespace-pre-line">{course.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 card p-5 sm:p-6">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-4">
            <FiPlayCircle className="text-indigo-600" /> Videos
          </h3>
          {videos.length === 0 ? (
            <p className="text-sm text-slate-500">No videos have been added yet.</p>
          ) : (
            <div className="space-y-5">
              {videos.map((url, idx) => {
                const embed = isYouTubeUrl(url) ? youtubeEmbedUrl(url) : null;
                if (embed) {
                  return (
                    <iframe
                      key={idx}
                      src={embed}
                      title={`video-${idx}`}
                      allowFullScreen
                      className="w-full aspect-video rounded-xl"
                    />
                  );
                }
                const finalUrl = url.startsWith("http") ? url : assetUrl(url);
                return (
                  <div key={idx}>
                    <video controls src={finalUrl} className="w-full rounded-xl" />
                    <a href={finalUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-indigo-600 hover:underline mt-1 inline-block">
                      Open video {idx + 1}
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card p-5 sm:p-6 self-start">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-4">
            <FiLink className="text-indigo-600" /> Resources
          </h3>
          {resources.length === 0 ? (
            <p className="text-sm text-slate-500">No resources have been added yet.</p>
          ) : (
            <ul className="space-y-2">
              {resources.map((link, idx) => {
                const finalLink = link.startsWith("http") ? link : assetUrl(link);
                return (
                  <li key={idx}>
                    <a
                      href={finalLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors"
                    >
                      <span className="truncate">{hostOf(finalLink)}</span>
                      <FiExternalLink size={15} className="text-slate-400 shrink-0" />
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

export default CourseDetail;