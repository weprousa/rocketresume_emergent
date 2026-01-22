import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth, api } from "../App";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Rocket, ArrowLeft, Crown, Check } from "lucide-react";
import { toast } from "sonner";

const TemplatesPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [colorSchemes, setColorSchemes] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedColor, setSelectedColor] = useState("blue");

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const response = await api.get("/resumes/templates");
      setTemplates(response.data.templates || []);
      setColorSchemes(response.data.color_schemes || {});
    } catch (error) {
      console.error("Failed to fetch templates:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUseTemplate = async (templateId, isPremium) => {
    if (!user) {
      toast.error("Please login to use templates");
      navigate("/login");
      return;
    }

    if (isPremium && user.subscription_tier === "free") {
      toast.error("Upgrade to Gold or Platinum to use premium templates");
      navigate("/pricing");
      return;
    }

    try {
      const response = await api.post("/resumes/", {
        title: "New Resume",
        template_id: templateId,
        color_scheme: selectedColor
      });
      navigate(`/resume/${response.data.resume.resume_id}`);
    } catch (error) {
      toast.error("Failed to create resume");
    }
  };

  const defaultTemplates = [
    { template_id: "classic", name: "Classic", description: "Traditional professional layout", category: "general", is_premium: false },
    { template_id: "modern", name: "Modern", description: "Clean and contemporary design", category: "general", is_premium: false },
    { template_id: "creative", name: "Creative", description: "Bold and artistic layout", category: "creative", is_premium: false },
    { template_id: "executive", name: "Executive", description: "Sophisticated senior-level design", category: "executive", is_premium: true },
    { template_id: "minimal", name: "Minimal", description: "Simple and elegant", category: "general", is_premium: false },
    { template_id: "tech", name: "Tech", description: "Perfect for IT professionals", category: "technical", is_premium: false },
    { template_id: "academic", name: "Academic", description: "Ideal for research and academia", category: "technical", is_premium: false },
    { template_id: "compact", name: "Compact", description: "Fits more content in less space", category: "general", is_premium: false },
    { template_id: "bold", name: "Bold", description: "Stand out from the crowd", category: "creative", is_premium: true },
    { template_id: "professional", name: "Professional", description: "Timeless corporate style", category: "executive", is_premium: false }
  ];

  const displayTemplates = templates.length > 0 ? templates : defaultTemplates;

  const defaultColorSchemes = {
    blue: { primary: "#2563EB", secondary: "#3B82F6", accent: "#60A5FA" },
    green: { primary: "#059669", secondary: "#10B981", accent: "#34D399" },
    red: { primary: "#DC2626", secondary: "#EF4444", accent: "#F87171" },
    purple: { primary: "#7C3AED", secondary: "#8B5CF6", accent: "#A78BFA" },
    gray: { primary: "#374151", secondary: "#4B5563", accent: "#6B7280" }
  };

  const displayColorSchemes = Object.keys(colorSchemes).length > 0 ? colorSchemes : defaultColorSchemes;

  return (
    <div className="min-h-screen bg-background" data-testid="templates-page">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <Rocket className="w-8 h-8 text-primary" />
              <span className="text-xl font-bold">Rocket Resume</span>
            </Link>
            <Button variant="outline" onClick={() => navigate(-1)} className="gap-2">
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-12 bg-gradient-to-b from-primary/5 to-transparent">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            Professional Resume Templates
          </h1>
          <p className="text-muted-foreground mb-8">
            Choose from our collection of ATS-optimized templates designed by industry experts
          </p>

          {/* Color Scheme Selector */}
          <div className="flex items-center justify-center gap-3 mb-4">
            <span className="text-sm text-muted-foreground">Color Scheme:</span>
            <div className="flex gap-2">
              {Object.entries(displayColorSchemes).map(([name, colors]) => (
                <button
                  key={name}
                  onClick={() => setSelectedColor(name)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${
                    selectedColor === name ? "border-foreground scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: colors.primary }}
                  title={name}
                  data-testid={`color-${name}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Templates Grid */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {displayTemplates.map((template) => (
                <Card 
                  key={template.template_id} 
                  className="group hover-lift overflow-hidden"
                  data-testid={`template-${template.template_id}`}
                >
                  {/* Template Preview */}
                  <div 
                    className="aspect-[8.5/11] bg-white border-b border-border relative"
                    style={{ borderTop: `4px solid ${displayColorSchemes[selectedColor]?.primary || '#2563EB'}` }}
                  >
                    <div className="p-4 text-center">
                      <div className="h-4 w-24 mx-auto bg-gray-200 rounded mb-2" />
                      <div className="h-2 w-32 mx-auto bg-gray-100 rounded mb-4" />
                      <div className="space-y-2">
                        <div className="h-2 w-full bg-gray-100 rounded" />
                        <div className="h-2 w-3/4 bg-gray-100 rounded" />
                        <div className="h-2 w-5/6 bg-gray-100 rounded" />
                      </div>
                    </div>
                    
                    {/* Premium Badge */}
                    {template.is_premium && (
                      <Badge className="absolute top-2 right-2 gap-1">
                        <Crown className="w-3 h-3" /> Premium
                      </Badge>
                    )}

                    {/* Hover Overlay */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Button 
                        onClick={() => handleUseTemplate(template.template_id, template.is_premium)}
                        className="gap-2"
                        data-testid={`use-template-${template.template_id}`}
                      >
                        <Check className="w-4 h-4" /> Use Template
                      </Button>
                    </div>
                  </div>

                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg">{template.name}</CardTitle>
                    <CardDescription>{template.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="outline" className="capitalize">
                      {template.category}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      {!user && (
        <section className="py-16 bg-muted/50">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-2xl font-bold mb-4">Ready to Create Your Resume?</h2>
            <p className="text-muted-foreground mb-6">
              Sign up for free and start using our professional templates today
            </p>
            <Button onClick={() => navigate("/register")} className="gap-2">
              <Rocket className="w-4 h-4" /> Get Started Free
            </Button>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="py-8 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2025 Rocket Resume by Anwar v0.1. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default TemplatesPage;
