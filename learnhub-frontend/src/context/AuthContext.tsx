import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api";
import { College, TokenResponse, User } from "../types";

interface AuthContextValue {
  user: User | null;
  selectedCollege: College | null;
  token: string | null;
  isLoading: boolean;
  setSelectedCollege: (college: College | null) => void;
  loginSuccess: (data: TokenResponse) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("learnhub_token"));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem("learnhub_user");
    return raw ? JSON.parse(raw) : null;
  });
  const [selectedCollege, setSelectedCollegeState] = useState<College | null>(() => {
    const raw = localStorage.getItem("learnhub_college");
    return raw ? JSON.parse(raw) : null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(!!localStorage.getItem("learnhub_token"));

  const setSelectedCollege = useCallback((college: College | null) => {
    setSelectedCollegeState(college);
    if (college) {
      localStorage.setItem("learnhub_college", JSON.stringify(college));
    } else {
      localStorage.removeItem("learnhub_college");
    }
  }, []);

  const loginSuccess = useCallback((data: TokenResponse) => {
    setToken(data.access_token);
    setUser(data.user);
    const collegeToStore = data.selected_college ?? null;
    setSelectedCollegeState(collegeToStore);
    localStorage.setItem("learnhub_token", data.access_token);
    localStorage.setItem("learnhub_user", JSON.stringify(data.user));
    if (collegeToStore) {
      localStorage.setItem("learnhub_college", JSON.stringify(collegeToStore));
    } else {
      localStorage.removeItem("learnhub_college");
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem("learnhub_token");
    if (!storedToken) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await api.get<User>("/auth/me");
      setUser(res.data);
      localStorage.setItem("learnhub_user", JSON.stringify(res.data));
    } catch {
      localStorage.removeItem("learnhub_token");
      localStorage.removeItem("learnhub_user");
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem("learnhub_token")) {
        await api.post("/auth/logout");
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      localStorage.removeItem("learnhub_token");
      localStorage.removeItem("learnhub_user");
      setToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        selectedCollege,
        token,
        isLoading,
        setSelectedCollege,
        loginSuccess,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
