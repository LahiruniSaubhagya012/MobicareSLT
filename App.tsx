
import React from 'react';
import { ChatInterface } from './components/ChatInterface';
import { ShieldCheck, Wifi, Phone, Globe, HelpCircle, ArrowUpRight } from 'lucide-react';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-xl sticky top-0 z-40 border-b border-slate-200/60 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black shadow-xl shadow-blue-200 text-xl transform -rotate-3 hover:rotate-0 transition-transform cursor-pointer">SLT</div>
            <div className="flex flex-col">
              <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none">Mobitel</h1>
              <span className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mt-1">MobiCare Agentic Support</span>
            </div>
          </div>

          <div className="flex items-center gap-6">
             <div className="hidden md:flex items-center gap-3 px-5 py-2 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
                <div className="flex -space-x-2">
                  {[1,2,3].map(i => <div key={i} className="w-6 h-6 rounded-full border-2 border-white bg-slate-200 flex items-center justify-center text-[8px] font-bold">A{i}</div>)}
                </div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Agents Online</span>
             </div>
             <a href="https://www.slt.lk/en/help-support" target="_blank" className="p-3 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all flex items-center gap-2 font-bold text-sm">
                Support <ArrowUpRight className="w-4 h-4" />
             </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="mb-10 flex flex-col gap-2">
            <h2 className="text-4xl font-black text-slate-900 tracking-tight">SLT AI support Center</h2>
            <p className="text-slate-500 font-medium text-lg">Your intelligent gateway to SLTMOBITEL service management and technical diagnostics.</p>
        </div>
        
        <ChatInterface />
        
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div className="group p-8 bg-white border border-slate-100 rounded-[40px] shadow-sm hover:shadow-2xl hover:border-blue-200 transition-all cursor-default">
            <div className="w-14 h-14 bg-blue-50 text-blue-500 rounded-[20px] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><Wifi className="w-7 h-7" /></div>
            <h4 className="font-black text-xl text-slate-800 mb-2">Fiber Diagnostics</h4>
            <p className="text-slate-500 leading-relaxed font-medium">Real-time line testing and speed optimization guided by AI models.</p>
          </div>
          <div className="group p-8 bg-white border border-slate-100 rounded-[40px] shadow-sm hover:shadow-2xl hover:border-green-200 transition-all cursor-default">
            <div className="w-14 h-14 bg-green-50 text-green-500 rounded-[20px] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><Phone className="w-7 h-7" /></div>
            <h4 className="font-black text-xl text-slate-800 mb-2">Billing Agent</h4>
            <p className="text-slate-500 leading-relaxed font-medium">Instant balance breakdown and smart plan recommendations based on usage.</p>
          </div>
          <div className="group p-8 bg-white border border-slate-100 rounded-[40px] shadow-sm hover:shadow-2xl hover:border-purple-200 transition-all cursor-default">
            <div className="w-14 h-14 bg-purple-50 text-purple-500 rounded-[20px] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><ShieldCheck className="w-7 h-7" /></div>
            <h4 className="font-black text-xl text-slate-800 mb-2">Security Hub</h4>
            <p className="text-slate-500 leading-relaxed font-medium">Enterprise-grade connection security and suspicious activity monitoring.</p>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl mx-auto px-6 py-16 text-center">
        <div className="h-px bg-slate-200/60 w-full mb-10"></div>
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em]">
            Official SLTMOBITEL Digital Hub &middot; 2025
          </p>
          <div className="flex gap-8">
            <a href="#" className="text-xs font-bold text-slate-400 hover:text-blue-600 transition-colors uppercase tracking-widest">Privacy Policy</a>
            <a href="#" className="text-xs font-bold text-slate-400 hover:text-blue-600 transition-colors uppercase tracking-widest">Terms of Use</a>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default App;
