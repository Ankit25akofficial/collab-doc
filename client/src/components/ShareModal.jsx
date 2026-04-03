import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { FiX, FiLink, FiCopy, FiCheck, FiUser, FiChevronDown, FiTrash2, FiMail, FiShield, FiEye } from 'react-icons/fi';
import toast from 'react-hot-toast';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const ROLE_OPTIONS = [
  { value: 'viewer', label: 'Viewer', desc: 'Can read only', icon: FiEye },
  { value: 'editor', label: 'Editor', desc: 'Can edit the doc', icon: FiShield },
];

function RoleDropdown({ value, onChange, small = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = ROLE_OPTIONS.find(r => r.value === value) || ROLE_OPTIONS[0];

  return (
    <div ref={ref} className="relative select-none">
      <button
        onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-dark-800 hover:bg-dark-700 text-sm font-medium transition-colors ${small ? 'text-xs py-1' : ''}`}
        style={{ color: value === 'editor' ? '#10b981' : '#94a3b8' }}
      >
        {current.label}
        <FiChevronDown size={12} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 w-36 bg-dark-800 border border-white/10 rounded-xl shadow-2xl overflow-hidden">
          {ROLE_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={`w-full flex items-start gap-2.5 px-3 py-2.5 text-left hover:bg-white/5 transition-colors ${value === opt.value ? 'bg-white/5' : ''}`}
            >
              <opt.icon size={14} className="mt-0.5 shrink-0" style={{ color: opt.value === 'editor' ? '#10b981' : '#94a3b8' }} />
              <div>
                <div className="text-sm font-medium text-white">{opt.label}</div>
                <div className="text-xs text-slate-500">{opt.desc}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ShareModal({ docId, onClose }) {
  const [shareInfo, setShareInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('viewer');
  const [inviting, setInviting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkLoading, setLinkLoading] = useState(false);
  const [publicRole, setPublicRole] = useState('viewer');

  const token = localStorage.getItem('accessToken');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchShare();
  }, [docId]);

  const fetchShare = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${API}/documents/${docId}/share`, { headers });
      setShareInfo(data);
      setPublicRole(data.publicRole || 'viewer');
    } catch {
      toast.error('Could not load share settings');
    } finally {
      setLoading(false);
    }
  };

  const enableLink = async (role = publicRole) => {
    try {
      setLinkLoading(true);
      const { data } = await axios.post(`${API}/documents/${docId}/share/link`, { publicRole: role }, { headers });
      setShareInfo(prev => ({ ...prev, isPublic: true, publicLinkToken: data.publicLinkToken, publicRole: data.publicRole }));
      toast.success('Public link enabled');
    } catch {
      toast.error('Failed to enable link');
    } finally {
      setLinkLoading(false);
    }
  };

  const disableLink = async () => {
    try {
      setLinkLoading(true);
      await axios.delete(`${API}/documents/${docId}/share/link`, { headers });
      setShareInfo(prev => ({ ...prev, isPublic: false, publicLinkToken: null }));
      toast.success('Public link disabled');
    } catch {
      toast.error('Failed to disable link');
    } finally {
      setLinkLoading(false);
    }
  };

  const handlePublicRoleChange = async (role) => {
    setPublicRole(role);
    if (shareInfo?.isPublic) await enableLink(role);
  };

  const copyLink = () => {
    const link = `${window.location.origin}/shared/${shareInfo.publicLinkToken}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success('Link copied!');
    setTimeout(() => setCopied(false), 2500);
  };

  const inviteUser = async () => {
    if (!email.trim()) return;
    try {
      setInviting(true);
      const { data } = await axios.post(`${API}/documents/${docId}/share/user`, { email: email.trim(), role: inviteRole }, { headers });
      setShareInfo(prev => ({ ...prev, sharedWith: data.sharedWith }));
      setEmail('');
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to invite user');
    } finally {
      setInviting(false);
    }
  };

  const changeUserRole = async (userId, role) => {
    try {
      const { data } = await axios.patch(`${API}/documents/${docId}/share/user/${userId}`, { role }, { headers });
      setShareInfo(prev => ({ ...prev, sharedWith: data.sharedWith }));
    } catch {
      toast.error('Failed to update role');
    }
  };

  const removeUser = async (userId) => {
    try {
      await axios.delete(`${API}/documents/${docId}/share/user/${userId}`, { headers });
      setShareInfo(prev => ({ ...prev, sharedWith: prev.sharedWith.filter(s => s.user._id !== userId) }));
      toast.success('Access removed');
    } catch {
      toast.error('Failed to remove access');
    }
  };

  const publicLink = shareInfo?.publicLinkToken
    ? `${window.location.origin}/shared/${shareInfo.publicLinkToken}`
    : null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg"
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        <div className="bg-dark-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">

          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
                <FiShield className="text-emerald-400" size={16} />
              </div>
              <div>
                <h2 className="font-semibold text-white text-base">Share document</h2>
                <p className="text-xs text-slate-500">Invite people or create a public link</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/8 text-slate-400 hover:text-white transition-colors">
              <FiX size={18} />
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="p-6 space-y-6">

              {/* ── Invite by email ── */}
              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">
                  Invite people
                </label>
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center gap-2 bg-dark-800 border border-white/10 rounded-xl px-3 py-2 focus-within:border-emerald-500/50 transition-colors">
                    <FiMail size={15} className="text-slate-500 shrink-0" />
                    <input
                      type="email"
                      placeholder="name@email.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && inviteUser()}
                      className="flex-1 bg-transparent text-sm text-white placeholder-slate-600 focus:outline-none"
                    />
                  </div>
                  <RoleDropdown value={inviteRole} onChange={setInviteRole} />
                  <button
                    onClick={inviteUser}
                    disabled={inviting || !email.trim()}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-semibold transition-colors"
                  >
                    {inviting ? '...' : 'Invite'}
                  </button>
                </div>
              </div>

              {/* ── Shared users list ── */}
              {shareInfo?.sharedWith?.length > 0 && (
                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">
                    People with access
                  </label>
                  <div className="space-y-1 max-h-44 overflow-y-auto pr-1 custom-scrollbar">
                    {shareInfo.sharedWith.map(({ user, role }) => (
                      <div key={user._id} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-dark-800/60 hover:bg-dark-800 transition-colors group">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                        >
                          {user.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-white truncate">{user.name}</div>
                          <div className="text-xs text-slate-500 truncate">{user.email}</div>
                        </div>
                        <RoleDropdown value={role} onChange={(r) => changeUserRole(user._id, r)} small />
                        <button
                          onClick={() => removeUser(user._id)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Divider ── */}
              <div className="border-t border-white/6" />

              {/* ── Public link ── */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <FiLink size={15} className="text-slate-400" />
                    <span className="text-sm font-semibold text-white">Public link</span>
                  </div>

                  {/* Toggle */}
                  <button
                    onClick={() => shareInfo?.isPublic ? disableLink() : enableLink()}
                    disabled={linkLoading}
                    className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${shareInfo?.isPublic ? 'bg-emerald-500' : 'bg-dark-700 border border-white/15'}`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${shareInfo?.isPublic ? 'translate-x-5' : 'translate-x-0'}`}
                    />
                  </button>
                </div>

                {shareInfo?.isPublic ? (
                  <div className="space-y-3">
                    {/* Who can open → role */}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400">Anyone with the link can</span>
                      <RoleDropdown value={publicRole} onChange={handlePublicRoleChange} />
                    </div>

                    {/* Copy box */}
                    <div className="flex items-center gap-2 bg-dark-800 border border-white/8 rounded-xl px-3 py-2.5">
                      <FiLink size={14} className="text-slateald-500 shrink-0" />
                      <span className="flex-1 text-xs text-slate-400 truncate">{publicLink}</span>
                      <button
                        onClick={copyLink}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${copied ? 'bg-emerald-500/20 text-emerald-400' : 'bg-dark-700 hover:bg-dark-600 text-slate-300'}`}
                      >
                        {copied ? <><FiCheck size={12} /> Copied</> : <><FiCopy size={12} /> Copy</>}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Create a link so anyone can open this document — no login required.
                  </p>
                )}
              </div>

            </div>
          )}

          {/* Footer */}
          <div className="px-6 py-3 bg-dark-950/60 border-t border-white/5 flex justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-dark-800 hover:bg-dark-700 text-sm font-medium text-slate-300 hover:text-white transition-colors border border-white/8"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
