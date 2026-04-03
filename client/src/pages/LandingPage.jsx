import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/auth.store';
import { FiUsers, FiFileText, FiMessageSquare, FiCheckSquare } from 'react-icons/fi';

export default function LandingPage() {
  const { isAuthenticated } = useAuthStore();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const features = [
    { icon: <FiFileText className="w-6 h-6" />, title: 'Real-Time Docs', desc: 'Collaborate live like Google Docs with rich text formatting.' },
    { icon: <FiMessageSquare className="w-6 h-6" />, title: 'Team Chat', desc: 'Communicate effortlessly securely within your workspaces.' },
    { icon: <FiCheckSquare className="w-6 h-6" />, title: 'Task Boards', desc: 'Organize work into Kanban boards, assign tasks and set due dates.' },
    { icon: <FiUsers className="w-6 h-6" />, title: 'Workspaces', desc: 'Custom roles, invites, and isolated environments for any project.' },
  ];

  return (
    <div className="min-h-screen bg-dark-950 text-white overflow-hidden relative">
      {/* Background gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary-600/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/20 blur-[120px] rounded-full pointer-events-none" />
      
      <nav className="container mx-auto px-6 py-6 flex items-center justify-between relative z-10 border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center font-bold text-lg">C</div>
          <span className="text-xl font-bold tracking-tight">CollabSpace</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-slate-300 hover:text-white font-medium transition-colors">Log In</Link>
          <Link to="/signup" className="btn-primary">Get Started</Link>
        </div>
      </nav>

      <main className="container mx-auto px-6 pt-20 pb-32 relative z-10 flex flex-col items-center justify-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-400 text-sm font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse"></span>
            The Ultimate Workspace
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-8 leading-tight">
            Work faster, together in <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-indigo-400">
              One Unified Platform
            </span>
          </h1>
          <p className="text-lg md:text-xl text-slate-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            Notion meets Slack. Google Docs meets Trello. Everything your team needs to plan, build, and ship — organized in real-time workspaces.
          </p>
          <div className="flexflex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/signup" className="btn-primary text-lg px-8 py-4">Start for free</Link>
            <a href="#features" className="btn-secondary text-lg px-8 py-4 mt-4 sm:mt-0">See how it works</a>
          </div>
        </motion.div>

        {/* Feature Grid */}
        <div id="features" className="w-full max-w-5xl mt-32 grid grid-cols-1 md:grid-cols-2 gap-6">
          {features.map((feature, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="glass-card p-6 rounded-2xl flex gap-4 text-left hover:bg-dark-900/80 transition-colors"
            >
              <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center text-primary-400">
                {feature.icon}
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-slate-400 leading-relaxed">{feature.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
}
