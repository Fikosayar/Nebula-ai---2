
import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import AuthPage from './pages/Auth';
import Dashboard from './pages/Dashboard';
import ImageTools from './pages/ImageTools';
import VideoTools from './pages/VideoTools';
import Library from './pages/Library';
import Chat from './pages/Chat';
import Settings from './pages/Settings';
import Community from './pages/Community';

const AppContent = () => {
  const { user } = useApp();
  
  // Initialize state from localStorage if available, otherwise default to 'dashboard'
  const [currentPage, setCurrentPage] = useState(() => {
    return localStorage.getItem('nebula_last_page') || 'dashboard';
  });

  // Save currentPage to localStorage whenever it changes
  useEffect(() => {
    if (user) {
      localStorage.setItem('nebula_last_page', currentPage);
    }
  }, [currentPage, user]);

  if (!user) {
    return <AuthPage />;
  }

  const renderPage = () => {
    switch(currentPage) {
      case 'dashboard': return <Dashboard />;
      case 'image-tools': return <ImageTools />;
      case 'video-tools': return <VideoTools />;
      case 'library': return <Library />;
      case 'chat': return <Chat />;
      case 'settings': return <Settings />;
      case 'community': return <Community />;
      default: return <Dashboard />;
    }
  };

  return (
    <Layout currentPage={currentPage} setCurrentPage={setCurrentPage}>
      {renderPage()}
    </Layout>
  );
};

export default function App() {
  return (
    <AppProvider children={<AppContent />} />
  );
}
