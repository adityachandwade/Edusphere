import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { API_URL } from "../apiConfig";

const DEFAULTS = {
  centreName: "EduSphere",
  maintenanceMode: false,
  maintenanceMessage: "",
  allowRegistration: true,
  pauseQuizzes: false,
  pauseSubmissions: false,
  announcementEnabled: false,
  announcementText: "",
};

const SettingsContext = createContext({ settings: DEFAULTS, refreshSettings: () => {}, loaded: false });

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/settings/public`);
      setSettings({ ...DEFAULTS, ...res.data });
    } catch (err) {
      // keep the last known settings
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
    const timer = setInterval(refreshSettings, 60000);
    return () => clearInterval(timer);
  }, [refreshSettings]);

  useEffect(() => {
    document.title = settings.centreName;
    try {
      localStorage.setItem("centreName", settings.centreName);
    } catch (e) {
    }
    
  }, [settings.centreName]);

  return (
    <SettingsContext.Provider value={{ settings, refreshSettings, loaded }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);