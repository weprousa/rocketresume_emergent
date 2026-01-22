import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth, api } from "../App";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { ArrowLeft, BarChart2, Crown, TrendingUp, Users, FileText, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

const MoreDataPage = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMoreData();
  }, []);

  const fetchMoreData = async () => {
    try {
      const response = await api.get("/superadmin/more-data");
      setData(response.data || {});
    } catch (error) {
      toast.error("Failed to load additional data");
    } finally {
      setLoading(false);
    }
  };

  // Mock additional chart data
  const hourlyActivityData = Array.from({ length: 24 }, (_, i) => ({
    hour: `${i}:00`,
    activity: Math.floor(Math.random() * 50) + 10
  }));

  const deviceBreakdownData = [
    { name: "Desktop", value: 65, color: "#06b6d4" },
    { name: "Mobile", value: 28, color: "#8b5cf6" },
    { name: "Tablet", value: 7, color: "#22c55e" }
  ];

  const browserData = [
    { name: "Chrome", value: 58, color: "#f59e0b" },
    { name: "Safari", value: 22, color: "#3b82f6" },
    { name: "Firefox", value: 12, color: "#ef4444" },
    { name: "Other", value: 8, color: "#64748b" }
  ];

  const conversionFunnelData = [
    { stage: "Visitors", count: 10000 },
    { stage: "Sign Ups", count: 2500 },
    { stage: "Resume Started", count: 1800 },
    { stage: "Resume Completed", count: 900 },
    { stage: "Paid Users", count: 300 }
  ];

  const monthlyGrowthData = [
    { month: "Jan", users: 500, resumes: 800 },
    { month: "Feb", users: 650, resumes: 950 },
    { month: "Mar", users: 800, resumes: 1200 },
    { month: "Apr", users: 950, resumes: 1450 },
    { month: "May", users: 1100, resumes: 1700 },
    { month: "Jun", users: 1300, resumes: 2000 }
  ];

  const featureUsageData = [
    { feature: "AI Chat", usage: 85 },
    { feature: "PDF Export", usage: 92 },
    { feature: "Templates", usage: 78 },
    { feature: "ATS Check", usage: 65 },
    { feature: "Knowledge Base", usage: 45 }
  ];

  const sectorPopularityData = (data.sector_breakdown || [
    { _id: "Software Engineering", count: 450 },
    { _id: "Data Science", count: 380 },
    { _id: "Marketing", count: 320 },
    { _id: "Finance", count: 280 },
    { _id: "Healthcare", count: 240 }
  ]).slice(0, 10);

  const templateUsageData = (data.template_usage || [
    { _id: "modern", count: 520 },
    { _id: "classic", count: 480 },
    { _id: "tech", count: 340 },
    { _id: "creative", count: 280 },
    { _id: "minimal", count: 220 }
  ]).slice(0, 5);

  const dailyRegistrations = data.daily_registrations || [
    { date: "Mon", count: 45 },
    { date: "Tue", count: 52 },
    { date: "Wed", count: 48 },
    { date: "Thu", count: 61 },
    { date: "Fri", count: 55 },
    { date: "Sat", count: 38 },
    { date: "Sun", count: 32 }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white" data-testid="more-data-page">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-sm border-b border-slate-800">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/superadmin")}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <BarChart2 className="w-6 h-6 text-purple-400" />
              <h1 className="text-xl font-bold">More Data - Extended Analytics</h1>
            </div>
          </div>
          <Button onClick={() => navigate("/superadmin")} variant="outline" className="border-purple-500/50 text-purple-400">
            Back to Dashboard
          </Button>
        </div>
      </header>

      {/* Content */}
      <div className="p-6 space-y-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
          </div>
        ) : (
          <>
            {/* Row 1: Sector Breakdown & Template Usage */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-purple-400" /> Resume by Sector
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={sectorPopularityData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis type="number" stroke="#64748b" />
                      <YAxis dataKey="_id" type="category" stroke="#64748b" width={120} tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                      <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-purple-400" /> Template Usage
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={templateUsageData.map((t, i) => ({
                          name: t._id,
                          value: t.count,
                          color: ["#06b6d4", "#8b5cf6", "#22c55e", "#f59e0b", "#ef4444"][i]
                        }))}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        dataKey="value"
                        paddingAngle={2}
                      >
                        {templateUsageData.map((_, i) => (
                          <Cell key={i} fill={["#06b6d4", "#8b5cf6", "#22c55e", "#f59e0b", "#ef4444"][i]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap justify-center gap-4 mt-4">
                    {templateUsageData.map((t, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: ["#06b6d4", "#8b5cf6", "#22c55e", "#f59e0b", "#ef4444"][i] }} />
                        <span className="text-xs text-slate-400 capitalize">{t._id}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Row 2: Daily Registrations & Monthly Growth */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-purple-400" /> Daily Registrations (Last 7 Days)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={dailyRegistrations}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="date" stroke="#64748b" />
                      <YAxis stroke="#64748b" />
                      <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                      <Area type="monotone" dataKey="count" stroke="#06b6d4" fill="#06b6d440" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-purple-400" /> Monthly Growth
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={monthlyGrowthData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="month" stroke="#64748b" />
                      <YAxis stroke="#64748b" />
                      <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                      <Line type="monotone" dataKey="users" stroke="#06b6d4" strokeWidth={2} />
                      <Line type="monotone" dataKey="resumes" stroke="#8b5cf6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                  <div className="flex justify-center gap-6 mt-2">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-cyan-400" />
                      <span className="text-xs text-slate-400">Users</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-purple-400" />
                      <span className="text-xs text-slate-400">Resumes</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Row 3: Device & Browser Breakdown */}
            <div className="grid lg:grid-cols-3 gap-6">
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white text-sm">Device Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={deviceBreakdownData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" paddingAngle={2}>
                        {deviceBreakdownData.map((entry, index) => (
                          <Cell key={index} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex justify-center gap-4 mt-2">
                    {deviceBreakdownData.map((d, i) => (
                      <div key={i} className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                        <span className="text-xs text-slate-400">{d.name}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white text-sm">Browser Usage</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={browserData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" paddingAngle={2}>
                        {browserData.map((entry, index) => (
                          <Cell key={index} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex justify-center gap-4 mt-2">
                    {browserData.map((d, i) => (
                      <div key={i} className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                        <span className="text-xs text-slate-400">{d.name}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white text-sm">Feature Usage %</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {featureUsageData.map((f, i) => (
                      <div key={i}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-400">{f.feature}</span>
                          <span className="text-white">{f.usage}%</span>
                        </div>
                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-purple-500 rounded-full" style={{ width: `${f.usage}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Row 4: Conversion Funnel & Hourly Activity */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Conversion Funnel</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={conversionFunnelData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="stage" stroke="#64748b" tick={{ fontSize: 10 }} />
                      <YAxis stroke="#64748b" />
                      <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                      <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Hourly Activity (24h)</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={hourlyActivityData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="hour" stroke="#64748b" tick={{ fontSize: 9 }} interval={3} />
                      <YAxis stroke="#64748b" />
                      <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "8px" }} />
                      <Area type="monotone" dataKey="activity" stroke="#22c55e" fill="#22c55e40" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* AI Usage Stats */}
            {data.ai_usage && (
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">AI Usage Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    {Object.entries(data.ai_usage).map(([key, value], i) => (
                      <div key={i} className="text-center p-4 bg-slate-800/50 rounded-lg">
                        <p className="text-2xl font-bold text-purple-400 font-mono">{value}</p>
                        <p className="text-xs text-slate-400 capitalize">{key.replace("_", " ")}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default MoreDataPage;
