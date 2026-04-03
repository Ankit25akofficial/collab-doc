import React, { useEffect, useState } from 'react';
import { Outlet, useParams, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useWorkspaceStore } from '../store/workspace.store';
import { useAuthStore } from '../store/auth.store';
import {
  FiHome, FiFileText, FiMessageSquare,
  FiCheckSquare, FiFolder, FiSettings,
  FiChevronLeft, FiUsers, FiChevronsLeft, FiChevronsRight,
} from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function WorkspaceLayout() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const { fetchWorkspaceDetails, currentWorkspace, currentRole, isDetailLoading, error } = useWorkspaceStore();

  // Auto-collapse sidebar when inside a document
  const isInDoc = location.pathname.includes('/docs/');
  const [collapsed, setCollapsed] = useState(isInDoc);

  useEffect(() => {
    setCollapsed(isInDoc);
  }, [isInDoc]);

  useEffect(() => {
    if (id) fetchWorkspaceDetails(id);
  }, [id, fetchWorkspaceDetails]);

  if (isDetailLoading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !currentWorkspace) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center text-white">
        <h2 className="text-2xl font-bold mb-4">Workspace not found</h2>
        <button onClick={() => navigate('/dashboard')} className="btn-primary">Return to Dashboard</button>
      </div>
    );
  }

  const navItems = [
    { icon: FiHome,          label: 'Overview',   path: `/workspace/${id}` },
    { icon: FiFileText,      label: 'Documents',  path: `/workspace/${id}/docs` },
    { icon: FiMessageSquare, label: 'Chat',        path: `/workspace/${id}/chat` },
    { icon: FiCheckSquare,   label: 'Tasks',       path: `/workspace/${id}/tasks` },
    { icon: FiFolder,        label: 'Files',       path: `/workspace/${id}/files` },
  ];

  const adminItems = [
    { icon: FiUsers,    label: 'Members',  path: `/workspace/${id}/members`, always: true },
    { icon: FiSettings, label: 'Settings', path: `/workspace/${id}/settings`, adminOnly: true },
  ];

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <div className="h-screen flex bg-dark-950 text-white overflow-hidden">

      {/* ── Sidebar ───────────────────────────────────────────────────────── */}
      <aside
        className="bg-dark-900 border-r border-white/5 flex flex-col flex-shrink-0 transition-all duration-300"
        style={{ width: collapsed ? '64px' : '220px' }}
      >
        {/* Header */}
        <div className="h-14 flex items-center gap-2 px-3 border-b border-white/5 shrink-0">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white shrink-0"
            title="Back to Dashboard"
          >
            <FiChevronLeft className="w-4 h-4" />
          </button>

          {!collapsed && (
            <div className="flex-1 truncate">
              <h2 className="font-semibold text-sm truncate leading-tight">{currentWorkspace.name}</h2>
              <span className="text-xs text-slate-400 capitalize">{currentRole}</span>
            </div>
          )}

          {/* Collapse toggle */}
          <button
            onClick={() => setCollapsed(v => !v)}
            className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-slate-500 hover:text-white shrink-0 ml-auto"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <FiChevronsRight className="w-3.5 h-3.5" /> : <FiChevronsLeft className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5 custom-scrollbar">
          {!collapsed && (
            <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1 px-2">Menu</div>
          )}

          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === `/workspace/${id}`}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-2 py-2 rounded-lg text-sm font-medium transition-colors ${
                  collapsed ? 'justify-center' : ''
                } ${
                  isActive
                    ? 'bg-primary-500/10 text-primary-400'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon
                    className="shrink-0"
                    size={18}
                    style={{ color: isActive ? undefined : undefined }}
                  />
                  {!collapsed && <span>{item.label}</span>}
                </>
              )}
            </NavLink>
          ))}

          <div className={`${collapsed ? 'mt-4 pt-3' : 'mt-6 pt-3'} border-t border-white/5`}>
            {!collapsed && (
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1 px-2">Admin</div>
            )}
            {adminItems.map((item) => {
              if (item.adminOnly && !['owner', 'admin'].includes(currentRole)) return null;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-2 py-2 rounded-lg text-sm font-medium transition-colors ${
                      collapsed ? 'justify-center' : ''
                    } ${
                      isActive
                        ? 'bg-primary-500/10 text-primary-400'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon className="shrink-0" size={18} />
                      {!collapsed && <span>{item.label}</span>}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* User Footer */}
        <div className={`border-t border-white/5 ${collapsed ? 'p-2' : 'p-3'}`}>
          <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}>
            <div
              className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-sm font-bold shrink-0"
              title={user?.name}
            >
              {userInitial}
            </div>
            {!collapsed && (
              <div className="truncate flex-1">
                <p className="text-sm font-medium truncate leading-tight">{user?.name}</p>
                <p className="text-xs text-slate-400 truncate">{user?.email}</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* ── Main Content ──────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col h-full bg-dark-950 overflow-hidden relative min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
