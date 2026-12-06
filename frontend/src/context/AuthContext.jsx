import { useState, useEffect, useCallback } from "react";
import api from "../lib/axios";
import { AuthContext } from "./context";
import {
  getToken,
  getUser,
  saveSession,
  updateStoredUser,
  clearSession,
  AUTH_EXPIRED_EVENT,
} from "../lib/authStorage";

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(() => {
    const savedUser = getUser();
    return getToken() && savedUser ? savedUser : null;
  });

  const [isLoading] = useState(false);

  useEffect(() => {
    const handleExpired = () => setUserState(null);
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, []);

  const setUser = useCallback((next) => {
    setUserState(next);
    if (next) updateStoredUser(next);
  }, []);

  const login = async (email, password, remember = false) => {
    try {
      const { data } = await api.post("/login", { email, password, remember });
      saveSession(data.access_token, data.user, remember);
      setUserState(data.user);
      return { success: true };
    } catch (error) {
      if (!error.response) {
        return {
          success: false,
          message: "Tidak dapat terhubung ke server. Coba lagi.",
        };
      }
      if (error.response.status === 429) {
        return {
          success: false,
          message: "Terlalu banyak percobaan. Coba lagi dalam beberapa menit.",
        };
      }
      if (error.response.status >= 500) {
        return {
          success: false,
          message:
            "Terjadi gangguan pada server. Silakan coba beberapa saat lagi.",
        };
      }
      return {
        success: false,
        message: error.response.data?.message || "Login gagal",
      };
    }
  };

  const logout = async () => {
    try {
      await api.post("/logout");
    } catch {
      console.log("Token sudah tidak valid di server, tetap lanjut logout.");
    } finally {
      clearSession();
      setUserState(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, setUser, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
