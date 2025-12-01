
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  LayoutDashboard, Image, Video, FolderOpen, MessageSquare, Settings, 
  Menu, Moon, Sun, LogOut, ChevronLeft, Compass
} from 'lucide-react';
import { AppTheme } from '../types';

export default function Layout({ children, currentPage, setCurrentPage }: any) {
  const { user, logout, settings, updateSettings, t } = useApp();
  const [isSidebarOpen, setSidebarOpen] = useState(true);

  const navItems = [
    { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { id: 'image-tools', label: t('imageStudio'), icon: Image },
    { id: 'video-tools', label: t('videoStudio'), icon: Video },
    { id: 'library', label: t('library'), icon: FolderOpen },
    { id: 'community', label: t('explore'), icon: Compass },
    { id: 'chat', label: t('aiAssistant'), icon: MessageSquare },
    { id: 'settings', label: t('settings'), icon: Settings },
  ];

  const toggleTheme = () => {
    updateSettings({ theme: settings.theme === AppTheme.LIGHT ? AppTheme.DARK : AppTheme.LIGHT });
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Sidebar */}
      <aside 
        className={`${isSidebarOpen ? 'w-64' : 'w-20'} bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 flex flex-col z-20`}
      >
        <div className="p-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          {isSidebarOpen && <h1 className="text-xl font-bold bg-gradient-to-r from-primary-600 to-indigo-600 bg-clip-text text-transparent">Nebula AI</h1>}
          <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded">
            {isSidebarOpen ? <ChevronLeft size={20} className="text-slate-500" /> : <Menu size={20} className="text-slate-500" />}
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              className={`flex items-center w-full p-3 rounded-lg transition-colors ${
                currentPage === item.id 
                  ? 'bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-400' 
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <item.icon size={20} />
              {isSidebarOpen && <span className="ml-3 font-medium">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800">
           {isSidebarOpen && (
             <div className="flex items-center gap-3 mb-4">
               <img src={user?.avatar} alt="User" className="w-8 h-8 rounded-full" />
               <div className="flex-1 overflow-hidden">
                 <p className="text-sm font-medium truncate dark:text-white">{user?.name}</p>
                 <p className="text-xs text-slate-500 truncate">{user?.email}</p>
               </div>
             </div>
           )}
           <button onClick={logout} className="flex items-center w-full text-slate-500 hover:text-red-500 p-2">
             <LogOut size={20} />
             {isSidebarOpen && <span className="ml-3 text-sm">{t('signOut')}</span>}
           </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 z-10">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white capitalize">
            {navItems.find(i => i.id === currentPage)?.label}
          </h2>
          <div className="flex items-center gap-4">
             <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors">
               {settings.theme === AppTheme.LIGHT ? <Moon size={20} /> : <Sun size={20} />}
             </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
          {children}
        </div>
      </main>
    </div>
  );
}
