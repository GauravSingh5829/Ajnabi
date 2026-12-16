import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';

// Views
import ChatInterface from './views/ChatInterface';
import StaticPage from './views/StaticPage';

// Config
import { PAGE_CONTENT } from './config/pageContent';

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('ajnabi_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ajnabi_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <Routes>
      <Route path="/" element={<ChatInterface theme={theme} onToggleTheme={toggleTheme} />} />
      <Route
        path="/privacy"
        element={<StaticPage title="Privacy Policy" content={PAGE_CONTENT.privacy} theme={theme} onToggleTheme={toggleTheme} />}
      />
      <Route
        path="/terms"
        element={<StaticPage title="Terms of Service" content={PAGE_CONTENT.terms} theme={theme} onToggleTheme={toggleTheme} />}
      />
      <Route
        path="/about"
        element={<StaticPage title="About Ajnabi" content={PAGE_CONTENT.about} theme={theme} onToggleTheme={toggleTheme} />}
      />
    </Routes>
  );
}

export default App;
