import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import { useChatStore } from '../store/chat.store';
import { socketService } from '../socket/socket';
import { useChatSocket } from '../socket/useChatSocket';
import { FiSend, FiPaperclip, FiSmile, FiMoreVertical } from 'react-icons/fi';
import { format } from 'date-fns';

export default function ChatPage() {
  const { id: workspaceId } = useParams();
  const { user } = useAuthStore();
  const { 
    messages, fetchMessages, addMessage, 
    setOnlineUsers, onlineUsers, 
    addTypingUser, removeTypingUser, typingUsers 
  } = useChatStore();

  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    fetchMessages(workspaceId);
    socketService.connect(localStorage.getItem('accessToken'));
    return () => socketService.disconnect();
  }, [workspaceId, fetchMessages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, typingUsers]);

  const { sendMessage, notifyTyping } = useChatSocket(
    workspaceId,
    user,
    (msg) => addMessage(msg),
    (users) => setOnlineUsers(users),
    (typingUser) => addTypingUser(typingUser),
    (userId) => removeTypingUser(userId)
  );

  const handleInputChange = (e) => {
    setInput(e.target.value);
    
    // Typing indicator logic
    notifyTyping(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      notifyTyping(false);
    }, 2000);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    sendMessage(input);
    setInput('');
    notifyTyping(false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-dark-950 overflow-hidden text-white">
      {/* Header */}
      <header className="h-16 flex items-center justify-between px-6 border-b border-white/5 flex-shrink-0 bg-dark-950/95 backdrop-blur-sm z-10">
        <div>
          <h2 className="text-lg font-bold">General Chat</h2>
          <p className="text-xs text-slate-400">
            {onlineUsers.length} {onlineUsers.length === 1 ? 'member' : 'members'} online
          </p>
        </div>
        <button className="p-2 hover:bg-white/10 rounded-lg text-slate-400 transition-colors">
          <FiMoreVertical />
        </button>
      </header>

      {/* Messages Area */}
      <div className="flex-1 text-sm overflow-y-auto custom-scrollbar p-6 space-y-6">
        {messages.map((msg, idx) => {
          const isMe = msg.sender._id === user._id;
          const showAvatar = idx === 0 || messages[idx - 1].sender._id !== msg.sender._id;

          return (
            <div key={msg._id} className={`flex gap-4 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className="flex-shrink-0 w-10">
                {showAvatar && (
                  <div className="relative">
                    <img 
                      src={msg.sender.avatar || `https://ui-avatars.com/api/?name=${msg.sender.name}&background=random`} 
                      className="w-10 h-10 rounded-full bg-dark-800 border-2 border-dark-950 shadow-sm"
                      alt={msg.sender.name}
                    />
                    {onlineUsers.includes(msg.sender._id) && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-dark-950 rounded-full"></span>
                    )}
                  </div>
                )}
              </div>
              
              <div className={`flex flex-col max-w-[70%] ${isMe ? 'items-end' : 'items-start'}`}>
                {showAvatar && (
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-slate-200">{isMe ? 'You' : msg.sender.name}</span>
                    <span className="text-xs text-slate-500">{format(new Date(msg.createdAt), 'h:mm a')}</span>
                  </div>
                )}
                <div 
                  className={`px-4 py-2.5 rounded-2xl ${
                    isMe 
                      ? 'bg-gradient-to-br from-primary-600 to-indigo-600 text-white rounded-tr-sm' 
                      : 'bg-dark-800 text-slate-200 border border-white/5 rounded-tl-sm'
                  } shadow-sm`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing Indicators */}
        {typingUsers.length > 0 && (
          <div className="flex gap-4 items-end animate-pulse">
            <div className="w-10 h-10 rounded-full bg-dark-800 flex items-center justify-center border-2 border-dark-950">
              <span className="text-xs font-bold">{typingUsers[0].name.charAt(0)}</span>
            </div>
            <div className="bg-dark-800 border border-white/5 rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1 items-center">
              <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-dark-950/95 backdrop-blur-md border-t border-white/5">
        <form 
          onSubmit={handleSend}
          className="max-w-4xl mx-auto bg-dark-900 border border-white/10 rounded-xl p-2 flex items-end gap-2 focus-within:border-primary-500/50 focus-within:ring-1 focus-within:ring-primary-500/50 transition-all shadow-lg"
        >
          <button type="button" className="p-2.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors shrink-0">
            <FiPaperclip className="w-5 h-5" />
          </button>
          
          <textarea
            value={input}
            onChange={handleInputChange}
            placeholder="Type a message..."
            className="flex-1 bg-transparent border-none focus:outline-none resize-none max-h-32 min-h-[44px] py-3 custom-scrollbar text-slate-200"
            rows="1"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
          />
          
          <button type="button" className="p-2.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors shrink-0">
            <FiSmile className="w-5 h-5" />
          </button>
          
          <button 
            type="submit" 
            disabled={!input.trim()}
            className="p-2.5 bg-primary-600 hover:bg-primary-500 text-white rounded-lg transition-colors shrink-0 shadow-md shadow-primary-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FiSend className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
