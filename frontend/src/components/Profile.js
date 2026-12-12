import { API_URL } from "../apiConfig";
import React, { useContext, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import axios from "axios";
import { toast } from "react-toastify";
import BackButton from "./BackButton";

function Profile() {
  const { userName, userRole, setUserName } = useContext(AuthContext);

  const [editMode, setEditMode] = useState(false);
  const [newName, setNewName] = useState(userName);

  const handleSave = async () => {
    if (!newName.trim()) {
      toast.error("Name cannot be empty");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `${API_URL}/api/users/update-profile`,
        { name: newName },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setUserName(res.data.user.name);
      localStorage.setItem("userName", res.data.user.name);
      setEditMode(false);
      toast.success("Profile updated!");
    } catch (err) {
      console.error("Profile update error:", err.response?.data || err.message);
      toast.error("Failed to update profile");
    }
  };

  return (
    <div className="max-w-lg mx-auto mt-10 p-6 bg-white shadow-lg rounded-lg">
      <BackButton goTo="/dashboard" /> {/* ✅ Back button */}
      <h2 className="text-2xl font-bold mb-4">User Profile</h2>

      <p className="mb-2">
        <strong>Role:</strong> {userRole}
      </p>

      {editMode ? (
        <>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full mb-3 p-2 border border-gray-300 rounded"
          />
          <button
            onClick={handleSave}
            className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 mr-2"
          >
            Save
          </button>
          <button
            onClick={() => {
              setNewName(userName);
              setEditMode(false);
            }}
            className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
          >
            Cancel
          </button>
        </>
      ) : (
        <>
          <p className="mb-2">
            <strong>Name:</strong> {userName}
          </p>
          <button
            onClick={() => setEditMode(true)}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Edit Profile
          </button>
        </>
      )}
    </div>
  );
}

export default Profile;
