import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, api } from "../App";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { ArrowLeft, Database, Plus, Edit, Trash2, ExternalLink, BookOpen } from "lucide-react";
import { toast } from "sonner";

const SiteIntelligencePage = () => {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    source_url: "",
    category: "general"
  });

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await api.get("/superadmin/intelligence");
      setDocuments(response.data.documents || []);
    } catch (error) {
      toast.error("Failed to load site intelligence documents");
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    try {
      await api.post("/superadmin/intelligence", formData);
      toast.success("Documentation added successfully");
      setShowAddModal(false);
      setFormData({ title: "", content: "", source_url: "", category: "general" });
      fetchDocuments();
    } catch (error) {
      toast.error("Failed to add documentation");
    }
  };

  const handleUpdate = async () => {
    if (!editingDoc) return;
    try {
      await api.put(`/superadmin/intelligence/${editingDoc.doc_id}`, formData);
      toast.success("Documentation updated successfully");
      setEditingDoc(null);
      fetchDocuments();
    } catch (error) {
      toast.error("Failed to update documentation");
    }
  };

  const handleDelete = async (docId) => {
    if (!window.confirm("Are you sure you want to delete this documentation?")) return;
    try {
      await api.delete(`/superadmin/intelligence/${docId}`);
      toast.success("Documentation deleted");
      fetchDocuments();
    } catch (error) {
      toast.error("Failed to delete documentation");
    }
  };

  const openEditModal = (doc) => {
    setEditingDoc(doc);
    setFormData({
      title: doc.title || "",
      content: doc.content || "",
      source_url: doc.source_url || "",
      category: doc.category || "general"
    });
  };

  const categories = [
    { value: "general", label: "General" },
    { value: "ats_optimization", label: "ATS Optimization" },
    { value: "industry_insights", label: "Industry Insights" },
    { value: "trends", label: "Trends" },
    { value: "ai_tools", label: "AI Tools" },
    { value: "resume_tips", label: "Resume Tips" }
  ];

  // Pre-populated Site Intelligence Docs
  const defaultDocs = [
    {
      doc_id: "default_1",
      ref_number: 1,
      title: "ATS Resume Format Guide",
      category: "ats_optimization",
      content: "Summary: Use ATS-Friendly Format, Put Contact Info First, Tailor to the Job, Use Clean Layout, Focus on Achievements, Keep It Concise, Save in Right File Type (.DOCX preferred)..."
    },
    {
      doc_id: "default_2",
      ref_number: 2,
      title: "Ex-Google Recruiter Reveals Resume Truth",
      category: "industry_insights",
      content: "Main Thesis: The popular belief that you must 'beat the ATS' with special formatting and keyword stuffing is largely false. ATS platforms are databases that store resumes, not automatic gatekeepers..."
    },
    {
      doc_id: "default_3",
      ref_number: 3,
      title: "Resume Tips & Trends 2025/2026",
      category: "trends",
      content: "10 Resume Tips: Make Your Resume ATS-Friendly, Tailor Your Resume to Each Job, Lead With Impact, Use Clean Templates, Highlight Both Hard and Soft Skills..."
    },
    {
      doc_id: "default_4",
      ref_number: 4,
      title: "How to Write a Professional Resume Using AI | 2025",
      category: "ai_tools",
      content: "Using AI to Transform Your Resume Writing: Start with Clear Structure, Use AI to Generate Strong Summaries, Turn Job Descriptions into Tailored Content..."
    }
  ];

  const displayDocs = documents.length > 0 ? documents : defaultDocs;

  return (
    <div className="min-h-screen bg-slate-950 text-white" data-testid="site-intelligence-page">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-sm border-b border-slate-800">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/superadmin")}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Database className="w-6 h-6 text-purple-400" />
              <h1 className="text-xl font-bold">Site Intelligence Documentations</h1>
            </div>
          </div>
          <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-purple-600 hover:bg-purple-700" data-testid="add-doc-btn">
                <Plus className="w-4 h-4" /> Add Documentation
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-800 max-w-2xl">
              <DialogHeader>
                <DialogTitle className="text-white">Add Site Intelligence Documentation</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="bg-slate-800 border-slate-700"
                      placeholder="Documentation title"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                      <SelectTrigger className="bg-slate-800 border-slate-700">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Source URL (optional)</Label>
                  <Input
                    value={formData.source_url}
                    onChange={(e) => setFormData({ ...formData, source_url: e.target.value })}
                    className="bg-slate-800 border-slate-700"
                    placeholder="https://..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>Content</Label>
                  <Textarea
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    className="bg-slate-800 border-slate-700 min-h-[200px]"
                    placeholder="Enter the intelligence documentation content..."
                  />
                </div>
                <Button onClick={handleAdd} className="w-full bg-purple-600 hover:bg-purple-700">
                  Add Documentation
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Info Banner */}
      <div className="mx-6 mt-6 p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
        <div className="flex items-start gap-3">
          <BookOpen className="w-5 h-5 text-purple-400 mt-0.5" />
          <div>
            <h3 className="font-semibold text-purple-300">About Site Intelligence</h3>
            <p className="text-sm text-slate-400 mt-1">
              This page is only accessible to Super Admins. The documentation stored here heavily influences the Rocket AI assistant's recommendations and outputs. Add references from trusted sources to improve the AI's guidance quality.
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
          </div>
        ) : (
          <div className="space-y-4">
            {displayDocs.map((doc) => (
              <Card key={doc.doc_id} className="bg-slate-900/50 border-slate-800" data-testid={`doc-${doc.doc_id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className="text-purple-400 border-purple-500/50">
                          Ref# {doc.ref_number?.toString().padStart(2, '0') || '01'}
                        </Badge>
                        <Badge variant="secondary" className="capitalize">
                          {doc.category?.replace("_", " ")}
                        </Badge>
                      </div>
                      <CardTitle className="text-lg text-white">{doc.title}</CardTitle>
                      {doc.source_url && (
                        <a
                          href={doc.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-purple-400 hover:underline flex items-center gap-1 mt-1"
                        >
                          <ExternalLink className="w-3 h-3" /> Source
                        </a>
                      )}
                    </div>
                    {!doc.doc_id.startsWith("default_") && (
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEditModal(doc)} className="h-8 w-8">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(doc.doc_id)} className="h-8 w-8 text-red-400 hover:text-red-300">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="bg-slate-800/50 rounded-lg p-4 text-sm text-slate-300 whitespace-pre-wrap max-h-[300px] overflow-y-auto">
                    {doc.content}
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    {doc.created_at ? `Added: ${new Date(doc.created_at).toLocaleDateString()}` : "Pre-configured"}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <Dialog open={!!editingDoc} onOpenChange={() => setEditingDoc(null)}>
        <DialogContent className="bg-slate-900 border-slate-800 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Edit Documentation</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="bg-slate-800 border-slate-700"
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Source URL (optional)</Label>
              <Input
                value={formData.source_url}
                onChange={(e) => setFormData({ ...formData, source_url: e.target.value })}
                className="bg-slate-800 border-slate-700"
              />
            </div>
            <div className="space-y-2">
              <Label>Content</Label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="bg-slate-800 border-slate-700 min-h-[200px]"
              />
            </div>
            <Button onClick={handleUpdate} className="w-full bg-purple-600 hover:bg-purple-700">
              Update Documentation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SiteIntelligencePage;
