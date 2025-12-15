import React, { useState } from 'react';
import { Lightbulb, Package, Gamepad2, Sparkles, Loader2, Copy, Check } from 'lucide-react';
import { generateIdeas } from '../services/geminiService';

type IdeaType = 'name' | 'asset' | 'game' | null;

export const IdeaGenerator: React.FC = () => {
  const [activeType, setActiveType] = useState<IdeaType>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (type: IdeaType) => {
    if (!type || loading) return;
    
    setActiveType(type);
    setLoading(true);
    setResult('');
    setCopied(false);

    try {
      // Mapping type string to the specific API type 'name' | 'asset' | 'game'
      const apiType = type === 'name' ? 'name' : type === 'asset' ? 'asset' : 'game';
      const response = await generateIdeas(apiType);
      setResult(response);
    } catch (error) {
      setResult("Failed to generate ideas. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="h-full bg-slate-50 flex flex-col items-center justify-center p-6 overflow-y-auto">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-white rounded-3xl mx-auto mb-4 flex items-center justify-center shadow-lg shadow-amber-100">
            <Lightbulb className="w-8 h-8 text-amber-500" />
          </div>
          <h2 className="text-3xl font-bold text-slate-800 mb-2">Idea Spark</h2>
          <p className="text-slate-500">Stuck on what to make? Let AI generate creative concepts for you.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {/* Card 1: Game Names */}
          <button 
            onClick={() => handleGenerate('name')}
            disabled={loading}
            className={`group relative p-6 bg-white rounded-2xl border transition-all text-left shadow-sm hover:shadow-md ${
              activeType === 'name' ? 'border-amber-400 ring-2 ring-amber-50' : 'border-slate-200 hover:border-amber-200'
            }`}
          >
             <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
               <Sparkles className="w-6 h-6 text-amber-500" />
             </div>
             <h3 className="font-bold text-slate-800 text-lg mb-1">Game Names</h3>
             <p className="text-xs text-slate-400">Catchy titles for your next hit.</p>
          </button>

          {/* Card 2: Assets */}
          <button 
             onClick={() => handleGenerate('asset')}
             disabled={loading}
             className={`group relative p-6 bg-white rounded-2xl border transition-all text-left shadow-sm hover:shadow-md ${
              activeType === 'asset' ? 'border-blue-400 ring-2 ring-blue-50' : 'border-slate-200 hover:border-blue-200'
            }`}
          >
             <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
               <Package className="w-6 h-6 text-blue-500" />
             </div>
             <h3 className="font-bold text-slate-800 text-lg mb-1">Asset Ideas</h3>
             <p className="text-xs text-slate-400">Unique weapons, tools, & props.</p>
          </button>

          {/* Card 3: Game Concept */}
          <button 
             onClick={() => handleGenerate('game')}
             disabled={loading}
             className={`group relative p-6 bg-white rounded-2xl border transition-all text-left shadow-sm hover:shadow-md ${
              activeType === 'game' ? 'border-purple-400 ring-2 ring-purple-50' : 'border-slate-200 hover:border-purple-200'
            }`}
          >
             <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
               <Gamepad2 className="w-6 h-6 text-purple-500" />
             </div>
             <h3 className="font-bold text-slate-800 text-lg mb-1">Game Concepts</h3>
             <p className="text-xs text-slate-400">Full gameplay loops & genres.</p>
          </button>
        </div>

        {/* Result Area */}
        <div className="min-h-[200px] w-full">
          {loading ? (
             <div className="w-full h-48 bg-white border border-slate-100 rounded-2xl flex items-center justify-center gap-3">
               <Loader2 className="w-6 h-6 text-slate-400 animate-spin" />
               <span className="text-slate-400 font-medium">Generating ideas...</span>
             </div>
          ) : result ? (
             <div className="w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm relative animate-in fade-in slide-in-from-bottom-2">
                <button
                  onClick={handleCopy}
                  className="absolute top-4 right-4 p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                  title="Copy to clipboard"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
                <div className="prose prose-slate prose-sm max-w-none">
                  <pre className="font-sans whitespace-pre-wrap text-slate-700 leading-relaxed bg-transparent border-none p-0">
                    {result}
                  </pre>
                </div>
             </div>
          ) : (
             <div className="w-full h-48 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-400 gap-2">
               <Lightbulb className="w-6 h-6 opacity-50" />
               <span className="text-sm">Select a category above to start</span>
             </div>
          )}
        </div>

      </div>
    </div>
  );
};
