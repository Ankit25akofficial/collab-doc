import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { useTaskStore } from '../store/task.store';
import { useWorkspaceStore } from '../store/workspace.store';
import { FiPlus, FiAlertCircle, FiClock, FiCheckCircle } from 'react-icons/fi';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

const COLUMNS = [
  { id: 'todo', title: 'To Do', icon: <FiAlertCircle className="text-slate-400" />, border: 'border-slate-500/30' },
  { id: 'inprogress', title: 'In Progress', icon: <FiClock className="text-amber-400" />, border: 'border-amber-500/30' },
  { id: 'done', title: 'Done', icon: <FiCheckCircle className="text-emerald-400" />, border: 'border-emerald-500/30' },
];

const TaskCard = ({ task, index }) => {
  const [{ isDragging }, dragRef] = useDrag({
    type: 'TASK',
    item: { id: task._id, currentStatus: task.status },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const priorityColors = {
    low: 'bg-slate-500/20 text-slate-400',
    medium: 'bg-blue-500/20 text-blue-400',
    high: 'bg-red-500/20 text-red-400'
  };

  return (
    <div
      ref={dragRef}
      className={`glass-card p-4 rounded-xl cursor-grab active:cursor-grabbing mb-3 border border-white/5 hover:border-white/20 transition-all ${isDragging ? 'opacity-40 scale-95' : 'opacity-100 scale-100'}`}
    >
      <div className="flex gap-2 mb-2">
        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded flex-shrink-0 ${priorityColors[task.priority || 'medium']}`}>
          {task.priority || 'medium'}
        </span>
        {task.dueDate && (
          <span className="text-[10px] uppercase font-bold text-slate-400 bg-white/5 px-2 py-0.5 rounded ml-auto flex-shrink-0 truncate max-w-[90px]">
            {format(new Date(task.dueDate), 'MMM d, yy')}
          </span>
        )}
      </div>
      <h4 className="font-semibold text-sm mb-2 text-slate-200">{task.title}</h4>
      {task.description && <p className="text-xs text-slate-400 line-clamp-2 mb-4">{task.description}</p>}
      
      <div className="flex items-center justify-between mt-auto">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <FiCheckCircle /> {task.comments?.length || 0}
        </div>
        
        {task.assignee ? (
          <img 
            src={task.assignee.avatar || `https://ui-avatars.com/api/?name=${task.assignee.name}&background=random`} 
            alt={task.assignee.name}
            className="w-6 h-6 rounded-full border border-dark-900"
            title={task.assignee.name}
          />
        ) : (
          <div className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[10px] text-slate-500 border-dashed" title="Unassigned">
            ?
          </div>
        )}
      </div>
    </div>
  );
};

const BoardColumn = ({ column, tasks, onDrop }) => {
  const [{ isOver }, dropRef] = useDrop({
    accept: 'TASK',
    drop: (item) => {
      if (item.currentStatus !== column.id) onDrop(item.id, column.id);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  return (
    <div className="flex flex-col h-full min-w-[320px] max-w-[320px] bg-dark-950/50 rounded-2xl border border-white/5 overflow-hidden">
      <div className={`p-4 border-b border-white/5 bg-dark-900/50 flex items-center justify-between border-t-2 ${column.border}`}>
        <div className="flex items-center gap-2 font-semibold">
          {column.icon}
          <span>{column.title}</span>
        </div>
        <span className="bg-dark-800 text-xs font-bold px-2 py-1 rounded-full text-slate-400">
          {tasks.length}
        </span>
      </div>
      
      <div 
        ref={dropRef} 
        className={`flex-1 overflow-y-auto custom-scrollbar p-3 transition-colors ${isOver ? 'bg-primary-500/5' : ''}`}
      >
        {tasks.map((task, index) => (
          <TaskCard key={task._id} task={task} index={index} />
        ))}
        {tasks.length === 0 && !isOver && (
          <div className="h-24 border-2 border-dashed border-white/5 rounded-xl flex items-center justify-center text-sm text-slate-500">
            No tasks
          </div>
        )}
      </div>
    </div>
  );
};

export default function TaskBoard() {
  const { id: workspaceId } = useParams();
  const { tasks, fetchTasks, updateTaskStatus, createTask, isLoading } = useTaskStore();
  const { members } = useWorkspaceStore();
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'medium', assignee: '' });

  useEffect(() => {
    fetchTasks(workspaceId);
  }, [workspaceId, fetchTasks]);

  const handleDrop = (taskId, newStatus) => {
    updateTaskStatus(taskId, newStatus);
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    try {
      await createTask({ 
        ...newTask, 
        workspaceId,
        assignee: newTask.assignee || null 
      });
      setShowCreateModal(false);
      setNewTask({ title: '', description: '', priority: 'medium', assignee: '' });
    } catch (err) {
      console.error(err);
    }
  };

  if (isLoading && tasks.length === 0) {
    return (
      <div className="flex-1 flex justify-center py-20 bg-dark-950">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="flex-1 flex flex-col h-full bg-dark-950 text-white overflow-hidden">
        {/* Header */}
        <header className="h-16 px-6 border-b border-white/5 flex items-center justify-between flex-shrink-0 bg-dark-950">
          <div>
            <h2 className="text-xl font-bold">Task Board</h2>
            <p className="text-xs text-slate-400">Manage and track your team's progress</p>
          </div>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn-primary flex items-center gap-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 shadow-amber-500/20"
          >
            <FiPlus /> New Task
          </button>
        </header>

        {/* Board */}
        <div className="flex-1 overflow-x-auto overflow-y-hidden p-6 custom-scrollbar">
          <div className="flex gap-6 h-full items-start">
            {COLUMNS.map(column => (
              <BoardColumn
                key={column.id}
                column={column}
                tasks={tasks.filter(t => t.status === column.id)}
                onDrop={handleDrop}
              />
            ))}
          </div>
        </div>

        {/* Create Task Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-dark-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-dark-900 border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl"
            >
              <h2 className="text-2xl font-bold mb-6">Create New Task</h2>
              <form onSubmit={handleCreateTask} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Task Title <span className="text-red-400">*</span></label>
                  <input
                    type="text"
                    required
                    autoFocus
                    className="input-field"
                    placeholder="e.g. Design Landing Page"
                    value={newTask.title}
                    onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
                  <textarea
                    className="input-field min-h-[100px] resize-none"
                    placeholder="Add more details..."
                    value={newTask.description}
                    onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Priority</label>
                    <select
                      className="input-field bg-dark-950"
                      value={newTask.priority}
                      onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Assignee</label>
                    <select
                      className="input-field bg-dark-950"
                      value={newTask.assignee}
                      onChange={(e) => setNewTask({ ...newTask, assignee: e.target.value })}
                    >
                      <option value="">Unassigned</option>
                      {members.map(m => (
                        <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-white/10">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 shadow-amber-500/20">
                    Create Task
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </div>
    </DndProvider>
  );
}
