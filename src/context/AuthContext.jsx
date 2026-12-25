import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext();
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth';
const AUTH_TIMEOUT_MS = 3500;
const USER_CACHE_KEY = 'user_profile';

const fetchWithTimeout = async (url, options = {}, timeoutMs = AUTH_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
      const cached = localStorage.getItem(USER_CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  // Revalidate user session in background without blocking initial UI render
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetchWithTimeout(`${API_URL}/me`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (res.ok) {
          const data = await res.json();
          const profile = {
            id: data._id,
            displayName: data.name,
            email: data.email,
            metadata: { creationTime: data.createdAt }
          };
          setUser(profile);
          localStorage.setItem(USER_CACHE_KEY, JSON.stringify(profile));
        } else if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('token');
          localStorage.removeItem(USER_CACHE_KEY);
          setUser(null);
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          console.error("Error loading user profile:", err);
        }
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  // Sign Up
  const signUp = async (email, password, displayName) => {
    const res = await fetchWithTimeout(`${API_URL}/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name: displayName, email, password })
    }, 8000);

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || 'Registration failed');
    }

    const profile = {
      id: data.user.id,
      displayName: data.user.name,
      email: data.user.email,
      metadata: { creationTime: data.user.createdAt }
    };
    localStorage.setItem('token', data.token);
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(profile));
    setUser(profile);

    return data;
  };

  // Login
  const login = async (email, password) => {
    const res = await fetchWithTimeout(`${API_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    }, 8000);

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || 'Login failed');
    }

    const profile = {
      id: data.user.id,
      displayName: data.user.name,
      email: data.user.email,
      metadata: { creationTime: data.user.createdAt }
    };
    localStorage.setItem('token', data.token);
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(profile));
    setUser(profile);

    return data;
  };

  // Logout
  const logout = async () => {
    localStorage.removeItem('token');
    localStorage.removeItem(USER_CACHE_KEY);
    setUser(null);
  };

  // Update profile display name
  const updateUserProfile = async (displayName) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const res = await fetchWithTimeout(`${API_URL}/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ name: displayName })
    }, 8000);

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || 'Profile update failed');
    }

    const profile = {
      id: data.id,
      displayName: data.name,
      email: data.email,
      metadata: { creationTime: data.createdAt }
    };
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(profile));
    setUser(profile);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, login, logout, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
