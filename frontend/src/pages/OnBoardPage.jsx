import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth, api } from "../App";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Rocket, Users, Search, Plus, Edit, Trash2, ArrowLeft, Crown, Shield, 
  User, Ghost, Calendar, Mail, Phone, DollarSign, Filter, Download
} from "lucide-react";
import { toast } from "sonner";

const OnBoardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("Select");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editingUser, setEditingUser] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "member",
    due_date: "",
    remarks: ""
  });

  useEffect(() => {
    fetchUsers();
  }, [page, roleFilter, paymentFilter]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      let url = `/admin/users?page=${page}&limit=50`;
      if (roleFilter && roleFilter !== "Select") url += `&role=${roleFilter}`;
      if (paymentFilter) url += `&payment_status=${paymentFilter}`;
      if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;

      const response = await api.get(url);
      setUsers(response.data.users || []);
      setTotalPages(response.data.pages || 1);
    } catch (error) {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  const handleAddUser = async () => {
    try {
      await api.post("/admin/users", formData);
      toast.success("User created successfully");
      setShowAddModal(false);
      setFormData({ name: "", email: "", password: "", phone: "", role: "member", due_date: "", remarks: "" });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to create user");
    }
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;
    try {
      const updateData = { ...formData };
      if (updateData.due_date) {
        updateData.due_date = new Date(updateData.due_date).toISOString();
      }
      delete updateData.password; // Don't send password on update unless changed

      await api.put(`/admin/users/${editingUser.user_id}`, updateData);
      toast.success("User updated successfully");
      setEditingUser(null);
      fetchUsers();
    } catch (error) {
      toast.error("Failed to update user");
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      toast.success("User deleted successfully");
      fetchUsers();
    } catch (error) {
      toast.error("Failed to delete user");
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case "super_admin": return <Crown className="w-4 h-4 text-purple-400" />;
      case "admin": return <Crown className="w-4 h-4 text-cyan-400" />;
      case "sub_admin": return <Shield className="w-4 h-4 text-blue-400" />;
      case "member": return <User className="w-4 h-4 text-green-400" />;
      case "guest": return <Ghost className="w-4 h-4 text-gray-400" />;
      default: return <User className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "red": return "bg-red-500";
      case "orange": return "bg-orange-500";
      case "green": return "bg-green-500";
      default: return "bg-gray-500";
    }
  };

  const openEditModal = (userToEdit) => {
    setEditingUser(userToEdit);
    setFormData({
      name: userToEdit.name || "",
      email: userToEdit.email || "",
      password: "",
      phone: userToEdit.phone || "",
      role: userToEdit.role || "member",
      due_date: userToEdit.due_date ? userToEdit.due_date.split("T")[0] : "",
      remarks: userToEdit.remarks || ""
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white" data-testid="onboard-page">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-sm border-b border-slate-800">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/admin")} data-testid="back-to-admin">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Users className="w-6 h-6 text-cyan-400" />
              <h1 className="text-xl font-bold">OnBoard - User Management</h1>
            </div>
          </div>
          <Button onClick={() => navigate("/admin")} variant="outline" className="border-cyan-500/50 text-cyan-400" data-testid="admin-dash-btn">
            Admin Dash
          </Button>
        </div>
      </header>

      {/* Filters */}
      <div className="p-6 border-b border-slate-800 bg-slate-900/50">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Search by ID, Name, Email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700"
              data-testid="search-users"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-40 bg-slate-800 border-slate-700" data-testid="role-filter">
              <SelectValue placeholder="Filter by Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Select">All Roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="sub_admin">Sub Admin</SelectItem>
              <SelectItem value="member">Member</SelectItem>
              <SelectItem value="guest">Guest</SelectItem>
            </SelectContent>
          </Select>
          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger className="w-40 bg-slate-800 border-slate-700" data-testid="payment-filter">
              <SelectValue placeholder="Payment Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Status</SelectItem>
              <SelectItem value="green">Active (Green)</SelectItem>
              <SelectItem value="orange">Due Soon (Orange)</SelectItem>
              <SelectItem value="red">Overdue (Red)</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit">Apply Filters</Button>
          <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-cyan-600 hover:bg-cyan-700" data-testid="add-user-btn">
                <Plus className="w-4 h-4" /> Add User
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-800">
              <DialogHeader>
                <DialogTitle className="text-white">Add New User</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="bg-slate-800 border-slate-700" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="bg-slate-800 border-slate-700" />
                  </div>
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="bg-slate-800 border-slate-700" />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="bg-slate-800 border-slate-700" />
                  </div>
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v })}>
                      <SelectTrigger className="bg-slate-800 border-slate-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="sub_admin">Sub Admin</SelectItem>
                        <SelectItem value="member">Member</SelectItem>
                        <SelectItem value="guest">Guest</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Due Date</Label>
                    <Input type="date" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} className="bg-slate-800 border-slate-700" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Remarks</Label>
                  <Textarea value={formData.remarks} onChange={(e) => setFormData({ ...formData, remarks: e.target.value })} className="bg-slate-800 border-slate-700" />
                </div>
                <Button onClick={handleAddUser} className="w-full bg-cyan-600 hover:bg-cyan-700">Create User</Button>
              </div>
            </DialogContent>
          </Dialog>
        </form>
      </div>

      {/* Table */}
      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="excel-table w-full text-sm">
              <thead>
                <tr className="bg-slate-800">
                  <th className="sticky left-0 bg-slate-800 z-10">Status</th>
                  <th>ID</th>
                  <th>Role</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Subscription</th>
                  <th>Due Date</th>
                  <th>Past Due</th>
                  <th>Remarks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan="11" className="text-center py-8 text-slate-400">No users found</td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.user_id} className="hover:bg-slate-800/50" data-testid={`user-row-${u.user_id}`}>
                      <td className="sticky left-0 bg-slate-900 z-10">
                        <div className={`status-dot ${getStatusColor(u.payment_status)}`} title={u.payment_status} />
                      </td>
                      <td className="font-mono text-xs text-slate-400">{u.user_id?.slice(0, 12)}...</td>
                      <td>
                        <div className="flex items-center gap-2">
                          {getRoleIcon(u.role)}
                          <span className="capitalize">{u.role?.replace("_", " ")}</span>
                        </div>
                      </td>
                      <td className="font-medium">{u.name}</td>
                      <td className="text-slate-300">{u.email}</td>
                      <td className="text-slate-400">{u.phone || "-"}</td>
                      <td>
                        <Badge variant="outline" className="capitalize">
                          {u.subscription_tier || "free"}
                        </Badge>
                      </td>
                      <td className="text-slate-400">
                        {u.due_date ? new Date(u.due_date).toLocaleDateString() : "-"}
                      </td>
                      <td className={u.past_due > 0 ? "text-red-400 font-medium" : "text-slate-400"}>
                        ${(u.past_due || 0).toFixed(2)}
                      </td>
                      <td className="max-w-[150px] truncate text-slate-400" title={u.remarks}>
                        {u.remarks || "-"}
                      </td>
                      <td>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEditModal(u)} className="h-8 w-8" data-testid={`edit-user-${u.user_id}`}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          {u.role !== "super_admin" && (
                            <Button variant="ghost" size="icon" onClick={() => handleDeleteUser(u.user_id)} className="h-8 w-8 text-red-400 hover:text-red-300" data-testid={`delete-user-${u.user_id}`}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="border-slate-700">
              Previous
            </Button>
            <span className="px-4 py-2 text-slate-400">Page {page} of {totalPages}</span>
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="border-slate-700">
              Next
            </Button>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <Dialog open={!!editingUser} onOpenChange={() => setEditingUser(null)}>
        <DialogContent className="bg-slate-900 border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Edit User</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="bg-slate-800 border-slate-700" />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="bg-slate-800 border-slate-700" />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {user?.role === "super_admin" && <SelectItem value="admin">Admin</SelectItem>}
                    <SelectItem value="sub_admin">Sub Admin</SelectItem>
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="guest">Guest</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input type="date" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} className="bg-slate-800 border-slate-700" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Remarks</Label>
              <Textarea value={formData.remarks} onChange={(e) => setFormData({ ...formData, remarks: e.target.value })} className="bg-slate-800 border-slate-700" />
            </div>
            <Button onClick={handleUpdateUser} className="w-full bg-cyan-600 hover:bg-cyan-700">Update User</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OnBoardPage;
