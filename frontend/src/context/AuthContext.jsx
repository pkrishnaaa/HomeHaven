import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext(null);

// ── Normalize user so both user.id and user._id always work ──────────────────
const normalizeUser = (raw) => {
  if (!raw) return null;
  return {
    ...raw,
    id:  raw.id  || raw._id,   // ensure user.id  always exists
    _id: raw._id || raw.id,    // ensure user._id always exists
  };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        setUser(normalizeUser(JSON.parse(stored)));
      }
    } catch {
      setUser(null);
    }
  }, []);

  const login = (userData) => {
    const normalized = normalizeUser(userData);
    localStorage.setItem("user", JSON.stringify(normalized));
    setUser(normalized);
  };

  const logout = () => {
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
