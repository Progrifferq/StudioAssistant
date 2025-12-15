import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { ScriptingAssistant } from './components/ScriptingAssistant';
import { ImageGenerator } from './components/ImageGenerator';
import { IdeaGenerator } from './components/IdeaGenerator';
import { Tab } from './types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('scripting');

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      <div className="h-full w-full">
        {activeTab === 'scripting' && <ScriptingAssistant />}
        {activeTab === 'assets' && <ImageGenerator />}
        {activeTab === 'ideas' && <IdeaGenerator />}
      </div>
    </Layout>
  );
};

export default App;