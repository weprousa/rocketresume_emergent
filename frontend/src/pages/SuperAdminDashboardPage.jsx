import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth, useTheme, api } from "../App";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import {
  Rocket, Users, FileText, TrendingUp, Crown, Shield, LogOut,
  LayoutDashboard, UserCog, Database, Filter, Menu, X, ArrowRight,
  BarChart2, DollarSign, Activity, Brain, Settings
} from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';

const SuperAdminDashboardPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { setTheme } = useTheme();
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setTheme("dark");
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get("/superadmin/dashboard");
      setStats(response.data.stats || {});
    } catch (error) {
      toast.error("Failed to load super admin dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const navItems = [
    { icon: <LayoutDashboard className="w-5 h-5" />, label: "Dashboard", path: "/superadmin", active: true },
    { icon: <BarChart2 className="w-5 h-5" />, label: "More Data", path: "/superadmin/more-data" },
    { icon: <Database className="w-5 h-5" />, label: "Site Intelligence", path: "/superadmin/intelligence" },
    { icon: <Filter className="w-5 h-5" />, label: "Filters", path: "/superadmin/filters" },
    { icon: <UserCog className="w-5 h-5" />, label: "OnBoard", path: "/admin/onboard" },
  ];

  // Chart data
  const resumeStatusData = [
    { name: "Created", value: stats.resumes_created || 0, color: "#64748b" },
    { name: "Started", value: stats.resumes_started || 0, color: "#f59e0b" },
    { name: "Half Done", value: stats.resumes_half_done || 0, color: "#3b82f6" },
    { name: "Completed", value: stats.resumes_completed || 0, color: "#22c55e" }
  ];

  const subscriptionData = [
    { name: "Free", value: stats.free_users || 0, color: "#64748b" },
    { name: "Gold", value: stats.gold_users || 0, color: "#eab308" },
    { name: "Platinum", value: stats.platinum_users || 0, color: "#8b5cf6" }
  ];

  const userRolesData = [
    { name: "Admins", value: stats.total_admins || 0, color: "#06b6d4" },
    { name: "Members", value: stats.total_members || 0, color: "#22c55e" },
    { name: "Guests", value: stats.total_guests || 0, color: "#64748b" }
  ];

  const paymentStatusData = [
    { name: "Active", value: (stats.total_users || 0) - (stats.users_overdue || 0) - (stats.users_due_soon || 0), color: "#22c55e" },
    { name: "Due Soon", value: stats.users_due_soon || 0, color: "#f59e0b" },
    { name: "Overdue", value: stats.users_overdue || 0, color: "#ef4444" }
  ];

  return (
    <div className="min-h-screen bg-background dark grid-bg" data-testid="superadmin-dashboard-page">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900/95 backdrop-blur-xl border-r border-slate-800 transform transition-transform duration-200 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-4 border-b border-slate-800">
            <Link to="/" className="flex items-center gap-2 text-white">
              <Crown className="w-8 h-8 text-purple-400" />
              <span className="text-xl font-bold">Super Admin</span>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {navItems.map((item, i) => (
              <Link
                key={i}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  item.active 
                    ? "bg-purple-500/20 text-purple-400 neon-border" 
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          {/* User Section */}
          <div className="p-4 border-t border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
                <Crown className="w-5 h-5 text-purple-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-white truncate">{user?.name}</div>
                <Badge variant="outline" className="text-purple-400 border-purple-500/50">Super Admin</Badge>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigate("/dashboard")}
                className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                User View
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleLogout}
                className="text-slate-400 hover:text-white"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-sm border-b border-slate-800">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="lg:hidden text-white" onClick={() => setSidebarOpen(!sidebarOpen)}>
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </Button>
              <h1 className="text-2xl font-bold text-white">Super Admin Dashboard</h1>
            </div>
            <Button 
              variant="outline" 
              className="gap-2 border-purple-500/50 text-purple-400 hover:bg-purple-500/20"
              onClick={() => navigate("/superadmin/more-data")}
              data-testid="more-data-btn"
            >
              <BarChart2 className="w-4 h-4" /> More Data
            </Button>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="p-6 space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
            </div>
          ) : (
            <>
              {/* Top Stats Row */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                  { label: "Total Users", value: stats.total_users || 0, icon: <Users className="w-5 h-5" />, color: "cyan" },
                  { label: "Total Resumes", value: stats.total_resumes || 0, icon: <FileText className="w-5 h-5" />, color: "green" },
                  { label: "Total Admins", value: stats.total_admins || 0, icon: <Shield className="w-5 h-5" />, color: "purple" },
                  { label: "Revenue (Month)", value: `$${(stats.revenue_this_month || 0).toFixed(2)}`, icon: <DollarSign className="w-5 h-5" />, color: "yellow" },
                  { label: "AI Chats Today", value: stats.ai_chats_today || 0, icon: <Brain className="w-5 h-5" />, color: "pink" },
                ].map((stat, i) => (
                  <Card key={i} className="bg-slate-900/50 border-slate-800 hover:border-purple-500/30 transition-colors" data-testid={`super-stat-${i}`}>
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg bg-${stat.color}-500/20 flex items-center justify-center text-${stat.color}-400`}>
                          {stat.icon}
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">{stat.label}</p>
                          <p className="text-xl font-bold text-white font-mono">{stat.value}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Resume Stats Grid - 4 Small Graphs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Resumes Created */}
                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-400">Resumes Created</CardTitle>
                    <p className="text-2xl font-bold text-white font-mono">{stats.resumes_created || 0}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="h-16">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[{ v: 30 }, { v: 45 }, { v: 38 }, { v: 52 }, { v: stats.resumes_created || 50 }]}>
                          <Area type="monotone" dataKey="v" stroke="#64748b" fill="#64748b40" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Resumes Started */}
                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-400">Started (In Progress)</CardTitle>
                    <p className="text-2xl font-bold text-yellow-400 font-mono">{stats.resumes_started || 0}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="h-16">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[{ v: 20 }, { v: 35 }, { v: 28 }, { v: 42 }, { v: stats.resumes_started || 30 }]}>
                          <Area type="monotone" dataKey="v" stroke="#f59e0b" fill="#f59e0b40" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Half Done */}
                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-400">Half Done (50%+)</CardTitle>
                    <p className="text-2xl font-bold text-blue-400 font-mono">{stats.resumes_half_done || 0}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="h-16">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[{ v: 15 }, { v: 25 }, { v: 20 }, { v: 30 }, { v: stats.resumes_half_done || 20 }]}>
                          <Area type="monotone" dataKey="v" stroke="#3b82f6" fill="#3b82f640" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Completed */}
                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-slate-400">Completed</CardTitle>
                    <p className="text-2xl font-bold text-green-400 font-mono">{stats.resumes_completed || 0}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="h-16">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[{ v: 10 }, { v: 18 }, { v: 15 }, { v: 22 }, { v: stats.resumes_completed || 15 }]}>
                          <Area type="monotone" dataKey="v" stroke="#22c55e" fill="#22c55e40" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Main Charts Row */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Resume Status Pie */}
                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader>
                    <CardTitle className="text-white">Resume Status Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={resumeStatusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={2}>
                          {resumeStatusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-wrap justify-center gap-4 mt-4">
                      {resumeStatusData.map((item, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="text-xs text-slate-400">{item.name}: {item.value}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Subscription Breakdown */}
                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader>
                    <CardTitle className="text-white">Subscription Tiers</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={subscriptionData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis type="number" stroke="#64748b" />
                        <YAxis dataKey="name" type="category" stroke="#64748b" width={80} />
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                        <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                          {subscriptionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Additional Stats Row */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "New Users Today", value: stats.new_users_today || 0 },
                  { label: "New Users This Month", value: stats.new_users_this_month || 0 },
                  { label: "Visitors Today", value: stats.visitors_today || 0 },
                  { label: "Total AI Chats", value: stats.total_ai_chats || 0 },
                  { label: "Successful Payments", value: stats.successful_payments || 0 },
                  { label: "Pending Payments", value: stats.pending_payments || 0 },
                  { label: "Users Overdue", value: stats.users_overdue || 0, highlight: "red" },
                  { label: "Users Due Soon", value: stats.users_due_soon || 0, highlight: "yellow" },
                ].map((stat, i) => (
                  <Card key={i} className="bg-slate-900/50 border-slate-800">
                    <CardContent className="pt-4 text-center">
                      <p className="text-xs text-slate-400 mb-1">{stat.label}</p>
                      <p className={`text-2xl font-bold font-mono ${stat.highlight === 'red' ? 'text-red-400' : stat.highlight === 'yellow' ? 'text-yellow-400' : 'text-white'}`}>
                        {stat.value}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* User Roles & Payment Status */}
              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader>
                    <CardTitle className="text-white">User Roles</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={userRolesData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" paddingAngle={2}>
                          {userRolesData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex justify-center gap-6 mt-2">
                      {userRolesData.map((item, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="text-xs text-slate-400">{item.name}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader>
                    <CardTitle className="text-white">Payment Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={paymentStatusData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" paddingAngle={2}>
                          {paymentStatusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex justify-center gap-6 mt-2">
                      {paymentStatusData.map((item, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="text-xs text-slate-400">{item.name}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
    </div>
  );
};

export default SuperAdminDashboardPage;
