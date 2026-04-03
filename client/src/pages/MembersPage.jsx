import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useWorkspaceStore } from '../store/workspace.store';
import { useAuthStore } from '../store/auth.store';
import { workspaceService } from '../services/workspace.service';
import { FiUserPlus, FiMoreVertical, FiShield, FiTrash2, FiMail } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function MembersPage() {
  const { id: workspaceId } = useParams();
  const { user } = useAuthStore();
  const { currentWorkspace, members, currentRole, fetchWorkspaceDetails } = useWorkspaceStore();
  
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('viewer');
  const [isInviting, setIsInviting] = useState(false);

  const canManageMembers = ['owner', 'admin'].includes(currentRole);

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    
    setIsInviting(true);
    try {
      await workspaceService.inviteMember(workspaceId, inviteEmail, inviteRole);
      toast.success(`Invitation sent to ${inviteEmail}`);
      setShowInviteModal(false);
      setInviteEmail('');
      setInviteRole('viewer');
      fetchWorkspaceDetails(workspaceId); // Refresh member list
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send invite');
    } finally {
      setIsInviting(false);
    }
  };

  const handleUpdateRole = async (memberId, newRole) => {
    try {
      await workspaceService.updateMemberRole(workspaceId, memberId, newRole);
      toast.success('Role updated');
      fetchWorkspaceDetails(workspaceId);
    } catch (err) {
      toast.error('Failed to update role');
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (window.confirm('Are you sure you want to remove this member?')) {
      try {
        await workspaceService.removeMember(workspaceId, memberId);
        toast.success('Member removed');
        fetchWorkspaceDetails(workspaceId);
      } catch (err) {
        toast.error('Failed to remove member');
      }
    }
  };

  const roleColors = {
    owner: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
    admin: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
    editor: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
    viewer: 'text-slate-400 bg-slate-400/10 border-slate-400/20'
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-8 bg-dark-950 text-white flex flex-col items-center">
      <div className="max-w-4xl w-full">
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Members</h1>
            <p className="text-slate-400">Manage who has access to {currentWorkspace?.name}</p>
          </div>
          {canManageMembers && (
            <button 
              onClick={() => setShowInviteModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <FiUserPlus /> Invite Member
            </button>
          )}
        </header>

        <div className="glass-card rounded-2xl border border-white/5 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/5 bg-dark-900/50 flex justify-between items-center">
            <h3 className="font-semibold text-slate-200">Workspace Members</h3>
            <span className="text-xs font-bold bg-white/10 px-2.5 py-1 rounded-full text-slate-300">
              {members.length} {members.length === 1 ? 'member' : 'members'}
            </span>
          </div>

          <ul className="divide-y divide-white/5">
            {members.map((member) => {
              const isMe = member.user._id === user._id;
              
              return (
                <li key={member._id} className="flex items-center gap-4 p-5 hover:bg-white/[0.02] transition-colors">
                  <div className="relative">
                    <img 
                      src={member.user.avatar || `https://ui-avatars.com/api/?name=${member.user.name}&background=random`} 
                      className="w-12 h-12 rounded-full border border-dark-800"
                      alt={member.user.name}
                    />
                    {isMe && (
                      <div className="absolute -bottom-1 -right-1 bg-emerald-500 w-4 h-4 rounded-full border-2 border-dark-950"></div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-200 truncate">
                        {member.user.name}
                        {isMe && <span className="ml-2 text-xs font-normal text-slate-500">(You)</span>}
                      </p>
                    </div>
                    <p className="text-sm text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                      <FiMail className="w-3.5 h-3.5" />
                      {member.user.email}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    {canManageMembers && !isMe && member.role !== 'owner' ? (
                      <select
                        value={member.role}
                        onChange={(e) => handleUpdateRole(member.user._id, e.target.value)}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-full border bg-dark-900 focus:outline-none focus:ring-1 focus:ring-primary-500/50 appearance-none cursor-pointer ${roleColors[member.role]}`}
                      >
                        <option value="admin">Admin</option>
                        <option value="editor">Editor</option>
                        <option value="viewer">Viewer</option>
                      </select>
                    ) : (
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${roleColors[member.role]}`}>
                        <span className="flex items-center gap-1.5 capitalize">
                          {member.role === 'owner' && <FiShield />}
                          {member.role}
                        </span>
                      </span>
                    )}

                    {canManageMembers && !isMe && member.role !== 'owner' && (
                      <button 
                        onClick={() => handleRemoveMember(member.user._id)}
                        className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                        title="Remove member"
                      >
                        <FiTrash2 />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-dark-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-2xl font-bold mb-2">Invite Members</h2>
            <p className="text-sm text-slate-400 mb-6">Invite someone to collaborate in {currentWorkspace?.name}</p>
            
            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  autoFocus
                  className="input-field"
                  placeholder="colleague@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Role</label>
                <select
                  className="input-field bg-dark-950"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                >
                  <option value="viewer">Viewer (Can read only)</option>
                  <option value="editor">Editor (Can edit documents)</option>
                  <option value="admin">Admin (Can manage members)</option>
                </select>
              </div>
              
              <div className="flex gap-3 justify-end pt-4 mt-2">
                <button 
                  type="button" 
                  onClick={() => setShowInviteModal(false)} 
                  className="btn-secondary"
                  disabled={isInviting}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn-primary flex items-center gap-2"
                  disabled={isInviting}
                >
                  {isInviting ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : <FiUserPlus />}
                  Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
