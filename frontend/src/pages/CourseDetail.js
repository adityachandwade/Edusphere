import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { FiArrowLeft, FiPlayCircle, FiLink, FiExternalLink } from "react-icons/fi";
import { Avatar } from "../components/ui";
import CourseCover from "../components/CourseCover";
import CourseMaterials from "../components/CourseMaterials";
import { API_URL, assetUrl } from "../apiConfig";

const youtubeId = (url) => {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (host.endsWith("youtube.com")) {
      if (u.pathname === "/watch") return u.searchParams.get("v");
      const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{6,})/);
      if (m) return m[2];
    }
  } catch (e) {
    // not a normal link
  }
  return null;
};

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
    <button
      onClick={() => navigate(-1)}
      className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-slate-500 hover:text-slate-800"
    >
      <FiArrowLeft size={16} /> Back
    </button>
  );

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-56 rounded-2xl bg-slate-200" />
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

      <div className="card overflow-hidden mt-1">
        <CourseCover title={course.title} subject={course.subject} className="h-40 sm:h-56" />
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

      <CourseMaterials courseId={id} />

      {(videos.length > 0 || resources.length > 0) && (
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
                  const ytId = youtubeId(url);
                  if (ytId) {
                    return (
                      <div key={idx}>
                        <div className="relative w-full aspect-video overflow-hidden rounded-2xl bg-black">
                          <iframe
                            src={`https://www.youtube.com/embed/${ytId}?rel=0&playsinline=1`}
                            title={`Video ${idx + 1}`}
                            className="absolute inset-0 h-full w-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allowFullScreen
                            loading="lazy"
                          />
                        </div>
                        <a
                          href={`https://www.youtube.com/watch?v=${ytId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:underline"
                        >
                          <FiExternalLink size={14} /> Open on YouTube
                        </a>
                      </div>
                    );
                  }
                  const finalUrl = url.startsWith("http") ? url : assetUrl(url);
                  return (
                    <div key={idx}>
                      <video controls playsInline preload="metadata" src={finalUrl} className="w-full rounded-2xl bg-black" />
                      <a href={finalUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm text-indigo-600 hover:underline">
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
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-3 text-sm text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors"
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
      )}
    </>
  );
}

export default CourseDetail;