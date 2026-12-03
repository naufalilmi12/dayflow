import React, { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthBackground } from './components/auth/AuthBackground';
import { AuthExperience } from './components/auth/AuthExperience';
import { DayflowWorkspace } from './components/app/DayflowWorkspace';
import { BrandShowcaseView } from './components/showcase/BrandShowcaseView';

const DayflowAppShell: React.FC = () => {
  const { session } = useAuth();
  const [viewingBrandKit, setViewingBrandKit] = useState(false);
  const [workspaceTheme, setWorkspaceTheme] = useState<'dark' | 'light'>('dark');

  const canAccessWorkspace = Boolean(session);
  const backgroundMode = canAccessWorkspace || viewingBrandKit ? 'workspace' : 'auth';
  const effectiveBackgroundTheme = canAccessWorkspace ? workspaceTheme : 'dark';

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden ${
        effectiveBackgroundTheme === 'light'
          ? 'bg-[#F1F5F9] text-[#0F172A]'
          : 'bg-[#071426] text-[#F8FAFC]'
      }`}
    >
      <AuthBackground mode={backgroundMode} theme={effectiveBackgroundTheme} />

      <AnimatePresence mode="wait">
        {canAccessWorkspace ? (
          <DayflowWorkspace
            key="workspace"
            onResolvedThemeChange={setWorkspaceTheme}
          />
        ) : viewingBrandKit ? (
          <BrandShowcaseView
            key="brand-kit"
            onBackToAuth={() => setViewingBrandKit(false)}
          />
        ) : (
          <AuthExperience
            key="auth"
            onOpenBrandKit={() => setViewingBrandKit(true)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <DayflowAppShell />
    </AuthProvider>
  );
}
