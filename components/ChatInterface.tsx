
import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Sparkles, RefreshCcw, X, Wifi, Search, AlertTriangle, Zap, FileUp, Database, FileText, Trash2, CheckCircle, UploadCloud, Lock, KeyRound, ShieldAlert, Globe, MapPin, Smartphone, CreditCard, ChevronRight, Navigation, LayoutGrid, Activity, BookOpen, BarChart3, TrendingUp, History, Image as ImageIcon, LogOut, MessageSquarePlus } from 'lucide-react';
import { ChatMessage } from './ChatMessage';
import { Message, KnowledgeSource, WebResource, IncidentReport } from '../types';
import { sendMessageToGemini, resetSession, analyzeConversationHistory } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const QUICK_ACTIONS = [
  { text: "Check Balance", icon: <CreditCard className="w-4 h-4" />, type: 'balance', color: "bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-600 hover:text-white" },
  { text: "Outage Map", icon: <Navigation className="w-4 h-4" />, type: 'outage', color: "bg-purple-50 text-purple-600 border-purple-100 hover:bg-purple-600 hover:text-white" },
  { text: "Unlimited Plans", icon: <Zap className="w-4 h-4" />, type: 'packages', color: "bg-green-50 text-green-600 border-green-100 hover:bg-green-600 hover:text-white" },
  { text: "Report Issue", icon: <AlertTriangle className="w-4 h-4" />, type: 'report', color: "bg-orange-50 text-orange-600 border-orange-100 hover:bg-orange-600 hover:text-white" }
];

const OFFICIAL_LINKS: WebResource[] = [
  { id: '1', title: 'Q1 2025 Profit Growth', uri: 'https://www.slt.lk/en/news/slt-mobitel-surges-ahead-robust-q1-2025-profit-growth' },
  { id: '2', title: 'Revenue Growth 1H 2024', uri: 'https://www.slt.lk/en/news/despite-challenges-market-slt-mobitel-reports-moderate-revenue-growth-1h-2024' },
  { id: '3', title: 'Financial Recovery Q3 2024', uri: 'https://www.slt.lk/en/news/slt-mobitel-achieves-financial-recovery-q3-2024' },
  { id: '4', title: 'Annual Report 2024', uri: 'https://sltmobitel.lk/documents/Annual-Reports/an_2024.pdf' },
  { id: '5', title: 'Wikipedia SLTMobitel', uri: 'https://en.wikipedia.org/wiki/SLTMobitel' },
];

const ADMIN_PASSCODE = "1234";

export const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  // Modals
  const [showAdmin, setShowAdmin] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [showBalanceForm, setShowBalanceForm] = useState(false);
  const [showOutageForm, setShowOutageForm] = useState(false);
  const [showPackagesModal, setShowPackagesModal] = useState(false);
  
  // Admin State
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState(false);
  const [activeTab, setActiveTab] = useState<'pdfs' | 'web' | 'analysis'>('pdfs');
  const [isAdmin, setIsAdmin] = useState(() => sessionStorage.getItem('isMobiCareAdmin') === 'true');
  const [isDragging, setIsDragging] = useState(false);
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUri, setNewLinkUri] = useState('');
  
  // AI Analysis Results
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisReport, setAnalysisReport] = useState<string | null>(null);
  const [globalHistory, setGlobalHistory] = useState<Message[]>(() => {
    const saved = localStorage.getItem('slt_mobicare_logs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
      } catch (e) { return []; }
    }
    return [];
  });
  
  // Knowledge Base State
  const [knowledgeSources, setKnowledgeSources] = useState<KnowledgeSource[]>([]);
  const [webResources, setWebResources] = useState<WebResource[]>(OFFICIAL_LINKS);
  
  // Form States
  const [reportData, setReportData] = useState<IncidentReport>({ customerName: '', email: '', serviceType: 'Fiber', location: '', issueDescription: '' });
  const [balanceData, setBalanceData] = useState({ serviceType: 'Mobile', accountNumber: '' });
  const [outageArea, setOutageArea] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(() => scrollToBottom(), [messages, isLoading]);

  useEffect(() => {
    localStorage.setItem('slt_mobicare_logs', JSON.stringify(globalHistory));
  }, [globalHistory]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setSelectedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleQuickAction = (type: string) => {
    const actionMap: Record<string, string> = {
      'balance': 'I want to check my account balance',
      'outage': 'Show me the current network outage map',
      'packages': 'What are the available unlimited data plans?',
      'report': 'I need to report a technical issue'
    };
    setInputValue(actionMap[type] || '');
  };

  const handleSendMessage = async (text: string, userFacingLabel?: string) => {
    if ((!text.trim() && !selectedImage) || isLoading) return;

    const lowerText = text.toLowerCase();
    // Integrated Agentic Tasks - Auto Form Triggering from text
    if (lowerText.includes('report') && (lowerText.includes('issue') || lowerText.includes('technical') || lowerText.includes('problem'))) {
      setShowReportForm(true);
      setInputValue('');
      return;
    }
    if (lowerText.includes('balance') && (lowerText.includes('check') || lowerText.includes('my'))) {
      setShowBalanceForm(true);
      setInputValue('');
      return;
    }
    if (lowerText.includes('outage') || lowerText.includes('map')) {
      setShowOutageForm(true);
      setInputValue('');
      return;
    }
    if (lowerText.includes('unlimited') || lowerText.includes('plan') || lowerText.includes('package')) {
      setShowPackagesModal(true);
      setInputValue('');
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: userFacingLabel || text,
      image: selectedImage || undefined,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setGlobalHistory(prev => [...prev, userMessage]);
    setInputValue('');
    const currentImage = selectedImage;
    setSelectedImage(null);
    setIsLoading(true);

    try {
      const { text: responseText, links, image: modelImage } = await sendMessageToGemini(text, knowledgeSources, webResources, currentImage || undefined);
      const modelMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        image: modelImage,
        groundingLinks: links,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, modelMessage]);
      setGlobalHistory(prev => [...prev, modelMessage]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "My neural pathways are temporarily disconnected. Please try again in a moment.",
        timestamp: new Date(),
        isError: true
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunAnalysis = async () => {
    if (!isAdmin || globalHistory.length === 0) return;
    setIsAnalyzing(true);
    try {
      const report = await analyzeConversationHistory(globalHistory);
      setAnalysisReport(report);
    } catch (e) {
      setAnalysisReport("Analytical engine failed. Check diagnostic logs.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode === ADMIN_PASSCODE) {
      setIsAdmin(true);
      sessionStorage.setItem('isMobiCareAdmin', 'true');
      setShowAuthModal(false);
      setShowAdmin(true);
      setPasscode('');
      setAuthError(false);
    } else {
      setAuthError(true);
      setPasscode('');
      setTimeout(() => setAuthError(false), 2000);
    }
  };

  const handleLogoutAdmin = () => {
    setIsAdmin(false);
    sessionStorage.removeItem('isMobiCareAdmin');
    setShowAdmin(false);
  };

  const processFiles = (files: FileList | null) => {
    if (!files || !isAdmin) return;
    Array.from(files).forEach(file => {
      if (file.type !== 'application/pdf') return;
      const reader = new FileReader();
      reader.onload = (event) => {
        const newSource: KnowledgeSource = {
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          size: file.size,
          data: event.target?.result as string,
          mimeType: file.type
        };
        setKnowledgeSources(prev => [...prev, newSource]);
        resetSession();
      };
      reader.readAsDataURL(file);
    });
  };

  const removeKnowledgeSource = (id: string) => {
    setKnowledgeSources(prev => prev.filter(s => s.id !== id));
    resetSession();
  };

  const handleAddWebLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkTitle.trim() || !newLinkUri.trim()) return;
    const newRes: WebResource = { id: Date.now().toString(), title: newLinkTitle, uri: newLinkUri };
    setWebResources(prev => [...prev, newRes]);
    setNewLinkTitle(''); setNewLinkUri('');
    resetSession();
  };

  const removeWebResource = (id: string) => {
    setWebResources(prev => prev.filter(r => r.id !== id));
    resetSession();
  };

  const submitReport = (e: React.FormEvent) => {
    e.preventDefault();
    setShowReportForm(false);
    handleSendMessage(`AGENT_TASK: SUBMIT_REPORT for ${reportData.customerName}. Summary recipient: ${reportData.email}. Service: ${reportData.serviceType}. Issue: ${reportData.issueDescription}`, "Filing formal technical report...");
  };

  const submitBalanceCheck = (e: React.FormEvent) => {
    e.preventDefault();
    setShowBalanceForm(false);
    handleSendMessage(`AGENT_TASK: CHECK_BALANCE for ${balanceData.accountNumber} (${balanceData.serviceType})`, `Retrieving balance for ${balanceData.accountNumber}...`);
  };

  const submitOutageCheck = (e: React.FormEvent) => {
    e.preventDefault();
    setShowOutageForm(false);
    handleSendMessage(`AGENT_TASK: FIND_OUTAGES in ${outageArea}.`, `Checking real-time network status in ${outageArea}...`);
  };

  const selectPackage = (plan: string) => {
    setShowPackagesModal(false);
    handleSendMessage(`AGENT_TASK: DESCRIBE_PACKAGE ${plan}.`, `View details for ${plan}...`);
  };

  const handleReset = () => {
    resetSession();
    setMessages([]);
  };

  const openAdminHub = () => {
    if (isAdmin) setShowAdmin(true);
    else setShowAuthModal(true);
  };

  const clearGlobalHistory = () => {
    if(window.confirm("Permanent delete all persistent logs?")) {
      setGlobalHistory([]);
      localStorage.removeItem('slt_mobicare_logs');
    }
  };

  return (
    <div className="flex flex-col min-h-[600px] max-h-[85vh] bg-white rounded-[48px] shadow-2xl shadow-slate-200/50 border border-slate-200/60 overflow-hidden relative">
      
      {/* Header Bar */}
      <div className="px-8 py-4 bg-white border-b border-slate-100/80 flex items-center justify-between z-20 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            MobiCare Visual Intelligence Online
          </span>
        </div>
        <div className="flex items-center gap-2">
           {isAdmin && (
             <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-black tracking-widest uppercase border border-blue-100">
               <ShieldAlert className="w-3 h-3" />
               Admin Mode
             </div>
           )}
           <button onClick={handleReset} title="Clear Session" className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
            <RefreshCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Workspace Area */}
      <div className="flex-1 overflow-y-auto px-8 py-8 md:px-14 bg-[#FBFDFF] relative">
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#64748b 1px, transparent 0)', backgroundSize: '40px 40px' }}></div>
        
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-700 relative z-10 text-center">
             <div className="w-24 h-24 bg-blue-600 rounded-[32px] flex items-center justify-center shadow-2xl shadow-blue-200 mb-8 transform rotate-3">
               <Sparkles className="text-white w-12 h-12" />
             </div>
             <h3 className="text-3xl font-black text-slate-800 mb-3 tracking-tight">MobiCare AI Support</h3>
             <p className="text-slate-500 font-medium mb-12 max-w-sm mx-auto leading-relaxed">
               Welcome! I can assist with technical diagnostics, visual router guides, account queries, and more.
             </p>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-md">
                {QUICK_ACTIONS.map((action, i) => (
                  <button 
                    key={i} 
                    onClick={() => handleQuickAction(action.type)}
                    className="flex items-center gap-4 p-5 bg-white border border-slate-100 rounded-[28px] shadow-sm hover:shadow-md hover:-translate-y-1 transition-all text-left group"
                  >
                    <div className="p-3 bg-slate-50 rounded-2xl group-hover:scale-110 transition-transform">{action.icon}</div>
                    <span className="font-bold text-slate-700 text-sm">{action.text}</span>
                  </button>
                ))}
             </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 relative z-10">
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} onFeedback={(id, type) => setMessages(prev => prev.map(m => m.id === id ? { ...m, feedback: type } : m))} />
            ))}
          </div>
        )}

        {isLoading && (
          <div className="flex justify-start mb-10 animate-in fade-in slide-in-from-left-4 duration-300 relative z-10 mt-4">
             <div className="flex flex-row gap-5">
                <div className="h-12 w-12 rounded-2xl bg-slate-900 flex items-center justify-center shadow-lg"><Sparkles className="text-white w-6 h-6 animate-pulse" /></div>
                <div className="px-8 py-5 bg-white border border-slate-100 rounded-[32px] rounded-tl-none shadow-xl shadow-slate-200/30 flex items-center gap-4 text-slate-600 text-[15px] font-bold">
                   <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                   <span>Analyzing service data...</span>
                </div>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Module */}
      <div className="px-8 py-8 bg-white border-t border-slate-100 relative z-30">
        <div className="max-w-4xl mx-auto flex flex-col gap-5">
            
            {/* Quick Actions (Converted to Chips) */}
            {messages.length > 0 && !isLoading && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
                <div className="flex-shrink-0 flex items-center gap-2 px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <MessageSquarePlus className="w-3 h-3" /> Shortcuts:
                </div>
                {QUICK_ACTIONS.map((action, i) => (
                  <button 
                    key={i} 
                    onClick={() => handleQuickAction(action.type)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full border text-[11px] font-black transition-all whitespace-nowrap shadow-sm ${action.color}`}
                  >
                    {action.icon}
                    {action.text}
                  </button>
                ))}
              </div>
            )}

            {/* Image Preview Area */}
            {selectedImage && (
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 animate-in slide-in-from-bottom-2">
                 <div className="relative group/img">
                    <img src={selectedImage} className="h-20 w-20 object-cover rounded-xl shadow-md" alt="Preview" />
                    <button onClick={() => setSelectedImage(null)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg hover:bg-red-600 transition-colors">
                       <X className="w-3 h-3" />
                    </button>
                 </div>
                 <div className="flex flex-col">
                    <span className="text-xs font-black text-slate-600 uppercase tracking-widest">Photo Attached</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Multi-modal Analysis Active</span>
                 </div>
              </div>
            )}

            <div className="flex items-center gap-4">
                <input type="file" ref={imageInputRef} onChange={handleImageSelect} accept="image/*" className="hidden" />
                <button 
                  onClick={() => imageInputRef.current?.click()}
                  className={`p-5 rounded-[24px] transition-all shadow-sm ${selectedImage ? 'text-blue-600 bg-blue-50 border border-blue-200' : 'text-slate-400 bg-slate-50 border border-slate-100 hover:bg-slate-100'}`}
                  title="Attach Screenshot"
                >
                    <ImageIcon className="w-6 h-6" />
                </button>

                <div className="flex-1 relative group">
                  <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors"><Search className="w-5 h-5" /></div>
                  <input 
                    value={inputValue} 
                    onChange={(e) => setInputValue(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(inputValue)} 
                    placeholder="Ask about fiber speeds, mobile plans, or upload a bill..." 
                    className="w-full pl-16 pr-20 py-6 bg-slate-50 border-2 border-slate-100 rounded-[32px] focus:outline-none focus:ring-4 focus:ring-blue-50 focus:bg-white focus:border-blue-500/30 transition-all font-semibold text-slate-700 shadow-inner placeholder:text-slate-300" 
                  />
                  <button 
                    onClick={() => handleSendMessage(inputValue)} 
                    disabled={(!inputValue.trim() && !selectedImage) || isLoading} 
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-4 rounded-full bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-200 shadow-xl shadow-blue-200 hover:shadow-blue-400 transition-all active:scale-95 flex items-center justify-center"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
                
                <button onClick={openAdminHub} title="Admin Portal" className={`p-6 rounded-[28px] transition-all relative shadow-sm ${isAdmin ? 'text-blue-600 bg-blue-50 border border-blue-200' : 'text-slate-300 hover:bg-slate-50 border-2 border-slate-100'}`}>
                    <LayoutGrid className="w-6 h-6" />
                    {!isAdmin && <Lock className="absolute top-4 right-4 w-3 h-3 text-orange-400" />}
                </button>
            </div>
        </div>
      </div>

      {/* Admin Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] shadow-2xl p-10 w-full max-w-sm animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center gap-6">
              <div className="p-5 bg-blue-50 text-blue-600 rounded-[24px] shadow-inner"><KeyRound className="w-10 h-10" /></div>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Admin Access</h3>
              <p className="text-slate-500 font-medium -mt-2">Enter authorized passcode (1234) to manage MobiCare.</p>
              <form onSubmit={handleAuth} className="w-full space-y-4">
                <input 
                  type="password" autoFocus value={passcode} 
                  onChange={(e) => setPasscode(e.target.value)} 
                  placeholder="••••" 
                  className={`w-full px-4 py-5 bg-slate-50 border-2 rounded-[24px] text-center text-3xl font-mono tracking-[0.5em] outline-none transition-all ${authError ? 'border-red-500 animate-shake bg-red-50' : 'border-slate-100 focus:border-blue-500 shadow-inner'}`} 
                />
                <button type="submit" className="w-full bg-slate-900 text-white py-5 rounded-[24px] font-black shadow-xl hover:bg-slate-800 transition-all uppercase tracking-widest">Authenticate</button>
              </form>
              <button onClick={() => setShowAuthModal(false)} className="text-slate-400 text-sm font-bold hover:text-slate-600 tracking-widest uppercase">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Control Center Overlay */}
      {showAdmin && isAdmin && (
        <div className="fixed inset-0 z-[90] bg-white flex flex-col animate-in slide-in-from-right duration-500">
           <div className="flex justify-between items-center p-8 border-b border-slate-100">
             <div className="flex items-center gap-10">
                <div className="flex items-center gap-3">
                  <Database className="text-blue-600 w-6 h-6" />
                  <span className="font-black tracking-tight text-xl uppercase">Admin Control Center</span>
                </div>
                <div className="flex items-center gap-8">
                  <button onClick={() => setActiveTab('pdfs')} className={`text-[11px] font-black pb-3 transition-all tracking-[0.2em] ${activeTab === 'pdfs' ? 'border-b-4 border-blue-600 text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}>KNOWLEDGE BASE</button>
                  <button onClick={() => setActiveTab('web')} className={`text-[11px] font-black pb-3 transition-all tracking-[0.2em] ${activeTab === 'web' ? 'border-b-4 border-blue-600 text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}>GROUNDING LINKS</button>
                  <button onClick={() => setActiveTab('analysis')} className={`text-[11px] font-black pb-3 transition-all tracking-[0.2em] ${activeTab === 'analysis' ? 'border-b-4 border-blue-600 text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}>AI ANALYSIS</button>
                </div>
             </div>
             <div className="flex items-center gap-4">
                <button onClick={handleLogoutAdmin} className="flex items-center gap-2 px-5 py-3 text-red-600 font-black text-[10px] uppercase tracking-widest bg-red-50 rounded-2xl border border-red-100 hover:bg-red-100 transition-all">
                  <LogOut className="w-4 h-4" /> Log Out
                </button>
                <button onClick={() => setShowAdmin(false)} className="p-4 hover:bg-slate-50 rounded-2xl transition-all text-slate-400 hover:text-slate-900"><X className="w-7 h-7" /></button>
             </div>
           </div>
           
           <div className="flex-1 overflow-auto p-12 bg-slate-50/30">
             {activeTab === 'pdfs' && (
               <div className="max-w-4xl mx-auto space-y-10">
                 <div className="bg-white p-12 rounded-[56px] border border-slate-100 shadow-sm">
                   <h2 className="text-2xl font-black mb-6 tracking-tight flex items-center gap-3"><FileUp className="text-blue-600" /> Knowledge Base Management</h2>
                   <div 
                     className={`p-20 rounded-[48px] border-4 border-dashed flex flex-col items-center justify-center text-center space-y-6 cursor-pointer transition-all duration-300 ${isDragging ? 'border-blue-500 bg-blue-50/50 shadow-inner' : 'border-slate-200 bg-slate-50/50 hover:border-blue-300 hover:bg-white hover:shadow-2xl'}`}
                     onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                     onDragLeave={() => setIsDragging(false)}
                     onDrop={(e) => { e.preventDefault(); setIsDragging(false); processFiles(e.dataTransfer.files); }}
                     onClick={() => fileInputRef.current?.click()}
                   >
                      <input type="file" ref={fileInputRef} onChange={(e) => processFiles(e.target.files)} accept=".pdf" className="hidden" multiple />
                      <div className="p-8 bg-blue-50 text-blue-600 rounded-full animate-bounce-slow"><UploadCloud className="w-16 h-16" /></div>
                      <div>
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">Sync Technical Docs</h3>
                        <p className="text-slate-500 font-bold text-sm max-w-md mx-auto mt-2">Upload SLT Fiber manuals, Mobile tariff guides, or PEOTV documentation.</p>
                      </div>
                      <div className="px-8 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-transform">Browse PDFs</div>
                   </div>
                 </div>
                 
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {knowledgeSources.map(s => (
                     <div key={s.id} className="flex justify-between items-center p-6 bg-white border border-slate-100 rounded-[32px] shadow-sm group hover:shadow-md transition-all">
                        <div className="flex items-center gap-4">
                           <div className="p-3 bg-red-50 text-red-500 rounded-2xl"><FileText className="w-6 h-6" /></div>
                           <div className="flex flex-col">
                              <span className="text-sm font-black text-slate-800">{s.name}</span>
                              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{(s.size / 1024 / 1024).toFixed(2)} MB &middot; PDF SOURCE</span>
                           </div>
                        </div>
                        <button onClick={() => removeKnowledgeSource(s.id)} className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all opacity-0 group-hover:opacity-100"><Trash2 className="w-5 h-5" /></button>
                     </div>
                   ))}
                 </div>
               </div>
             )}

             {activeTab === 'web' && (
               <div className="max-w-4xl mx-auto space-y-12">
                 <form onSubmit={handleAddWebLink} className="bg-white p-12 rounded-[56px] border border-slate-100 shadow-xl space-y-8">
                    <div className="flex items-center gap-4"><Globe className="text-blue-600 w-8 h-8" /><h3 className="text-2xl font-black tracking-tight">Add Grounding Resource</h3></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Resource Title</p>
                        <input value={newLinkTitle} onChange={e => setNewLinkTitle(e.target.value)} placeholder="e.g. SLT News Archive" className="w-full px-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-[28px] focus:border-blue-500 transition-all font-bold" />
                      </div>
                      <div className="space-y-2">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Official URL</p>
                        <input value={newLinkUri} onChange={e => setNewLinkUri(e.target.value)} placeholder="https://www.slt.lk/..." className="w-full px-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-[28px] focus:border-blue-500 transition-all font-bold" />
                      </div>
                    </div>
                    <button type="submit" className="w-full bg-blue-600 text-white py-6 rounded-[32px] font-black shadow-2xl shadow-blue-200 flex items-center justify-center gap-4 hover:bg-blue-700 transition-all text-lg">ADD TO AI SEARCH REPOSITORY</button>
                 </form>
               </div>
             )}

             {activeTab === 'analysis' && (
               <div className="max-w-6xl mx-auto space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm text-center">
                       <History className="w-6 h-6 text-blue-500 mx-auto mb-4" />
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Logs</p>
                       <p className="text-3xl font-black text-slate-900">{globalHistory.length}</p>
                    </div>
                    <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm text-center">
                       <CheckCircle className="w-6 h-6 text-green-500 mx-auto mb-4" />
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Success Rate</p>
                       <p className="text-3xl font-black text-slate-900">
                         {globalHistory.length > 0 ? Math.round((globalHistory.filter(m => m.feedback === 'positive').length / Math.max(1, globalHistory.filter(m => m.feedback).length)) * 100) : 0}%
                       </p>
                    </div>
                    <div className="md:col-span-2 bg-gradient-to-r from-blue-600 to-indigo-700 p-8 rounded-[40px] shadow-xl flex items-center justify-between gap-6 overflow-hidden relative">
                        <div className="relative z-10">
                          <h4 className="text-white font-black text-xl mb-2">Google AI Diagnostic</h4>
                          <p className="text-blue-100 text-sm font-medium">Run deep analysis on conversation patterns.</p>
                        </div>
                        <button 
                          onClick={handleRunAnalysis}
                          disabled={isAnalyzing || globalHistory.length === 0}
                          className="relative z-10 px-8 py-4 bg-white text-blue-700 rounded-2xl font-black text-sm uppercase tracking-widest shadow-lg hover:shadow-2xl transition-all disabled:opacity-50 flex items-center gap-3"
                        >
                          {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                          {isAnalyzing ? "Analyzing..." : "Analyze History"}
                        </button>
                        <div className="absolute top-0 right-0 p-10 opacity-10"><TrendingUp className="w-40 h-40 text-white" /></div>
                    </div>
                  </div>

                  {analysisReport ? (
                    <div className="bg-white p-12 rounded-[56px] border border-blue-100 shadow-2xl animate-in zoom-in-95">
                       <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-8">
                          <div className="flex items-center gap-4">
                             <div className="p-4 bg-blue-50 text-blue-600 rounded-3xl"><Activity className="w-8 h-8" /></div>
                             <div>
                               <h3 className="text-2xl font-black text-slate-900 tracking-tight">AI Diagnostic Report</h3>
                               <p className="text-slate-500 font-bold">Generated from {globalHistory.length} messages</p>
                             </div>
                          </div>
                          <div className="flex gap-4">
                             <button onClick={() => setAnalysisReport(null)} className="p-4 text-slate-300 hover:text-slate-600 transition-colors"><X className="w-6 h-6" /></button>
                          </div>
                       </div>
                       <div className="prose prose-slate max-w-none">
                         <ReactMarkdown remarkPlugins={[remarkGfm]}>{analysisReport}</ReactMarkdown>
                       </div>
                    </div>
                  ) : (
                    <div className="bg-white p-20 rounded-[56px] border border-slate-100 flex flex-col items-center text-center">
                       <div className="p-8 bg-slate-50 rounded-full mb-8"><BarChart3 className="w-16 h-16 text-slate-300" /></div>
                       <h3 className="text-2xl font-black text-slate-900 mb-2">Diagnostic Data Ready</h3>
                       <p className="text-slate-500 font-bold max-w-md">Generate an executive report to see performance trends.</p>
                       <div className="mt-10 flex gap-4">
                          <button onClick={clearGlobalHistory} className="flex items-center gap-2 text-red-500 font-black text-[10px] uppercase tracking-widest hover:bg-red-50 px-6 py-3 rounded-2xl transition-all border border-red-50"><Trash2 className="w-4 h-4" /> Reset Transcripts</button>
                       </div>
                    </div>
                  )}
               </div>
             )}
           </div>
        </div>
      )}

      {/* Forms & Modals (Triggered via Text Intent or Quick Actions) */}
      {showBalanceForm && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-[48px] shadow-2xl p-12 w-full max-w-md animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center mb-10">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-blue-50 text-blue-600 rounded-3xl"><Smartphone className="w-8 h-8" /></div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tight">Balance Check</h3>
              </div>
              <button onClick={() => setShowBalanceForm(false)} className="p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full"><X className="w-7 h-7" /></button>
            </div>
            <form onSubmit={submitBalanceCheck} className="space-y-10">
               <div className="space-y-4">
                  <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Service Type</p>
                  <div className="grid grid-cols-2 gap-3">
                    {['Mobile', 'Fiber', 'LTE', 'PEOTV'].map(t => (
                      <button key={t} type="button" onClick={() => setBalanceData({...balanceData, serviceType: t})} className={`py-5 rounded-3xl text-sm font-black border-2 transition-all ${balanceData.serviceType === t ? 'bg-blue-600 text-white border-blue-600 shadow-2xl shadow-blue-200 scale-105' : 'bg-white text-slate-500 border-slate-100 hover:border-blue-200'}`}>{t}</button>
                    ))}
                  </div>
               </div>
               <div className="space-y-4">
                  <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Account Number</p>
                  <input required value={balanceData.accountNumber} onChange={e => setBalanceData({...balanceData, accountNumber: e.target.value})} className="w-full px-8 py-6 bg-slate-50 border-2 border-slate-100 rounded-[32px] text-2xl font-black focus:border-blue-500 focus:bg-white outline-none transition-all shadow-inner" placeholder="071 XXX XXXX" />
               </div>
               <button type="submit" className="w-full bg-blue-600 text-white py-6 rounded-[32px] font-black shadow-2xl shadow-blue-200 hover:bg-blue-700 transition-all flex items-center justify-center gap-4 text-lg uppercase tracking-widest">Verify Status</button>
            </form>
          </div>
        </div>
      )}

      {showPackagesModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-[56px] shadow-2xl p-14 w-full max-w-5xl animate-in zoom-in-95 duration-300 overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-12">
              <div className="flex items-center gap-6">
                <div className="p-5 bg-green-50 text-green-600 rounded-[32px]"><Zap className="w-10 h-10" /></div>
                <div>
                  <h3 className="text-4xl font-black text-slate-900 tracking-tight">Unlimited Ecosystem</h3>
                  <p className="text-slate-500 font-bold text-lg">Premium data options for SLTMOBITEL customers.</p>
                </div>
              </div>
              <button onClick={() => setShowPackagesModal(false)} className="p-4 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full"><X className="w-8 h-8" /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
               {[
                 { name: 'Fiber Blaze', desc: 'Symmetric upload', price: 'Rs. 4,990', icon: <Wifi className="w-8 h-8 text-blue-500" />, theme: 'from-blue-50 to-indigo-50' },
                 { name: 'Mobile SMAX', desc: 'HD Video Streaming', price: 'Rs. 1,090', icon: <Smartphone className="w-8 h-8 text-green-500" />, theme: 'from-green-50 to-emerald-50' },
                 { name: 'Gamer Pro', desc: 'Priority low-ping', price: 'Rs. 2,890', icon: <Activity className="w-8 h-8 text-purple-500" />, theme: 'from-purple-50 to-fuchsia-50' },
                 { name: 'Biz Nomad', desc: 'Remote work pack', price: 'Rs. 3,500', icon: <Globe className="w-8 h-8 text-orange-500" />, theme: 'from-orange-50 to-amber-50' },
               ].map((p, i) => (
                 <button key={i} onClick={() => selectPackage(p.name)} className={`flex flex-col text-left p-10 rounded-[48px] border border-transparent bg-gradient-to-br ${p.theme} hover:shadow-2xl hover:border-white transition-all group relative overflow-hidden`}>
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/30 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700"></div>
                    <div className="p-5 bg-white rounded-[28px] shadow-sm mb-8 group-hover:rotate-12 transition-transform inline-block w-fit relative z-10">{p.icon}</div>
                    <h4 className="text-2xl font-black text-slate-800 mb-3 relative z-10">{p.name}</h4>
                    <p className="text-slate-500 font-bold text-sm mb-8 relative z-10">{p.desc}</p>
                    <div className="flex justify-between items-center mt-auto relative z-10">
                      <span className="text-2xl font-black text-slate-900">{p.price}</span>
                      <div className="p-4 bg-slate-900 text-white rounded-2xl shadow-lg transition-all"><ChevronRight className="w-5 h-5" /></div>
                    </div>
                 </button>
               ))}
            </div>
          </div>
        </div>
      )}

      {showOutageForm && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-[48px] shadow-2xl p-12 w-full max-w-md animate-in slide-in-from-bottom-12">
            <div className="flex justify-between items-center mb-10">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-purple-50 text-purple-600 rounded-3xl"><Navigation className="w-8 h-8" /></div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tight">Network Health</h3>
              </div>
              <button onClick={() => setShowOutageForm(false)} className="p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full"><X className="w-7 h-7" /></button>
            </div>
            <form onSubmit={submitOutageCheck} className="space-y-8">
              <div className="space-y-4">
                <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Area / Region</p>
                <div className="relative">
                  <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input required value={outageArea} onChange={e => setOutageArea(e.target.value)} className="w-full pl-16 pr-8 py-6 bg-slate-50 border-2 border-slate-100 rounded-[32px] text-xl font-black focus:border-purple-500 outline-none shadow-inner" placeholder="e.g. Colombo 03..." />
                </div>
              </div>
              <button type="submit" className="w-full bg-purple-600 text-white py-6 rounded-[32px] font-black shadow-2xl shadow-purple-200 hover:bg-purple-700 transition-all flex items-center justify-center gap-4 text-lg uppercase tracking-widest">Map Outages</button>
            </form>
          </div>
        </div>
      )}

      {showReportForm && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-[56px] shadow-2xl p-14 w-full max-w-2xl animate-in zoom-in-95 overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-10">
              <div className="flex items-center gap-6">
                <div className="p-5 bg-orange-50 text-orange-600 rounded-[32px] shadow-sm"><AlertTriangle className="w-10 h-10" /></div>
                <div>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tight">Technical Support</h3>
                  <p className="text-slate-500 font-bold">Formal incident logging with email summary dispatch.</p>
                </div>
              </div>
              <button onClick={() => setShowReportForm(false)} className="p-4 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full"><X className="w-8 h-8" /></button>
            </div>
            <form onSubmit={submitReport} className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Contact Name</p>
                <input required value={reportData.customerName} onChange={e => setReportData({...reportData, customerName: e.target.value})} className="w-full px-6 py-4 bg-slate-50 border-2 rounded-[24px] font-bold" placeholder="Your Name" />
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Support Email</p>
                <input type="email" required value={reportData.email} onChange={e => setReportData({...reportData, email: e.target.value})} className="w-full px-6 py-4 bg-slate-50 border-2 rounded-[24px] font-bold" placeholder="your@email.com" />
              </div>
              <div className="md:col-span-2 space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Connection Location</p>
                <input required value={reportData.location} onChange={e => setReportData({...reportData, location: e.target.value})} className="w-full px-6 py-4 bg-slate-50 border-2 rounded-[24px] font-bold" placeholder="Full Address or Area" />
              </div>
              <div className="md:col-span-2 space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Issue Description</p>
                <textarea required value={reportData.issueDescription} onChange={e => setReportData({...reportData, issueDescription: e.target.value})} className="w-full px-6 py-5 bg-slate-50 border-2 rounded-[28px] font-bold min-h-[120px]" placeholder="Explain the technical problem..." />
              </div>
              <button type="submit" className="md:col-span-2 w-full bg-slate-900 text-white py-6 rounded-[32px] font-black shadow-2xl hover:bg-slate-800 transition-all text-lg uppercase tracking-widest flex items-center justify-center gap-4">Submit Technical Ticket <ChevronRight className="w-6 h-6" /></button>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes zoom-in-95 { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        @keyframes slide-in-from-left-4 { from { transform: translateX(-1rem); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes slide-in-from-right { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes slide-in-from-bottom-2 { from { transform: translateY(0.5rem); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
        @keyframes bounce-slow { 0%, 100% { transform: translateY(-5%); } 50% { transform: translateY(0); } }
        .animate-in { animation-duration: 0.4s; animation-fill-mode: both; animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1); }
        .fade-in { animation-name: fade-in; }
        .zoom-in-95 { animation-name: zoom-in-95; }
        .slide-in-from-left-4 { animation-name: slide-in-from-left-4; }
        .slide-in-from-right { animation-name: slide-in-from-right; }
        .slide-in-from-bottom-2 { animation-name: slide-in-from-bottom-2; }
        .animate-shake { animation: shake 0.2s cubic-bezier(.36,.07,.19,.97) both; }
        .animate-bounce-slow { animation: bounce-slow 2s infinite ease-in-out; }
      `}</style>
    </div>
  );
};
