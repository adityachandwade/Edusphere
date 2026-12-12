import React, { useEffect, useState } from "react";
import axios from "axios";
import FeatureLayout from "../layouts/FeatureLayout";
import { toast } from "react-toastify";

function AdminDashboard() {
  const token = localStorage.getItem("token");
  const [stats, setStats] = useState({
    students: 0,
    instructors: 0,
    courses: 0,
    enrollments: 0,
  });
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
  });

  // --- Fetch dashboard stats ---
  const fetchStats = async () => {
    try {
      const usersRes = await axios.get("/api/admin/users", { headers: { Authorization: `Bearer ${token}` } });
      const coursesRes = await axios.get("/api/courses", { headers: { Authorization: `Bearer ${token}` } });
      const enrollmentsRes = await axios.get("/api/enrollments", { headers: { Authorization: `Bearer ${token}` } });

      const students = usersRes.data.filter(u => u.role === "student").length;
      const instructors = usersRes.data.filter(u => u.role === "instructor").length;
      const courses = coursesRes.data.length;
      const enrollments = enrollmentsRes.data.length;

      setStats({ students, instructors, courses, enrollments });
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch stats");
    }
  };

  // --- Fetch users for Manage Users ---
  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const res = await axios.get("http://localhost:5001/api/admin/users", { headers: { Authorization: `Bearer ${token}` } });
      setUsers(res.data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch users");
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchUsers();
  }, []);

  // --- Handle form change ---
  const handleChange = e => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // --- Add new user ---
  const handleAddUser = async e => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:5001/api/admin/users", formData, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("User added!");
      setFormData({ name: "", email: "", password: "", role: "student" });
      fetchUsers();
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add user");
    }
  };

  // --- Delete user ---
  const handleDeleteUser = async id => {
    if (!window.confirm("Delete this user?")) return;
    try {
      await axios.delete(`http://localhost:5001/api/admin/users/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("User deleted");
      fetchUsers();
      fetchStats();
    } catch (err) {
      toast.error("Failed to delete user");
    }
  };

  return (
    <FeatureLayout>
      <h2 className="text-2xl font-bold mb-4">Admin Dashboard</h2>

      {/* --- Stats Cards --- */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-100 p-4 rounded-lg shadow text-center">
          <h4 className="font-semibold">Students</h4>
          <p className="text-2xl font-bold">{stats.students}</p>
        </div>
        <div className="bg-yellow-100 p-4 rounded-lg shadow text-center">
          <h4 className="font-semibold">Instructors</h4>
          <p className="text-2xl font-bold">{stats.instructors}</p>
        </div>
        <div className="bg-green-100 p-4 rounded-lg shadow text-center">
          <h4 className="font-semibold">Courses</h4>
          <p className="text-2xl font-bold">{stats.courses}</p>
        </div>
        <div className="bg-purple-100 p-4 rounded-lg shadow text-center">
          <h4 className="font-semibold">Enrollments</h4>
          <p className="text-2xl font-bold">{stats.enrollments}</p>
        </div>
      </div>

      {/* --- Manage Users --- */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <h3 className="text-lg font-bold mb-3">Manage Users</h3>
        <form onSubmit={handleAddUser} className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-4">
          <input name="name" value={formData.name} onChange={handleChange} placeholder="Name" required className="p-2 border rounded"/>
          <input name="email" value={formData.email} onChange={handleChange} placeholder="Email" type="email" required className="p-2 border rounded"/>
          <input name="password" value={formData.password} onChange={handleChange} placeholder="Password" type="password" required className="p-2 border rounded"/>
          <select name="role" value={formData.role} onChange={handleChange} className="p-2 border rounded">
            <option value="student">Student</option>
            <option value="instructor">Instructor</option>
          </select>
          <button type="submit" className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700">Add User</button>
        </form>

        {loadingUsers ? <p>Loading users...</p> : (
          <table className="min-w-full bg-white border rounded shadow">
            <thead>
              <tr className="bg-gray-100">
                <th className="p-2 border">Name</th>
                <th className="p-2 border">Email</th>
                <th className="p-2 border">Role</th>
                <th className="p-2 border">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id} className="hover:bg-gray-50">
                  <td className="p-2 border">{u.name}</td>
                  <td className="p-2 border">{u.email}</td>
                  <td className="p-2 border">{u.role}</td>
                  <td className="p-2 border">
                    <button onClick={() => handleDeleteUser(u._id)} className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </FeatureLayout>
  );
}

export default AdminDashboard;
