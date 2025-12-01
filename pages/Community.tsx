
import React from 'react';
import { useApp } from '../context/AppContext';
import { Card, Button } from '../components/UI';
import { Heart, Download, User as UserIcon, RefreshCw, X, Maximize2 } from 'lucide-react';
import { useState } from 'react';

export default function Community() {
  const { communityFiles, syncCommunity, t } = useApp();
  const [previewFile, setPreviewFile] = useState<any>(null);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-pink-500 to-violet-500 bg-clip-text text-transparent">{t('explore')}</h2>
            <p className="text-slate-500 text-sm">Discover creations from the Nebula AI community.</p>
        </div>
        <Button variant="secondary" icon={RefreshCw} onClick={syncCommunity}>Refresh</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {communityFiles.map((file) => (
          <div key={file.id} className="group relative bg-white dark:bg-slate-900 rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all border border-slate-200 dark:border-slate-800">
            <div 
                className="aspect-square bg-slate-100 dark:bg-slate-800 relative overflow-hidden cursor-pointer"
                onClick={() => setPreviewFile(file)}
            >
              {file.type === 'image' ? (
                <img src={file.url} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
              ) : (
                <video src={file.url} className="w-full h-full object-cover" />
              )}
              
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                 <div className="flex justify-between items-end">
                    <div>
                        <p className="text-white font-medium truncate">{file.name}</p>
                        <p className="text-xs text-slate-300 flex items-center gap-1">
                            <UserIcon size={10} /> {file.ownerId?.split('@')[0] || 'Anonymous'}
                        </p>
                    </div>
                    <button className="p-2 bg-white/20 hover:bg-white/40 rounded-full text-white backdrop-blur-sm">
                        <Maximize2 size={16} />
                    </button>
                 </div>
              </div>
            </div>
          </div>
        ))}
        
        {communityFiles.length === 0 && (
            <div className="col-span-full py-20 text-center text-slate-400">
                <p>No community posts yet. Be the first to share!</p>
            </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 animate-in fade-in">
           <button onClick={() => setPreviewFile(null)} className="absolute top-4 right-4 text-white p-2 hover:bg-white/10 rounded-full">
             <X size={24} />
           </button>
           <div className="max-w-4xl w-full max-h-[90vh] bg-white dark:bg-slate-900 rounded-xl overflow-hidden flex flex-col md:flex-row">
              <div className="flex-1 bg-black flex items-center justify-center">
                 {previewFile.type === 'image' ? (
                    <img src={previewFile.url} className="max-w-full max-h-[80vh] object-contain" />
                 ) : (
                    <video src={previewFile.url} controls className="max-w-full max-h-[80vh]" />
                 )}
              </div>
              <div className="w-full md:w-80 p-6 flex flex-col">
                 <h3 className="font-bold text-lg dark:text-white mb-2">{previewFile.name}</h3>
                 <div className="flex items-center gap-2 mb-6">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-xs">
                        {previewFile.ownerId?.[0].toUpperCase()}
                    </div>
                    <div>
                        <p className="text-sm font-medium dark:text-slate-200">{previewFile.ownerId}</p>
                        <p className="text-xs text-slate-500">{new Date(previewFile.createdAt).toLocaleDateString()}</p>
                    </div>
                 </div>
                 
                 <div className="mt-auto space-y-2">
                    <Button className="w-full" icon={Download} onClick={() => {
                        const a = document.createElement('a');
                        a.href = previewFile.url;
                        a.download = previewFile.name;
                        a.click();
                    }}>Download</Button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
