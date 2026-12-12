import React, { createContext, useState, useEffect } from "react";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [userName, setUserName] = useState(localStorage.getItem("userName") || "");
  const [token, setToken] = useState(localStorage.getItem("token") || null); // <-- add token

  useEffect(() => {
    const localToken = localStorage.getItem("token");
    const role = localStorage.getItem("userRole");
    const name = localStorage.getItem("userName");

    if (localToken && role) {
      setIsAuthenticated(true);
      setUserRole(role);
      setToken(localToken); // <-- set token state
      if (name) setUserName(name);
    }
  }, []);

  const login = (token, role, name) => {
    localStorage.setItem("token", token);
    localStorage.setItem("userRole", role);
    localStorage.setItem("userName", name);

    setIsAuthenticated(true);
    setUserRole(role);
    setUserName(name);
    setToken(token); // <-- save token in state
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userName");

    setIsAuthenticated(false);
    setUserRole(null);
    setUserName("");
    setToken(null); // <-- clear token
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        token,          // <-- expose token
        role: userRole, // <-- expose role as `role`
        userName,
        setUserName,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
