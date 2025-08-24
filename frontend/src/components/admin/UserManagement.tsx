import React, { useEffect, useState } from "react";
import axios from "axios";

interface User {
  user_id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    role: "cashier",
  });

  const API_URL = "http://localhost:3001/api/users";
  const token = localStorage.getItem("token");

  const axiosConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const fetchUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(API_URL, axiosConfig);
      setUsers(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(API_URL, formData, axiosConfig);
      setFormData({
        username: "",
        email: "",
        password: "",
        first_name: "",
        last_name: "",
        role: "cashier",
      });
      fetchUsers();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to add user");
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await axios.delete(`${API_URL}/${id}`, axiosConfig);
      setUsers(users.filter((u) => u.user_id !== id));
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to delete user");
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: boolean) => {
    try {
      await axios.put(
        `${API_URL}/${id}/status`,
        { is_active: !currentStatus },
        axiosConfig
      );
      setUsers(
        users.map((u) =>
          u.user_id === id ? { ...u, is_active: !currentStatus } : u
        )
      );
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleChangeRole = async (id: number, newRole: string) => {
    try {
      await axios.put(`${API_URL}/${id}/role`, { role: newRole }, axiosConfig);
      setUsers(
        users.map((u) => (u.user_id === id ? { ...u, role: newRole } : u))
      );
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update role");
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">👥 Admin – User Management</h2>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>
      )}

      {/* Add User Form */}
      <form
        onSubmit={handleAddUser}
        className="bg-white shadow rounded-lg p-5 mb-8 grid grid-cols-2 gap-4"
      >
        <input
          className="border p-2 rounded w-full"
          type="text"
          placeholder="Username"
          value={formData.username}
          onChange={(e) =>
            setFormData({ ...formData, username: e.target.value })
          }
          required
        />
        <input
          className="border p-2 rounded w-full"
          type="email"
          placeholder="Email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          required
        />
        <input
          className="border p-2 rounded w-full"
          type="password"
          placeholder="Password"
          value={formData.password}
          onChange={(e) =>
            setFormData({ ...formData, password: e.target.value })
          }
          required
        />
        <input
          className="border p-2 rounded w-full"
          type="text"
          placeholder="First Name"
          value={formData.first_name}
          onChange={(e) =>
            setFormData({ ...formData, first_name: e.target.value })
          }
          required
        />
        <input
          className="border p-2 rounded w-full"
          type="text"
          placeholder="Last Name"
          value={formData.last_name}
          onChange={(e) =>
            setFormData({ ...formData, last_name: e.target.value })
          }
          required
        />
        <select
          className="border p-2 rounded w-full"
          value={formData.role}
          onChange={(e) => setFormData({ ...formData, role: e.target.value })}
        >
          <option value="admin">Admin</option>
          <option value="cashier">Cashier</option>
        </select>
        <button
          type="submit"
          disabled={loading}
          className="col-span-2 bg-blue-600 text-white p-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Adding..." : "Add User"}
        </button>
      </form>

      {/* Users Table */}
      <div className="bg-white shadow rounded-lg overflow-x-auto">
        {loading ? (
          <p className="p-4 text-gray-500">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="p-4 text-gray-500 text-center">No users found</p>
        ) : (
          <table className="w-full border-collapse">
            <thead className="bg-gray-100 text-left">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Username</th>
                <th className="p-3">Email</th>
                <th className="p-3">Name</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr
                  key={user.user_id}
                  className="border-t hover:bg-gray-50 transition"
                >
                  <td className="p-3">{user.user_id}</td>
                  <td className="p-3">{user.username}</td>
                  <td className="p-3">{user.email}</td>
                  <td className="p-3">
                    {user.first_name} {user.last_name}
                  </td>
                  <td className="p-3">
                    <select
                      className="border rounded p-1"
                      value={user.role}
                      onChange={(e) =>
                        handleChangeRole(user.user_id, e.target.value)
                      }
                    >
                      <option value="admin">Admin</option>
                      <option value="cashier">Cashier</option>
                    </select>
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-1 rounded text-sm ${
                        user.is_active
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="p-3 space-x-2">
                    <button
                      onClick={() =>
                        handleToggleStatus(user.user_id, user.is_active)
                      }
                      className={`px-3 py-1 rounded text-sm ${
                        user.is_active
                          ? "bg-yellow-500 text-white hover:bg-yellow-600"
                          : "bg-green-600 text-white hover:bg-green-700"
                      }`}
                    >
                      {user.is_active ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      onClick={() => handleDeleteUser(user.user_id)}
                      className="px-3 py-1 rounded text-sm bg-red-600 text-white hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default UserManagement;
