import React, { useState } from 'react';
import { Sparkles, Download, Image as ImageIcon, Loader2 } from 'lucide-react';
import { GeneratedImage } from '../types';
import { generateGameAsset } from '../services/geminiService';

export const ImageGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<GeneratedImage | null>(null);
  const [history, setHistory] = useState<GeneratedImage[]>([]);

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setGeneratedImage(null); // Clear current view for loading state

    try {
      const imageUrl = await generateGameAsset(prompt);
      
      const newImage: GeneratedImage = {
        id: Date.now().toString(),
        url: imageUrl,
        prompt: prompt,
        createdAt: Date.now(),
      };

      setGeneratedImage(newImage);
      setHistory(prev => [newImage, ...prev]);
    } catch (error) {
      alert("Failed to generate image. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="h-full flex flex-col md:flex-row bg-slate-50">
      {/* Left Panel: Controls */}
      <div className="w-full md:w-96 bg-white border-r border-slate-200 p-6 flex flex-col h-full z-10 shadow-sm">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Asset Studio</h2>
          <p className="text-slate-500 text-sm">Create textures, icons, and thumbnails for your game.</p>
        </div>

        <div className="space-y-6 flex-1">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Prompt</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., A futuristic blue glowing sword icon, game asset style..."
              className="w-full h-32 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-sky-200 focus:border-sky-400 transition-all text-sm resize-none"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || isGenerating}
            className={`w-full py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg ${
              !prompt.trim() || isGenerating
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-sky-500 to-blue-600 text-white hover:shadow-sky-200 hover:-translate-y-0.5'
            }`}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Dreaming...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Generate Asset</span>
              </>
            )}
          </button>
        </div>

        {/* Mini History in Sidebar */}
        <div className="mt-8 pt-6 border-t border-slate-100">
           <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Recent Generations</h3>
           <div className="grid grid-cols-3 gap-2">
             {history.slice(0, 6).map((img) => (
               <button 
                  key={img.id} 
                  onClick={() => setGeneratedImage(img)}
                  className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${generatedImage?.id === img.id ? 'border-sky-500 ring-2 ring-sky-100' : 'border-slate-100 hover:border-slate-300'}`}
                >
                 <img src={img.url} alt="thumbnail" className="w-full h-full object-cover" />
               </button>
             ))}
             {history.length === 0 && (
               <div className="col-span-3 text-center py-4 text-xs text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                 No assets yet
               </div>
             )}
           </div>
        </div>
      </div>

      {/* Right Panel: Display */}
      <div className="flex-1 p-8 flex items-center justify-center bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px]">
        {generatedImage ? (
          <div className="max-w-2xl w-full animate-in fade-in zoom-in duration-300">
            <div className="bg-white p-4 rounded-2xl shadow-xl shadow-slate-200 border border-white">
              <div className="aspect-square w-full rounded-xl overflow-hidden bg-slate-100 relative group">
                <img 
                  src={generatedImage.url} 
                  alt={generatedImage.prompt} 
                  className="w-full h-full object-contain" 
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-[2px]">
                   <a 
                     href={generatedImage.url} 
                     download={`studio-asset-${generatedImage.id}.png`}
                     className="bg-white text-slate-900 px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:bg-slate-100 transition-colors"
                   >
                     <Download className="w-4 h-4" />
                     Download PNG
                   </a>
                </div>
              </div>
              <div className="mt-4 px-2">
                <p className="text-sm font-medium text-slate-800 line-clamp-1">{generatedImage.prompt}</p>
                <p className="text-xs text-slate-400 mt-1">Generated with Gemini 2.5 Flash Image</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center max-w-md">
            <div className="w-24 h-24 bg-white rounded-3xl mx-auto mb-6 flex items-center justify-center shadow-lg shadow-slate-100">
              <ImageIcon className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-xl font-semibold text-slate-700 mb-2">Ready to Create</h3>
            <p className="text-slate-500">
              Enter a prompt to generate unique textures, icons, or UI elements for your Roblox experience.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
