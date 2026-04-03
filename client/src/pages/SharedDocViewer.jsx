import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import Quill from 'quill';
import 'quill/dist/quill.snow.css';
import { FiExternalLink, FiEye, FiShield, FiAlertTriangle } from 'react-icons/fi';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function SharedDocViewer() {
  const { token } = useParams();
  const [doc, setDoc] = useState(null);
  const [role, setRole] = useState('viewer');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const wrapperRef = useRef(null);
  const quillRef = useRef(null);

  useEffect(() => {
    axios.get(`${API}/documents/public/${token}`)
      .then(({ data }) => {
        setDoc(data.document);
        setRole(data.role);
      })
      .catch(err => {
        setError(err.response?.data?.message || 'Link not found or expired');
      })
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (!doc || !wrapperRef.current || quillRef.current) return;

    wrapperRef.current.innerHTML = '';
    const el = document.createElement('div');
    wrapperRef.current.appendChild(el);

    const q = new Quill(el, {
      theme: 'snow',
      readOnly: role === 'viewer',
      modules: {
        toolbar: role === 'editor' ? [
          [{ header: [1,2,3,false] }],
          ['bold', 'italic', 'underline'],
          [{ list: 'ordered' }, { list: 'bullet' }],
          ['link'], ['clean'],
        ] : false,
      },
    });

    if (doc.content?.ops) {
      q.setContents(doc.content);
    } else if (typeof doc.content === 'string') {
      q.clipboard.dangerouslyPasteHTML(doc.content);
    }

    quillRef.current = q;
  }, [doc, role]);

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center gap-6 text-center px-4">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
          <FiAlertTriangle className="text-red-400" size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Link not found</h1>
          <p className="text-slate-400">{error}</p>
        </div>
        <Link to="/" className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors">
          Go to CollabSpace
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-950 text-white flex flex-col" style={{ fontFamily: "'Inter', sans-serif" }}>

      {/* Banner */}
      <div className="h-12 flex items-center justify-between px-6 bg-dark-900 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-emerald-400 font-bold text-sm tracking-wide">CollabSpace</span>
          <span className="text-white/20">·</span>
          <span className="text-slate-400 text-sm truncate max-w-xs">{doc?.emoji} {doc?.title}</span>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
              role === 'editor'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                : 'bg-slate-700/50 text-slate-400 border border-white/10'
            }`}
          >
            {role === 'editor' ? <FiShield size={11} /> : <FiEye size={11} />}
            {role === 'editor' ? 'Editor access' : 'View only'}
          </span>
          <Link
            to="/login"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
          >
            <FiExternalLink size={12} />
            Open in CollabSpace
          </Link>
        </div>
      </div>

      {/* Document */}
      <div className="flex-1 overflow-y-auto bg-dark-950 pb-20">
        <div className="max-w-4xl mx-auto w-full pt-8 px-8">
          {/* Title */}
          <h1 className="text-3xl font-bold text-white mb-8 px-1">
            {doc?.emoji} {doc?.title}
          </h1>
          {/* Quill */}
          <div className="rounded-xl overflow-hidden border border-white/5 bg-dark-900 quill-container">
            <div ref={wrapperRef} className="min-h-[60vh]" />
          </div>
        </div>
      </div>
    </div>
  );
}
