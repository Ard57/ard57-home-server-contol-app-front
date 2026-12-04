import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ServerState } from '../types/server';

interface RackHeaderProps {
  serverState: ServerState;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenLogs: () => void;
}

export const RackHeader: React.FC<RackHeaderProps> = ({
  serverState,
  soundEnabled,
  onToggleSound,
  onOpenLogs,
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-md sticky top-0 z-40">
      {/* Zone 1: Brand wordmark */}
      <div className="flex items-center gap-3 shrink-0">
        <a href="/" className="text-lg font-bold tracking-tight text-zinc-100 hover:text-white transition-colors whitespace-nowrap">
          Server Power Emulator
        </a>
        <span className="hidden sm:inline text-xs font-mono text-zinc-500">
          NODE-01
        </span>
      </div>

      {/* Zone 2: Navigation / Info */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
        <span className="whitespace-nowrap shrink-0 text-zinc-300">
          Status: {serverState === 'ONLINE' ? 'Operational' : serverState === 'BOOTING' ? 'Initializing...' : 'Standby'}
        </span>
        <button
          onClick={onOpenLogs}
          className="hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          System Logs
        </button>
        <span className="text-zinc-600">·</span>
        <span className="whitespace-nowrap shrink-0 text-zinc-500">
          2U Mainframe
        </span>
      </nav>

      {/* Zone 3: Primary action (Sound toggle) */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSound}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            soundEnabled
              ? 'bg-zinc-800 text-zinc-200 border-zinc-700 hover:bg-zinc-700'
              : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:bg-zinc-850'
          }`}
          title={soundEnabled ? 'Hardware audio enabled' : 'Hardware audio muted'}
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>SFX ON</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
              <span>SFX MUTED</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
