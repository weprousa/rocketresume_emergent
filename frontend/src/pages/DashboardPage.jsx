import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth, useTheme, api } from "../App";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Badge } from "../components/ui/badge";
import {
  Rocket, FileText, Plus, Search, Moon, Sun, LogOut, User, Settings,
  LayoutDashboard, BookOpen, CreditCard, ChevronRight, Trash2, Edit,
  Download, MessageSquare, Menu, X, Crown
} from "lucide-react";
import { toast } from "sonner";
import RocketAIChat from "../components/RocketAIChat";

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [motivationalPhrase, setMotivationalPhrase] = useState("");
  const [showAIChat, setShowAIChat] = useState(false);

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      const response = await api.get("/resumes/");
      setResumes(response.data.resumes || []);
      setMotivationalPhrase(response.data.phrase || "");
    } catch (error) {
      toast.error("Failed to load resumes");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateResume = async () => {
    try {
      const response = await api.post("/resumes/", { title: "New Resume" });
      toast.success(response.data.phrase || "Resume created!");
      navigate(`/resume/${response.data.resume.resume_id}`);
    } catch (error) {
      toast.error("Failed to create resume");
    }
  };

  const handleDeleteResume = async (resumeId) => {
    if (!window.confirm("Move this resume to recycle bin?")) return;
    try {
      await api.delete(`/resumes/${resumeId}`);
      toast.success("Resume moved to recycle bin");
      fetchResumes();
    } catch (error) {
      toast.error("Failed to delete resume");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const filteredResumes = resumes.filter(r =>
    r.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.sector?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const navItems = [
    { icon: <LayoutDashboard className="w-5 h-5" />, label: "Dashboard", path: "/dashboard", active: true },
    { icon: <FileText className="w-5 h-5" />, label: "Templates", path: "/templates" },
    { icon: <BookOpen className="w-5 h-5" />, label: "Knowledge Base", path: "/knowledge" },
    { icon: <CreditCard className="w-5 h-5" />, label: "Pricing", path: "/pricing" },
  ];

  const isAdmin = user?.role === "admin" || user?.role === "sub_admin";
  const isSuperAdmin = user?.role === "super_admin";

  return (
    <div className="min-h-screen bg-background flex" data-testid="dashboard-page">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border transform transition-transform duration-200 lg:translate-x-0 lg:static ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-4 border-b border-border">
            <Link to="/" className="flex items-center gap-2">
              <Rocket className="w-8 h-8 text-primary" />
              <span className="text-xl font-bold">Rocket Resume</span>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {navItems.map((item, i) => (
              <Link
                key={i}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  item.active ? 'bg-primary/10 text-primary' : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}

            {(isAdmin || isSuperAdmin) && (
              <>
                <div className="pt-4 pb-2">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4">Admin</span>
                </div>
                <Link
                  to="/admin"
                  className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
                >
                  <Settings className="w-5 h-5" />
                  <span>Admin Dashboard</span>
                </Link>
              </>
            )}

            {isSuperAdmin && (
              <Link
                to="/superadmin"
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
              >
                <Crown className="w-5 h-5" />
                <span>Super Admin</span>
              </Link>
            )}
          </nav>

          {/* User Section */}
          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                {user?.picture ? (
                  <img src={user.picture} alt={user.name} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <User className="w-5 h-5 text-primary" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{user?.name}</div>
                <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="capitalize">{user?.subscription_tier || "free"}</Badge>
              <div className="flex gap-2">
                <Button variant="ghost" size="icon" onClick={toggleTheme}>
                  {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={handleLogout} data-testid="logout-btn">
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b border-border">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </Button>
              <h1 className="text-2xl font-bold">My Resumes</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative hidden sm:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search resumes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64"
                  data-testid="search-resumes"
                />
              </div>
              <Button onClick={handleCreateResume} className="gap-2" data-testid="create-resume-btn">
                <Plus className="w-4 h-4" /> New Resume
              </Button>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-6">
          {/* Motivational Banner */}
          {motivationalPhrase && (
            <div className="mb-6 p-4 rounded-lg bg-primary/5 border border-primary/10 text-center">
              <span className="text-primary font-medium">{motivationalPhrase}</span>
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Resumes</p>
                    <p className="text-2xl font-bold">{resumes.length}</p>
                  </div>
                  <FileText className="w-8 h-8 text-primary opacity-50" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Completed</p>
                    <p className="text-2xl font-bold">{resumes.filter(r => r.status === "completed").length}</p>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">In Progress</p>
                    <p className="text-2xl font-bold">{resumes.filter(r => r.status === "in_progress").length}</p>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center">
                    <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Plan</p>
                    <p className="text-2xl font-bold capitalize">{user?.subscription_tier || "Free"}</p>
                  </div>
                  <Crown className="w-8 h-8 text-primary opacity-50" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Resumes Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
            </div>
          ) : filteredResumes.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <FileText className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <CardTitle className="mb-2">No Resumes Yet</CardTitle>
                <CardDescription className="mb-4">
                  Create your first resume and start your journey to landing your dream job.
                </CardDescription>
                <Button onClick={handleCreateResume} className="gap-2">
                  <Plus className="w-4 h-4" /> Create Resume
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredResumes.map((resume) => (
                <Card key={resume.resume_id} className="hover-lift group" data-testid={`resume-card-${resume.resume_id}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{resume.title}</CardTitle>
                        <CardDescription>{resume.sector || "No sector"}</CardDescription>
                      </div>
                      <Badge variant={
                        resume.status === "completed" ? "default" :
                        resume.status === "in_progress" ? "secondary" : "outline"
                      }>
                        {resume.status?.replace("_", " ") || "Draft"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-4">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium">{resume.progress_percent || 0}%</span>
                      </div>
                      <Progress value={resume.progress_percent || 0} className="h-2" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        Updated {new Date(resume.updated_at).toLocaleDateString()}
                      </span>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" onClick={() => navigate(`/resume/${resume.resume_id}`)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => window.open(`/api/resumes/${resume.resume_id}/pdf`, '_blank')}>
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteResume(resume.resume_id)} className="text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Rocket AI Chat Button */}
      <button
        onClick={() => setShowAIChat(!showAIChat)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all flex items-center justify-center animate-pulse-glow z-50"
        data-testid="rocket-ai-btn"
      >
        <MessageSquare className="w-6 h-6" />
      </button>

      {/* Rocket AI Chat Panel */}
      {showAIChat && (
        <RocketAIChat onClose={() => setShowAIChat(false)} />
      )}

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

export default DashboardPage;
