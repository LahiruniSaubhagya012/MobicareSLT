
import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Message } from '../types';
import { Bot, User, AlertCircle, ShieldCheck, ThumbsUp, ThumbsDown, ExternalLink, Sparkles, Link as LinkIcon, BookOpen, Image as ImageIcon, Globe } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  onFeedback?: (id: string, type: 'positive' | 'negative') => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, onFeedback }) => {
  const isUser = message.role === 'user';
  const isError = message.isError;

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} mb-8`}>
      <div className={`flex max-w-[95%] md:max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'} gap-4 group`}>
        
        <div className={`flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center shadow-lg transition-all duration-300 group-hover:scale-105
          ${isUser ? 'bg-gradient-to-br from-blue-600 to-blue-800' : isError ? 'bg-red-500' : 'bg-slate-900'}`}>
          {isUser ? <User className="text-white w-5 h-5" /> : isError ? <AlertCircle className="text-white w-5 h-5" /> : <Sparkles className="text-white w-5 h-5" />}
        </div>

        <div className="flex flex-col gap-2 min-w-0">
          <div className={`px-6 py-5 md:px-8 md:py-6 rounded-[28px] shadow-sm text-[15px] leading-relaxed relative border transition-all duration-300
              ${isUser 
                ? 'bg-blue-600 text-white rounded-tr-none border-blue-500 shadow-blue-100' 
                : isError 
                  ? 'bg-red-50 border-red-200 text-red-800 rounded-tl-none' 
                  : 'bg-white border-slate-100 text-slate-800 rounded-tl-none shadow-slate-200/10 hover:border-blue-100'
              }`}>
            
            {!isUser && !isError && (
              <div className="flex items-center gap-2 mb-4">
                <div className="h-1.5 w-1.5 bg-blue-600 rounded-full animate-pulse"></div>
                <span className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em]">Verified Response</span>
              </div>
            )}

            {/* Attached Image Rendering */}
            {message.image && (
              <div className="mb-6 rounded-2xl overflow-hidden border-2 border-white/20 shadow-xl max-w-md">
                <img src={message.image} alt="Visual Guide" className="w-full h-auto object-cover hover:scale-[1.02] transition-transform duration-500" />
                <div className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${isUser ? 'bg-blue-700/50' : 'bg-slate-50'}`}>
                  <ImageIcon className="w-3 h-3" />
                  Visual Diagnostic Generated
                </div>
              </div>
            )}
            
            <div className={`prose prose-slate max-w-none ${isUser ? 'prose-invert' : 'prose-sm md:prose-base'}`}>
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                components={{
                  table: ({node, ...props}) => (
                    <div className="overflow-x-auto my-6 -mx-2">
                      <table className="min-w-full divide-y divide-slate-200 bg-slate-50/50 rounded-2xl border border-slate-100" {...props} />
                    </div>
                  ),
                  th: ({node, ...props}) => <th className="px-5 py-4 text-left text-[10px] font-black text-slate-500 uppercase tracking-widest bg-slate-100/30" {...props} />,
                  td: ({node, ...props}) => <td className="px-5 py-4 text-sm font-medium border-t border-slate-100" {...props} />,
                  h3: ({node, ...props}) => <h3 className="text-xl font-black text-slate-900 mb-4 first:mt-0 tracking-tight" {...props} />,
                  p: ({node, ...props}) => <p className="mb-4 last:mb-0 font-medium leading-[1.7]" {...props} />,
                  ul: ({node, ...props}) => <ul className="list-disc ml-5 mb-4 space-y-2" {...props} />,
                  img: ({node, ...props}) => (
                    <div className="my-6 rounded-2xl overflow-hidden border border-slate-100 shadow-lg">
                      <img className="w-full h-auto" {...props} />
                      {props.alt && <div className="px-4 py-2 bg-slate-50 text-[10px] font-bold text-slate-400 border-t border-slate-100 uppercase tracking-widest">{props.alt}</div>}
                    </div>
                  )
                }}
              >
                {message.text}
              </ReactMarkdown>
            </div>

            {/* Enhanced References Section */}
            {message.groundingLinks && message.groundingLinks.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-100/80">
                <div className="flex items-center justify-between mb-4">
                   <div className="flex items-center gap-2">
                     <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                     <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.1em]">Knowledge Citations</span>
                   </div>
                   <div className="flex items-center gap-1.5 px-2 py-0.5 bg-blue-50 rounded-lg text-[9px] font-black text-blue-600 uppercase tracking-widest">
                     <Globe className="w-2.5 h-2.5" />
                     Live Web Grounding
                   </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {message.groundingLinks.map((link, i) => (
                    <a key={i} href={link.uri} target="_blank" rel="noreferrer" 
                      className="flex items-center justify-between group/link px-4 py-3 bg-slate-50/50 hover:bg-white hover:border-blue-200 border border-slate-100/50 rounded-2xl transition-all shadow-sm">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="flex-shrink-0 w-6 h-6 bg-white border border-slate-100 rounded-lg flex items-center justify-center text-[10px] font-black text-slate-400 group-hover/link:text-blue-600 group-hover/link:border-blue-100">
                          {i + 1}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[12px] font-bold text-slate-600 truncate group-hover/link:text-blue-700">{link.title}</span>
                          <span className="text-[9px] text-slate-400 truncate font-medium group-hover/link:text-slate-500">{new URL(link.uri).hostname}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {link.uri.includes('slt.lk') && <div className="p-1 bg-green-50 text-green-600 rounded-md" title="Official SLT Source"><ShieldCheck className="w-3 h-3" /></div>}
                        <ExternalLink className="w-3.5 h-3.5 text-slate-300 group-hover/link:text-blue-500 transition-colors" />
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className={`flex items-center justify-between text-[10px] mt-6 font-black opacity-50 ${isUser ? 'text-blue-50' : 'text-slate-400'}`}>
              <div className="flex items-center gap-3 tracking-widest uppercase">
                <span>{message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                {!isUser && <span className="h-0.5 w-0.5 bg-slate-400 rounded-full"></span>}
                {!isUser && (
                   <div className="flex items-center gap-1.5">
                     <ShieldCheck className="w-3 h-3 text-blue-500" />
                     <span>SLT-AI-CITATIONS-ACTIVE</span>
                   </div>
                )}
              </div>
              {!isUser && !isError && onFeedback && (
                <div className="flex gap-2">
                  <button onClick={() => onFeedback(message.id, 'positive')} className={`p-1.5 rounded-lg transition-all ${message.feedback === 'positive' ? 'text-blue-600 bg-blue-50 shadow-inner' : 'hover:bg-slate-50'}`}><ThumbsUp className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onFeedback(message.id, 'negative')} className={`p-1.5 rounded-lg transition-all ${message.feedback === 'negative' ? 'text-red-600 bg-red-50 shadow-inner' : 'hover:bg-slate-50'}`}><ThumbsDown className="w-3.5 h-3.5" /></button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
