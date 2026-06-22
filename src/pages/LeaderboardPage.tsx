import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { UserDto } from '../types';
import { useAuthStore } from '../store/useAuthStore';
import { Trophy, Medal } from 'lucide-react';

export default function LeaderboardPage() {
  const currentUser = useAuthStore((state) => state.user);

  const { data: leaderboard, isLoading } = useQuery<UserDto[]>({
    queryKey: ['leaderboardFull'],
    queryFn: async () => {
      const response = await api.get('/leaderboard');
      return response.data;
    },
  });

  return (
    <div className="space-y-8 py-4">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
          <Trophy className="text-yellow-400 fill-yellow-400/20" size={32} />
          Global Leaderboard
        </h1>
        <p className="text-slate-400 text-sm mt-1">The top conquerors in the TerraRun world championship.</p>
      </div>

      {/* Leaderboard Table Card */}
      <div className="glass-panel rounded-3xl overflow-hidden shadow-2xl border border-white/5">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/80 bg-slate-900/30 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-5 px-6">Rank</th>
                <th className="py-5 px-6">Player</th>
                <th className="py-5 px-6">Total Distance</th>
                <th className="py-5 px-6 text-right">Territory Owned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850">
              {isLoading ? (
                /* Skeleton rows */
                [...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-5 px-6"><div className="h-5 w-5 bg-slate-800 rounded" /></td>
                    <td className="py-5 px-6">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 bg-slate-800 rounded-full" />
                        <div className="h-4 w-32 bg-slate-800 rounded" />
                      </div>
                    </td>
                    <td className="py-5 px-6"><div className="h-4 w-16 bg-slate-800 rounded" /></td>
                    <td className="py-5 px-6 text-right"><div className="h-4 w-20 ml-auto bg-slate-800 rounded" /></td>
                  </tr>
                ))
              ) : leaderboard && leaderboard.length > 0 ? (
                leaderboard.map((player, idx) => {
                  const rank = idx + 1;
                  const isMe = player.username === currentUser?.username;
                  
                  return (
                    <tr
                      key={player.id}
                      className={`transition-colors ${
                        isMe
                          ? 'bg-blue-500/5 hover:bg-blue-500/10'
                          : 'hover:bg-slate-900/20'
                      }`}
                    >
                      {/* Rank Column */}
                      <td className="py-5 px-6 font-bold">
                        <div className="flex items-center gap-2">
                          {rank === 1 && <Trophy size={18} className="text-yellow-400 fill-yellow-400/10" />}
                          {rank === 2 && <Medal size={18} className="text-slate-300 fill-slate-300/10" />}
                          {rank === 3 && <Medal size={18} className="text-amber-600 fill-amber-600/10" />}
                          <span
                            className={`text-base ${
                              rank === 1
                                ? 'text-yellow-400'
                                : rank === 2
                                ? 'text-slate-300'
                                : rank === 3
                                ? 'text-amber-600'
                                : 'text-slate-400'
                            }`}
                          >
                            #{rank}
                          </span>
                        </div>
                      </td>

                      {/* Player Column */}
                      <td className="py-5 px-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={player.avatar}
                            alt={player.username}
                            className="w-9 h-9 rounded-full border border-slate-700 bg-slate-800"
                          />
                          <div>
                            <div className="text-sm font-extrabold text-white flex items-center gap-2">
                              {player.username}
                              {isMe && (
                                <span className="text-[10px] bg-blue-500/30 text-blue-300 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-slate-500 text-xs font-semibold">
                              Joined {new Date(player.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Distance Column */}
                      <td className="py-5 px-6">
                        <span className="text-sm font-bold text-slate-300">
                          {player.totalDistance.toFixed(1)} km
                        </span>
                      </td>

                      {/* Area Column */}
                      <td className="py-5 px-6 text-right">
                        <span className="text-base font-black bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent">
                          {player.totalTerritory.toFixed(2)}{' '}
                          <span className="text-xs font-semibold text-slate-500">km²</span>
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-500 font-bold">
                    No users found!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
