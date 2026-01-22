import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { Toaster } from "sonner";

// Context
const AuthContext = createContext(null);
const ThemeContext = createContext(null);

// API Setup
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Axios instance with credentials
const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

// Add token to all requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Theme Provider
export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme(theme === "light" ? "dark" : "light");

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

// Auth Provider
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem("token"));

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await api.get("/auth/me");
      setUser(response.data);
    } catch (error) {
      setUser(null);
      localStorage.removeItem("token");
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const response = await api.post("/auth/login", { email, password });
    setUser(response.data.user);
    setToken(response.data.token);
    localStorage.setItem("token", response.data.token);
    return response.data;
  };

  const register = async (data) => {
    const response = await api.post("/auth/register", data);
    setUser(response.data.user);
    setToken(response.data.token);
    localStorage.setItem("token", response.data.token);
    return response.data;
  };

  const quickLogin = async () => {
    const response = await api.post("/auth/quick-login");
    setUser(response.data.user);
    setToken(response.data.token);
    localStorage.setItem("token", response.data.token);
    return response.data;
  };

  const googleLogin = async (sessionId) => {
    const response = await api.post("/auth/google/session", { session_id: sessionId });
    setUser(response.data.user);
    return response.data;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (error) {
      console.error("Logout error:", error);
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem("token");
  };

  return (
    <AuthContext.Provider value={{ user, loading, token, login, register, quickLogin, googleLogin, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

// Protected Route Component
const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="spinner mx-auto mb-4" style={{ width: 40, height: 40, borderWidth: 3 }}></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole) {
    const roleHierarchy = { super_admin: 4, admin: 3, sub_admin: 2, member: 1, guest: 0 };
    const userLevel = roleHierarchy[user.role] || 0;
    const requiredLevel = roleHierarchy[requiredRole] || 0;

    if (userLevel < requiredLevel) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
};

// Auth Callback Component for Google OAuth
const AuthCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { googleLogin } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const hash = location.hash;
    const sessionId = hash.split("session_id=")[1]?.split("&")[0];

    if (sessionId) {
      googleLogin(sessionId)
        .then(() => {
          navigate("/dashboard", { replace: true });
        })
        .catch((error) => {
          console.error("Google login failed:", error);
          navigate("/login", { replace: true });
        });
    } else {
      navigate("/login", { replace: true });
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="spinner mx-auto mb-4" style={{ width: 40, height: 40, borderWidth: 3 }}></div>
        <p className="text-muted-foreground">Completing sign in...</p>
      </div>
    </div>
  );
};

// Lazy load pages
const LandingPage = React.lazy(() => import("./pages/LandingPage"));
const LoginPage = React.lazy(() => import("./pages/LoginPage"));
const RegisterPage = React.lazy(() => import("./pages/RegisterPage"));
const DashboardPage = React.lazy(() => import("./pages/DashboardPage"));
const ResumeBuilderPage = React.lazy(() => import("./pages/ResumeBuilderPage"));
const TemplatesPage = React.lazy(() => import("./pages/TemplatesPage"));
const KnowledgeBasePage = React.lazy(() => import("./pages/KnowledgeBasePage"));
const PricingPage = React.lazy(() => import("./pages/PricingPage"));
const PaymentSuccessPage = React.lazy(() => import("./pages/PaymentSuccessPage"));
const AdminDashboardPage = React.lazy(() => import("./pages/AdminDashboardPage"));
const SuperAdminDashboardPage = React.lazy(() => import("./pages/SuperAdminDashboardPage"));
const OnBoardPage = React.lazy(() => import("./pages/OnBoardPage"));
const SiteIntelligencePage = React.lazy(() => import("./pages/SiteIntelligencePage"));
const SearchResultsPage = React.lazy(() => import("./pages/SearchResultsPage"));
const MoreDataPage = React.lazy(() => import("./pages/MoreDataPage"));

// Loading Fallback
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center">
      <div className="spinner mx-auto mb-4" style={{ width: 40, height: 40, borderWidth: 3 }}></div>
      <p className="text-muted-foreground">Loading page...</p>
    </div>
  </div>
);

// App Router
const AppRouter = () => {
  const location = useLocation();

  // Check for OAuth callback with session_id in hash
  if (location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }

  return (
    <React.Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/knowledge" element={<KnowledgeBasePage />} />
        <Route path="/search" element={<SearchResultsPage />} />
        <Route path="/payment/success" element={<PaymentSuccessPage />} />

        {/* Protected User Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/resume/new" element={<ProtectedRoute><ResumeBuilderPage /></ProtectedRoute>} />
        <Route path="/resume/:id" element={<ProtectedRoute><ResumeBuilderPage /></ProtectedRoute>} />
        <Route path="/templates" element={<ProtectedRoute><TemplatesPage /></ProtectedRoute>} />

        {/* Admin Routes */}
        <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminDashboardPage /></ProtectedRoute>} />
        <Route path="/admin/onboard" element={<ProtectedRoute requiredRole="admin"><OnBoardPage /></ProtectedRoute>} />

        {/* Super Admin Routes */}
        <Route path="/superadmin" element={<ProtectedRoute requiredRole="super_admin"><SuperAdminDashboardPage /></ProtectedRoute>} />
        <Route path="/superadmin/more-data" element={<ProtectedRoute requiredRole="super_admin"><MoreDataPage /></ProtectedRoute>} />
        <Route path="/superadmin/intelligence" element={<ProtectedRoute requiredRole="super_admin"><SiteIntelligencePage /></ProtectedRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </React.Suspense>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRouter />
          <Toaster position="top-right" richColors />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
export { api, API, BACKEND_URL };
