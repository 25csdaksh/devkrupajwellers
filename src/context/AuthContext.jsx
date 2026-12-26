import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../firebase/firebaseConfig';

const AuthContext = createContext();
const USER_CACHE_KEY = 'user_profile';

const formatFirebaseUser = (fbUser) => {
  if (!fbUser) return null;
  return {
    id: fbUser.uid,
    displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Valued Customer',
    email: fbUser.email,
    metadata: {
      creationTime: fbUser.metadata?.creationTime || new Date().toISOString(),
    },
  };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem(USER_CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      const formatted = formatFirebaseUser(fbUser);
      setUser(formatted);
      try {
        if (formatted) {
          localStorage.setItem(USER_CACHE_KEY, JSON.stringify(formatted));
        } else {
          localStorage.removeItem(USER_CACHE_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Sign Up with Firebase Auth
  const signUp = async (email, password, displayName) => {
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (displayName && displayName.trim()) {
      await updateProfile(credential.user, { displayName: displayName.trim() });
    }
    const formatted = formatFirebaseUser({
      ...credential.user,
      displayName: displayName?.trim() || credential.user.displayName,
    });
    setUser(formatted);
    try {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(formatted));
    } catch {
      // Ignore storage errors
    }
    return formatted;
  };

  // Login with Firebase Auth
  const login = async (email, password) => {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const formatted = formatFirebaseUser(credential.user);
    setUser(formatted);
    try {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(formatted));
    } catch {
      // Ignore storage errors
    }
    return formatted;
  };

  // Logout
  const logout = async () => {
    await signOut(auth);
    localStorage.removeItem(USER_CACHE_KEY);
    localStorage.removeItem('token');
    setUser(null);
  };

  // Update profile display name
  const updateUserProfile = async (displayName) => {
    if (!auth.currentUser) throw new Error('No authenticated user');
    await updateProfile(auth.currentUser, { displayName: displayName.trim() });
    const formatted = formatFirebaseUser({
      ...auth.currentUser,
      displayName: displayName.trim(),
    });
    setUser(formatted);
    try {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(formatted));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, login, logout, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
