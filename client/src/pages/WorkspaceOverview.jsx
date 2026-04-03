import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useWorkspaceStore } from '../store/workspace.store';
import {
  FiUsers, FiFileText, FiCheckSquare, FiPlus,
  FiFolder, FiMessageSquare, FiActivity, FiClock,
  FiEdit3, FiUserPlus, FiUpload, FiImage,
} from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { formatDistanceToNow } from 'date-fns';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ── Entity icon + colour map ─────────────────────────────────────────────────
const ENTITY_META = {
  document: { icon: FiFileText,    color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  task:     { icon: FiCheckSquare, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  file:     { icon: FiUpload,      color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  message:  { icon: FiMessageSquare, color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
  workspace:{ icon: FiEdit3,       color: '#ec4899', bg: 'rgba(236,72,153,0.12)' },
  member:   { icon: FiUserPlus,    color: '#06b6d4', bg: 'rgba(6,182,212,0.12)'  },
};

function ActivityItem({ log, idx }) {
  const meta = ENTITY_META[log.entity] || ENTITY_META.document;
  const Icon = meta.icon;
  const userInitial = log.user?.name ? log.user.name.charAt(0).toUpperCase() : '?';

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: idx * 0.04 }}
      className="flex items-start gap-3 group"
    >
      {/* Timeline line */}
      <div className="flex flex-col items-center shrink-0">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
          style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
          title={log.user?.name}
        >
          {userInitial}
        </div>
        <div className="w-px flex-1 bg-white/5 mt-1.5 mb-0" />
      </div>

      {/* Content */}
      <div className="pb-5 flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-sm text-white">{log.user?.name || 'Someone'}</span>
          <span className="text-slate-400 text-sm">{log.action}</span>
          {log.entityTitle && (
            <span
              className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
              style={{ backgroundColor: meta.bg, color: meta.color }}
            >
              <Icon size={10} />
              {log.entityTitle}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 mt-0.5 text-xs text-slate-600">
          <FiClock size={10} />
          {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
        </div>
      </div>
    </motion.div>
  );
}

export default function WorkspaceOverview() {
  const { id: workspaceId } = useParams();
  const { currentWorkspace, members } = useWorkspaceStore();

  const [activity, setActivity]   = useState([]);
  const [docCount, setDocCount]   = useState(0);
  const [taskCount, setTaskCount] = useState(0);
  const [actLoading, setActLoading] = useState(true);

  const token = localStorage.getItem('accessToken');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (!workspaceId) return;

    // Fetch activity logs
    axios.get(`${API}/activity/${workspaceId}`, { headers })
      .then(({ data }) => setActivity(data.logs || []))
      .catch(() => {})
      .finally(() => setActLoading(false));

    // Fetch document count
    axios.get(`${API}/documents/workspace/${workspaceId}`, { headers })
      .then(({ data }) => setDocCount(data.documents?.length || 0))
      .catch(() => {});

    // Fetch task count (active = not done)
    axios.get(`${API}/tasks/workspace/${workspaceId}`, { headers })
      .then(({ data }) => {
        const active = (data.tasks || []).filter(t => t.status !== 'done');
        setTaskCount(active.length);
      })
      .catch(() => {});
  }, [workspaceId]);

  if (!currentWorkspace) return null;

  const stats = [
    { label: 'Members',      value: members.length, icon: FiUsers,       color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
    { label: 'Documents',    value: docCount,        icon: FiFileText,    color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
    { label: 'Active Tasks', value: taskCount,       icon: FiCheckSquare, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  ];

  const quickActions = [
    { label: 'New Document', icon: FiFileText,    path: 'docs',    accent: '#10b981', border: 'rgba(16,185,129,0.25)' },
    { label: 'New Task',     icon: FiCheckSquare, path: 'tasks',   accent: '#f59e0b', border: 'rgba(245,158,11,0.25)'  },
    { label: 'Invite Member',icon: FiUsers,       path: 'members', accent: '#3b82f6', border: 'rgba(59,130,246,0.25)' },
  ];

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar">
      <div className="p-8 max-w-5xl mx-auto w-full space-y-10">

        {/* ── Workspace Header ──────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-5"
        >
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-xl border border-white/10 shrink-0"
            style={{ backgroundColor: `${currentWorkspace.color}22`, color: currentWorkspace.color }}
          >
            {currentWorkspace.icon}
          </div>
          <div>
            <h1 className="text-3xl font-bold leading-tight">{currentWorkspace.name}</h1>
            <p className="text-slate-400 mt-1 text-sm">{currentWorkspace.description || 'Welcome to your workspace overview.'}</p>
          </div>
        </motion.div>

        {/* ── Stats ─────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {stats.map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl border border-white/5 p-6 flex items-center gap-4"
              style={{ background: 'rgba(255,255,255,0.03)' }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: s.bg, color: s.color }}
              >
                <s.icon size={22} />
              </div>
              <div>
                <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">{s.label}</p>
                <p className="text-3xl font-bold mt-0.5">{s.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* ── Quick Actions ─────────────────────────────────────────────── */}
        <div>
          <h2 className="text-base font-semibold mb-4 text-slate-300 uppercase tracking-wider text-xs">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {quickActions.map((action, i) => (
              <Link key={i} to={action.path}>
                <motion.div
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="p-4 rounded-xl flex items-center gap-3 transition-colors cursor-pointer"
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: `1px solid ${action.border}`,
                  }}
                >
                  <div
                    className="p-2.5 rounded-lg"
                    style={{ backgroundColor: `${action.accent}18`, color: action.accent }}
                  >
                    <action.icon size={18} />
                  </div>
                  <span className="font-medium text-sm text-slate-200">{action.label}</span>
                  <FiPlus className="ml-auto shrink-0" style={{ color: action.accent }} size={16} />
                </motion.div>
              </Link>
            ))}
          </div>
        </div>

        {/* ── Recent Activity ───────────────────────────────────────────── */}
        <div className="rounded-2xl border border-white/5 overflow-hidden" style={{ background: 'rgba(255,255,255,0.02)' }}>
          {/* Header */}
          <div className="flex items-center gap-3 px-6 py-4 border-b border-white/5">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
              <FiActivity size={14} className="text-indigo-400" />
            </div>
            <h2 className="font-semibold text-white">Recent Activity</h2>
            {activity.length > 0 && (
              <span className="ml-auto text-xs text-slate-500">{activity.length} event{activity.length !== 1 ? 's' : ''}</span>
            )}
          </div>

          {/* Body */}
          <div className="px-6 py-5">
            {actLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : activity.length === 0 ? (
              <div className="flex flex-col items-center py-10 gap-3 text-center">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                  <FiActivity size={20} className="text-indigo-400" />
                </div>
                <p className="text-slate-400 text-sm font-medium">No activity yet</p>
                <p className="text-slate-600 text-xs">Create a document, task, or invite a member to get started.</p>
              </div>
            ) : (
              <div className="space-y-0">
                <AnimatePresence>
                  {activity.slice(0, 20).map((log, idx) => (
                    <ActivityItem key={log._id} log={log} idx={idx} />
                  ))}
                </AnimatePresence>

                {activity.length > 20 && (
                  <p className="text-xs text-slate-600 text-center pt-2">
                    Showing 20 of {activity.length} events
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
