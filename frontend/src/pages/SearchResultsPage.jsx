import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth, api } from "../App";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Rocket, Search, ArrowLeft, FileText, BookOpen, Briefcase } from "lucide-react";

const SearchResultsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q) {
      setQuery(q);
      performSearch(q);
    } else {
      setLoading(false);
    }
  }, [searchParams]);

  const performSearch = async (searchQuery) => {
    setLoading(true);
    try {
      const response = await api.get(`/search/?q=${encodeURIComponent(searchQuery)}`);
      setResults(response.data.results || []);
    } catch (error) {
      console.error("Search failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query)}`);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case "article": return <BookOpen className="w-5 h-5" />;
      case "sector": return <Briefcase className="w-5 h-5" />;
      case "resume": return <FileText className="w-5 h-5" />;
      default: return <Search className="w-5 h-5" />;
    }
  };

  const handleResultClick = (result) => {
    switch (result.type) {
      case "article":
        navigate(`/knowledge`);
        break;
      case "sector":
        navigate(`/resume/new?sector=${encodeURIComponent(result.title)}`);
        break;
      case "resume":
        navigate(`/resume/${result.id}`);
        break;
      default:
        break;
    }
  };

  return (
    <div className="min-h-screen bg-background" data-testid="search-results-page">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-2">
                <Rocket className="w-8 h-8 text-primary" />
                <span className="text-xl font-bold">Search</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Search Bar */}
      <section className="py-8 bg-muted/50">
        <div className="max-w-3xl mx-auto px-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search resumes, articles, sectors..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10 h-12 text-lg"
                data-testid="search-input"
              />
            </div>
            <Button type="submit" size="lg">Search</Button>
          </form>
        </div>
      </section>

      {/* Results */}
      <section className="py-8">
        <div className="max-w-3xl mx-auto px-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
            </div>
          ) : results.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Search className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <CardTitle className="mb-2">No Results Found</CardTitle>
                <p className="text-muted-foreground">
                  Try a different search term or browse our categories
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <p className="text-muted-foreground mb-4">
                Found {results.length} results for "{searchParams.get("q")}"
              </p>
              {results.map((result, i) => (
                <Card 
                  key={i} 
                  className="hover-lift cursor-pointer"
                  onClick={() => handleResultClick(result)}
                  data-testid={`result-${i}`}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                        {getIcon(result.type)}
                      </div>
                      <div>
                        <Badge variant="outline" className="mb-1 capitalize">
                          {result.type}
                        </Badge>
                        <CardTitle className="text-lg">{result.title}</CardTitle>
                      </div>
                    </div>
                  </CardHeader>
                  {result.category && (
                    <CardContent>
                      <span className="text-sm text-muted-foreground">
                        Category: {result.category}
                      </span>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default SearchResultsPage;
