import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth, api } from "../App";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";
import { Badge } from "../components/ui/badge";
import { Progress } from "../components/ui/progress";
import {
  Rocket, ArrowLeft, Save, Download, Wand2, Plus, Trash2, GripVertical,
  User, Mail, Phone, MapPin, Linkedin, Globe, Briefcase, GraduationCap,
  Award, Languages, Lightbulb, FileText
} from "lucide-react";
import { toast } from "sonner";
import RocketAIChat from "../components/RocketAIChat";

const SECTORS = [
  "Artificial Intelligence", "Machine Learning", "Data Science", "Software Engineering",
  "Web Development", "Mobile Development", "Cloud Computing", "Cybersecurity",
  "DevOps", "Blockchain", "IoT", "Robotics", "Biotechnology", "Pharmaceutical",
  "Healthcare", "Medical", "Nursing", "Finance", "Banking", "Investment",
  "Accounting", "Marketing", "Digital Marketing", "Sales", "Human Resources",
  "Legal", "Law", "Education", "Teaching", "Research", "Science", "Physics",
  "Chemistry", "Biology", "Environmental", "Architecture", "Civil Engineering",
  "Mechanical Engineering", "Electrical Engineering", "Chemical Engineering",
  "Aerospace", "Automotive", "Manufacturing", "Supply Chain", "Logistics",
  "Retail", "Hospitality", "Real Estate", "Media", "Journalism", "Arts",
  "Design", "Music", "Entertainment", "Sports", "Government", "Non-Profit"
];

const COLOR_SCHEMES = {
  blue: { primary: "#2563EB", secondary: "#3B82F6" },
  green: { primary: "#059669", secondary: "#10B981" },
  red: { primary: "#DC2626", secondary: "#EF4444" },
  purple: { primary: "#7C3AED", secondary: "#8B5CF6" },
  gray: { primary: "#374151", secondary: "#4B5563" }
};

const ResumeBuilderPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [motivationalPhrase, setMotivationalPhrase] = useState("");
  const [showAIChat, setShowAIChat] = useState(false);
  const [sectors, setSectors] = useState(SECTORS);

  useEffect(() => {
    if (id) {
      fetchResume();
    } else {
      // Create new resume
      setResume({
        title: "Untitled Resume",
        sector: "",
        template_id: "classic",
        color_scheme: "blue",
        full_name: user?.name || "",
        email: user?.email || "",
        phone: "",
        address: "",
        linkedin: "",
        website: "",
        summary: "",
        education: [],
        experience: [],
        skills: [],
        certifications: [],
        projects: [],
        languages: []
      });
      setLoading(false);
    }
    fetchSectors();
  }, [id, user]);

  const fetchResume = async () => {
    try {
      const response = await api.get(`/resumes/${id}`);
      setResume(response.data.resume);
    } catch (error) {
      toast.error("Resume not found");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const fetchSectors = async () => {
    try {
      const response = await api.get("/resumes/sectors");
      if (response.data.sectors) {
        setSectors(response.data.sectors);
      }
    } catch (error) {
      // Use default sectors
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let response;
      if (resume.resume_id) {
        response = await api.put(`/resumes/${resume.resume_id}`, resume);
      } else {
        response = await api.post("/resumes/", resume);
        if (response.data.resume.resume_id) {
          navigate(`/resume/${response.data.resume.resume_id}`, { replace: true });
        }
      }
      setResume(response.data.resume);
      setMotivationalPhrase(response.data.phrase || "Saved successfully!");
      toast.success(response.data.phrase || "Resume saved!");
    } catch (error) {
      toast.error("Failed to save resume");
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field, value) => {
    setResume(prev => ({ ...prev, [field]: value }));
  };

  const addEducation = () => {
    setResume(prev => ({
      ...prev,
      education: [...prev.education, { institution: "", degree: "", field_of_study: "", start_date: "", end_date: "" }]
    }));
  };

  const updateEducation = (index, field, value) => {
    setResume(prev => ({
      ...prev,
      education: prev.education.map((e, i) => i === index ? { ...e, [field]: value } : e)
    }));
  };

  const removeEducation = (index) => {
    setResume(prev => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index)
    }));
  };

  const addExperience = () => {
    setResume(prev => ({
      ...prev,
      experience: [...prev.experience, { company: "", title: "", location: "", start_date: "", end_date: "", current: false, description: "", achievements: [] }]
    }));
  };

  const updateExperience = (index, field, value) => {
    setResume(prev => ({
      ...prev,
      experience: prev.experience.map((e, i) => i === index ? { ...e, [field]: value } : e)
    }));
  };

  const removeExperience = (index) => {
    setResume(prev => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index)
    }));
  };

  const addSkill = () => {
    setResume(prev => ({
      ...prev,
      skills: [...prev.skills, { name: "", level: "Intermediate", category: "" }]
    }));
  };

  const updateSkill = (index, field, value) => {
    setResume(prev => ({
      ...prev,
      skills: prev.skills.map((s, i) => i === index ? { ...s, [field]: value } : s)
    }));
  };

  const removeSkill = (index) => {
    setResume(prev => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== index)
    }));
  };

  const handleDownloadPDF = () => {
    if (resume.resume_id) {
      window.open(`${process.env.REACT_APP_BACKEND_URL}/api/resumes/${resume.resume_id}/pdf`, '_blank');
    } else {
      toast.error("Please save the resume first");
    }
  };

  const handleAISuggestions = async () => {
    if (!resume.resume_id) {
      toast.error("Please save the resume first");
      return;
    }

    try {
      const response = await api.post("/ai/suggestions", { resume_id: resume.resume_id, section: "general" });
      toast.success("AI suggestions generated! Check the preview.");
      setShowAIChat(true);
    } catch (error) {
      toast.error("Failed to get AI suggestions");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
      </div>
    );
  }

  const colorScheme = COLOR_SCHEMES[resume.color_scheme] || COLOR_SCHEMES.blue;

  return (
    <div className="min-h-screen bg-background" data-testid="resume-builder-page">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")} data-testid="back-btn">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Rocket className="w-6 h-6 text-primary" />
              <Input
                value={resume.title}
                onChange={(e) => handleChange("title", e.target.value)}
                className="border-0 font-semibold text-lg focus-visible:ring-0 w-48"
                data-testid="resume-title-input"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            {motivationalPhrase && (
              <Badge variant="outline" className="hidden sm:inline-flex text-primary">
                {motivationalPhrase}
              </Badge>
            )}
            <Button variant="outline" onClick={handleAISuggestions} className="gap-2" data-testid="ai-suggestions-btn">
              <Wand2 className="w-4 h-4" /> AI Tips
            </Button>
            <Button variant="outline" onClick={handleDownloadPDF} className="gap-2" data-testid="download-pdf-btn">
              <Download className="w-4 h-4" /> PDF
            </Button>
            <Button onClick={handleSave} disabled={saving} className="gap-2" data-testid="save-resume-btn">
              <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
        <div className="px-4 pb-2">
          <Progress value={resume.progress_percent || 0} className="h-1" />
        </div>
      </header>

      {/* Split Pane Layout */}
      <div className="split-pane">
        {/* Left Panel - Form */}
        <div className="split-pane-left">
          <Accordion type="multiple" defaultValue={["personal", "summary"]} className="space-y-4">
            {/* Sector & Template */}
            <AccordionItem value="settings">
              <AccordionTrigger className="text-lg font-semibold">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5" /> Settings
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Industry Sector</Label>
                    <Select value={resume.sector || ""} onValueChange={(v) => handleChange("sector", v)}>
                      <SelectTrigger data-testid="sector-select">
                        <SelectValue placeholder="Select sector" />
                      </SelectTrigger>
                      <SelectContent>
                        {sectors.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Color Scheme</Label>
                    <Select value={resume.color_scheme} onValueChange={(v) => handleChange("color_scheme", v)}>
                      <SelectTrigger data-testid="color-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(COLOR_SCHEMES).map((c) => (
                          <SelectItem key={c} value={c}>
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: COLOR_SCHEMES[c].primary }} />
                              <span className="capitalize">{c}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Personal Information */}
            <AccordionItem value="personal">
              <AccordionTrigger className="text-lg font-semibold">
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5" /> Personal Information
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input
                      value={resume.full_name}
                      onChange={(e) => handleChange("full_name", e.target.value)}
                      placeholder="John Doe"
                      data-testid="fullname-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={resume.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                      placeholder="john@example.com"
                      data-testid="email-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input
                      value={resume.phone || ""}
                      onChange={(e) => handleChange("phone", e.target.value)}
                      placeholder="+1 (555) 123-4567"
                      data-testid="phone-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Location</Label>
                    <Input
                      value={resume.address || ""}
                      onChange={(e) => handleChange("address", e.target.value)}
                      placeholder="New York, NY"
                      data-testid="address-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>LinkedIn</Label>
                    <Input
                      value={resume.linkedin || ""}
                      onChange={(e) => handleChange("linkedin", e.target.value)}
                      placeholder="linkedin.com/in/johndoe"
                      data-testid="linkedin-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Website</Label>
                    <Input
                      value={resume.website || ""}
                      onChange={(e) => handleChange("website", e.target.value)}
                      placeholder="johndoe.com"
                      data-testid="website-input"
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Professional Summary */}
            <AccordionItem value="summary">
              <AccordionTrigger className="text-lg font-semibold">
                <div className="flex items-center gap-2">
                  <Lightbulb className="w-5 h-5" /> Professional Summary
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-4">
                <Textarea
                  value={resume.summary || ""}
                  onChange={(e) => handleChange("summary", e.target.value)}
                  placeholder="Write a brief summary of your professional background, key skills, and career objectives..."
                  rows={4}
                  data-testid="summary-textarea"
                />
              </AccordionContent>
            </AccordionItem>

            {/* Experience */}
            <AccordionItem value="experience">
              <AccordionTrigger className="text-lg font-semibold">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5" /> Work Experience
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                {resume.experience?.map((exp, index) => (
                  <Card key={index} className="relative">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 text-destructive"
                      onClick={() => removeExperience(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <CardContent className="pt-6 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Job Title</Label>
                          <Input
                            value={exp.title}
                            onChange={(e) => updateExperience(index, "title", e.target.value)}
                            placeholder="Software Engineer"
                            data-testid={`exp-title-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Company</Label>
                          <Input
                            value={exp.company}
                            onChange={(e) => updateExperience(index, "company", e.target.value)}
                            placeholder="Google"
                            data-testid={`exp-company-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Start Date</Label>
                          <Input
                            type="month"
                            value={exp.start_date || ""}
                            onChange={(e) => updateExperience(index, "start_date", e.target.value)}
                            data-testid={`exp-start-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>End Date</Label>
                          <Input
                            type="month"
                            value={exp.end_date || ""}
                            onChange={(e) => updateExperience(index, "end_date", e.target.value)}
                            disabled={exp.current}
                            placeholder={exp.current ? "Present" : ""}
                            data-testid={`exp-end-${index}`}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <Textarea
                          value={exp.description || ""}
                          onChange={(e) => updateExperience(index, "description", e.target.value)}
                          placeholder="Describe your responsibilities and achievements..."
                          rows={3}
                          data-testid={`exp-desc-${index}`}
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Button variant="outline" onClick={addExperience} className="w-full gap-2" data-testid="add-experience-btn">
                  <Plus className="w-4 h-4" /> Add Experience
                </Button>
              </AccordionContent>
            </AccordionItem>

            {/* Education */}
            <AccordionItem value="education">
              <AccordionTrigger className="text-lg font-semibold">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5" /> Education
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                {resume.education?.map((edu, index) => (
                  <Card key={index} className="relative">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 text-destructive"
                      onClick={() => removeEducation(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <CardContent className="pt-6 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Institution</Label>
                          <Input
                            value={edu.institution}
                            onChange={(e) => updateEducation(index, "institution", e.target.value)}
                            placeholder="MIT"
                            data-testid={`edu-inst-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Degree</Label>
                          <Input
                            value={edu.degree}
                            onChange={(e) => updateEducation(index, "degree", e.target.value)}
                            placeholder="Bachelor of Science"
                            data-testid={`edu-degree-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Field of Study</Label>
                          <Input
                            value={edu.field_of_study || ""}
                            onChange={(e) => updateEducation(index, "field_of_study", e.target.value)}
                            placeholder="Computer Science"
                            data-testid={`edu-field-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Graduation Year</Label>
                          <Input
                            value={edu.end_date || ""}
                            onChange={(e) => updateEducation(index, "end_date", e.target.value)}
                            placeholder="2020"
                            data-testid={`edu-year-${index}`}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Button variant="outline" onClick={addEducation} className="w-full gap-2" data-testid="add-education-btn">
                  <Plus className="w-4 h-4" /> Add Education
                </Button>
              </AccordionContent>
            </AccordionItem>

            {/* Skills */}
            <AccordionItem value="skills">
              <AccordionTrigger className="text-lg font-semibold">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5" /> Skills
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                <div className="flex flex-wrap gap-2">
                  {resume.skills?.map((skill, index) => (
                    <Badge key={index} variant="secondary" className="text-sm py-1 px-3 gap-2">
                      {skill.name}
                      <button onClick={() => removeSkill(index)} className="hover:text-destructive">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a skill..."
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && e.target.value) {
                        setResume(prev => ({
                          ...prev,
                          skills: [...prev.skills, { name: e.target.value, level: "Intermediate" }]
                        }));
                        e.target.value = "";
                      }
                    }}
                    data-testid="skill-input"
                  />
                  <Button variant="outline" onClick={addSkill} data-testid="add-skill-btn">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Right Panel - Preview */}
        <div className="split-pane-right">
          <div className="resume-preview max-w-[600px] w-full p-8 overflow-y-auto" style={{ borderTop: `4px solid ${colorScheme.primary}` }}>
            {/* Header */}
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold" style={{ color: colorScheme.primary }}>
                {resume.full_name || "Your Name"}
              </h1>
              <div className="flex flex-wrap justify-center gap-3 mt-2 text-sm text-gray-600">
                {resume.email && <span>{resume.email}</span>}
                {resume.phone && <span>• {resume.phone}</span>}
                {resume.address && <span>• {resume.address}</span>}
              </div>
              <div className="flex flex-wrap justify-center gap-3 mt-1 text-sm text-gray-500">
                {resume.linkedin && <span>{resume.linkedin}</span>}
                {resume.website && <span>• {resume.website}</span>}
              </div>
            </div>

            {/* Summary */}
            {resume.summary && (
              <div className="mb-6">
                <h2 className="text-sm font-bold uppercase tracking-wider border-b-2 pb-1 mb-2" style={{ borderColor: colorScheme.primary, color: colorScheme.primary }}>
                  Professional Summary
                </h2>
                <p className="text-sm text-gray-700">{resume.summary}</p>
              </div>
            )}

            {/* Experience */}
            {resume.experience?.length > 0 && (
              <div className="mb-6">
                <h2 className="text-sm font-bold uppercase tracking-wider border-b-2 pb-1 mb-2" style={{ borderColor: colorScheme.primary, color: colorScheme.primary }}>
                  Experience
                </h2>
                {resume.experience.map((exp, i) => (
                  <div key={i} className="mb-3">
                    <div className="flex justify-between">
                      <div>
                        <span className="font-semibold">{exp.title || "Position"}</span>
                        <span className="text-gray-600"> at {exp.company || "Company"}</span>
                      </div>
                      <span className="text-sm text-gray-500">
                        {exp.start_date} - {exp.current ? "Present" : exp.end_date}
                      </span>
                    </div>
                    {exp.description && <p className="text-sm text-gray-600 mt-1">{exp.description}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Education */}
            {resume.education?.length > 0 && (
              <div className="mb-6">
                <h2 className="text-sm font-bold uppercase tracking-wider border-b-2 pb-1 mb-2" style={{ borderColor: colorScheme.primary, color: colorScheme.primary }}>
                  Education
                </h2>
                {resume.education.map((edu, i) => (
                  <div key={i} className="mb-2">
                    <div className="flex justify-between">
                      <div>
                        <span className="font-semibold">{edu.degree || "Degree"}</span>
                        {edu.field_of_study && <span> in {edu.field_of_study}</span>}
                      </div>
                      <span className="text-sm text-gray-500">{edu.end_date}</span>
                    </div>
                    <p className="text-sm text-gray-600">{edu.institution || "Institution"}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Skills */}
            {resume.skills?.length > 0 && (
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider border-b-2 pb-1 mb-2" style={{ borderColor: colorScheme.primary, color: colorScheme.primary }}>
                  Skills
                </h2>
                <div className="flex flex-wrap gap-2">
                  {resume.skills.map((skill, i) => (
                    <span key={i} className="text-sm px-2 py-1 rounded" style={{ backgroundColor: `${colorScheme.primary}15`, color: colorScheme.primary }}>
                      {skill.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rocket AI Chat */}
      {showAIChat && (
        <RocketAIChat onClose={() => setShowAIChat(false)} resumeId={resume.resume_id} />
      )}

      {/* AI Chat Button */}
      <button
        onClick={() => setShowAIChat(!showAIChat)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all flex items-center justify-center animate-pulse-glow z-40"
        data-testid="rocket-ai-btn"
      >
        <Rocket className="w-6 h-6" />
      </button>
    </div>
  );
};

export default ResumeBuilderPage;
