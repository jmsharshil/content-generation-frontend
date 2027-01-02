import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ThemeContext = createContext({ isDark: false, toggleTheme: () => {} });

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : false;
  });

  useEffect(() => {
    const themeName = isDark ? 'dark' : 'light';
    localStorage.setItem('theme', themeName);

    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.removeAttribute('data-init-theme');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-theme', themeName);
    root.style.colorScheme = themeName;
    document.body.setAttribute('data-theme', themeName);
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
