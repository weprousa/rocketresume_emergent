import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, useTheme, api } from "../App";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { 
  Rocket, FileText, Brain, Shield, Star, ChevronRight, 
  Users, CheckCircle, ArrowRight, Search, Moon, Sun, Menu, X
} from "lucide-react";

const LandingPage = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [stats, setStats] = useState({ resumes_created: 0, users_count: 0, ai_interactions: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetchBanners();
    fetchStats();
    trackVisit();
  }, []);

  const fetchBanners = async () => {
    try {
      const response = await api.get("/public/banners");
      setBanners(response.data.banners || []);
    } catch (error) {
      console.error("Failed to fetch banners:", error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get("/public/stats");
      setStats(response.data.stats);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const trackVisit = async () => {
    try {
      await api.post("/public/track", { action: "page_view", page: "/" });
    } catch (error) {
      // Silent fail
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const testimonials = [
    { name: "Sarah M.", role: "Software Engineer at Google", quote: "Rocket Resume helped me land my dream job. The AI suggestions were spot-on!", rating: 5 },
    { name: "James T.", role: "Marketing Director", quote: "Finally, a resume builder that understands ATS. Got 3x more callbacks!", rating: 5 },
    { name: "Emily R.", role: "Data Scientist at Meta", quote: "The sector-specific templates made all the difference. Highly recommend!", rating: 5 },
  ];

  const features = [
    { icon: <Brain className="w-6 h-6" />, title: "Rocket AI Assistant", desc: "Get personalized resume suggestions powered by GPT-5.2" },
    { icon: <Shield className="w-6 h-6" />, title: "ATS Optimized", desc: "Beat applicant tracking systems with our proven formats" },
    { icon: <FileText className="w-6 h-6" />, title: "50+ Sector Templates", desc: "Industry-specific templates for Tech, Healthcare, Finance & more" },
    { icon: <Star className="w-6 h-6" />, title: "Fortune 500 Insights", desc: "Learn what top companies look for in candidates" },
  ];

  return (
    <div className="min-h-screen bg-background" data-testid="landing-page">
      {/* Scrolling Banner */}
      {banners.length > 0 && (
        <div className="bg-primary text-primary-foreground py-2 overflow-hidden">
          <div className="scroll-banner">
            <div className="scroll-banner-content">
              {banners.concat(banners).map((banner, i) => (
                <span key={i} className="mx-8 text-sm font-medium">
                  {banner.text}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="sticky top-0 z-50 glass border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2" data-testid="logo">
              <Rocket className="w-8 h-8 text-primary" />
              <span className="text-xl font-bold">Rocket Resume</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-6">
              <Link to="/knowledge" className="text-muted-foreground hover:text-foreground transition-colors">
                Knowledge Base
              </Link>
              <Link to="/pricing" className="text-muted-foreground hover:text-foreground transition-colors">
                Pricing
              </Link>
              <form onSubmit={handleSearch} className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-48"
                  data-testid="search-input"
                />
              </form>
              <Button variant="ghost" size="icon" onClick={toggleTheme} data-testid="theme-toggle">
                {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </Button>
              {user ? (
                <Button onClick={() => navigate("/dashboard")} data-testid="dashboard-btn">
                  Dashboard
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => navigate("/login")} data-testid="login-btn">
                    Log In
                  </Button>
                  <Button onClick={() => navigate("/register")} data-testid="get-started-btn">
                    Get Started
                  </Button>
                </div>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </Button>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden py-4 border-t border-border animate-fade-in">
              <div className="flex flex-col gap-4">
                <Link to="/knowledge" className="text-muted-foreground hover:text-foreground">Knowledge Base</Link>
                <Link to="/pricing" className="text-muted-foreground hover:text-foreground">Pricing</Link>
                <form onSubmit={handleSearch}>
                  <Input type="search" placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                </form>
                {user ? (
                  <Button onClick={() => navigate("/dashboard")}>Dashboard</Button>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => navigate("/login")}>Log In</Button>
                    <Button onClick={() => navigate("/register")}>Get Started</Button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="animate-fade-in">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
                <Rocket className="w-4 h-4" />
                <span>Trusted by {(stats.users_count || 1000).toLocaleString()}+ job seekers</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
                Resume that has{" "}
                <span className="text-primary">Rocket effects!</span>
              </h1>
              <p className="text-lg text-muted-foreground mb-8 max-w-xl">
                Build ATS-optimized resumes with AI-powered suggestions. Land interviews at Fortune 500 companies with sector-specific templates.
              </p>
              <div className="flex flex-wrap gap-4">
                <Button size="lg" onClick={() => navigate("/register")} className="gap-2" data-testid="hero-get-started">
                  Start Building Free <ArrowRight className="w-5 h-5" />
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate("/templates")} data-testid="view-templates">
                  View Templates
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-4">
                By Anwar v0.1 • No credit card required
              </p>
            </div>
            <div className="relative animate-slide-in hidden lg:block">
              <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 to-accent/20 rounded-2xl blur-2xl" />
              <img
                src="https://images.unsplash.com/photo-1758691736975-9f7f643d178e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1Mjh8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBkaXZlcnNlJTIwdGVhbSUyMG9mZmljZXxlbnwwfHx8fDE3NjkwNzA4MDF8MA&ixlib=rb-4.1.0&q=85"
                alt="Professional team"
                className="relative rounded-2xl shadow-2xl w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { value: stats.resumes_created || "10,000+", label: "Resumes Created" },
              { value: stats.users_count || "5,000+", label: "Happy Users" },
              { value: "50+", label: "Industry Sectors" },
              { value: "95%", label: "ATS Pass Rate" },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary">{stat.value}</div>
                <div className="text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Why Choose Rocket Resume?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Built with insights from Fortune 500 recruiters and powered by cutting-edge AI
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, i) => (
              <div key={i} className="p-6 rounded-xl border border-border bg-card hover-lift cursor-default" data-testid={`feature-${i}`}>
                <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Success Stories
            </h2>
            <p className="text-muted-foreground">Join thousands who landed their dream jobs</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((t, i) => (
              <div key={i} className="p-6 rounded-xl bg-card border border-border hover-lift" data-testid={`testimonial-${i}`}>
                <div className="flex gap-1 mb-4">
                  {[...Array(t.rating)].map((_, j) => (
                    <Star key={j} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-foreground mb-4">"{t.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="font-semibold">{t.name}</div>
                    <div className="text-sm text-muted-foreground">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Launch Your Career?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Join thousands of professionals who trust Rocket Resume to land their dream jobs.
          </p>
          <Button size="lg" onClick={() => navigate("/register")} className="gap-2" data-testid="cta-button">
            Create Your Resume <Rocket className="w-5 h-5" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Rocket className="w-6 h-6 text-primary" />
                <span className="font-bold">Rocket Resume</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Resume that has Rocket effects! Build ATS-optimized resumes with AI.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/templates" className="hover:text-foreground">Templates</Link></li>
                <li><Link to="/pricing" className="hover:text-foreground">Pricing</Link></li>
                <li><Link to="/knowledge" className="hover:text-foreground">Knowledge Base</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground">About Us</a></li>
                <li><a href="#" className="hover:text-foreground">Careers</a></li>
                <li><a href="#" className="hover:text-foreground">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-foreground">Terms of Service</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-border text-center text-sm text-muted-foreground">
            <p>© 2025 Rocket Resume by Anwar v0.1. All rights reserved.</p>
            <p className="mt-2 flex items-center justify-center gap-2">
              <Shield className="w-4 h-4" /> Your data is encrypted and secure
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
