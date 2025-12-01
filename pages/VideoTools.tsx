
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { GeminiService } from '../services/geminiService';
import { Button, Input, Select, Card } from '../components/UI';
import { Video, Film, Mic, Upload, X, Sparkles, Library, Layers, ArrowLeft, ArrowRight, Trash2, Play } from 'lucide-react';
import { ToolType, FileItem } from '../types';

export default function VideoTools() {
  const { user, addFile, addLog, t, files } = useApp();
  const [activeTab, setActiveTab] = useState<'generate' | 'timeline'>('generate');
  
  // Generation State
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [aspect, setAspect] = useState('16:9');
  const [duration, setDuration] = useState('6');
  const [resolution, setResolution] = useState('720p');
  const [useMusic, setUseMusic] = useState(false);
  const [startImage, setStartImage] = useState<string | null>(null);
  const [endImage, setEndImage] = useState<string | null>(null);

  // Timeline State
  const [timeline, setTimeline] = useState<FileItem[]>([]);
  const [timelinePreviewUrl, setTimelinePreviewUrl] = useState<string | null>(null);

  // Library Modal State
  const [showLibModal, setShowLibModal] = useState(false);
  const [libSelectMode, setLibSelectMode] = useState<'start' | 'end' | 'timeline'>('start');

  const service = new GeminiService(user?.apiKey || '');

  const aspectRatios = [
    { label: t('landscape'), value: '16:9' },
    { label: t('portrait'), value: '9:16' },
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'start' | 'end') => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (type === 'start') setStartImage(ev.target?.result as string);
        else setEndImage(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const openLibraryModal = (mode: 'start' | 'end' | 'timeline') => {
      setLibSelectMode(mode);
      setShowLibModal(true);
  };

  const handleLibrarySelect = (file: FileItem) => {
      if (file.type === 'image' && libSelectMode !== 'timeline') {
          if (libSelectMode === 'start') setStartImage(file.url);
          else if (libSelectMode === 'end') setEndImage(file.url);
          setShowLibModal(false);
      } else if (file.type === 'video' && libSelectMode === 'timeline') {
          setTimeline(prev => [...prev, file]);
          setShowLibModal(false);
      }
  };

  const handleEnhancePrompt = async () => {
      if (!prompt) return;
      setEnhancing(true);
      try {
          const enhanced = await service.enhancePrompt(prompt);
          setPrompt(enhanced);
      } catch(e) {
          console.error(e);
      } finally {
          setEnhancing(false);
      }
  };

  const handleGenerate = async () => {
    if (!prompt && !startImage) {
        alert("Please provide a text prompt or a starting image.");
        return;
    }

    // Check for Veo specific key requirement
    const aiStudio = (window as any).aistudio;
    if (!user?.apiKey && aiStudio) {
        const hasKey = await aiStudio.hasSelectedApiKey();
        if (!hasKey) {
            try { await aiStudio.openSelectKey(); } catch (e) {}
        }
    } else if (!user?.apiKey) {
        alert("Video generation requires a valid API Key.");
        return;
    }

    setLoading(true);
    setStatusMsg(t('rendering'));
    const startTime = Date.now();

    try {
      setStatusMsg('Submitting to Veo render farm...');
      
      let finalPrompt = prompt;
      if (useMusic) finalPrompt += " (with background music/sound)";
      
      const uri = await service.generateVideo(
          finalPrompt, 
          parseInt(duration), 
          aspect, 
          resolution,
          startImage || undefined,
          endImage || undefined
      );
      
      setStatusMsg('Downloading video...');
      
      const effectiveKey = user?.apiKey || process.env.API_KEY || '';
      const fetchUrl = `${uri}&key=${effectiveKey}`;

      const response = await fetch(fetchUrl);
      if (!response.ok) throw new Error("Failed to download generated video content");
      const blob = await response.blob();
      
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      
      reader.onloadend = () => {
          const base64data = reader.result as string;
          setVideoUrl(base64data);

          addFile({
            id: crypto.randomUUID(),
            name: `video_${Date.now()}.mp4`,
            type: 'video',
            url: base64data,
            createdAt: Date.now(),
            folderId: null,
          });
          
          setLoading(false);
          setStatusMsg('');
          
          addLog({
            id: crypto.randomUUID(),
            timestamp: Date.now(),
            tool: ToolType.VIDEO_GEN,
            status: 'success',
            details: `Generated video: ${prompt} (${resolution}, ${duration}s)`,
            latencyMs: Date.now() - startTime
          });
      };

    } catch (e: any) {
      setLoading(false);
      setStatusMsg('');
      if (e.message && (e.message.includes("Requested entity was not found") || e.message.includes("404"))) {
          const aiStudio = (window as any).aistudio;
          if (aiStudio && !user?.apiKey) {
               try { await aiStudio.openSelectKey(); } catch (keyErr) {}
               alert("Please select a valid paid API Key for Veo video generation to proceed.");
          } else {
              alert("Video Generation Error: API Key invalid or Project not found (404).");
          }
      } else {
          alert("Video Error: " + e.message);
      }
    }
  };

  // --- TIMELINE LOGIC ---
  const removeFromTimeline = (idx: number) => {
      setTimeline(prev => prev.filter((_, i) => i !== idx));
  };

  const moveClip = (idx: number, direction: 'left' | 'right') => {
      const newTimeline = [...timeline];
      if (direction === 'left' && idx > 0) {
          [newTimeline[idx], newTimeline[idx - 1]] = [newTimeline[idx - 1], newTimeline[idx]];
      } else if (direction === 'right' && idx < newTimeline.length - 1) {
          [newTimeline[idx], newTimeline[idx + 1]] = [newTimeline[idx + 1], newTimeline[idx]];
      }
      setTimeline(newTimeline);
  };

  const handleRenderTimeline = async () => {
      if (timeline.length < 1) return;
      setLoading(true);
      setStatusMsg(t('renderingTimeline'));

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const videoPlayer = document.createElement('video');
      videoPlayer.autoplay = true;
      videoPlayer.muted = true; // Required for auto-play in some contexts
      videoPlayer.crossOrigin = "anonymous";

      if (!ctx) {
          alert("Canvas context failed");
          setLoading(false);
          return;
      }

      // Determine dimensions from first video or default
      canvas.width = 1280; 
      canvas.height = 720;

      const stream = canvas.captureStream(30); // 30 FPS
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
      const chunks: Blob[] = [];

      mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.start();

      try {
          for (const clip of timeline) {
              await new Promise<void>((resolve, reject) => {
                  videoPlayer.src = clip.url;
                  
                  videoPlayer.onloadedmetadata = () => {
                      // Optionally adjust canvas size here if needed
                  };

                  const drawFrame = () => {
                      if (videoPlayer.paused || videoPlayer.ended) return;
                      ctx.drawImage(videoPlayer, 0, 0, canvas.width, canvas.height);
                      requestAnimationFrame(drawFrame);
                  };

                  videoPlayer.onplay = () => {
                      drawFrame();
                  };

                  videoPlayer.onended = () => {
                      resolve();
                  };

                  videoPlayer.onerror = (e) => {
                      console.error("Video Error", e);
                      resolve(); // Skip broken clips
                  };

                  videoPlayer.play().catch(e => {
                      console.error("Play error", e);
                      resolve();
                  });
              });
          }

          mediaRecorder.stop();
          
          await new Promise<void>((resolve) => {
              mediaRecorder.onstop = () => resolve();
          });

          const blob = new Blob(chunks, { type: 'video/webm' });
          const reader = new FileReader();
          reader.readAsDataURL(blob);
          reader.onloadend = () => {
              const base64 = reader.result as string;
              setVideoUrl(base64); // Show preview
              
              addFile({
                  id: crypto.randomUUID(),
                  name: `montage_${Date.now()}.webm`,
                  type: 'video',
                  url: base64,
                  createdAt: Date.now(),
                  folderId: null
              });
              
              setLoading(false);
              setStatusMsg('');
              alert("Montage created and saved to library!");
          };

      } catch (e: any) {
          console.error(e);
          setLoading(false);
          alert("Rendering failed: " + e.message);
      }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full relative">
      <div className="lg:col-span-1 space-y-6 overflow-y-auto pr-2 max-h-full">
        
        {/* TAB SWITCHER */}
        <Card className="p-1">
            <div className="flex">
                <button
                    onClick={() => setActiveTab('generate')}
                    className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 rounded-lg transition-colors ${
                        activeTab === 'generate' ? 'bg-white dark:bg-slate-800 text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                >
                    <Film size={16} /> {t('videoGenTitle')}
                </button>
                <button
                    onClick={() => setActiveTab('timeline')}
                    className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 rounded-lg transition-colors ${
                        activeTab === 'timeline' ? 'bg-white dark:bg-slate-800 text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    }`}
                >
                    <Layers size={16} /> {t('montage')}
                </button>
            </div>
        </Card>

        <Card className="p-6 space-y-6">
           {activeTab === 'generate' ? (
               <>
                   {/* GENERATE TAB CONTENT */}
                   <div className="flex items-center gap-2 mb-4 text-primary-600">
                     <Film /> <h3 className="font-semibold">{t('videoGenTitle')}</h3>
                   </div>
                   
                   <div className="space-y-4">
                     {/* ... (Existing Generate UI Inputs) ... */}
                     <div className="space-y-1 relative">
                         <label className="text-sm font-medium text-slate-600 dark:text-slate-400">{t('videoDescLabel')}</label>
                         <div className="relative">
                            <textarea 
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-slate-900 dark:text-white min-h-[80px] text-sm resize-none"
                                placeholder="A cybernetic cat running through neon rain..."
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                            />
                            <button 
                                onClick={handleEnhancePrompt} 
                                disabled={enhancing || !prompt}
                                className="absolute bottom-2 right-2 p-1.5 bg-white dark:bg-slate-700 text-purple-500 hover:text-purple-600 rounded shadow-sm border border-slate-200 dark:border-slate-600 disabled:opacity-50"
                                title={t('enhancePrompt')}
                            >
                                <Sparkles size={16} className={enhancing ? 'animate-spin' : ''}/>
                            </button>
                         </div>
                     </div>

                     <div className="grid grid-cols-2 gap-4">
                       <Select 
                         label={t('aspectRatio')}
                         options={aspectRatios} 
                         value={aspect} 
                         onChange={(e: any) => setAspect(e.target.value)}
                       />
                       <Select 
                         label={t('duration')}
                         options={[
                           {label: `4 ${t('seconds')}`, value: '4'},
                           {label: `6 ${t('seconds')}`, value: '6'},
                           {label: `8 ${t('seconds')}`, value: '8'}
                         ]} 
                         value={duration} 
                         onChange={(e: any) => setDuration(e.target.value)}
                       />
                       <Select 
                         label={t('resolution')}
                         options={[
                            { label: '720p', value: '720p' },
                            { label: '1080p', value: '1080p' }
                         ]} 
                         value={resolution} 
                         onChange={(e: any) => setResolution(e.target.value)}
                       />
                     </div>

                     {/* Start/End Frames */}
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                           <div className="flex justify-between items-center mb-1">
                              <label className="text-sm font-medium text-slate-600 dark:text-slate-400">{t('firstFrame')}</label>
                              <button onClick={() => openLibraryModal('start')} className="text-xs text-primary-600 flex items-center gap-1 hover:underline">
                                <Library size={12} /> {t('selectFromLib')}
                              </button>
                           </div>
                           <div className="relative aspect-video border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden hover:border-primary-500 transition-colors group">
                              {startImage ? (
                                  <>
                                    <img src={startImage} className="w-full h-full object-cover" />
                                    <button onClick={() => setStartImage(null)} className="absolute top-1 right-1 bg-black/50 hover:bg-red-500 text-white rounded-full p-1"><X size={12} /></button>
                                  </>
                              ) : (
                                  <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer text-slate-400 hover:text-primary-500">
                                     <Upload size={20} className="mb-1"/><span className="text-[10px]">{t('clickToUpload')}</span>
                                     <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'start')} />
                                  </label>
                              )}
                           </div>
                        </div>
                        <div className="space-y-1">
                           <div className="flex justify-between items-center mb-1">
                              <label className="text-sm font-medium text-slate-600 dark:text-slate-400">{t('lastFrame')}</label>
                              <button onClick={() => openLibraryModal('end')} className="text-xs text-primary-600 flex items-center gap-1 hover:underline">
                                <Library size={12} /> {t('selectFromLib')}
                              </button>
                           </div>
                           <div className="relative aspect-video border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden hover:border-primary-500 transition-colors group">
                              {endImage ? (
                                  <>
                                    <img src={endImage} className="w-full h-full object-cover" />
                                    <button onClick={() => setEndImage(null)} className="absolute top-1 right-1 bg-black/50 hover:bg-red-500 text-white rounded-full p-1"><X size={12} /></button>
                                  </>
                              ) : (
                                  <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer text-slate-400 hover:text-primary-500">
                                     <Upload size={20} className="mb-1"/><span className="text-[10px]">{t('clickToUpload')}</span>
                                     <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'end')} />
                                  </label>
                              )}
                           </div>
                        </div>
                     </div>

                     <div className="flex flex-col gap-3 pt-2">
                        <label className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                           <input type="checkbox" checked={useMusic} onChange={(e) => setUseMusic(e.target.checked)} className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"/> 
                           <span className="text-sm font-medium dark:text-slate-200">{t('backgroundMusic')}</span>
                        </label>
                     </div>
                   </div>

                   <Button onClick={handleGenerate} disabled={loading} className="w-full" icon={Video}>
                     {loading ? t('rendering') : t('genVideoBtn')}
                   </Button>
               </>
           ) : (
               <>
                   {/* TIMELINE TAB CONTENT */}
                   <div className="flex justify-between items-center mb-4">
                       <h3 className="font-semibold flex items-center gap-2"><Layers size={18}/> {t('timeline')}</h3>
                       <Button size="sm" variant="secondary" onClick={() => openLibraryModal('timeline')} icon={Library}>{t('addClip')}</Button>
                   </div>

                   <div className="space-y-3 max-h-[400px] overflow-y-auto">
                       {timeline.length === 0 && (
                           <div className="text-center py-8 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-slate-400">
                               <Film size={24} className="mx-auto mb-2 opacity-50"/>
                               <p>No clips added. Add from library.</p>
                           </div>
                       )}
                       {timeline.map((clip, idx) => (
                           <div key={idx} className="bg-slate-50 dark:bg-slate-800 p-2 rounded-lg flex items-center gap-3 border border-slate-200 dark:border-slate-700 group">
                               <div className="w-12 h-12 bg-black rounded overflow-hidden flex-shrink-0">
                                   <video src={clip.url} className="w-full h-full object-cover" />
                               </div>
                               <div className="flex-1 min-w-0">
                                   <p className="text-sm font-medium truncate dark:text-slate-200">{clip.name}</p>
                                   <p className="text-xs text-slate-500">Video Clip</p>
                               </div>
                               <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                   <button onClick={() => moveClip(idx, 'left')} disabled={idx === 0} className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded disabled:opacity-30"><ArrowLeft size={14}/></button>
                                   <button onClick={() => moveClip(idx, 'right')} disabled={idx === timeline.length - 1} className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded disabled:opacity-30"><ArrowRight size={14}/></button>
                                   <button onClick={() => removeFromTimeline(idx)} className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"><Trash2 size={14}/></button>
                               </div>
                           </div>
                       ))}
                   </div>

                   <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                        <Button onClick={handleRenderTimeline} disabled={loading || timeline.length === 0} className="w-full">
                            {loading ? t('renderingTimeline') : t('renderTimeline')}
                        </Button>
                   </div>
               </>
           )}
           
           {loading && <p className="text-xs text-center text-primary-600 animate-pulse">{statusMsg}</p>}
        </Card>

        {activeTab === 'generate' && (
            <Card className="p-6 opacity-60 pointer-events-none">
                <h3 className="font-semibold mb-4 flex gap-2"><Mic size={18}/> Audio / Editing</h3>
                <p className="text-sm text-slate-500">{t('videoBeta')}</p>
            </Card>
        )}
      </div>

      <div className="lg:col-span-2">
        <Card className="h-full min-h-[500px] flex items-center justify-center bg-black rounded-xl overflow-hidden shadow-2xl">
          {videoUrl ? (
            <video 
              src={videoUrl} 
              controls 
              autoPlay 
              loop 
              className="w-full h-full object-contain"
            />
          ) : (
             <div className="text-center text-slate-500">
                <Film className="w-20 h-20 mx-auto mb-4 opacity-20" />
                <p>{t('videoPreview')}</p>
             </div>
          )}
        </Card>
      </div>

      {/* Library Selection Modal */}
      {showLibModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in">
           <Card className="w-full max-w-2xl h-[600px] flex flex-col p-6 shadow-2xl relative">
              <button 
                onClick={() => setShowLibModal(false)}
                className="absolute top-4 right-4 p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"
              >
                <X size={20} />
              </button>
              <h3 className="text-xl font-bold mb-4 dark:text-white">
                  {t('selectFromLib')} 
                  <span className="text-sm font-normal text-slate-500 ml-2">
                      ({libSelectMode === 'timeline' ? 'Select Video Clips' : (libSelectMode === 'start' ? t('firstFrame') : t('lastFrame'))})
                  </span>
              </h3>
              <div className="flex-1 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 gap-4 p-2">
                 {files.filter(f => libSelectMode === 'timeline' ? f.type === 'video' : f.type === 'image').map(file => (
                   <div 
                     key={file.id} 
                     onClick={() => handleLibrarySelect(file)}
                     className="aspect-square bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden cursor-pointer hover:ring-2 ring-primary-500 relative group"
                   >
                     {file.type === 'image' ? (
                         <img src={file.url} className="w-full h-full object-cover" />
                     ) : (
                         <div className="w-full h-full flex items-center justify-center bg-slate-900">
                             <Video className="text-slate-500" />
                         </div>
                     )}
                     <div className="absolute bottom-0 w-full bg-black/60 p-1">
                       <p className="text-xs text-white truncate">{file.name}</p>
                     </div>
                     {libSelectMode === 'timeline' && (
                         <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                             <Play className="text-white fill-white"/>
                         </div>
                     )}
                   </div>
                 ))}
                 {files.filter(f => libSelectMode === 'timeline' ? f.type === 'video' : f.type === 'image').length === 0 && (
                   <div className="col-span-full text-center text-slate-500 py-12">
                     No matching files found in library.
                   </div>
                 )}
              </div>
           </Card>
        </div>
      )}
    </div>
  );
}
