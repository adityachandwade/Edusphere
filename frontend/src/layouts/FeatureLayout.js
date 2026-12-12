import React from "react";
import { useNavigate } from "react-router-dom";

function FeatureLayout({ children }) {
  const navigate = useNavigate();
  const role = localStorage.getItem("userRole");

  // Determine dashboard path based on role
  let dashboardPath = "/dashboard";
  if (role === "student") dashboardPath = "/student-dashboard";
  if (role === "instructor") dashboardPath = "/instructor-dashboard";
  if (role === "admin") dashboardPath = "/admin-dashboard";

  return (
    <div className="max-w-4xl mx-auto mt-10 p-6 bg-white shadow-lg rounded-lg">
      {/* Simple Back Arrow */}
      <button
        onClick={() => navigate(dashboardPath)}
        className="mb-4 text-xl font-bold"
      >
        ⬅
      </button>
      {children}
    </div>
  );
}

export default FeatureLayout;
