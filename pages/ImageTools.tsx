
import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { GeminiService } from '../services/geminiService';
import { Button, Input, Select, Card, Badge } from '../components/UI';
import { Wand2, Layers, Eraser, Download, Save, Image as LucideImage, Plus, Trash2, Library, X, Sparkles } from 'lucide-react';
import { ToolType, Layer, FileItem } from '../types';

export default function ImageTools() {
  const { user, addFile, addLog, t, files } = useApp();
  const [activeTab, setActiveTab] = useState<'generate' | 'edit' | 'merge'>('generate');
  const [loading, setLoading] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  
  // Shared State (Settings apply to all tools now)
  const [imageSize, setImageSize] = useState('1K');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  
  // Generation State
  const [genPrompt, setGenPrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  // Edit State
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [editPreview, setEditPreview] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');

  // Merge State
  const [layers, setLayers] = useState<Layer[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [mergePrompt, setMergePrompt] = useState('');
  
  // Library Modal State
  const [showLibModal, setShowLibModal] = useState(false);
  const [libSelectMode, setLibSelectMode] = useState<'merge' | 'edit'>('merge');

  const service = new GeminiService(user?.apiKey || '');

  const imageSizes = [
    { label: '1K', value: '1K' },
    { label: '2K', value: '2K' },
    { label: '4K', value: '4K' },
  ];

  const aspectRatios = [
    { label: t('square'), value: '1:1' },
    { label: t('landscape'), value: '16:9' },
    { label: t('portrait'), value: '9:16' },
    { label: t('wide'), value: '4:3' },
    { label: t('tall'), value: '3:4' },
  ];

  const blendModes = [
    { label: t('normal'), value: 'source-over' },
    { label: t('multiply'), value: 'multiply' },
    { label: t('screen'), value: 'screen' },
    { label: t('overlay'), value: 'overlay' },
    { label: t('darken'), value: 'darken' },
    { label: t('lighten'), value: 'lighten' },
  ];

  // Canvas Dimensions Helper
  const getCanvasSize = () => {
    const base = 1024;
    switch(aspectRatio) {
      case '16:9': return { width: base, height: Math.round(base * 9 / 16) };
      case '9:16': return { width: Math.round(base * 9 / 16), height: base };
      case '4:3': return { width: base, height: Math.round(base * 3 / 4) };
      case '3:4': return { width: Math.round(base * 3 / 4), height: base };
      case '1:1': 
      default: return { width: base, height: base };
    }
  };

  const handleEnhancePrompt = async () => {
      if (!genPrompt) return;
      setEnhancing(true);
      try {
          const enhanced = await service.enhancePrompt(genPrompt);
          setGenPrompt(enhanced);
      } catch(e) {
          console.error(e);
      } finally {
          setEnhancing(false);
      }
  };

  const handleGenerate = async () => {
    if (!genPrompt) return;
    setLoading(true);
    const startTime = Date.now();
    try {
      const result = await service.generateImage(genPrompt, imageSize, aspectRatio);
      setGeneratedImage(result);
      
      addLog({
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        tool: ToolType.IMAGE_GEN,
        status: 'success',
        details: `Generated: ${genPrompt.substring(0, 30)}... (${aspectRatio}, ${imageSize})`,
        latencyMs: Date.now() - startTime
      });
      
      // Auto save to library
      addFile({
        id: crypto.randomUUID(),
        name: `gen_${Date.now()}.png`,
        type: 'image',
        url: result,
        createdAt: Date.now(),
        folderId: null,
      });

    } catch (error: any) {
      alert("Generation failed: " + error.message);
      addLog({
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        tool: ToolType.IMAGE_GEN,
        status: 'error',
        details: error.message,
        latencyMs: Date.now() - startTime
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setEditImageFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => setEditPreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleEdit = async () => {
    if (!editPreview || !editPrompt) return;
    setLoading(true);
    const startTime = Date.now();
    try {
      const result = await service.editImage(editPreview, editPrompt, imageSize, aspectRatio);
      setGeneratedImage(result); // Reuse display area
      
       addFile({
        id: crypto.randomUUID(),
        name: `edit_${Date.now()}.png`,
        type: 'image',
        url: result,
        createdAt: Date.now(),
        folderId: null,
      });
       addLog({
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        tool: ToolType.IMAGE_EDIT,
        status: 'success',
        details: `Edited image`,
        latencyMs: Date.now() - startTime
      });
    } catch (e: any) {
      alert("Edit failed: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  // Merge Logic
  const addLayerFromUrl = (url: string, name: string) => {
    const newLayer: Layer = {
      id: crypto.randomUUID(),
      src: url,
      name: name,
      opacity: 1,
      blendMode: 'source-over',
      x: 0,
      y: 0,
      scale: 1
    };
    setLayers(prev => [...prev, newLayer]);
    setSelectedLayerId(newLayer.id);
  }

  const handleMergeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (ev) => {
        addLayerFromUrl(ev.target?.result as string, `Layer ${layers.length + 1}`);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLibrarySelect = (file: FileItem) => {
    if (file.type === 'image') {
       if (libSelectMode === 'merge') {
         addLayerFromUrl(file.url, file.name);
       } else {
         // Edit Mode
         setEditPreview(file.url);
         // We assume library files are data URLs or accessible URLs
       }
       setShowLibModal(false);
    }
  };

  const openLibraryModal = (mode: 'merge' | 'edit') => {
      setLibSelectMode(mode);
      setShowLibModal(true);
  };

  useEffect(() => {
    if (activeTab === 'merge' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const renderCanvas = async () => {
        // 1. Clear Canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffffff'; // White background
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 2. Load all images concurrently
        const imagePromises = layers.map(layer => {
            return new Promise<{ img: HTMLImageElement, layer: Layer }>((resolve, reject) => {
                const img = new Image();
                img.crossOrigin = "anonymous"; // Try to enable CORS for saving
                img.onload = () => resolve({ img, layer });
                img.onerror = () => {
                    console.error(`Failed to load layer: ${layer.name}`);
                    resolve({ img, layer }); // Resolve anyway to continue rendering
                };
                img.src = layer.src;
            });
        });

        const loadedImages = await Promise.all(imagePromises);

        // 3. Draw images in order
        loadedImages.forEach(({ img, layer }) => {
            if (img.complete && img.naturalWidth > 0) {
                drawLayer(ctx, img, layer, canvas.width, canvas.height);
            }
        });
      };

      renderCanvas();
    }
  }, [layers, activeTab, aspectRatio]); // Redraw when aspectRatio or layers change

  const drawLayer = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, layer: Layer, cWidth: number, cHeight: number) => {
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blendMode;
      
      // Calculate aspect-correct dimensions
      const aspect = img.width / img.height;
      // Scale relative to canvas width
      let drawWidth = cWidth * layer.scale;
      let drawHeight = drawWidth / aspect;
      
      const x = (cWidth - drawWidth) / 2 + layer.x;
      const y = (cHeight - drawHeight) / 2 + layer.y;
      
      ctx.drawImage(img, x, y, drawWidth, drawHeight);
      ctx.restore();
  };

  const updateLayer = (id: string, updates: Partial<Layer>) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l));
  };

  const deleteLayer = (id: string) => {
    setLayers(prev => prev.filter(l => l.id !== id));
    if (selectedLayerId === id) setSelectedLayerId(null);
  };

  const handleMergeSave = () => {
     if (!canvasRef.current) return;
     try {
         const dataUrl = canvasRef.current.toDataURL('image/png');
         addFile({
            id: crypto.randomUUID(),
            name: `merge_${Date.now()}.png`,
            type: 'image',
            url: dataUrl,
            createdAt: Date.now(),
            folderId: null,
         });
         alert("Merged image saved to Library!");
     } catch (e: any) {
         console.error("Save failed", e);
         alert("Failed to save image. This might be due to security restrictions on one of the layer images.");
     }
  };

  // Reusable Settings Component
  const renderSettings = () => (
    <div className="grid grid-cols-2 gap-4">
        <Select 
            label={t('qualityLabel')}
            options={imageSizes} 
            value={imageSize} 
            onChange={(e: any) => setImageSize(e.target.value)} 
        />
        <Select 
            label={t('aspectRatio')}
            options={aspectRatios}
            value={aspectRatio} 
            onChange={(e: any) => setAspectRatio(e.target.value)} 
        />
    </div>
  );

  const { width: canvasWidth, height: canvasHeight } = getCanvasSize();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full relative">
      {/* Controls Panel */}
      <div className="lg:col-span-4 space-y-6 flex flex-col h-full overflow-y-auto pr-2">
        <Card className="p-1 flex-shrink-0">
          <div className="flex">
            {[
              { id: 'generate', icon: Wand2, label: t('generate') },
              { id: 'edit', icon: Eraser, label: t('edit') },
              { id: 'merge', icon: Layers, label: t('merge') }
            ].map((tab: any) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 rounded-lg transition-colors ${
                  activeTab === tab.id 
                  ? 'bg-white dark:bg-slate-800 text-primary-600 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <tab.icon size={16} /> {tab.label}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-6 space-y-6 flex-1 overflow-y-auto">
          {activeTab === 'generate' && (
            <>
              <h3 className="font-semibold dark:text-white">{t('imageSettings')}</h3>
              
              <div className="space-y-1 relative">
                 <label className="text-sm font-medium text-slate-600 dark:text-slate-400">{t('promptLabel')}</label>
                 <div className="relative">
                    <textarea 
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-slate-900 dark:text-white min-h-[100px] text-sm resize-none"
                        placeholder="A futuristic city on mars..."
                        value={genPrompt}
                        onChange={(e) => setGenPrompt(e.target.value)}
                    />
                    <button 
                        onClick={handleEnhancePrompt} 
                        disabled={enhancing || !genPrompt}
                        className="absolute bottom-2 right-2 p-1.5 bg-white dark:bg-slate-700 text-purple-500 hover:text-purple-600 rounded shadow-sm border border-slate-200 dark:border-slate-600 disabled:opacity-50"
                        title={t('enhancePrompt')}
                    >
                        <Sparkles size={16} className={enhancing ? 'animate-spin' : ''}/>
                    </button>
                 </div>
              </div>
              
              {renderSettings()}
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">{t('creativityLabel')}</label>
                <input type="range" className="w-full accent-primary-600" />
              </div>

              <Button onClick={handleGenerate} disabled={loading} className="w-full" icon={Wand2}>
                {loading ? t('generating') : t('genBtn')}
              </Button>
            </>
          )}

          {activeTab === 'edit' && (
            <>
              <h3 className="font-semibold dark:text-white">{t('imageSettings')}</h3>
               <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg p-6 text-center relative">
                  {editPreview && (
                      <button 
                        onClick={() => setEditPreview(null)} 
                        className="absolute top-2 right-2 bg-black/50 hover:bg-red-500 text-white p-1 rounded-full z-10"
                      >
                          <X size={14} />
                      </button>
                  )}
                  
                  {editPreview ? (
                    <img src={editPreview} className="max-h-32 mx-auto rounded" alt="Preview" />
                  ) : (
                    <div className="space-y-3">
                        <p className="text-slate-500 text-sm">{t('uploadPlaceholder')}</p>
                        <div className="flex gap-2 justify-center">
                            <label className="cursor-pointer bg-primary-50 hover:bg-primary-100 text-primary-600 px-3 py-1.5 rounded text-xs font-medium">
                                Upload
                                <input type="file" onChange={handleEditFileUpload} className="hidden" />
                            </label>
                            <span className="text-slate-400 text-xs flex items-center">OR</span>
                            <button 
                                onClick={() => openLibraryModal('edit')}
                                className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1"
                            >
                                <Library size={12} /> Library
                            </button>
                        </div>
                    </div>
                  )}
               </div>

               {renderSettings()}

               <Input 
                label={t('instructionLabel')}
                placeholder="Make it sunset, remove background..." 
                value={editPrompt} 
                onChange={(e: any) => setEditPrompt(e.target.value)}
              />
               <Button onClick={handleEdit} disabled={loading || !editPreview} className="w-full" icon={Eraser}>
                {loading ? t('processing') : t('applyEdit')}
              </Button>
            </>
          )}

          {activeTab === 'merge' && (
            <div className="space-y-6">
               <h3 className="font-semibold dark:text-white">{t('mergePromptLabel')}</h3>
               
               {renderSettings()}

               <Input 
                 placeholder="Describe the desired outcome..."
                 value={mergePrompt}
                 onChange={(e: any) => setMergePrompt(e.target.value)}
               />

               <div className="flex justify-between items-center">
                 <h3 className="font-semibold dark:text-white">{t('layers')}</h3>
                 <div className="flex gap-2">
                   <button onClick={() => openLibraryModal('merge')} className="text-primary-600 hover:text-primary-700 p-1 rounded hover:bg-primary-50">
                     <Library size={20} />
                   </button>
                   <label className="cursor-pointer text-primary-600 hover:text-primary-700 p-1 rounded hover:bg-primary-50">
                     <Plus size={20} />
                     <input type="file" onChange={handleMergeUpload} className="hidden" accept="image/*" />
                   </label>
                 </div>
               </div>

               <div className="space-y-2 max-h-60 overflow-y-auto">
                 {layers.length === 0 && <p className="text-sm text-slate-500 text-center py-4">{t('noLayers')}</p>}
                 {layers.map((layer, idx) => (
                   <div 
                     key={layer.id} 
                     className={`p-3 rounded-lg border cursor-pointer flex items-center justify-between ${selectedLayerId === layer.id ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-slate-200 dark:border-slate-700'}`}
                     onClick={() => setSelectedLayerId(layer.id)}
                   >
                     <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded bg-slate-200 overflow-hidden">
                         <img src={layer.src} className="w-full h-full object-cover" />
                       </div>
                       <span className="text-sm font-medium dark:text-white">{layer.name}</span>
                     </div>
                     <button onClick={(e) => { e.stopPropagation(); deleteLayer(layer.id); }} className="text-slate-400 hover:text-red-500">
                       <Trash2 size={16} />
                     </button>
                   </div>
                 ))}
               </div>

               {selectedLayerId && (
                 <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800 animate-in fade-in">
                   <h4 className="text-sm font-medium text-slate-500">Layer Properties</h4>
                   <div className="space-y-2">
                     <label className="text-xs">{t('opacity')}</label>
                     <input 
                       type="range" min="0" max="1" step="0.1" 
                       value={layers.find(l => l.id === selectedLayerId)?.opacity || 1} 
                       onChange={(e) => updateLayer(selectedLayerId, { opacity: parseFloat(e.target.value) })}
                       className="w-full accent-primary-600"
                     />
                   </div>
                   <Select 
                     label={t('blendMode')}
                     options={blendModes}
                     value={layers.find(l => l.id === selectedLayerId)?.blendMode || 'source-over'}
                     onChange={(e: any) => updateLayer(selectedLayerId, { blendMode: e.target.value })}
                   />
                 </div>
               )}

               <Button onClick={handleMergeSave} disabled={layers.length === 0} className="w-full mt-4">
                 {t('mergeDown')}
               </Button>
            </div>
          )}
        </Card>
      </div>

      {/* Canvas / Result Panel */}
      <div className="lg:col-span-8">
        <Card className="h-full min-h-[500px] flex items-center justify-center relative bg-slate-100 dark:bg-slate-900 overflow-hidden border-2 border-dashed border-slate-200 dark:border-slate-800">
          {loading && (
             <div className="absolute inset-0 z-10 bg-white/50 dark:bg-black/50 backdrop-blur-sm flex flex-col items-center justify-center">
               <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mb-4"></div>
               <p className="font-semibold animate-pulse text-slate-800 dark:text-white">{t('dreaming')}</p>
             </div>
          )}
          
          {activeTab === 'merge' ? (
             <div className="relative w-full h-full flex items-center justify-center p-8 overflow-auto">
                <canvas 
                  ref={canvasRef} 
                  width={canvasWidth} 
                  height={canvasHeight} 
                  className="max-w-full max-h-full shadow-lg bg-white transition-all duration-300"
                />
             </div>
          ) : (
             generatedImage ? (
              <div className="relative w-full h-full group p-4 flex items-center justify-center">
                <img src={generatedImage} alt="Result" className="max-w-full max-h-full object-contain shadow-lg" />
                <div className="absolute bottom-8 right-8 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="secondary" icon={Download} onClick={() => {
                    const a = document.createElement('a');
                    a.href = generatedImage!;
                    a.download = 'generated.png';
                    a.click();
                  }}>{t('download')}</Button>
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-400">
                <LucideImage className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>{t('masterpiece')}</p>
              </div>
            )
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
              <h3 className="text-xl font-bold mb-4 dark:text-white">{t('selectFromLib')} ({libSelectMode === 'merge' ? 'Merge' : 'Edit'})</h3>
              <div className="flex-1 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 gap-4 p-2">
                 {files.filter(f => f.type === 'image').map(file => (
                   <div 
                     key={file.id} 
                     onClick={() => handleLibrarySelect(file)}
                     className="aspect-square bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden cursor-pointer hover:ring-2 ring-primary-500 relative"
                   >
                     <img src={file.url} className="w-full h-full object-cover" />
                     <div className="absolute bottom-0 w-full bg-black/60 p-1">
                       <p className="text-xs text-white truncate">{file.name}</p>
                     </div>
                   </div>
                 ))}
                 {files.filter(f => f.type === 'image').length === 0 && (
                   <div className="col-span-full text-center text-slate-500 py-12">
                     No images found in library.
                   </div>
                 )}
              </div>
           </Card>
        </div>
      )}
    </div>
  );
}
