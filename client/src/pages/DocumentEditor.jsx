import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Quill from 'quill';
import 'quill/dist/quill.snow.css';
import { useDocumentStore } from '../store/document.store';
import { useAuthStore } from '../store/auth.store';
import { socketService } from '../socket/socket';
import { useDocumentSocket } from '../socket/useDocumentSocket';
import { FiChevronLeft, FiSave, FiUsers, FiClock, FiShare2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import ShareModal from '../components/ShareModal';

const TOOLBAR_OPTIONS = [
  [{ header: [1, 2, 3, 4, 5, 6, false] }],
  [{ font: [] }],
  [{ size: ['small', false, 'large', 'huge'] }],
  ['bold', 'italic', 'underline', 'strike'],
  [{ color: [] }, { background: [] }],
  [{ script: 'sub' }, { script: 'super' }],
  ['blockquote', 'code-block'],
  [{ list: 'ordered' }, { list: 'bullet' }],
  [{ indent: '-1' }, { indent: '+1' }, { align: [] }],
  ['link', 'image', 'video'],
  ['clean'],
];

// ─── Remote cursor DOM helpers ────────────────────────────────────────────────

const cursorElements = {}; // socketId → DOM node

function createCursorElement(socketId, name, color) {
  // Clean up any existing cursor for this socket
  removeCursorElement(socketId);

  const cursor = document.createElement('span');
  cursor.className = '__remote-cursor__';
  cursor.dataset.socketId = socketId;
  cursor.style.cssText = `
    position: absolute;
    pointer-events: none;
    border-left: 2px solid ${color};
    height: 1.2em;
    display: inline-block;
    z-index: 10;
    vertical-align: text-bottom;
  `;

  const label = document.createElement('span');
  label.textContent = name;
  label.style.cssText = `
    position: absolute;
    bottom: 100%;
    left: -1px;
    background: ${color};
    color: #fff;
    font-size: 11px;
    font-family: 'Inter', sans-serif;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 4px 4px 4px 0;
    white-space: nowrap;
    line-height: 1.6;
    box-shadow: 0 2px 8px rgba(0,0,0,0.35);
    user-select: none;
  `;

  cursor.appendChild(label);
  cursorElements[socketId] = cursor;
  return cursor;
}

function removeCursorElement(socketId) {
  if (cursorElements[socketId]) {
    cursorElements[socketId].remove();
    delete cursorElements[socketId];
  }
}

function placeRemoteCursor(quill, socketId, range, name, color) {
  if (!quill || range == null) return;

  const el = createCursorElement(socketId, name, color);
  try {
    quill.setSelection(null); // avoid weird re-render
    const bounds = quill.getBounds(range.index, range.length);
    const editorContainer = quill.root.parentElement;
    el.style.left = `${bounds.left}px`;
    el.style.top = `${bounds.top}px`;
    editorContainer.style.position = 'relative';
    editorContainer.appendChild(el);
  } catch (_) { /* bounds can throw if index out of range */ }
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function DocumentEditor() {
  const { id: workspaceId, docId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { fetchDocument, activeDocument, updateDocumentMeta } = useDocumentStore();

  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [lastSaved, setLastSaved] = useState(null);
  const [showShare, setShowShare] = useState(false);

  // typingUsers: { [socketId]: { name, color } }
  const [typingUsers, setTypingUsers] = useState({});
  const typingTimeouts = useRef({});

  const quillRef = useRef(null);
  const wrapperRef = useRef(null);
  const skipRef = useRef(false);
  const isTypingRef = useRef(false);
  const typingTimerRef = useRef(null);
  const pendingContentRef = useRef(null); // buffers socket content arriving before Quill is ready

  useEffect(() => {
    socketService.connect(localStorage.getItem('accessToken'));
    fetchDocument(docId);
    return () => {
      socketService.disconnect();
      // clean up all remote cursors
      Object.keys(cursorElements).forEach(removeCursorElement);
    };
  }, [docId, fetchDocument]);

  useEffect(() => {
    if (wrapperRef.current == null || quillRef.current != null) return;

    wrapperRef.current.innerHTML = '';
    const editor = document.createElement('div');
    wrapperRef.current.append(editor);

    const q = new Quill(editor, {
      theme: 'snow',
      modules: {
        toolbar: TOOLBAR_OPTIONS,
        history: { delay: 1000, maxStack: 500, userOnly: true },
      },
      placeholder: 'Start typing your amazing document...',
    });

    quillRef.current = q;

    // ── Load saved content immediately from REST response ──────────────────
    // This fixes the race condition: socket's load-document arrives before
    // Quill exists, so we fall back to what the REST API already fetched.
    const savedContent = activeDocument?.content;
    if (savedContent?.ops && savedContent.ops.length > 0) {
      q.setContents(savedContent);
    } else if (typeof savedContent === 'string' && savedContent.trim()) {
      q.clipboard.dangerouslyPasteHTML(savedContent);
    }

    // Also apply any pending socket content that arrived before Quill was ready
    if (pendingContentRef.current) {
      const pc = pendingContentRef.current;
      pendingContentRef.current = null;
      if (pc?.ops) q.setContents(pc);
      else if (typeof pc === 'string') q.clipboard.dangerouslyPasteHTML(pc);
    }

    q.on('text-change', (delta, oldDelta, source) => {
      handleTextChange(q.getContents(), delta, source, q);
    });

    q.on('selection-change', (range, oldRange, source) => {
      handleSelectionChange(range, source);
    });

    return () => {
      wrapperRef.current.innerHTML = '';
      quillRef.current = null;
      Object.keys(cursorElements).forEach(removeCursorElement);
    };
  }, [activeDocument]);


  useEffect(() => {
    if (activeDocument) {
      setTitle(activeDocument.title);
      setLastSaved(new Date(activeDocument.updatedAt));
    }
  }, [activeDocument]);

  // ─── Socket Hook Callbacks ─────────────────────────────────────────────────

  const handleLoad = useCallback((loadedContent) => {
    if (!loadedContent) return;
    if (!quillRef.current) {
      // Quill not ready yet — park the content, Quill init useEffect will apply it
      pendingContentRef.current = loadedContent;
      return;
    }
    skipRef.current = true;
    if (loadedContent?.ops) {
      quillRef.current.setContents(loadedContent);
    } else if (typeof loadedContent === 'string') {
      quillRef.current.clipboard.dangerouslyPasteHTML(loadedContent);
    }
    setTimeout(() => { skipRef.current = false; }, 100);
  }, []);

  const handleChange = useCallback((delta) => {
    skipRef.current = true;
    quillRef.current?.updateContents(delta);
    setTimeout(() => { skipRef.current = false; }, 100);
  }, []);

  // Receive remote cursor position → draw it in the editor
  const handleCursorUpdate = useCallback(({ range, socketId, name, color }) => {
    placeRemoteCursor(quillRef.current, socketId, range, name, color);
  }, []);

  // Receive typing indicator from another user
  const handleUserTyping = useCallback(({ socketId, name, color, isTyping }) => {
    setTypingUsers((prev) => {
      if (!isTyping) {
        const next = { ...prev };
        delete next[socketId];
        return next;
      }
      return { ...prev, [socketId]: { name, color } };
    });

    // Auto-clear after 4s in case stop event is missed
    if (isTyping) {
      clearTimeout(typingTimeouts.current[socketId]);
      typingTimeouts.current[socketId] = setTimeout(() => {
        setTypingUsers((prev) => {
          const next = { ...prev };
          delete next[socketId];
          return next;
        });
        removeCursorElement(socketId);
      }, 4000);
    } else {
      clearTimeout(typingTimeouts.current[socketId]);
      removeCursorElement(socketId);
    }
  }, []);

  const { collaborators, sendChanges, sendCursor, sendTyping } = useDocumentSocket(
    docId,
    handleChange,
    handleLoad,
    handleCursorUpdate,
    handleUserTyping,
    user,
  );

  // Filter out the current user's own socket so they don't see themselves
  const otherCollaborators = collaborators.filter(c => c.userId !== user?._id?.toString() && c.userId !== user?._id);

  // ─── Typing detection ───────────────────────────────────────────────~>
  const emitTypingStop = useCallback(() => {
    if (isTypingRef.current) {
      isTypingRef.current = false;
      sendTyping(false, user?.name);
    }
  }, [sendTyping, user]);

  const handleTextChange = (value, delta, source, editor) => {
    if (source !== 'user' || skipRef.current) return;

    setContent(value);
    sendChanges(delta, editor.getContents());

    // Emit typing-start if not already typing-~~~~~~~~~~~~~>

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      sendTyping(true, user?.name);
    }

    // Reset stop timer on every keystroke~~~~~~~~~~~~~~~~>
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      emitTypingStop();
    }, 2000);

    // Optimistic save UI~~~~~~~~~~~~~~~~~~~~~~>
    setIsSaving(true);
    setLastSaved(new Date());
    setTimeout(() => setIsSaving(false), 800);
  };

  const handleSelectionChange = (range, source) => {
    if (source === 'user' && range) {
      sendCursor(range, user);
    }
  };

  const handleTitleBlur = async () => {
    if (title !== activeDocument?.title) {
      await updateDocumentMeta(docId, { title });
      toast.success('Title updated');
    }
  };

  // ─── Derived: typing indicator text ───────────────────────────────────────~~~~>

  const typingList = Object.values(typingUsers);

  if (!activeDocument) {
    return (
      <div className="flex-1 flex justify-center py-20 bg-dark-950">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-dark-950 text-white overflow-hidden">

      {/* ── Typing Indicator Bar ───────────────────────────────────────────── */}
      <div
        style={{
          height: typingList.length > 0 ? '32px' : '0px',
          overflow: 'hidden',
          transition: 'height 0.25s ease',
        }}
        className="flex items-center gap-2 px-6 bg-dark-900 border-b border-white/5"
      >
        {typingList.map(({ name, color }) => (
          <span
            key={name}
            className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full"
            style={{ backgroundColor: `${color}22`, color, border: `1px solid ${color}55` }}
          >
            {/* Animated dots */}
            <span style={{ display: 'inline-flex', gap: '2px', alignItems: 'center' }}>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  style={{
                    width: '4px',
                    height: '4px',
                    borderRadius: '50%',
                    backgroundColor: color,
                    display: 'inline-block',
                    animation: `typing-bounce 1.2s ${i * 0.2}s infinite ease-in-out`,
                  }}
                />
              ))}
            </span>
            {name} is typing...
          </span>
        ))}
      </div>

      {/* ── Editor Header Bar ────────────────────────────────────────────────~~~~~~> */}
      <header className="h-16 flex items-center justify-between px-6 border-b border-white/5 bg-dark-950 z-10">
        <div className="flex items-center gap-4 flex-1">
          <button
            onClick={() => navigate(`/workspace/${workspaceId}/docs`)}
            className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <FiChevronLeft className="w-5 h-5" />
          </button>

          <div className="w-8 h-8 rounded-md bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-lg shadow-sm border border-emerald-500/20">
            {activeDocument.emoji || '📄'}
          </div>

          <input
            type="text"
            className="bg-transparent text-xl font-bold max-w-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/50 rounded px-2 py-1 placeholder-slate-600 transition-all border border-transparent hover:border-white/10 focus:bg-dark-900"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleTitleBlur}
            placeholder="Untitled Document"
          />

          <div className="flex items-center gap-2 text-xs font-medium px-2.5 py-1 rounded-full bg-dark-900 border border-white/5 ml-2">
            {isSaving ? (
              <><div className="w-3 h-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /> Saving...</>
            ) : (
              <><FiSave className="text-emerald-500" /> Saved {lastSaved ? formatDistanceToNow(lastSaved, { addSuffix: true }) : 'just now'}</>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Active Collaborators — only other users currently in this doc */}
          <div className="flex items-center">
            {otherCollaborators.slice(0, 4).map((c, i) => (
              <div
                key={c.socketId}
                className="relative w-8 h-8 rounded-full border-2 border-dark-950 -ml-2 first:ml-0 flex items-center justify-center text-xs font-bold shadow-md cursor-pointer group"
                style={{ backgroundColor: c.color, zIndex: 10 - i }}
              >
                {c.avatar
                  ? <img src={c.avatar} alt={c.name} className="w-full h-full rounded-full object-cover" />
                  : (c.name ? c.name.charAt(0).toUpperCase() : '?')
                }
                {/* Green online dot */}
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-dark-950" />
                {/* Name tooltip */}
                <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 px-2 py-1 bg-dark-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap border border-white/10 z-50">
                  {c.name || 'User'}
                </div>
              </div>
            ))}
            {otherCollaborators.length > 4 && (
              <div className="w-8 h-8 rounded-full border-2 border-dark-950 bg-dark-800 -ml-2 z-0 flex items-center justify-center text-xs font-bold text-slate-300">
                +{otherCollaborators.length - 4}
              </div>
            )}

            <div className="h-6 w-px bg-white/10 mx-3"></div>

            <button className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors" title="Version History">
              <FiClock className="w-5 h-5" />
            </button>
            <button className="btn-primary text-sm py-1.5 px-3 ml-2 flex items-center gap-2 shadow-emerald-500/20 from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500"
              onClick={() => setShowShare(true)}
            >
              <FiShare2 /> Share
            </button>
          </div>
        </div>
      </header>

      {/* ── Editor Content ─────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-dark-950 pb-20 relative">
        <div className="max-w-4xl mx-auto w-full pt-8 px-8">
          <div className="rounded-xl overflow-hidden glass-card !border-white/5 quill-container">
            <div ref={wrapperRef} className="h-full min-h-[calc(100vh-250px)]" />
          </div>
        </div>
      </div>

      {/* ── Keyframe CSS for bouncing dots ─────────────────────────────────── */}
      <style>{`
        @keyframes typing-bounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30%            { transform: translateY(-4px); opacity: 1; }
        }
        .__remote-cursor__ {
          animation: cursor-blink 1s step-end infinite;
        }
        @keyframes cursor-blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }
      `}</style>

      {/* ── Share Modal ─────────────────────────────────────────────────────── */}
      {showShare && <ShareModal docId={docId} onClose={() => setShowShare(false)} />}
    </div>
  );
}
