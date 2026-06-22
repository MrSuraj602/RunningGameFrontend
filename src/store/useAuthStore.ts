import { create } from 'zustand';
import { UserDto } from '../types';

interface AuthState {
  token: string | null;
  user: UserDto | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: UserDto) => void;
  updateUser: (user: UserDto) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => {
  // Read initial state from localStorage
  const token = localStorage.getItem('terrarun_token');
  const userStr = localStorage.getItem('terrarun_user');
  let user: UserDto | null = null;
  
  if (userStr) {
    try {
      user = JSON.parse(userStr);
    } catch (e) {
      localStorage.removeItem('terrarun_user');
    }
  }

  return {
    token,
    user,
    isAuthenticated: !!token && !!user,
    
    setAuth: (token, user) => {
      localStorage.setItem('terrarun_token', token);
      localStorage.setItem('terrarun_user', JSON.stringify(user));
      set({ token, user, isAuthenticated: true });
    },
    
    updateUser: (user) => {
      localStorage.setItem('terrarun_user', JSON.stringify(user));
      set({ user });
    },
    
    logout: () => {
      localStorage.removeItem('terrarun_token');
      localStorage.removeItem('terrarun_user');
      set({ token: null, user: null, isAuthenticated: false });
    },
  };
});
