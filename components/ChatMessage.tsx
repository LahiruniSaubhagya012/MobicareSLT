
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
          ${isUser ? 'bg-gradient-to-br from-slt-blue to-slt-mid' : isError ? 'bg-red-500' : 'bg-slt-dark'}`}>
          {isUser ? <User className="text-white w-5 h-5" /> : isError ? <AlertCircle className="text-white w-5 h-5" /> : <Sparkles className="text-white w-5 h-5" />}
        </div>

        <div className="flex flex-col gap-2 min-w-0">
          <div className={`px-6 py-5 md:px-8 md:py-6 rounded-[28px] shadow-sm text-[15px] leading-relaxed relative border transition-all duration-300
              ${isUser 
                ? 'bg-slt-blue text-white rounded-tr-none border-slt-mid shadow-slt-blue/20' 
                : isError 
                  ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/50 text-red-800 dark:text-red-300 rounded-tl-none' 
                  : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-none shadow-slate-200/10 dark:shadow-black/40 hover:border-slt-accent'
              }`}>
            
            {!isUser && !isError && (
              <div className="flex items-center gap-2 mb-4">
                <div className="h-1.5 w-1.5 bg-slt-blue rounded-full animate-pulse"></div>
                <span className="text-[10px] font-black text-slt-blue dark:text-slt-accent uppercase tracking-[0.2em]">Verified Response</span>
              </div>
            )}

            {/* Attached Image Rendering */}
            {message.image && (
              <div className="mb-6 rounded-2xl overflow-hidden border-2 border-white/20 dark:border-slate-700 shadow-xl max-w-md">
                <img src={message.image} alt="Visual Guide" className="w-full h-auto object-cover hover:scale-[1.02] transition-transform duration-500" />
                <div className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${isUser ? 'bg-slt-mid/50' : 'bg-slt-light dark:bg-slate-900'}`}>
                  <ImageIcon className="w-3 h-3 text-slt-blue" />
                  Visual Diagnostic Generated
                </div>
              </div>
            )}
            
            <div className={`prose prose-slate dark:prose-invert max-w-none ${isUser ? 'prose-invert' : 'prose-sm md:prose-base'}`}>
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                components={{
                  table: ({node, ...props}) => (
                    <div className="overflow-x-auto my-6 -mx-2">
                      <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 bg-slate-50/50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700" {...props} />
                    </div>
                  ),
                  th: ({node, ...props}) => <th className="px-5 py-4 text-left text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest bg-slate-100/30 dark:bg-slate-800/50" {...props} />,
                  td: ({node, ...props}) => <td className="px-5 py-4 text-sm font-medium border-t border-slate-100 dark:border-slate-700" {...props} />,
                  h3: ({node, ...props}) => <h3 className="text-xl font-black text-slt-blue dark:text-slt-accent mb-4 first:mt-0 tracking-tight" {...props} />,
                  p: ({node, ...props}) => <p className="mb-4 last:mb-0 font-medium leading-[1.7]" {...props} />,
                  ul: ({node, ...props}) => <ul className="list-disc ml-5 mb-4 space-y-2" {...props} />,
                  img: ({node, ...props}) => (
                    <div className="my-6 rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 shadow-lg">
                      <img className="w-full h-auto" {...props} />
                    </div>
                  )
                }}
              >
                {message.text}
              </ReactMarkdown>
            </div>

            {/* References Section */}
            {message.groundingLinks && message.groundingLinks.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-100/80 dark:border-slate-700">
                <div className="flex items-center justify-between mb-4">
                   <div className="flex items-center gap-2">
                     <BookOpen className="w-3.5 h-3.5 text-slt-blue" />
                     <span className="text-[11px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-[0.1em]">Knowledge Citations</span>
                   </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {message.groundingLinks.map((link, i) => (
                    <a key={i} href={link.uri} target="_blank" rel="noreferrer" 
                      className="flex items-center justify-between group/link px-4 py-3 bg-slt-light/30 dark:bg-slate-900/30 hover:bg-white dark:hover:bg-slate-900 hover:border-slt-blue border border-slate-100/50 dark:border-slate-800 rounded-2xl transition-all shadow-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex-shrink-0 w-6 h-6 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg flex items-center justify-center text-[10px] font-black text-slt-blue">
                          {i + 1}
                        </div>
                        <span className="text-[12px] font-bold text-slate-600 dark:text-slate-300 truncate">{link.title}</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-slt-accent" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};