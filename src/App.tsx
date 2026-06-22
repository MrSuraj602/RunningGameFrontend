import { Navigate, Route, BrowserRouter as Router, Routes, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/useAuthStore';
import { LogOut, Map, Trophy, LayoutDashboard } from 'lucide-react';

// Import Pages (we will create these next)
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import RunningPage from './pages/RunningPage';
import MapPage from './pages/MapPage';
import LeaderboardPage from './pages/LeaderboardPage';

const queryClient = new QueryClient();

// Auth Guard for Secured Pages
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

// Auth Guard for Login/Register Pages (prevents authenticated users from going back)
const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return !isAuthenticated ? <>{children}</> : <Navigate to="/dashboard" replace />;
};

// Layout with Glassmorphic Navbar for Authorized Pages
const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);

  return (
    <div className="min-h-screen bg-dark-bg flex flex-col">
      {/* Floating Glassmorphic Header */}
      <header className="sticky top-0 z-50 px-4 py-3 md:px-8">
        <nav className="max-w-7xl mx-auto glass-panel rounded-2xl px-6 py-4 flex items-center justify-between shadow-2xl">
          <Link to="/dashboard" className="flex items-center gap-2 group">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center font-extrabold text-white shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
              TR
            </span>
            <span className="text-xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent group-hover:opacity-95 transition-opacity">
              TerraRun
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden sm:flex items-center gap-6">
            <Link to="/dashboard" className="flex items-center gap-2 text-slate-300 hover:text-white hover:scale-105 transition-all text-sm font-medium">
              <LayoutDashboard size={16} className="text-blue-400" />
              Dashboard
            </Link>
            <Link to="/map" className="flex items-center gap-2 text-slate-300 hover:text-white hover:scale-105 transition-all text-sm font-medium">
              <Map size={16} className="text-purple-400" />
              World Map
            </Link>
            <Link to="/leaderboard" className="flex items-center gap-2 text-slate-300 hover:text-white hover:scale-105 transition-all text-sm font-medium">
              <Trophy size={16} className="text-yellow-400" />
              Leaderboard
            </Link>
          </div>

          {/* Profile & Logout */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 sm:border-r border-slate-800 pr-4">
              <img
                src={user?.avatar}
                alt="Avatar"
                className="w-8 h-8 rounded-full border border-slate-700 bg-slate-800"
              />
              <span className="hidden md:inline text-sm font-medium text-slate-200">{user?.username}</span>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-900/30 bg-red-950/20 hover:bg-red-950/40 text-red-400 hover:text-red-300 text-xs font-semibold cursor-pointer transition-all duration-200"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </nav>

        {/* Mobile Navigation bar */}
        <nav className="sm:hidden mt-2 glass-panel rounded-xl py-2 px-4 flex items-center justify-around shadow-lg">
          <Link to="/dashboard" className="flex flex-col items-center gap-1 text-slate-400 hover:text-white text-[10px] font-medium">
            <LayoutDashboard size={18} className="text-blue-400" />
            Dash
          </Link>
          <Link to="/map" className="flex flex-col items-center gap-1 text-slate-400 hover:text-white text-[10px] font-medium">
            <Map size={18} className="text-purple-400" />
            Map
          </Link>
          <Link to="/leaderboard" className="flex flex-col items-center gap-1 text-slate-400 hover:text-white text-[10px] font-medium">
            <Trophy size={18} className="text-yellow-400" />
            Ranks
          </Link>
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 flex flex-col">
        {children}
      </main>
    </div>
  );
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <RegisterPage />
              </PublicRoute>
            }
          />

          {/* Secured Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <AuthLayout>
                  <DashboardPage />
                </AuthLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/run"
            element={
              <ProtectedRoute>
                {/* Fullscreen experience, custom Layout in page */}
                <RunningPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/map"
            element={
              <ProtectedRoute>
                <AuthLayout>
                  <MapPage />
                </AuthLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/leaderboard"
            element={
              <ProtectedRoute>
                <AuthLayout>
                  <LeaderboardPage />
                </AuthLayout>
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </QueryClientProvider>
  );
}
