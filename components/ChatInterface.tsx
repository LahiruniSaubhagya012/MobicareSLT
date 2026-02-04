
import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Sparkles, RefreshCcw, X, Wifi, Search, AlertTriangle, Zap, FileUp, Database, FileText, Trash2, CheckCircle, UploadCloud, Lock, KeyRound, ShieldAlert, Globe, MapPin, Smartphone, CreditCard, ChevronRight, Navigation, LayoutGrid, Activity, BookOpen, BarChart3, TrendingUp, History, Image as ImageIcon, LogOut, MessageSquarePlus, Copy, Mail, Check, PartyPopper, Terminal, Cpu, Link as LinkIcon } from 'lucide-react';
import { ChatMessage } from './ChatMessage';
import { Message, KnowledgeSource, WebResource, IncidentReport } from '../types';
import { sendMessageToGemini, resetSession, analyzeConversationHistory } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const QUICK_ACTIONS = [
  { text: "Check Balance", icon: <CreditCard className="w-4 h-4" />, type: 'balance', color: "bg-slt-light dark:bg-slt-blue/10 text-slt-blue dark:text-slt-accent border-slt-blue/10 dark:border-slt-mid/20 hover:bg-slt-blue hover:text-white" },
  { text: "Outage Map", icon: <Navigation className="w-4 h-4" />, type: 'outage', color: "bg-slt-light dark:bg-slt-blue/10 text-slt-blue dark:text-slt-accent border-slt-blue/10 dark:border-slt-mid/20 hover:bg-slt-blue hover:text-white" },
  { text: "Unlimited Plans", icon: <Zap className="w-4 h-4" />, type: 'packages', color: "bg-slt-light dark:bg-slt-blue/10 text-slt-blue dark:text-slt-accent border-slt-blue/10 dark:border-slt-mid/20 hover:bg-slt-blue hover:text-white" },
  { text: "Report Issue", icon: <AlertTriangle className="w-4 h-4" />, type: 'report', color: "bg-orange-50 dark:bg-orange-950/20 text-orange-600 border-orange-100 dark:border-orange-900/20 hover:bg-orange-600 hover:text-white" }
];

const OFFICIAL_LINKS: WebResource[] = [
  { id: '1', title: 'Q1 2025 Profit Growth', uri: 'https://www.slt.lk/en/news/slt-mobitel-surges-ahead-robust-q1-2025-profit-growth' },
  { id: '2', title: 'Revenue Growth 1H 2024', uri: 'https://www.slt.lk/en/news/despite-challenges-market-slt-mobitel-reports-moderate-revenue-growth-1h-2024' },
  { id: '3', title: 'Financial Recovery Q3 2024', uri: 'https://www.slt.lk/en/news/slt-mobitel-achieves-financial-recovery-q3-2024' },
  { id: '4', title: 'Annual Report 2024', uri: 'https://sltmobitel.lk/documents/Annual-Reports/an_2024.pdf' },
  { id: '5', title: 'Wikipedia SLTMobitel', uri: 'https://en.wikipedia.org/wiki/SLTMobitel' },
];

interface ChatInterfaceProps {
  isAdmin?: boolean;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ isAdmin = false }) => {
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem('slt_mobicare_logs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }));
      } catch (e) { return []; }
    }
    return [];
  });
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  
  // Modals & Alerts
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false); 
  const [showBalanceForm, setShowBalanceForm] = useState(false);
  const [showOutageForm, setShowOutageForm] = useState(false);
  const [showPackagesModal, setShowPackagesModal] = useState(false);
  const [reportSuccessAlert, setReportSuccessAlert] = useState<{ email: string; ticketId: string } | null>(null);
  
  // Admin State
  const [activeTab, setActiveTab] = useState<'pdfs' | 'web' | 'analysis'>('pdfs');
  const [isDragging, setIsDragging] = useState(false);
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUri, setNewLinkUri] = useState('');
  
  // AI Analysis Results
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisReport, setAnalysisReport] = useState<string | null>(null);
  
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
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(() => scrollToBottom(), [messages, isLoading]);

  useEffect(() => {
    localStorage.setItem('slt_mobicare_logs', JSON.stringify(messages));
  }, [messages]);

  // Handle Paste
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            processImageFile(blob);
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setSelectedImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingImage(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDraggingImage(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingImage(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processImageFile(files[0]);
    }
  };

  const handleQuickAction = (type: string) => {
    if (type === 'balance') setShowBalanceForm(true);
    if (type === 'outage') setShowOutageForm(true);
    if (type === 'packages') setShowPackagesModal(true);
    if (type === 'report') setShowReportForm(true);
  };

  const handleSendMessage = async (text: string, userFacingLabel?: string, metaEmail?: string) => {
    if ((!text.trim() && !selectedImage) || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: userFacingLabel || text,
      image: selectedImage || undefined,
      timestamp: new Date()
    };

    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    setInputValue('');
    const currentImage = selectedImage;
    setSelectedImage(null);
    setIsLoading(true);

    try {
      const { text: responseText, links, image: modelImage, ticketId } = await sendMessageToGemini(text, messages, knowledgeSources, webResources, currentImage || undefined);
      
      if (ticketId && metaEmail) {
        setReportSuccessAlert({ email: metaEmail, ticketId: ticketId });
      }

      const modelMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        image: modelImage,
        groundingLinks: links,
        ticketId: ticketId,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, modelMessage]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "I encountered a communication error. Please ensure you're connected to the network.",
        timestamp: new Date(),
        isError: true
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunAnalysis = async () => {
    if (!isAdmin || messages.length === 0) return;
    setIsAnalyzing(true);
    try {
      const report = await analyzeConversationHistory(messages);
      setAnalysisReport(report);
    } catch (e) {
      setAnalysisReport("Analytical engine failed. Check diagnostic logs.");
    } finally {
      setIsAnalyzing(false);
    }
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
      };
      reader.readAsDataURL(file);
    });
  };

  const removeKnowledgeSource = (id: string) => {
    setKnowledgeSources(prev => prev.filter(s => s.id !== id));
  };

  const handleAddWebLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkTitle.trim() || !newLinkUri.trim()) return;
    const newRes: WebResource = { id: Date.now().toString(), title: newLinkTitle, uri: newLinkUri };
    setWebResources(prev => [...prev, newRes]);
    setNewLinkTitle(''); setNewLinkUri('');
  };

  const removeWebResource = (id: string) => {
    setWebResources(prev => prev.filter(r => r.id !== id));
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingReport(true); 
    try {
      await handleSendMessage(
        `AGENT_TASK: SUBMIT_REPORT for ${reportData.customerName}. Summary recipient: ${reportData.email}. Service: ${reportData.serviceType}. Issue: ${reportData.issueDescription}`, 
        "Filing formal technical report...",
        reportData.email
      );
      setShowReportForm(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingReport(false);
    }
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
    localStorage.removeItem('slt_mobicare_logs');
  };

  return (
    <div 
      ref={chatContainerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex flex-col min-h-[600px] max-h-[85vh] bg-white dark:bg-slate-900 rounded-[48px] shadow-2xl shadow-slate-200/50 dark:shadow-black border border-slate-200/60 dark:border-slt-mid/20 transition-colors duration-300 overflow-hidden relative group"
    >
      
      {/* SUCCESS POP ALERT (Report Submission Confirm) */}
      {reportSuccessAlert && (
        <div className="fixed inset-0 z-[1000] bg-slt-dark/70 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-500">
           <div className="bg-white dark:bg-slate-900 rounded-[64px] shadow-[0_32px_128px_rgba(0,0,0,0.5)] p-12 max-w-sm w-full border border-slt-light dark:border-slt-mid/20 animate-in zoom-in-95 duration-500 text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-slt-accent via-slt-blue to-slt-mid"></div>
              
              <div className="w-28 h-28 bg-gradient-to-br from-slt-blue to-slt-mid rounded-[38px] flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-slt-blue/30 transform rotate-6 scale-110">
                 <Check className="text-white w-14 h-14" strokeWidth={3} />
              </div>
              
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight mb-4">Email Sent Successfully!</h3>
              
              <div className="bg-slate-50 dark:bg-slate-800/80 rounded-[32px] p-6 mb-8 border border-slate-100 dark:border-slate-700/50">
                <p className="text-slate-500 dark:text-slate-400 font-bold mb-4 leading-relaxed">
                  Support ticket <span className="text-slt-blue dark:text-slt-accent font-black">#{reportSuccessAlert.ticketId}</span> has been dispatched to:
                </p>
                <div className="px-4 py-3 bg-white dark:bg-slate-900 rounded-2xl font-black text-slate-800 dark:text-slate-200 truncate shadow-sm border border-slate-100 dark:border-slate-800">
                   {reportSuccessAlert.email}
                </div>
              </div>

              <button 
                onClick={() => setReportSuccessAlert(null)}
                className="w-full bg-slt-blue dark:bg-slt-accent text-white py-6 rounded-[32px] font-black uppercase tracking-widest text-xs hover:bg-slt-mid transition-all shadow-xl active:scale-95 flex items-center justify-center gap-4"
              >
                Continue Support <PartyPopper className="w-5 h-5" />
              </button>
           </div>
        </div>
      )}

      {/* Header Bar */}
      <div className="px-8 py-4 bg-white dark:bg-slate-900 border-b border-slate-100/80 dark:border-slate-800 flex items-center justify-between z-20 backdrop-blur-md transition-colors duration-300">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            MobiCare Intelligence {isAdmin ? 'Admin Console' : 'Online'}
          </span>
        </div>
        <div className="flex items-center gap-2">
           <button onClick={handleReset} title="Clear Session" className="p-3 text-slate-300 dark:text-slate-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all">
            <RefreshCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Workspace Area */}
      <div className="flex-1 overflow-y-auto px-8 py-8 md:px-14 bg-white dark:bg-slt-dark/50 relative transition-colors duration-300">
        <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#0058A8 1px, transparent 0)', backgroundSize: '40px 40px' }}></div>
        
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-700 relative z-10 text-center">
             <div className="w-24 h-24 bg-slt-blue rounded-[32px] flex items-center justify-center shadow-2xl shadow-slt-blue/20 mb-8 transform rotate-3">
               <Sparkles className="text-white w-12 h-12" />
             </div>
             <h3 className="text-3xl font-black text-slate-800 dark:text-white mb-3 tracking-tight">MobiCare AI Support</h3>
             <p className="text-slate-500 dark:text-slate-400 font-medium mb-12 max-w-sm mx-auto leading-relaxed">
               Welcome! I can assist with technical diagnostics, visual router guides, account queries, and more. Use the quick actions below to get started.
             </p>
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
                <div className="h-12 w-12 rounded-2xl bg-slt-blue dark:bg-slt-mid flex items-center justify-center shadow-lg"><Sparkles className="text-white w-6 h-6 animate-pulse" /></div>
                <div className="px-8 py-5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-[32px] rounded-tl-none shadow-xl shadow-slate-200/30 flex items-center gap-4 text-slate-600 dark:text-slate-300 text-[15px] font-bold">
                   <Loader2 className="w-5 h-5 animate-spin text-slt-blue" />
                   <span>Analyzing service data...</span>
                </div>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Module */}
      <div className="px-8 py-8 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 relative z-30 transition-colors duration-300">
        <div className="max-w-4xl mx-auto flex flex-col gap-5">
            {/* PERSISTENT QUICK ACTIONS ROW */}
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1 -mx-2 px-2">
              {QUICK_ACTIONS.map((action, i) => (
                <button 
                  key={i} 
                  onClick={() => handleQuickAction(action.type)}
                  className={`flex-shrink-0 flex items-center gap-2.5 px-5 py-2.5 rounded-full border-2 text-[10px] font-black uppercase tracking-[0.15em] transition-all hover:shadow-lg active:scale-95 whitespace-nowrap ${action.color}`}
                >
                  {action.icon}
                  {action.text}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4">
                <input type="file" ref={imageInputRef} onChange={handleImageSelect} accept="image/*" className="hidden" />
                <button 
                  onClick={() => imageInputRef.current?.click()}
                  className={`p-5 rounded-[24px] transition-all shadow-sm ${selectedImage ? 'text-slt-blue bg-slt-light dark:bg-slt-blue/10 border border-slt-accent dark:border-slt-mid/30' : 'text-slate-400 dark:text-slate-600 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                >
                    <ImageIcon className="w-6 h-6" />
                </button>

                <div className="flex-1 relative group">
                  <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-700 group-focus-within:text-slt-blue transition-colors"><Search className="w-5 h-5" /></div>
                  <input 
                    value={inputValue} 
                    onChange={(e) => setInputValue(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(inputValue)} 
                    placeholder="Ask about fiber speeds, mobile plans, or upload a bill..." 
                    className="w-full pl-16 pr-20 py-6 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[32px] focus:outline-none focus:ring-4 focus:ring-slt-blue/5 dark:focus:ring-slt-mid/10 transition-all font-semibold text-slate-700 dark:text-slate-200 shadow-inner" 
                  />
                  <button 
                    onClick={() => handleSendMessage(inputValue)} 
                    disabled={(!inputValue.trim() && !selectedImage) || isLoading} 
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-4 rounded-full bg-slt-blue text-white hover:bg-slt-mid disabled:bg-slate-200 dark:disabled:bg-slate-800 shadow-xl transition-all active:scale-95 flex items-center justify-center"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
                
                {isAdmin && (
                  <button 
                    onClick={() => setShowAdminPanel(true)} 
                    className="p-6 rounded-[28px] transition-all text-slt-blue bg-slt-light dark:bg-slt-blue/10 border border-slt-accent/20 dark:border-slt-mid/30"
                  >
                      <LayoutGrid className="w-6 h-6" />
                  </button>
                )}
            </div>
        </div>
      </div>

      {/* Admin Panel */}
      {showAdminPanel && isAdmin && (
        <div className="fixed inset-0 z-[110] bg-white dark:bg-slt-dark flex flex-col animate-in slide-in-from-right duration-500">
           <div className="flex justify-between items-center p-8 border-b border-slate-100 dark:border-slate-800">
             <div className="flex items-center gap-10">
                <div className="flex items-center gap-3 text-slate-900 dark:text-white">
                  <Database className="text-slt-blue w-6 h-6" />
                  <span className="font-black tracking-tight text-xl uppercase">Admin Intelligence Hub</span>
                </div>
                <div className="flex items-center gap-8">
                  <button onClick={() => setActiveTab('pdfs')} className={`text-[11px] font-black pb-3 transition-all tracking-[0.2em] ${activeTab === 'pdfs' ? 'border-b-4 border-slt-blue text-slt-blue' : 'text-slate-400 dark:text-slate-600 hover:text-slate-600'}`}>KNOWLEDGE BASE</button>
                  <button onClick={() => setActiveTab('web')} className={`text-[11px] font-black pb-3 transition-all tracking-[0.2em] ${activeTab === 'web' ? 'border-b-4 border-slt-blue text-slt-blue' : 'text-slate-400 dark:text-slate-600 hover:text-slate-600'}`}>GROUNDING LINKS</button>
                  <button onClick={() => setActiveTab('analysis')} className={`text-[11px] font-black pb-3 transition-all tracking-[0.2em] ${activeTab === 'analysis' ? 'border-b-4 border-slt-blue text-slt-blue' : 'text-slate-400 dark:text-slate-600 hover:text-slate-600'}`}>AI ANALYTICS</button>
                </div>
             </div>
             <button onClick={() => setShowAdminPanel(false)} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-2xl transition-all"><X className="w-7 h-7" /></button>
           </div>
           
           <div className="flex-1 overflow-auto p-12 bg-slate-50/30 dark:bg-slt-dark">
             
             {activeTab === 'pdfs' && (
               <div className="max-w-4xl mx-auto space-y-10">
                 <div className="bg-white dark:bg-slate-900 p-12 rounded-[56px] border border-slate-100 dark:border-slate-800 shadow-sm">
                   <h2 className="text-2xl font-black mb-6 tracking-tight flex items-center gap-3 text-slate-900 dark:text-white"><FileUp className="text-slt-blue" /> Knowledge Base Management</h2>
                   <div 
                     className={`p-20 rounded-[48px] border-4 border-dashed flex flex-col items-center justify-center text-center space-y-6 cursor-pointer transition-all duration-300 ${isDragging ? 'border-slt-blue bg-slt-light shadow-inner' : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 hover:border-slt-accent hover:bg-white hover:shadow-2xl'}`}
                     onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                     onDragLeave={() => setIsDragging(false)}
                     onDrop={(e) => { e.preventDefault(); setIsDragging(false); processFiles(e.dataTransfer.files); }}
                     onClick={() => fileInputRef.current?.click()}
                   >
                      <input type="file" ref={fileInputRef} onChange={(e) => processFiles(e.target.files)} accept=".pdf" className="hidden" multiple />
                      <div className="p-8 bg-slt-light text-slt-blue rounded-full animate-bounce-slow"><UploadCloud className="w-16 h-16" /></div>
                      <div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Sync Technical Docs</h3>
                        <p className="text-slate-500 dark:text-slate-400 font-bold text-sm max-w-md mx-auto mt-2">Upload SLT Fiber manuals, Mobile tariff guides, or PEOTV documentation.</p>
                      </div>
                      <div className="px-8 py-3 bg-slt-blue text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-transform">Browse PDFs</div>
                   </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {knowledgeSources.map(s => (
                     <div key={s.id} className="flex justify-between items-center p-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[32px] shadow-sm group hover:shadow-md transition-all">
                        <div className="flex items-center gap-4">
                           <div className="p-3 bg-red-50 dark:bg-red-950/30 text-red-500 rounded-2xl"><FileText className="w-6 h-6" /></div>
                           <div className="flex flex-col">
                              <span className="text-sm font-black text-slate-800 dark:text-slate-200">{s.name}</span>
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
                 <form onSubmit={handleAddWebLink} className="bg-white dark:bg-slate-900 p-12 rounded-[56px] border border-slate-100 dark:border-slate-800 shadow-xl space-y-8">
                    <div className="flex items-center gap-4 text-slate-900 dark:text-white"><Globe className="text-slt-blue w-8 h-8" /><h3 className="text-2xl font-black tracking-tight">Add Grounding Resource</h3></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-2">Resource Title</p>
                        <input value={newLinkTitle} onChange={e => setNewLinkTitle(e.target.value)} placeholder="e.g. SLT News Archive" className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[28px] focus:border-slt-blue text-slate-900 dark:text-white transition-all font-bold" />
                      </div>
                      <div className="space-y-2">
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-2">Official URL</p>
                        <input value={newLinkUri} onChange={e => setNewLinkUri(e.target.value)} placeholder="https://www.slt.lk/..." className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[28px] focus:border-slt-blue text-slate-900 dark:text-white transition-all font-bold" />
                      </div>
                    </div>
                    <button type="submit" className="w-full bg-slt-blue text-white py-6 rounded-[32px] font-black shadow-2xl flex items-center justify-center gap-4 hover:bg-slt-mid transition-all text-lg">ADD TO AI SEARCH REPOSITORY</button>
                 </form>

                 <div className="grid grid-cols-1 gap-4">
                    <h4 className="text-[11px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-6">Active Search Resources ({webResources.length})</h4>
                    {webResources.map(res => (
                      <div key={res.id} className="bg-white dark:bg-slate-900 p-6 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-sm flex items-center justify-between group hover:shadow-md transition-all">
                        <div className="flex items-center gap-5">
                          <div className="p-4 bg-slt-light text-slt-blue rounded-2xl"><LinkIcon className="w-5 h-5" /></div>
                          <div className="flex flex-col">
                            <span className="text-sm font-black text-slate-800 dark:text-slate-200">{res.title}</span>
                            <span className="text-[10px] text-slate-400 truncate max-w-sm">{res.uri}</span>
                          </div>
                        </div>
                        <button onClick={() => removeWebResource(res.id)} className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                 </div>
               </div>
             )}

             {activeTab === 'analysis' && (
               <div className="max-w-6xl mx-auto space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-sm text-center">
                       <History className="w-6 h-6 text-slt-blue mx-auto mb-4" />
                       <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest mb-1">Total Logs</p>
                       <p className="text-3xl font-black text-slate-900 dark:text-white">{messages.length}</p>
                    </div>
                    <div className="md:col-span-3 bg-gradient-to-r from-slt-dark to-slt-blue p-10 rounded-[48px] shadow-2xl flex items-center justify-between gap-6 overflow-hidden relative">
                        <div className="relative z-10">
                          <h4 className="text-white font-black text-2xl mb-2 flex items-center gap-3"><Cpu className="text-slt-accent w-6 h-6" /> Google AI Studio Diagnostic</h4>
                          <p className="text-blue-100 text-sm font-medium">Generate a deep executive summary of user interactions and service sentiment.</p>
                        </div>
                        <button 
                          onClick={handleRunAnalysis}
                          disabled={isAnalyzing || messages.length === 0}
                          className="relative z-10 px-8 py-5 bg-white text-slt-blue rounded-3xl font-black text-xs uppercase tracking-widest shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-3"
                        >
                          {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Terminal className="w-4 h-4" />}
                          {isAnalyzing ? "Processing..." : "Run AI Analysis"}
                        </button>
                    </div>
                  </div>

                  {analysisReport ? (
                    <div className="bg-white dark:bg-slate-900 p-12 rounded-[56px] border border-slt-light dark:border-slt-mid/20 shadow-2xl animate-in zoom-in-95">
                       <div className="flex justify-between items-center mb-10 border-b border-slate-100 dark:border-slate-800 pb-10">
                          <div className="flex items-center gap-5">
                             <div className="p-5 bg-slt-light text-slt-blue rounded-[32px]"><Activity className="w-8 h-8" /></div>
                             <div>
                               <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Executive Intelligence Report</h3>
                               <p className="text-slate-500 dark:text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">Generated via Gemini 3 Pro Engine</p>
                             </div>
                          </div>
                          <button onClick={() => setAnalysisReport(null)} className="p-3 bg-slate-50 dark:bg-slate-800 text-slate-400 rounded-2xl hover:text-red-500 transition-colors"><X className="w-5 h-5" /></button>
                       </div>
                       <div className="prose prose-slate dark:prose-invert max-w-none prose-h1:text-4xl prose-h1:font-black prose-h2:text-2xl prose-h2:font-black prose-h2:text-slt-blue">
                         <ReactMarkdown remarkPlugins={[remarkGfm]}>{analysisReport}</ReactMarkdown>
                       </div>
                    </div>
                  ) : (
                    <div className="bg-white dark:bg-slate-900 p-24 rounded-[64px] border border-slate-100 dark:border-slate-800 flex flex-col items-center text-center">
                       <div className="p-10 bg-slate-50 dark:bg-slate-800/40 rounded-[40px] mb-10"><BarChart3 className="w-20 h-20 text-slate-300 dark:text-slate-700" /></div>
                       <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-3">Diagnostic Ready</h3>
                       <p className="text-slate-500 dark:text-slate-400 font-bold max-w-sm">Use the AI engine to test conversation integrity and service bottlenecks.</p>
                    </div>
                  )}
               </div>
             )}
           </div>
        </div>
      )}

      {/* Forms & Modals */}
      {showReportForm && (
        <div className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[56px] shadow-2xl p-14 w-full max-w-2xl animate-in zoom-in-95 overflow-y-auto max-h-[90vh] border border-slate-100 dark:border-slate-800 relative">
            
            {/* Reaction Overlay for Submission */}
            {isSubmittingReport && (
              <div className="absolute inset-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-[56px] flex flex-col items-center justify-center gap-6 animate-in fade-in duration-300">
                <div className="w-16 h-16 border-4 border-slt-blue border-t-transparent rounded-full animate-spin"></div>
                <div className="text-center">
                  <h4 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Logging Incident Report</h4>
                  <p className="text-slate-500 dark:text-slate-400 font-bold text-sm">Dispatching to SLTMobitel Support Hub...</p>
                </div>
              </div>
            )}

            <div className="flex justify-between items-center mb-10">
              <div className="flex items-center gap-6">
                <div className="p-5 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-[32px] shadow-sm"><AlertTriangle className="w-10 h-10" /></div>
                <div>
                  <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Technical Support</h3>
                  <p className="text-slate-500 dark:text-slate-400 font-bold">Formal incident logging with automated dispatch.</p>
                </div>
              </div>
              <button onClick={() => setShowReportForm(false)} className="p-4 text-slate-400 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><X className="w-8 h-8" /></button>
            </div>
            <form onSubmit={submitReport} className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-2">Contact Name</p>
                <input required value={reportData.customerName} onChange={e => setReportData({...reportData, customerName: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[24px] font-bold text-slate-900 dark:text-white focus:border-slt-blue outline-none transition-all" placeholder="Your Name" />
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-2">Support Email</p>
                <input type="email" required value={reportData.email} onChange={e => setReportData({...reportData, email: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[24px] font-bold text-slate-900 dark:text-white focus:border-slt-blue outline-none transition-all" placeholder="your@email.com" />
              </div>
              <div className="md:col-span-2 space-y-2">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-2">Connection Location</p>
                <input required value={reportData.location} onChange={e => setReportData({...reportData, location: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[24px] font-bold text-slate-900 dark:text-white focus:border-slt-blue outline-none transition-all" placeholder="Full Address or Area" />
              </div>
              <div className="md:col-span-2 space-y-2">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest ml-2">Issue Description</p>
                <textarea required value={reportData.issueDescription} onChange={e => setReportData({...reportData, issueDescription: e.target.value})} className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[28px] font-bold min-h-[120px] text-slate-900 dark:text-white focus:border-slt-blue outline-none transition-all" placeholder="Explain the technical problem..." />
              </div>
              <button 
                type="submit" 
                disabled={isSubmittingReport}
                className="md:col-span-2 w-full bg-slt-blue text-white py-6 rounded-[32px] font-black shadow-2xl hover:bg-slt-mid transition-all text-lg uppercase tracking-widest flex items-center justify-center gap-4 active:scale-95 disabled:opacity-50"
              >
                {isSubmittingReport ? (
                  <>Sending Report... <Loader2 className="w-6 h-6 animate-spin" /></>
                ) : (
                  <>Submit Technical Ticket <ChevronRight className="w-6 h-6" /></>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {showBalanceForm && (
        <div className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[48px] shadow-2xl p-12 w-full max-w-md animate-in zoom-in-95 duration-300 border border-slate-100 dark:border-slate-800">
            <div className="flex justify-between items-center mb-10">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-slt-light text-slt-blue rounded-3xl"><Smartphone className="w-8 h-8" /></div>
                <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Balance Check</h3>
              </div>
              <button onClick={() => setShowBalanceForm(false)} className="p-3 text-slate-400 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><X className="w-7 h-7" /></button>
            </div>
            <form onSubmit={submitBalanceCheck} className="space-y-10">
               <div className="space-y-4">
                  <p className="text-[11px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.2em] ml-2">Service Type</p>
                  <div className="grid grid-cols-2 gap-3">
                    {['Mobile', 'Fiber', 'LTE', 'PEOTV'].map(t => (
                      <button key={t} type="button" onClick={() => setBalanceData({...balanceData, serviceType: t})} className={`py-5 rounded-3xl text-sm font-black border-2 transition-all ${balanceData.serviceType === t ? 'bg-slt-blue text-white border-slt-blue shadow-2xl scale-105' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-700 hover:border-slt-accent'}`}>{t}</button>
                    ))}
                  </div>
               </div>
               <div className="space-y-4">
                  <p className="text-[11px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.2em] ml-2">Account Number</p>
                  <input required value={balanceData.accountNumber} onChange={e => setBalanceData({...balanceData, accountNumber: e.target.value})} className="w-full px-8 py-6 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[32px] text-2xl font-black focus:border-slt-blue text-slate-900 dark:text-white outline-none transition-all shadow-inner placeholder:text-slate-300" placeholder="071 XXX XXXX" />
               </div>
               <button type="submit" className="w-full bg-slt-blue text-white py-6 rounded-[32px] font-black shadow-2xl hover:bg-slt-mid transition-all flex items-center justify-center gap-4 text-lg uppercase tracking-widest">Verify Status</button>
            </form>
          </div>
        </div>
      )}

      {showPackagesModal && (
        <div className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[56px] shadow-2xl p-14 w-full max-w-5xl animate-in zoom-in-95 duration-300 overflow-y-auto max-h-[90vh] border border-slate-100 dark:border-slate-800">
            <div className="flex justify-between items-center mb-12">
              <div className="flex items-center gap-6">
                <div className="p-5 bg-slt-light text-slt-blue rounded-[32px]"><Zap className="w-10 h-10" /></div>
                <div>
                  <h3 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Unlimited Ecosystem</h3>
                  <p className="text-slate-500 dark:text-slate-400 font-bold text-lg">Premium data options for SLTMOBITEL customers.</p>
                </div>
              </div>
              <button onClick={() => setShowPackagesModal(false)} className="p-4 text-slate-400 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><X className="w-8 h-8" /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
               {[
                 { name: 'Fiber Blaze', desc: 'Symmetric upload', price: 'Rs. 4,990', icon: <Wifi className="w-8 h-8 text-slt-blue" />, theme: 'from-blue-50 to-indigo-50 dark:from-blue-900/10 dark:to-indigo-900/10' },
                 { name: 'Mobile SMAX', desc: 'HD Video Streaming', price: 'Rs. 1,090', icon: <Smartphone className="w-8 h-8 text-green-500" />, theme: 'from-green-50 to-emerald-50 dark:from-green-900/10 dark:to-emerald-900/10' },
                 { name: 'Gamer Pro', desc: 'Priority low-ping', price: 'Rs. 2,890', icon: <Activity className="w-8 h-8 text-purple-500" />, theme: 'from-purple-50 to-fuchsia-50 dark:from-purple-900/10 dark:to-fuchsia-900/10' },
                 { name: 'Biz Nomad', desc: 'Remote work pack', price: 'Rs. 3,500', icon: <Globe className="w-8 h-8 text-orange-500" />, theme: 'from-orange-50 to-amber-50 dark:from-orange-900/10 dark:to-amber-900/10' },
               ].map((p, i) => (
                 <button key={i} onClick={() => selectPackage(p.name)} className={`flex flex-col text-left p-10 rounded-[48px] border border-transparent dark:border-slate-800 bg-gradient-to-br ${p.theme} hover:shadow-2xl hover:border-white transition-all group relative overflow-hidden`}>
                    <div className="p-5 bg-white dark:bg-slate-800 rounded-[28px] shadow-sm mb-8 group-hover:rotate-12 transition-transform inline-block w-fit relative z-10">{p.icon}</div>
                    <h4 className="text-2xl font-black text-slate-800 dark:text-white mb-3 relative z-10">{p.name}</h4>
                    <p className="text-slate-500 dark:text-slate-400 font-bold text-sm mb-8 relative z-10">{p.desc}</p>
                    <div className="flex justify-between items-center mt-auto relative z-10">
                      <span className="text-2xl font-black text-slate-900 dark:text-slate-100">{p.price}</span>
                      <div className="p-4 bg-slt-blue text-white rounded-2xl shadow-lg transition-all"><ChevronRight className="w-5 h-5" /></div>
                    </div>
                 </button>
               ))}
            </div>
          </div>
        </div>
      )}

      {showOutageForm && (
        <div className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[48px] shadow-2xl p-12 w-full max-w-md animate-in slide-in-from-bottom-12 border border-slate-100 dark:border-slate-800">
            <div className="flex justify-between items-center mb-10">
              <div className="flex items-center gap-5">
                <div className="p-4 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-3xl"><Navigation className="w-8 h-8" /></div>
                <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Network Health</h3>
              </div>
              <button onClick={() => setShowOutageForm(false)} className="p-3 text-slate-400 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><X className="w-7 h-7" /></button>
            </div>
            <form onSubmit={submitOutageCheck} className="space-y-8">
              <div className="space-y-4">
                <p className="text-[11px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-[0.2em] ml-2">Area / Region</p>
                <div className="relative">
                  <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-600" />
                  <input required value={outageArea} onChange={e => setOutageArea(e.target.value)} className="w-full pl-16 pr-8 py-6 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-[32px] text-xl font-black focus:border-purple-500 text-slate-900 dark:text-white outline-none shadow-inner placeholder:text-slate-300" placeholder="e.g. Colombo 03..." />
                </div>
              </div>
              <button type="submit" className="w-full bg-purple-600 text-white py-6 rounded-[32px] font-black shadow-2xl hover:bg-purple-700 transition-all flex items-center justify-center gap-4 text-lg uppercase tracking-widest">Map Outages</button>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes zoom-in-95 { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        @keyframes slide-in-from-right { from { transform: translateX(100%); } to { transform: translateX(0); } }
        .animate-in { animation-duration: 0.4s; animation-fill-mode: both; animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1); }
        .fade-in { animation-name: fade-in; }
        .zoom-in-95 { animation-name: zoom-in-95; }
        .slide-in-from-right { animation-name: slide-in-from-right; }
      `}</style>
    </div>
  );
};
