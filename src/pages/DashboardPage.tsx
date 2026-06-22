import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { UserDto, TerritoryDto } from '../types';
import { Shield, Navigation, Trophy, Flame } from 'lucide-react';
import { useEffect } from 'react';

export default function DashboardPage() {
  const navigate = useNavigate();
  const updateUser = useAuthStore((state) => state.updateUser);

  // Query User statistics (fresh from DB)
  const { data: user, isLoading: userLoading } = useQuery<UserDto>({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const response = await api.get('/users/me');
      return response.data;
    },
    refetchInterval: 15000, // Refresh user stats every 15 seconds
  });

  // Keep the auth store user in sync with the query
  useEffect(() => {
    if (user) {
      updateUser(user);
    }
  }, [user, updateUser]);

  // Query User territories count
  const { data: myTerritories, isLoading: territoriesLoading } = useQuery<TerritoryDto[]>({
    queryKey: ['myTerritories'],
    queryFn: async () => {
      const response = await api.get('/territories/my');
      return response.data;
    },
  });

  // Query Leaderboard data
  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<UserDto[]>({
    queryKey: ['leaderboard'],
    queryFn: async () => {
      const response = await api.get('/leaderboard');
      return response.data;
    },
  });

  const handleStartRun = () => {
    navigate('/run');
  };

  const isLoaded = !userLoading && !territoriesLoading;

  return (
    <div className="space-y-10 py-4">
      {/* Welcome header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Welcome back, <span className="text-blue-400">{user?.username || 'Conqueror'}</span>!
          </h1>
          <p className="text-slate-400 text-sm mt-1">Ready to capture some land today?</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl border border-yellow-500/20 bg-yellow-500/5 text-yellow-400 text-xs font-bold w-fit">
          <Flame size={14} className="fill-yellow-500 animate-bounce" />
          ACTIVE SEASON 1
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: My Kingdom & Start Button */}
        <div className="lg:col-span-2 space-y-8 flex flex-col justify-between">
          
          {/* Kingdom Stats */}
          <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden flex-1">
            <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
            
            <h2 className="text-lg font-extrabold uppercase tracking-wider text-slate-400 mb-6 flex items-center gap-2">
              <Shield size={18} className="text-blue-500" />
              My Kingdom
            </h2>

            {isLoaded ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-500 uppercase">Area Owned</span>
                  <div className="text-2xl md:text-3xl font-black text-white">
                    {user?.totalTerritory?.toFixed(2) || '0.00'}{' '}
                    <span className="text-sm font-medium text-slate-400">km²</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-500 uppercase">Territories</span>
                  <div className="text-2xl md:text-3xl font-black text-white">
                    {myTerritories?.length || 0}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-500 uppercase">Distance Run</span>
                  <div className="text-2xl md:text-3xl font-black text-white">
                    {user?.totalDistance?.toFixed(1) || '0.0'}{' '}
                    <span className="text-sm font-medium text-slate-400">km</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-500 uppercase">Global Rank</span>
                  <div className="text-2xl md:text-3xl font-black text-yellow-400 flex items-baseline">
                    #{user?.rank || '-'}
                  </div>
                </div>
              </div>
            ) : (
              /* Skeleton Loader for Stats */
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="space-y-2 animate-pulse">
                    <div className="h-3 w-16 bg-slate-800 rounded" />
                    <div className="h-8 w-24 bg-slate-800 rounded" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Circular START Button wrapper */}
          <div className="flex flex-col items-center justify-center py-8 glass-panel rounded-3xl min-h-[300px] shadow-2xl relative overflow-hidden">
            {/* Background concentric glowing circles */}
            <div className="absolute w-[280px] h-[280px] rounded-full border border-blue-500/10 animate-ping-slow pointer-events-none" />
            <div className="absolute w-[220px] h-[220px] rounded-full border border-purple-500/15 pointer-events-none" />
            
            <button
              onClick={handleStartRun}
              className="w-[180px] h-[180px] rounded-full bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-600 flex flex-col items-center justify-center font-extrabold text-white shadow-2xl hover:scale-105 active:scale-95 animate-glow cursor-pointer select-none border-4 border-white/10 group transition-all duration-300 z-10"
            >
              <Navigation size={32} className="fill-white mb-1 rotate-45 group-hover:rotate-[90deg] transition-transform duration-300" />
              <span className="text-xl tracking-wider font-black leading-tight text-center">
                START<br />RUN
              </span>
            </button>
            
            <p className="text-slate-400 text-xs mt-6 font-semibold tracking-wide">
              TAP BUTTON TO BEGIN LIVE POSITION TRACKING
            </p>
          </div>

        </div>

        {/* Right Col: Mini Leaderboard */}
        <div className="glass-panel rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-36 h-36 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none" />

          <h2 className="text-lg font-extrabold uppercase tracking-wider text-slate-400 mb-6 flex items-center gap-2">
            <Trophy size={18} className="text-yellow-500" />
            Top Leaders
          </h2>

          <div className="space-y-4">
            {leaderboardLoading ? (
              /* Skeleton Loaders */
              [...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-2xl bg-white/5 animate-pulse">
                  <div className="flex items-center gap-3">
                    <div className="h-5 w-5 bg-slate-800 rounded" />
                    <div className="h-8 w-8 bg-slate-800 rounded-full" />
                    <div className="h-4 w-24 bg-slate-800 rounded" />
                  </div>
                  <div className="h-4 w-12 bg-slate-800 rounded" />
                </div>
              ))
            ) : leaderboard && leaderboard.length > 0 ? (
              leaderboard.slice(0, 5).map((player, idx) => {
                const isMe = player.username === user?.username;
                return (
                  <div
                    key={player.id}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                      isMe
                        ? 'border-blue-500/30 bg-blue-500/10'
                        : 'border-slate-800/40 bg-slate-900/30 hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Rank Indicator */}
                      <span
                        className={`text-sm font-black w-5 text-center ${
                          idx === 0
                            ? 'text-yellow-400'
                            : idx === 1
                            ? 'text-slate-300'
                            : idx === 2
                            ? 'text-amber-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      {/* Avatar */}
                      <img
                        src={player.avatar}
                        alt={player.username}
                        className="w-8 h-8 rounded-full border border-slate-700 bg-slate-800"
                      />
                      {/* Username */}
                      <span className={`text-sm font-semibold truncate max-w-[120px] ${isMe ? 'text-white' : 'text-slate-300'}`}>
                        {player.username}
                        {isMe && <span className="ml-1 text-[10px] bg-blue-500/30 text-blue-300 px-1.5 py-0.5 rounded font-bold">ME</span>}
                      </span>
                    </div>
                    {/* Score */}
                    <span className="text-sm font-bold text-slate-100">
                      {player.totalTerritory.toFixed(2)} <span className="text-[10px] text-slate-500 font-medium">km²</span>
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-slate-500 text-sm font-semibold">
                No active players yet!
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
