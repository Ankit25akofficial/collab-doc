import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useFileStore } from '../store/file.store';
import { FiUploadCloud, FiFile, FiImage, FiFileText, FiDownload, FiTrash2, FiVideo, FiMusic } from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

export default function FilesPage() {
  const { id: workspaceId } = useParams();
  const { files, fetchFiles, uploadFile, deleteFile, isLoading, isUploading } = useFileStore();
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    fetchFiles(workspaceId);
  }, [workspaceId, fetchFiles]);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  const handleFiles = async (filesList) => {
    // Only handling single file for simplicity in this demo, but easy to scale to multiple
    const file = filesList[0];
    
    // Check size limit (e.g. 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File exceeds 10MB limit');
      return;
    }

    try {
      await uploadFile(workspaceId, file);
      toast.success('File uploaded successfully');
    } catch (err) {
      toast.error('Failed to upload file');
    }
  };

  const handleDelete = async (fileId) => {
    if (window.confirm('Are you sure you want to delete this file?')) {
      try {
        await deleteFile(fileId);
        toast.success('File deleted');
      } catch (err) {
        toast.error('Failed to delete file');
      }
    }
  };

  const getFileIcon = (fileType, fileUrl) => {
    if (fileType.includes('image')) {
      return (
        <div className="w-12 h-12 rounded-lg bg-dark-800 overflow-hidden flex-shrink-0 border border-white/10 group-hover:border-primary-500/50 transition-colors">
          <img src={fileUrl} alt="Preview" className="w-full h-full object-cover" />
        </div>
      );
    }
    
    let Icon = FiFile;
    let bgColor = 'bg-slate-500/10 text-slate-400';
    
    if (fileType.includes('pdf') || fileType.includes('document')) {
      Icon = FiFileText;
      bgColor = 'bg-blue-500/10 text-blue-400';
    } else if (fileType.includes('video')) {
      Icon = FiVideo;
      bgColor = 'bg-purple-500/10 text-purple-400';
    } else if (fileType.includes('audio')) {
      Icon = FiMusic;
      bgColor = 'bg-amber-500/10 text-amber-400';
    }

    return (
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-xl flex-shrink-0 border border-transparent group-hover:border-primary-500/30 transition-colors ${bgColor}`}>
        <Icon />
      </div>
    );
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-8 bg-dark-950 text-white flex flex-col items-center">
      <div className="max-w-4xl w-full">
        <header className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Files</h1>
          <p className="text-slate-400">Upload and share files with your workspace team.</p>
        </header>

        {/* Upload Zone */}
        <div 
          className={`relative mb-10 border-2 border-dashed rounded-2xl p-10 text-center transition-all bg-dark-900/50 ${
            dragActive 
              ? 'border-primary-500 bg-primary-500/10' 
              : 'border-white/10 hover:border-white/20 hover:bg-dark-900'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/5 shadow-inner">
            <FiUploadCloud className={`w-8 h-8 ${dragActive ? 'text-primary-400' : 'text-slate-400'}`} />
          </div>
          <h3 className="text-lg font-semibold mb-1">Drag & drop your files here</h3>
          <p className="text-sm text-slate-400 mb-6">PDF, Images, Videos up to 10MB</p>
          
          <button 
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary"
          >
            {isUploading ? 'Uploading...' : 'Browse Files'}
          </button>

          {isUploading && (
            <div className="absolute bottom-0 left-0 h-1 bg-primary-500 rounded-b-2xl animate-pulse w-full"></div>
          )}
        </div>

        {/* Files List */}
        <div className="glass-card rounded-2xl border border-white/5 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/5 bg-dark-900/50 flex justify-between items-center">
            <h3 className="font-semibold">Recent Files</h3>
            <span className="text-xs font-bold bg-white/10 px-2 py-1 rounded text-slate-300">
              {files.length} items
            </span>
          </div>
          
          {isLoading && files.length === 0 ? (
            <div className="py-20 flex justify-center">
              <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : files.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              No files uploaded yet. Be the first to share something!
            </div>
          ) : (
            <ul className="divide-y divide-white/5">
              {files.map((file, idx) => (
                <motion.li 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  key={file._id} 
                  className="flex items-center gap-4 p-4 hover:bg-white/5 transition-colors group"
                >
                  {getFileIcon(file.type, file.url)}
                  
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-slate-200 truncate group-hover:text-primary-400 transition-colors">
                      {file.name}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                      <span>{formatSize(file.size)}</span>
                      <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                      <span>{formatDistanceToNow(new Date(file.createdAt), { addSuffix: true })}</span>
                      <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                      <div className="flex items-center gap-1.5">
                        <img 
                          src={file.uploadedBy?.avatar || `https://ui-avatars.com/api/?name=${file.uploadedBy?.name}&background=random`} 
                          alt="Av" 
                          className="w-4 h-4 rounded-full"
                        />
                        <span>{file.uploadedBy?.name}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <a 
                      href={file.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="p-2 hover:bg-white/10 rounded text-slate-400 hover:text-white transition-colors"
                      title="Download"
                    >
                      <FiDownload />
                    </a>
                    <button 
                      onClick={() => handleDelete(file._id)}
                      className="p-2 hover:bg-red-500/20 rounded text-slate-400 hover:text-red-400 transition-colors"
                      title="Delete"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </motion.li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
