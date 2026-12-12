// src/components/PrivateRoute.js
import React from "react";
import { Navigate } from "react-router-dom";

function PrivateRoute({ children, role }) {
  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("userRole");

  // If no token → redirect to login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // If a role is required and doesn't match → block access
  if (role && userRole !== role) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default PrivateRoute;
