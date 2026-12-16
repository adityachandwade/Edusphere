import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FiPower, FiUserPlus, FiHelpCircle, FiUpload, FiVolume2, FiHome, FiDownload,FiAward } from "react-icons/fi";
import { PageHeader } from "../components/ui";
import { useSettings } from "../context/SettingsContext";
import { API_URL } from "../apiConfig";
import { useConfirm } from "../context/ConfirmContext";

const Toggle = ({ checked, onChange, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
      checked ? "bg-indigo-600" : "bg-slate-300"
    }`}
  >
    <span
      className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
        checked ? "translate-x-5" : ""
      }`}
    />
  </button>
);

const Row = ({ icon: Icon, title, text, children }) => (
  <div className="flex items-center justify-between gap-4 py-4">
    <div className="flex items-start gap-3">
      <span className="grid place-items-center w-10 h-10 rounded-xl bg-slate-100 text-slate-600 shrink-0">
        <Icon size={18} />
      </span>
      <div>
        <p className="font-medium text-slate-800">{title}</p>
        <p className="text-sm text-slate-500">{text}</p>
      </div>
    </div>
    {children}
  </div>
);

function SystemSettings() {
  const { refreshSettings } = useSettings();
  const confirm = useConfirm();
  const isSuper = localStorage.getItem("isSuperAdmin") === "1";
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState({ centreName: "", maintenanceMessage: "", announcementText: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/settings`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setData(res.data);
        setDraft({
          centreName: res.data.centreName || "",
          maintenanceMessage: res.data.maintenanceMessage || "",
          announcementText: res.data.announcementText || "",
        });
      } catch (err) {
        toast.error("Failed to load settings");
      }
    };
    load();
  }, []);

  const save = async (patch, successMessage = "Saved") => {
    setBusy(true);
    try {
      const res = await axios.put(`${API_URL}/api/settings`, patch, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
      });
      setData(res.data);
      refreshSettings();
      toast.success(successMessage);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save");
    } finally {
      setBusy(false);
    }
  };

  const toggleMaintenance = async () => {
    if (!isSuper) return toast.error("Only the super admin can use the emergency stop");
    if (!data.maintenanceMode) {
      const ok = await confirm({ title: "Stop everything?", message: "Students and instructors will immediately lose access. Only admins can still use the site. You can turn this off here at any time.", confirmLabel: "Stop everything", danger: true });
      if (!ok) return;
    }
    save(
      { maintenanceMode: !data.maintenanceMode },
      data.maintenanceMode ? "Site is back online" : "Maintenance mode is ON"
    );
  };

  const downloadBackup = async () => {
    setBusy(true);
    try {
      const res = await axios.get(`${API_URL}/api/backup/download`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `edusphere-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Backup downloaded. Keep it somewhere safe.");
    } catch (err) {
      toast.error("Backup failed");
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-56 rounded bg-slate-200" />
        <div className="h-40 rounded-2xl bg-slate-200" />
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  return (
    <>
      <PageHeader title="System settings" subtitle="Control access and announcements for the whole centre." />

      {/* Emergency stop */}
      <div className={`card p-5 sm:p-6 mb-6 ${data.maintenanceMode ? "border-rose-300 bg-rose-50/40" : ""}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid place-items-center w-11 h-11 rounded-xl bg-rose-100 text-rose-600 shrink-0">
              <FiPower size={20} />
            </span>
            <div>
              <h3 className="font-semibold text-slate-800">Emergency stop (maintenance mode)</h3>
              <p className="text-sm text-slate-500 mt-0.5 max-w-xl">
                Instantly blocks students and instructors. They see a "We'll be right back" screen. Admins keep full access.
              </p>
              <span className={`badge mt-2 ${data.maintenanceMode ? "bg-rose-100 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                {data.maintenanceMode ? "Site is STOPPED" : "Site is live"}
              </span>
              {!isSuper && <p className="text-xs text-slate-500 mt-2">Only the super admin can use this.</p>}
            </div>
          </div>
          <button
            onClick={toggleMaintenance}
            disabled={busy || !isSuper}
            className={`${data.maintenanceMode ? "btn-primary" : "btn-danger"} w-full sm:w-auto`}
          >
            {data.maintenanceMode ? "Bring site back online" : "Stop everything"}
          </button>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-slate-700 mb-1">Message shown to users</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={draft.maintenanceMessage}
              onChange={(e) => setDraft({ ...draft, maintenanceMessage: e.target.value })}
              maxLength={300}
              disabled={!isSuper}
              className="input"
            />
            <button
              onClick={() => save({ maintenanceMessage: draft.maintenanceMessage }, "Message saved")}
              disabled={busy || !isSuper || draft.maintenanceMessage === data.maintenanceMessage}
              className="btn-secondary"
            >
              Save message
            </button>
          </div>
        </div>
      </div>

      {/* Access controls */}
      <div className="card px-5 sm:px-6 divide-y divide-slate-100 mb-6">
        <Row icon={FiUserPlus} title="Allow student registration" text="Turn off to stop new students from signing up on their own.">
          <Toggle checked={!!data.allowRegistration} disabled={busy} onChange={(v) => save({ allowRegistration: v })} />
        </Row>
        <Row icon={FiHelpCircle} title="Pause quizzes" text="Students can't start or submit quizzes while this is on. Finished quizzes can still be reviewed.">
          <Toggle checked={!!data.pauseQuizzes} disabled={busy} onChange={(v) => save({ pauseQuizzes: v })} />
        </Row>
        <Row icon={FiUpload} title="Pause assignment submissions" text="Students can't submit or change assignments while this is on.">
          <Toggle checked={!!data.pauseSubmissions} disabled={busy} onChange={(v) => save({ pauseSubmissions: v })} />
        </Row>
        <Row icon={FiAward} title="Leaderboard" text="Shows rankings to students, instructors and admins. Students can hide themselves.">
          <Toggle checked={data.leaderboardEnabled !== false} disabled={busy} onChange={(v) => save({ leaderboardEnabled: v })} />
        </Row>
      </div>

      {/* Announcement */}
      <div className="card p-5 sm:p-6 mb-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-slate-100 text-slate-600 shrink-0">
              <FiVolume2 size={18} />
            </span>
            <div>
              <p className="font-medium text-slate-800">Announcement banner</p>
              <p className="text-sm text-slate-500">Shows a banner at the top of every page for everyone logged in.</p>
            </div>
          </div>
          <Toggle checked={!!data.announcementEnabled} disabled={busy} onChange={(v) => save({ announcementEnabled: v })} />
        </div>
        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          <input
            value={draft.announcementText}
            onChange={(e) => setDraft({ ...draft, announcementText: e.target.value })}
            placeholder="e.g. Class 10 mock test on Saturday at 10 AM"
            maxLength={300}
            className="input"
          />
          <button
            onClick={() => save({ announcementText: draft.announcementText }, "Announcement saved")}
            disabled={busy || draft.announcementText === data.announcementText}
            className="btn-secondary"
          >
            Save text
          </button>
        </div>
      </div>

      {/* Centre name */}
      <div className="card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-slate-100 text-slate-600 shrink-0">
            <FiHome size={18} />
          </span>
          <div className="flex-1">
            <p className="font-medium text-slate-800">Centre name</p>
            <p className="text-sm text-slate-500">Shown on the login page, the sidebar and the browser tab.</p>
            <div className="mt-3 flex flex-col sm:flex-row gap-2">
              <input
                value={draft.centreName}
                onChange={(e) => setDraft({ ...draft, centreName: e.target.value })}
                maxLength={60}
                className="input"
              />
              <button
                onClick={() => save({ centreName: draft.centreName }, "Name saved")}
                disabled={busy || !draft.centreName.trim() || draft.centreName === data.centreName}
                className="btn-secondary"
              >
                Save name
              </button>
            </div>
          </div>
        </div>
      </div>

     {isSuper && (
       <div className="card p-5 sm:p-6 mt-6">
         <div className="flex flex-wrap items-center justify-between gap-4">
           <div className="flex items-start gap-3">
             <span className="grid place-items-center w-10 h-10 rounded-xl bg-slate-100 text-slate-600 shrink-0">
               <FiDownload size={18} />
             </span>
             <div>
               <p className="font-medium text-slate-800">Backup</p>
               <p className="text-sm text-slate-500 max-w-md">
                 Downloads all users, courses, grades and quiz results as one file. Do this at least once a month and
                 keep the file safe. It contains password hashes, so never share it. Notes and images live on
                 Cloudinary and aren't included.
               </p>
             </div>
           </div>
           <button onClick={downloadBackup} disabled={busy} className="btn-primary w-full sm:w-auto">
             Download backup
           </button>
         </div>
       </div>
      )} 
    </>
  );
}

export default SystemSettings;