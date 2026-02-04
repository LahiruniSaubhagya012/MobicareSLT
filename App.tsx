
import React, { useState, useEffect } from 'react';
import { ChatInterface } from './components/ChatInterface';
import { AuthGate } from './components/AuthGate';
import { ShieldCheck, Wifi, Phone, Globe, HelpCircle, ArrowUpRight, Moon, Sun, LogOut, User } from 'lucide-react';

const ADMIN_EMAILS = ['admin@slt.lk', 'manager@slt.lk', 'test@slt.lk'];

const App: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('slt_mobicare_theme');
    if (!saved) return window.matchMedia('(prefers-color-scheme: dark)').matches;
    return saved === 'dark';
  });

  const [user, setUser] = useState<{ email: string; isAdmin: boolean } | null>(() => {
    const saved = localStorage.getItem('slt_mobicare_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) { return null; }
    }
    return null;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('slt_mobicare_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('slt_mobicare_theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  const handleLogin = (email: string) => {
    const isAdmin = ADMIN_EMAILS.includes(email.toLowerCase());
    const userData = { email, isAdmin };
    setUser(userData);
    localStorage.setItem('slt_mobicare_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('slt_mobicare_user');
    localStorage.removeItem('slt_mobicare_logs'); // Clear history on logout for privacy
  };

  if (!user) {
    return <AuthGate onLogin={handleLogin} isDarkMode={isDarkMode} onToggleTheme={toggleTheme} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slt-dark text-slate-900 dark:text-slate-100 font-sans selection:bg-slt-light selection:text-slt-blue transition-colors duration-500">
      
      {/* Header */}
      <header className="bg-white/90 dark:bg-slt-dark/90 backdrop-blur-xl sticky top-0 z-40 border-b border-slate-200/60 dark:border-slt-mid/20 shadow-sm transition-colors duration-300">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-slt-blue rounded-2xl flex items-center justify-center text-white font-black shadow-xl shadow-slt-blue/20 text-xl transform -rotate-3 hover:rotate-0 transition-transform cursor-pointer">SLT</div>
            <div className="flex flex-col">
              <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight leading-none">Mobitel</h1>
              <span className="text-[10px] font-black text-slt-blue dark:text-slt-accent uppercase tracking-[0.2em] mt-1">MobiCare {user.isAdmin ? 'Admin Portal' : 'Agentic Support'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
             <div className="hidden lg:flex items-center gap-3 px-4 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 mr-2">
                <User className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-bold text-slate-500 truncate max-w-[120px]">{user.email}</span>
                {user.isAdmin && (
                  <span className="px-2 py-0.5 bg-slt-blue text-[8px] font-black text-white rounded-md uppercase tracking-widest">Admin</span>
                )}
             </div>

             <button 
                onClick={toggleTheme}
                className="p-3 text-slate-400 dark:text-slate-500 hover:text-slt-blue dark:hover:text-slt-accent hover:bg-slt-light dark:hover:bg-slate-800 rounded-2xl transition-all border border-transparent shadow-sm active:scale-95"
                title={isDarkMode ? "Light Mode" : "Dark Mode"}
             >
                {isDarkMode ? <Sun className="w-5 h-5 text-amber-500" /> : <Moon className="w-5 h-5 text-slt-blue" />}
             </button>

             <button 
                onClick={handleLogout}
                className="p-3 text-slate-400 dark:text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-2xl transition-all border border-transparent shadow-sm active:scale-95"
                title="Logout"
             >
                <LogOut className="w-5 h-5" />
             </button>
             
             <a href="https://www.slt.lk/en/help-support" target="_blank" className="hidden sm:flex p-3 text-slate-400 dark:text-slate-500 hover:text-slt-blue dark:hover:text-slt-accent hover:bg-slt-light dark:hover:bg-slate-800 rounded-2xl transition-all items-center gap-2 font-bold text-sm">
                Support <ArrowUpRight className="w-4 h-4" />
             </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="mb-10 flex flex-col gap-2">
            <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              {user.isAdmin ? 'Command Center' : 'AI Support Hub'}
            </h2>
            <p className="text-slate-500 dark:text-slate-400 font-medium text-lg">
              {user.isAdmin 
                ? 'Manage service intelligence, analyze trends, and tune knowledge grounding.' 
                : 'Intelligent gateway to SLTMOBITEL service management and technical diagnostics.'}
            </p>
        </div>
        
        <ChatInterface isAdmin={user.isAdmin} />
        
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div className="group p-8 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[40px] shadow-sm hover:shadow-2xl hover:border-slt-accent transition-all cursor-default">
            <div className="w-14 h-14 bg-slt-light dark:bg-slt-blue/10 text-slt-blue rounded-[20px] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><Wifi className="w-7 h-7" /></div>
            <h4 className="font-black text-xl text-slate-800 dark:text-slate-100 mb-2">Fiber Diagnostics</h4>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed font-medium">Real-time line testing and speed optimization guided by AI models.</p>
          </div>
          <div className="group p-8 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[40px] shadow-sm hover:shadow-2xl hover:border-slt-accent transition-all cursor-default">
            <div className="w-14 h-14 bg-slt-light dark:bg-slt-blue/10 text-slt-blue rounded-[20px] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><Phone className="w-7 h-7" /></div>
            <h4 className="font-black text-xl text-slate-800 dark:text-slate-100 mb-2">Billing Agent</h4>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed font-medium">Instant balance breakdown and smart plan recommendations based on usage.</p>
          </div>
          <div className="group p-8 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[40px] shadow-sm hover:shadow-2xl hover:border-slt-accent transition-all cursor-default">
            <div className="w-14 h-14 bg-slt-light dark:bg-slt-blue/10 text-slt-blue rounded-[20px] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><ShieldCheck className="w-7 h-7" /></div>
            <h4 className="font-black text-xl text-slate-800 dark:text-slate-100 mb-2">Security Hub</h4>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed font-medium">Enterprise-grade connection security and suspicious activity monitoring.</p>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl mx-auto px-6 py-16 text-center">
        <div className="h-px bg-slate-200/60 dark:bg-slt-mid/20 w-full mb-10"></div>
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.4em]">
            Official SLTMOBITEL Digital Hub &middot; 2025
          </p>
          <div className="flex gap-8">
            <a href="#" className="text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-slt-blue dark:hover:text-slt-accent transition-colors uppercase tracking-widest">Privacy Policy</a>
            <a href="#" className="text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-slt-blue dark:hover:text-slt-accent transition-colors uppercase tracking-widest">Terms of Use</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;