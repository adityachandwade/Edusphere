// src/components/Navbar.js
import React, { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { AuthContext } from "../context/AuthContext";
import { FaUserCircle } from "react-icons/fa"; // user icon



function Navbar() {
  const navigate = useNavigate();
  const { token, userName, logout } = useContext(AuthContext);

  const handleLogout = () => {
    logout(); // clears token
    toast.success("Logged out successfully!");
    navigate("/login");
  };

  return (
    <nav className="bg-gray-800 p-4 text-white flex justify-between items-center">
      <div className="font-bold text-lg">EduSphere</div>

      <div className="flex items-center space-x-4">
        {token && (
          <>
            {/* User icon + Welcome name */}
            <div className="flex items-center gap-2 text-green-300 font-semibold hover:text-green-400 transition-colors cursor-pointer">
              <FaUserCircle size={20} />
              <span>Welcome, {userName || "Student"}!</span>
            </div>

            {/* Logout button */}
            <button
              onClick={handleLogout}
              className="ml-4 bg-red-500 px-3 py-1 rounded hover:bg-red-600 transition-colors"
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
