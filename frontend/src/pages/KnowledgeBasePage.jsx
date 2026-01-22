import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../App";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { 
  Rocket, Search, BookOpen, Video, FileText, ExternalLink, 
  ArrowLeft, Eye, ChevronRight 
} from "lucide-react";

const KnowledgeBasePage = () => {
  const navigate = useNavigate();
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [articlesRes, categoriesRes] = await Promise.all([
        api.get("/knowledge/"),
        api.get("/knowledge/categories")
      ]);
      setArticles(articlesRes.data.articles || []);
      setCategories(categoriesRes.data.categories || []);
    } catch (error) {
      console.error("Failed to fetch knowledge base:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchByCategory = async (category) => {
    setSelectedCategory(category);
    setLoading(true);
    try {
      const url = category === "all" ? "/knowledge/" : `/knowledge/?category=${category}`;
      const response = await api.get(url);
      setArticles(response.data.articles || []);
    } catch (error) {
      console.error("Failed to fetch articles:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      fetchData();
      return;
    }
    setLoading(true);
    try {
      const response = await api.get(`/knowledge/?search=${encodeURIComponent(searchQuery)}`);
      setArticles(response.data.articles || []);
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const defaultCategories = [
    { id: "all", name: "All Topics", description: "Browse all articles" },
    { id: "resume_tips", name: "Resume Tips", description: "Expert advice on resume writing" },
    { id: "interview_prep", name: "Interview Preparation", description: "Ace your interviews" },
    { id: "ats_optimization", name: "ATS Optimization", description: "Beat the bots" },
    { id: "fortune_500", name: "Fortune 500 Insights", description: "What top companies look for" },
    { id: "career_advice", name: "Career Advice", description: "General career guidance" }
  ];

  const displayCategories = categories.length > 0 ? [{ id: "all", name: "All Topics" }, ...categories] : defaultCategories;

  const defaultArticles = [
    {
      article_id: "1",
      title: "ATS-Friendly Resume Format: The Complete Guide",
      category: "ats_optimization",
      content: "Most employers first screen resumes through an Applicant Tracking System (ATS). Learn how to optimize your resume format...",
      view_count: 1250,
      tags: ["ATS", "format", "keywords"]
    },
    {
      article_id: "2",
      title: "Writing Achievement-Based Bullet Points",
      category: "resume_tips",
      content: "Focus on achievements, not just duties. Quantify your impact with metrics and the STAR method...",
      view_count: 980,
      tags: ["achievements", "bullet points", "metrics"]
    },
    {
      article_id: "3",
      title: "Fortune 500 Hiring: What Top Companies Look For",
      category: "fortune_500",
      content: "Insights from recruiters at Fortune 500 companies including cultural fit, growth mindset, and leadership potential...",
      view_count: 2100,
      tags: ["Fortune 500", "hiring", "corporate"]
    }
  ];

  const displayArticles = articles.length > 0 ? articles : defaultArticles;

  return (
    <div className="min-h-screen bg-background" data-testid="knowledge-base-page">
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
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
            <BookOpen className="w-4 h-4" />
            <span>Knowledge Base</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            Career Resources & Guides
          </h1>
          <p className="text-muted-foreground mb-8">
            Expert advice on resume writing, interview prep, and landing your dream job
          </p>
          <form onSubmit={handleSearch} className="max-w-xl mx-auto flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search articles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="search-knowledge"
              />
            </div>
            <Button type="submit">Search</Button>
          </form>
        </div>
      </section>

      {/* Content */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid lg:grid-cols-4 gap-8">
            {/* Sidebar - Categories */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Categories</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1">
                  {displayCategories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => fetchByCategory(cat.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        selectedCategory === cat.id
                          ? "bg-primary/10 text-primary"
                          : "hover:bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                      data-testid={`category-${cat.id}`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </CardContent>
              </Card>

              {/* Featured Videos */}
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Video className="w-5 h-5" /> Featured Videos
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { title: "Resume Tips for 2025", duration: "12:34" },
                    { title: "ATS Optimization Guide", duration: "8:21" },
                    { title: "Interview Masterclass", duration: "15:45" }
                  ].map((video, i) => (
                    <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted cursor-pointer">
                      <div className="w-16 h-10 bg-muted rounded flex items-center justify-center">
                        <Video className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{video.title}</p>
                        <p className="text-xs text-muted-foreground">{video.duration}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Main Content - Articles */}
            <div className="lg:col-span-3">
              {loading ? (
                <div className="flex justify-center py-12">
                  <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
                </div>
              ) : displayArticles.length === 0 ? (
                <Card className="text-center py-12">
                  <CardContent>
                    <FileText className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                    <CardTitle className="mb-2">No Articles Found</CardTitle>
                    <CardDescription>
                      Try a different search term or browse categories
                    </CardDescription>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {displayArticles.map((article) => (
                    <Card key={article.article_id} className="hover-lift cursor-pointer" data-testid={`article-${article.article_id}`}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <Badge variant="outline" className="mb-2 capitalize">
                              {article.category?.replace("_", " ")}
                            </Badge>
                            <CardTitle className="text-xl">{article.title}</CardTitle>
                          </div>
                          <ChevronRight className="w-5 h-5 text-muted-foreground" />
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-muted-foreground line-clamp-2 mb-4">
                          {article.content?.substring(0, 200)}...
                        </p>
                        <div className="flex items-center justify-between">
                          <div className="flex gap-2">
                            {article.tags?.slice(0, 3).map((tag, i) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Eye className="w-4 h-4" />
                            <span>{article.view_count || 0} views</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-muted/50">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold mb-4">Ready to Apply What You've Learned?</h2>
          <p className="text-muted-foreground mb-6">
            Put these tips into practice with our AI-powered resume builder
          </p>
          <Button onClick={() => navigate("/register")} className="gap-2">
            <Rocket className="w-4 h-4" /> Create Your Resume
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2025 Rocket Resume by Anwar v0.1. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default KnowledgeBasePage;
