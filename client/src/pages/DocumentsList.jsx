import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDocumentStore } from '../store/document.store';
import { FiFileText, FiPlus, FiMoreVertical, FiTrash2 } from 'react-icons/fi';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

export default function DocumentsList() {
  const { id } = useParams();
  const { documents, fetchDocuments, createDocument, deleteDocument, isLoading } = useDocumentStore();
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (id) fetchDocuments(id);
  }, [id, fetchDocuments]);

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      await createDocument(id, 'Untitled Document', '📄');
      // Toast notification or auto-navigate could go here
    } catch (err) {
      toast.error('Failed to create document');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (docId, e) => {
    e.preventDefault();
    if (window.confirm('Are you sure you want to delete this document?')) {
      try {
        await deleteDocument(docId);
        toast.success('Document deleted');
      } catch (err) {
        toast.error('Failed to delete document');
      }
    }
  };

  if (isLoading && documents.length === 0) {
    return (
      <div className="flex-1 flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
      <div className="max-w-6xl mx-auto w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Documents</h1>
            <p className="text-slate-400">Create, edit, and collaborate on documents in real-time.</p>
          </div>
          <button 
            onClick={handleCreate} 
            disabled={isCreating}
            className="btn-primary flex items-center gap-2"
          >
            {isCreating ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : <FiPlus />}
            New Document
          </button>
        </div>

        {documents.length === 0 ? (
          <div className="text-center py-24 glass-card rounded-2xl border-dashed border-2 border-white/10">
            <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FiFileText className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No documents yet</h3>
            <p className="text-slate-400 mb-6">Start writing immediately with your team.</p>
            <button onClick={handleCreate} className="btn-secondary">Create your first document</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {documents.map((doc, idx) => (
              <Link key={doc._id} to={`/workspace/${id}/docs/${doc._id}`}>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="glass-card hover:bg-dark-900/80 p-5 rounded-2xl h-full flex flex-col transition-all hover:-translate-y-1 hover:border-emerald-500/30 group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-xl">
                      {doc.emoji || '📄'}
                    </div>
                    <button 
                      onClick={(e) => handleDelete(doc._id, e)}
                      className="p-1.5 rounded-md hover:bg-red-500/20 text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                  <h3 className="font-semibold text-lg mb-1 truncate group-hover:text-emerald-400 transition-colors">{doc.title}</h3>
                  <div className="mt-auto pt-4 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <img 
                        src={doc.createdBy?.avatar || `https://ui-avatars.com/api/?name=${doc.createdBy?.name}&background=random`} 
                        alt="Author" 
                        className="w-5 h-5 rounded-full"
                      />
                      <span className="truncate max-w-[80px]">{doc.createdBy?.name}</span>
                    </div>
                    <span>{formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true })}</span>
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
