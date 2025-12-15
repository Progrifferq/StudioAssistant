import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Plus, MessageSquare, Trash2, CheckCircle2, Search, Paperclip, X } from 'lucide-react';
import { ChatMessage, ChatSession } from '../types';
import { generateLuaScript, generateChatTitle, reviewLuaScript } from '../services/geminiService';
import { CodeDisplay } from './CodeDisplay';

export const ScriptingAssistant: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem('studio_sessions');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  
  // Current active messages
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  
  // Attachment state
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Save sessions to local storage
  useEffect(() => {
    localStorage.setItem('studio_sessions', JSON.stringify(sessions));
  }, [sessions]);

  // Load selected session
  useEffect(() => {
    if (currentSessionId) {
      const session = sessions.find(s => s.id === currentSessionId);
      if (session) {
        setMessages(session.messages);
      }
    } else {
      setMessages([{
        id: 'welcome',
        role: 'model',
        text: "Hello! I'm StudioAssistant. I create optimized and verified Luau scripts. What do you need?",
      }]);
    }
  }, [currentSessionId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, rechecking, loading, attachedImage]);

  const createNewSession = () => {
    setCurrentSessionId(null);
    setMessages([{
      id: 'welcome',
      role: 'model',
      text: "Hello! I'm StudioAssistant. I create optimized and verified Luau scripts. What do you need?",
    }]);
    setAttachedImage(null);
  };

  const deleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const newSessions = sessions.filter(s => s.id !== id);
    setSessions(newSessions);
    if (currentSessionId === id) {
      createNewSession();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 4 * 1024 * 1024) { // 4MB limit
        alert("Image is too large. Please select an image under 4MB.");
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setAttachedImage(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !attachedImage) || loading || rechecking) return;

    const userText = input;
    const currentImage = attachedImage;
    
    // Clear input state immediately
    setInput('');
    setAttachedImage(null);
    setLoading(true);

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: userText,
      image: currentImage || undefined
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);

    let sessionId = currentSessionId;

    // Handle Session Creation if needed
    if (!sessionId) {
      sessionId = Date.now().toString();
      setCurrentSessionId(sessionId);
      // Generate title in background
      const titlePrompt = userText || "Image Analysis";
      generateChatTitle(titlePrompt).then(title => {
        setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, title } : s));
      });
      
      const newSession: ChatSession = {
        id: sessionId,
        title: "New Script...",
        messages: updatedMessages,
        preview: userText.slice(0, 50) || "Image attached",
        updatedAt: Date.now()
      };
      setSessions(prev => [newSession, ...prev]);
    } else {
       setSessions(prev => prev.map(s => s.id === sessionId ? { 
         ...s, 
         messages: updatedMessages,
         updatedAt: Date.now()
       } : s));
    }

    try {
      // 1. Generate Initial Script
      // Build history, handling mixed content (images from previous turns are tricky in standard history without complex reconstruction, 
      // but we will format text parts for history and pass current image separately)
      const history = updatedMessages.slice(0, -1).map(m => {
        const parts: any[] = [{ text: m.text }];
        // If we wanted to support history images in future turns, we'd add inlineData here
        // For now, simpler history to avoid token bloat/complexity
        if (m.image) {
           // We can indicate there was an image
           parts.push({ text: "[User attached an image]" });
        }
        return {
          role: m.role === 'user' ? 'user' : 'model',
          parts: parts
        };
      }).filter(m => m.role !== 'system'); 

      const draftScript = await generateLuaScript(userText, currentImage || undefined, history);
      
      const draftMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: draftScript,
      };

      const messagesWithDraft = [...updatedMessages, draftMsg];
      setMessages(messagesWithDraft);
      setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, messages: messagesWithDraft } : s));

      // 2. Recheck Phase
      setLoading(false);
      setRechecking(true);

      const checkMsg: ChatMessage = {
        id: (Date.now() + 2).toString(),
        role: 'system',
        text: "Starting script recheck...",
      };
      
      setMessages(prev => [...prev, checkMsg]);

      // Perform Review
      const verifiedScript = await reviewLuaScript(draftScript, userText + (currentImage ? " [Image Attached]" : ""));

      // 3. Final Output
      const finalMsg: ChatMessage = {
        id: (Date.now() + 3).toString(),
        role: 'model',
        text: `**Verified Script:**\n\n${verifiedScript}`,
      };

      const finalMessages = [...messagesWithDraft, checkMsg, finalMsg];
      setMessages(finalMessages);
      setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, messages: finalMessages } : s));

    } catch (error) {
      setMessages(prev => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'model',
          text: "An error occurred while processing your request.",
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
      setRechecking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const renderMessageContent = (text: string) => {
    const parts = text.split(/```lua|```/g);
    return parts.map((part, index) => {
      if (index % 2 === 1) {
        return <CodeDisplay key={index} code={part.trim()} />;
      }
      return (
        <p key={index} className="whitespace-pre-wrap mb-2 last:mb-0">
          {part.trim()}
        </p>
      );
    });
  };

  return (
    <div className="flex h-full bg-slate-50 relative overflow-hidden">
      
      {/* Sidebar - History */}
      <div className="w-64 bg-white border-r border-slate-200 flex flex-col z-20 flex-shrink-0">
        <div className="p-4 border-b border-slate-100">
           <button 
             onClick={createNewSession}
             className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg transition-all font-medium text-sm shadow-sm"
           >
             <Plus className="w-4 h-4" />
             New Chat
           </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
           {sessions.length === 0 && (
             <div className="text-center py-8 text-slate-400 text-xs">
               <Search className="w-8 h-8 mx-auto mb-2 opacity-20" />
               No history yet
             </div>
           )}
           {sessions.sort((a,b) => b.updatedAt - a.updatedAt).map(session => (
             <div 
               key={session.id}
               onClick={() => setCurrentSessionId(session.id)}
               className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${
                 currentSessionId === session.id 
                 ? 'bg-blue-50 border-blue-100 ring-1 ring-blue-100' 
                 : 'hover:bg-slate-50 border border-transparent'
               }`}
             >
               <div className="flex items-center gap-3 overflow-hidden">
                 <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                   currentSessionId === session.id ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400'
                 }`}>
                   <MessageSquare className="w-4 h-4" />
                 </div>
                 <div className="min-w-0">
                   <h4 className={`text-sm font-medium truncate ${
                     currentSessionId === session.id ? 'text-blue-900' : 'text-slate-700'
                   }`}>
                     {session.title}
                   </h4>
                   <p className="text-xs text-slate-400 truncate w-32">
                     {session.preview || "No script yet"}
                   </p>
                 </div>
               </div>
               <button 
                 onClick={(e) => deleteSession(e, session.id)}
                 className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors opacity-0 group-hover:opacity-100"
               >
                 <Trash2 className="w-3.5 h-3.5" />
               </button>
             </div>
           ))}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full bg-white relative min-w-0">
        {/* Header */}
        <div className="h-16 border-b border-slate-100 flex items-center px-6 justify-between bg-white/90 backdrop-blur-md z-10 sticky top-0">
          <h2 className="font-semibold text-slate-800 flex items-center gap-2">
            <span className="text-blue-600">
              {currentSessionId ? sessions.find(s => s.id === currentSessionId)?.title : 'New Session'}
            </span>
          </h2>
          <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-50 px-2 py-1 rounded-full border border-slate-100">
            <div className={`w-2 h-2 rounded-full ${rechecking ? 'bg-yellow-400 animate-pulse' : 'bg-green-500'}`}></div>
            {rechecking ? 'Verifying Code...' : 'Ready'}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 bg-slate-50/50">
          {messages.map((msg) => {
            // Special styling for System messages
            if (msg.role === 'system') {
              return (
                <div key={msg.id} className="flex justify-center my-4 animate-in fade-in slide-in-from-bottom-2">
                  <div className="bg-yellow-50 text-yellow-700 border border-yellow-200 px-4 py-2 rounded-full text-xs font-medium flex items-center gap-2 shadow-sm">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    {msg.text}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center shadow-sm ${
                    msg.role === 'user' ? 'bg-blue-600' : 'bg-white border border-slate-200'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <User className="w-5 h-5 text-white" />
                  ) : (
                    <Bot className="w-5 h-5 text-blue-600" />
                  )}
                </div>
                
                <div className="flex flex-col items-end gap-1 max-w-[85%]">
                  <div
                    className={`rounded-2xl px-5 py-4 shadow-sm w-full ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white rounded-tr-sm'
                        : msg.isError
                        ? 'bg-red-50 text-red-600 border border-red-100 rounded-tl-sm'
                        : 'bg-white text-slate-700 border border-slate-200 rounded-tl-sm'
                    }`}
                  >
                    {msg.image && (
                      <div className="mb-3 rounded-lg overflow-hidden border border-black/10">
                        <img src={msg.image} alt="User attachment" className="max-w-full max-h-64 object-cover" />
                      </div>
                    )}

                    {msg.role === 'model' && !msg.isError ? (
                        <div className="text-sm leading-relaxed">
                          {renderMessageContent(msg.text)}
                        </div>
                    ) : (
                        <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          
          {(loading) && (
             <div className="flex gap-4">
               <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-blue-600" />
               </div>
               <div className="bg-white border border-slate-200 px-6 py-4 rounded-2xl rounded-tl-sm flex items-center gap-3 shadow-sm">
                 <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                 <span className="text-sm text-slate-500 font-medium">Generating script...</span>
               </div>
             </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-slate-100">
          {/* Image Preview */}
          {attachedImage && (
            <div className="max-w-4xl mx-auto mb-2 flex items-center gap-2 animate-in slide-in-from-bottom-2">
              <div className="relative group">
                <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 shadow-sm">
                  <img src={attachedImage} alt="Preview" className="w-full h-full object-cover" />
                </div>
                <button 
                  onClick={() => setAttachedImage(null)}
                  className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 shadow-sm hover:bg-red-600 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <span className="text-xs text-slate-400">Attached</span>
            </div>
          )}

          <div className="max-w-4xl mx-auto relative flex items-end gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-50 transition-all shadow-sm">
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileSelect} 
            />
            
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={rechecking || loading}
              className={`p-3 rounded-xl flex items-center justify-center transition-all ${
                rechecking ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:bg-slate-200 hover:text-slate-700'
              }`}
              title="Attach Image"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={rechecking}
              placeholder={rechecking ? "Please wait for script verification..." : "Describe the script you need..."}
              className="flex-1 bg-transparent border-none focus:ring-0 text-slate-800 placeholder:text-slate-400 resize-none max-h-32 min-h-[44px] py-3 px-2 text-sm disabled:opacity-50"
              rows={1}
              style={{ minHeight: '44px' }}
            />
            <button
              onClick={handleSend}
              disabled={(!input.trim() && !attachedImage) || loading || rechecking}
              className={`p-3 rounded-xl flex items-center justify-center transition-all ${
                (input.trim() || attachedImage) && !loading && !rechecking
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-200'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
