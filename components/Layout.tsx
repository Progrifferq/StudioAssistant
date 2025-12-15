import React from 'react';
import { Tab } from '../types';
import { Code, Image, LayoutTemplate, Zap, Lightbulb } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, onTabChange }) => {
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm z-10">
        <div className="p-6 flex items-center gap-3 border-b border-slate-100">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-blue-200 shadow-lg">
            <LayoutTemplate className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-slate-800 text-lg leading-tight">StudioAssistant</h1>
            <p className="text-xs text-slate-500">AI for Roblox Studio By @Progrifferq</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => onTabChange('scripting')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
              activeTab === 'scripting'
                ? 'bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Code className={`w-5 h-5 ${activeTab === 'scripting' ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
            <span className="font-medium">Script Generator</span>
          </button>

          <button
            onClick={() => onTabChange('assets')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
              activeTab === 'assets'
                ? 'bg-sky-50 text-sky-700 shadow-sm ring-1 ring-sky-100'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Image className={`w-5 h-5 ${activeTab === 'assets' ? 'text-sky-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
            <span className="font-medium">Asset Generator</span>
          </button>

          <button
            onClick={() => onTabChange('ideas')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
              activeTab === 'ideas'
                ? 'bg-amber-50 text-amber-700 shadow-sm ring-1 ring-amber-100'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Lightbulb className={`w-5 h-5 ${activeTab === 'ideas' ? 'text-amber-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
            <span className="font-medium">Idea Generator</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="bg-gradient-to-br from-blue-600 to-sky-500 rounded-xl p-4 text-white shadow-lg shadow-blue-200">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-yellow-300" />
              <span className="font-semibold text-sm">Pro Tip</span>
            </div>
            <p className="text-xs text-blue-50 leading-relaxed opacity-90">
              Attach screenshots of your game to the chat for better script suggestions!
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-slate-50">
        {children}
      </main>
    </div>
  );
};
