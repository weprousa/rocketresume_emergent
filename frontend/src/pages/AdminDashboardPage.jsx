import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth, useTheme, api } from "../App";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import {
  Rocket, Users, FileText, TrendingUp, Eye, Settings, LogOut,
  Moon, Sun, LayoutDashboard, UserCog, Bell, Activity, ArrowRight,
  Crown, Shield, Menu, X, BarChart2, DollarSign, Calendar
} from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme, setTheme } = useTheme();
  const [stats, setStats] = useState({});
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    // Force dark mode for admin dashboard
    setTheme("dark");
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get("/admin/dashboard");
      setStats(response.data.stats || {});
      setActivities(response.data.recent_activities || []);
    } catch (error) {
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  // Mock chart data
  const resumeChartData = [
    { name: "Mon", created: 12, completed: 8 },
    { name: "Tue", created: 19, completed: 14 },
    { name: "Wed", created: 15, completed: 10 },
    { name: "Thu", created: 22, completed: 18 },
    { name: "Fri", created: 28, completed: 20 },
    { name: "Sat", created: 8, completed: 5 },
    { name: "Sun", created: 6, completed: 4 }
  ];

  const subscriptionData = [
    { name: "Free", value: stats.total_users - (stats.active_subscriptions || 0), color: "#64748b" },
    { name: "Gold", value: Math.floor((stats.active_subscriptions || 0) * 0.6), color: "#eab308" },
    { name: "Platinum", value: Math.floor((stats.active_subscriptions || 0) * 0.4), color: "#8b5cf6" }
  ];

  const navItems = [
    { icon: <LayoutDashboard className="w-5 h-5" />, label: "Dashboard", path: "/admin", active: true },
    { icon: <UserCog className="w-5 h-5" />, label: "OnBoard Users", path: "/admin/onboard" },
    { icon: <Bell className="w-5 h-5" />, label: "Banners", path: "/admin/banners" },
  ];

  return (
    <div className="min-h-screen bg-background dark grid-bg" data-testid="admin-dashboard-page">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900/95 backdrop-blur-xl border-r border-slate-800 transform transition-transform duration-200 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-4 border-b border-slate-800">
            <Link to="/" className="flex items-center gap-2 text-white">
              <Rocket className="w-8 h-8 text-cyan-400" />
              <span className="text-xl font-bold">Rocket Admin</span>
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
                    ? "bg-cyan-500/20 text-cyan-400 neon-border" 
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}

            {user?.role === "super_admin" && (
              <>
                <div className="pt-4 pb-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-4">Super Admin</span>
                </div>
                <Link
                  to="/superadmin"
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <Crown className="w-5 h-5" />
                  <span>Super Admin Panel</span>
                </Link>
              </>
            )}
          </nav>

          {/* User Section */}
          <div className="p-4 border-t border-slate-800">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center">
                <Shield className="w-5 h-5 text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-white truncate">{user?.name}</div>
                <div className="text-xs text-slate-400 truncate capitalize">{user?.role?.replace("_", " ")}</div>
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
              <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
            </div>
            <Button 
              variant="outline" 
              className="gap-2 border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/20"
              onClick={() => navigate("/admin/onboard")}
              data-testid="admin-dash-btn"
            >
              <UserCog className="w-4 h-4" /> OnBoard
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
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total Users", value: stats.total_users || 0, icon: <Users className="w-6 h-6" />, color: "cyan" },
                  { label: "Total Resumes", value: stats.total_resumes || 0, icon: <FileText className="w-6 h-6" />, color: "green" },
                  { label: "Today's Visitors", value: stats.visitors_today || 0, icon: <Eye className="w-6 h-6" />, color: "purple" },
                  { label: "Active Subscriptions", value: stats.active_subscriptions || 0, icon: <DollarSign className="w-6 h-6" />, color: "yellow" },
                ].map((stat, i) => (
                  <Card key={i} className="bg-slate-900/50 border-slate-800 hover:border-cyan-500/30 transition-colors neon-glow" data-testid={`stat-card-${i}`}>
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-slate-400">{stat.label}</p>
                          <p className="text-3xl font-bold text-white font-mono">{stat.value.toLocaleString()}</p>
                        </div>
                        <div className={`w-12 h-12 rounded-lg bg-${stat.color}-500/20 flex items-center justify-center text-${stat.color}-400`}>
                          {stat.icon}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Resume Activity Chart */}
                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <BarChart2 className="w-5 h-5 text-cyan-400" /> Resume Activity
                    </CardTitle>
                    <CardDescription className="text-slate-400">Weekly resume creation & completion</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={resumeChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="name" stroke="#64748b" />
                        <YAxis stroke="#64748b" />
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }}
                          labelStyle={{ color: "#f8fafc" }}
                        />
                        <Bar dataKey="created" fill="#06b6d4" name="Created" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="completed" fill="#22d3ee" name="Completed" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Subscription Breakdown */}
                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Crown className="w-5 h-5 text-cyan-400" /> Subscription Breakdown
                    </CardTitle>
                    <CardDescription className="text-slate-400">User distribution by plan</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={subscriptionData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {subscriptionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex justify-center gap-6 mt-4">
                      {subscriptionData.map((item, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="text-sm text-slate-400">{item.name}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Resume Status */}
              <div className="grid sm:grid-cols-3 gap-4">
                {[
                  { label: "Draft Resumes", value: stats.resumes_draft || 0, color: "slate" },
                  { label: "In Progress", value: stats.resumes_in_progress || 0, color: "yellow" },
                  { label: "Completed", value: stats.resumes_completed || 0, color: "green" },
                ].map((item, i) => (
                  <Card key={i} className="bg-slate-900/50 border-slate-800">
                    <CardContent className="pt-6 text-center">
                      <p className="text-sm text-slate-400 mb-1">{item.label}</p>
                      <p className={`text-4xl font-bold font-mono text-${item.color}-400`}>{item.value}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Recent Activity */}
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Activity className="w-5 h-5 text-cyan-400" /> Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {activities.length === 0 ? (
                    <p className="text-center text-slate-400 py-8">No recent activity</p>
                  ) : (
                    <div className="space-y-3">
                      {activities.slice(0, 10).map((activity, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 hover:bg-slate-800 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center">
                              <Eye className="w-4 h-4 text-cyan-400" />
                            </div>
                            <div>
                              <p className="text-sm text-white">{activity.action}</p>
                              <p className="text-xs text-slate-400">{activity.page}</p>
                            </div>
                          </div>
                          <span className="text-xs text-slate-500">
                            {new Date(activity.timestamp).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default AdminDashboardPage;
