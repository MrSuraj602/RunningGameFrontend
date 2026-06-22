import { Link } from 'react-router-dom';
import { Shield, MapPin, Trophy, Play } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { Navigate } from 'react-router-dom';

export default function LandingPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // If already logged in, redirect straight to dashboard
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-[#070a13] text-white flex flex-col justify-between relative overflow-hidden">
      {/* Background blobs for premium glassmorphism vibe */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Navbar */}
      <header className="px-6 py-6 max-w-7xl w-full mx-auto flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center font-extrabold text-white shadow-lg shadow-blue-500/20">
            TR
          </span>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            TerraRun
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="text-sm font-semibold text-slate-300 hover:text-white transition-colors"
          >
            Login
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-sm font-bold shadow-lg shadow-blue-500/15 active:scale-95 transition-all"
          >
            Sign Up
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 max-w-4xl mx-auto z-10 py-12">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-blue-500/20 bg-blue-500/5 text-xs text-blue-400 font-bold mb-6 tracking-wide animate-pulse-slow">
          🏃‍♂️ Conquer Your Neighborhood
        </div>
        
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-none mb-6">
          Turn Your Daily Jog Into A
          <span className="block mt-2 bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-500 bg-clip-text text-transparent">
            Territory Conquest
          </span>
        </h1>
        
        <p className="text-slate-400 text-lg sm:text-xl max-w-2xl mb-10 font-normal leading-relaxed">
          TerraRun uses live GPS tracking to turn your running paths into conquered zones. 
          Close the loop, claim your land, and dominate the leaderboard.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 mb-20">
          <Link
            to="/register"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 hover:opacity-95 text-base font-bold shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-2 group transition-all"
          >
            Start Conquering Now
            <Play size={16} className="fill-white group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            to="/login"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl border border-slate-800 bg-slate-900/40 hover:bg-slate-900/80 text-slate-200 text-base font-semibold hover:text-white transition-all"
          >
            Explore Game Map
          </Link>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full text-left">
          <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 mb-4">
              <MapPin size={20} />
            </div>
            <h3 className="text-lg font-bold mb-2">Track & Close Loops</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Track your coordinate path in real time. Return back to your starting coordinates to form a closed loop.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400 mb-4">
              <Shield size={20} />
            </div>
            <h3 className="text-lg font-bold mb-2">Claim Territories</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Once you close a loop, the path transforms into a polygon. Our algorithm calculates its area and locks it down as your own.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-yellow-500/10 flex items-center justify-center text-yellow-400 mb-4">
              <Trophy size={20} />
            </div>
            <h3 className="text-lg font-bold mb-2">Dominate Leaderboard</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Build the largest kingdom. Compete with players worldwide for the rank of #1 conqueror.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center border-t border-slate-900 z-10">
        <p className="text-slate-600 text-xs font-medium">
          © {new Date().getFullYear()} TerraRun. Made with 🤍 for runners.
        </p>
      </footer>
    </div>
  );
}
