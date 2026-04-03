import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/auth.store';
import { useWorkspaceStore } from '../store/workspace.store';
import { FiPlus, FiBriefcase, FiLogOut, FiSettings } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { user, logout } = useAuthStore();
  const { workspaces, fetchWorkspaces, createWorkspace, isLoading } = useWorkspaceStore();
  const navigate = useNavigate();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState('');

  useEffect(() => {
    // Clear stale workspace detail so layout doesn't flash previous workspace
    useWorkspaceStore.setState({ currentWorkspace: null, currentRole: null, members: [] });
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newSpaceName.trim()) return;
    try {
      const workspace = await createWorkspace({ name: newSpaceName });
      toast.success('Workspace created!');
      setShowCreateModal(false);
      navigate(`/workspace/${workspace._id}`);
    } catch (err) {
      toast.error('Failed to create workspace');
    }
  };

  return (
    <div className="min-h-screen bg-dark-950 text-white flex flex-col pt-16">
      <nav className="fixed top-0 w-full h-16 border-b border-white/10 bg-dark-950/80 backdrop-blur-md z-50 px-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center font-bold text-lg">C</div>
          <span className="text-xl font-bold tracking-tight">CollabSpace</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 bg-dark-900 rounded-full pl-2 pr-4 py-1 border border-white/5">
            <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-sm font-bold">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <span className="text-sm font-medium">{user?.name}</span>
          </div>
          <button onClick={() => logout()} className="p-2 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white" title="Logout">
            <FiLogOut className="w-5 h-5" />
          </button>
        </div>
      </nav>

      <main className="flex-1 container mx-auto px-6 py-12 max-w-6xl">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h1 className="text-4xl font-bold mb-2">Your Workspaces</h1>
            <p className="text-slate-400">Select a workspace or create a new one to get started.</p>
          </div>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn-primary flex items-center gap-2"
          >
            <FiPlus /> New Workspace
          </button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : workspaces.length === 0 ? (
          <div className="text-center py-24 glass-card rounded-2xl border-dashed border-2 border-white/10">
            <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FiBriefcase className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No workspaces yet</h3>
            <p className="text-slate-400 mb-6 max-w-md mx-auto">Create your first workspace to start collaborating on documents, tasks, and chat with your team.</p>
            <button onClick={() => setShowCreateModal(true)} className="btn-primary inline-flex items-center gap-2">
              <FiPlus /> Create Workspace
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workspaces.map((workspace, idx) => (
              <Link 
                key={workspace._id}
                to={`/workspace/${workspace._id}`}
              >
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="glass-card hover:bg-dark-900/80 p-6 rounded-2xl h-full flex flex-col transition-all hover:-translate-y-1 hover:border-primary-500/30 group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ backgroundColor: `${workspace.color}20`, color: workspace.color }}>
                      {workspace.icon}
                    </div>
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-slate-300 capitalize">
                      {workspace.role}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold mb-2 group-hover:text-primary-400 transition-colors">{workspace.name}</h3>
                  <p className="text-slate-400 text-sm line-clamp-2 mt-auto">{workspace.description || 'No description provided.'}</p>
                </motion.div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-dark-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-dark-900 border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl"
          >
            <h2 className="text-2xl font-bold mb-4">Create Workspace</h2>
            <form onSubmit={handleCreate}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-1">Workspace Name</label>
                <input
                  type="text"
                  autoFocus
                  required
                  className="input-field"
                  placeholder="e.g. Acme Corp, Engineering Team"
                  value={newSpaceName}
                  onChange={(e) => setNewSpaceName(e.target.value)}
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
