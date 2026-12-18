import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';

// Views
import ChatInterface from './views/ChatInterface';
import StaticPage from './views/StaticPage';

// Config
import { PAGE_CONTENT } from './config/pageContent';

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('ajnabi_theme') || 'light');
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('ajnabi_sound') !== 'off');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('ajnabi_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('ajnabi_sound', soundEnabled ? 'on' : 'off');
  }, [soundEnabled]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const toggleSound = () => {
    setSoundEnabled((prev) => !prev);
  };

  return (
    <Routes>
      <Route path="/" element={<ChatInterface theme={theme} onToggleTheme={toggleTheme} soundEnabled={soundEnabled} onToggleSound={toggleSound} />} />
      <Route
        path="/privacy"
        element={<StaticPage title="Privacy Policy" content={PAGE_CONTENT.privacy} theme={theme} onToggleTheme={toggleTheme} soundEnabled={soundEnabled} onToggleSound={toggleSound} />}
      />
      <Route
        path="/terms"
        element={<StaticPage title="Terms of Service" content={PAGE_CONTENT.terms} theme={theme} onToggleTheme={toggleTheme} soundEnabled={soundEnabled} onToggleSound={toggleSound} />}
      />
      <Route
        path="/about"
        element={<StaticPage title="About Ajnabi" content={PAGE_CONTENT.about} theme={theme} onToggleTheme={toggleTheme} soundEnabled={soundEnabled} onToggleSound={toggleSound} />}
      />
    </Routes>
  );
}

export default App;
