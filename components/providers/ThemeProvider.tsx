'use client';

import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

type ThemeContextType = {
  theme: Theme;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Check if we're in browser environment before accessing localStorage/window
    if (typeof window !== 'undefined') {
      setMounted(true);

      // Check localStorage or system preference
      try {
        const stored = localStorage.getItem('theme') as Theme | null;
        if (stored && (stored === 'light' || stored === 'dark')) {
          setTheme(stored);
          document.documentElement.classList.toggle('dark', stored === 'dark');
        } else {
          const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          const defaultTheme = isDark ? 'dark' : 'light';
          setTheme(defaultTheme);
          document.documentElement.classList.toggle('dark', isDark);
        }
      } catch (error) {
        // Fallback if localStorage is not available
        const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const defaultTheme = isDark ? 'dark' : 'light';
        setTheme(defaultTheme);
        document.documentElement.classList.toggle('dark', isDark);
      }
    }
  }, []);

  const toggleTheme = () => {
    if (typeof window !== 'undefined') {
      const newTheme = theme === 'light' ? 'dark' : 'light';
      setTheme(newTheme);

      try {
        localStorage.setItem('theme', newTheme);
      } catch (error) {
        // localStorage might not be available
      }

      document.documentElement.classList.toggle('dark', newTheme === 'dark');
    }
  };

  // Always provide a default context value to prevent undefined errors
  const contextValue: ThemeContextType = {
    theme,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    // Provide a fallback instead of throwing an error during development
    console.warn('useTheme must be used within a ThemeProvider');
    return {
      theme: 'light' as Theme,
      toggleTheme: () => {},
    };
  }
  return context;
}
