/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Server, Webhook } from 'lucide-react';
import { ServerStatusPayload } from './types/server';
import { BigPowerButton } from './components/BigPowerButton';
import { BootSequence } from './components/BootSequence';
import { ServerOnlineView } from './components/ServerOnlineView';
import { ApiModal } from './components/ApiModal';
import { serverAudio } from './utils/audio';

const INITIAL_STATUS: ServerStatusPayload = {
  nodeId: 'rack-01-srv',
  state: 'OFFLINE',
  bootPhase: null,
  bootStartedAt: null,
  onlineSince: null,
  uptimeSeconds: 0,
  lastAction: null,
  lastActionSource: null,
  updatedAt: Date.now(),
};

export default function App() {
  const [serverStatus, setServerStatus] = useState<ServerStatusPayload>(INITIAL_STATUS);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [isSendingCommand, setIsSendingCommand] = useState(false);
  const prevStateRef = useRef<ServerStatusPayload['state']>('OFFLINE');

  const applyServerStatus = useCallback((next: ServerStatusPayload) => {
    setServerStatus((prev) => {
      if (next.updatedAt < prev.updatedAt && next.state === prev.state) {
        return prev;
      }
      return next;
    });
  }, []);

  const fetchServerStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/server/status');
      if (!res.ok) return;
      const data = (await res.json()) as ServerStatusPayload & { ok?: boolean };
      applyServerStatus(data);
    } catch {
      // Ignore transient network errors; SSE reconnects automatically
    }
  }, [applyServerStatus]);

  useEffect(() => {
    fetchServerStatus();

    const eventSource = new EventSource('/api/server/events');

    const handleStateEvent = (event: MessageEvent) => {
      try {
        const parsed = JSON.parse(event.data) as ServerStatusPayload;
        applyServerStatus(parsed);
      } catch {
        // Ignore malformed payloads
      }
    };

    eventSource.addEventListener('state', handleStateEvent);

    eventSource.onerror = () => {
      // EventSource automatically retries; refresh once on reconnect
    };

    return () => {
      eventSource.removeEventListener('state', handleStateEvent);
      eventSource.close();
    };
  }, [applyServerStatus, fetchServerStatus]);

  useEffect(() => {
    const prev = prevStateRef.current;
    if (prev !== serverStatus.state) {
      if (serverStatus.state === 'OFFLINE') {
        serverAudio.stopAll();
      } else if (serverStatus.state === 'BOOTING' && prev === 'ONLINE') {
        serverAudio.stopAll();
      }
      prevStateRef.current = serverStatus.state;
    }
  }, [serverStatus.state]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    serverAudio.enabled = next;
    if (!next) {
      serverAudio.stopAll();
    }
  };

  const sendPowerCommand = async (endpoint: string) => {
    if (isSendingCommand) return;
    setIsSendingCommand(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'web-ui' }),
      });
      if (res.ok) {
        const data = (await res.json()) as ServerStatusPayload;
        applyServerStatus(data);
      }
    } finally {
      setIsSendingCommand(false);
    }
  };

  const handleTurnOn = () => {
    void sendPowerCommand('/api/server/power-on');
  };

  const handleBootComplete = useCallback(() => {
    void fetchServerStatus();
  }, [fetchServerStatus]);

  const handleReboot = () => {
    serverAudio.stopAll();
    void sendPowerCommand('/api/server/reboot');
  };

  const handlePowerOff = () => {
    serverAudio.stopAll();
    void sendPowerCommand('/api/server/power-off');
  };

  const { state: serverState, bootPhase, bootStartedAt, onlineSince, nodeId } = serverStatus;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-2.5 shrink-0">
          <Server className="w-5 h-5 text-zinc-400" />
          <span className="text-lg font-bold tracking-tight text-zinc-100 whitespace-nowrap">
            Server Power Emulator
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
          <span className="whitespace-nowrap shrink-0 text-zinc-300">
            State:{' '}
            <span
              className={
                serverState === 'ONLINE'
                  ? 'text-emerald-400 font-semibold'
                  : serverState === 'BOOTING'
                  ? 'text-amber-400 font-semibold'
                  : 'text-zinc-500'
              }
            >
              {serverState}
            </span>
          </span>
          <span className="text-zinc-700">·</span>
          <span className="whitespace-nowrap shrink-0 text-zinc-500">
            Node: {nodeId}
          </span>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsApiModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border bg-zinc-900 text-zinc-300 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="View API endpoints to control this server from another app"
          >
            <Webhook className="w-3.5 h-3.5 text-emerald-400" />
            <span>API</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              soundEnabled
                ? 'bg-zinc-800 text-zinc-200 border-zinc-700 hover:bg-zinc-700'
                : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:bg-zinc-850'
            }`}
            title={soundEnabled ? 'BIOS beep and audio ON' : 'Audio muted'}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Audio ON</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
                <span>Audio OFF</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8">
        {serverState === 'OFFLINE' && (
          <div className="w-full max-w-xl flex flex-col items-center">
            <BigPowerButton onPowerOn={handleTurnOn} disabled={isSendingCommand} />
          </div>
        )}

        {serverState === 'BOOTING' && (
          <BootSequence
            key={bootStartedAt ?? 'boot'}
            bootStartedAt={bootStartedAt}
            serverBootPhase={bootPhase}
            onComplete={handleBootComplete}
          />
        )}

        {serverState === 'ONLINE' && (
          <ServerOnlineView
            onlineSince={onlineSince}
            onReboot={handleReboot}
            onPowerOff={handlePowerOff}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="px-6 py-4 border-t border-zinc-900 text-center text-xs text-zinc-600 font-mono">
        Server Power Emulator · Ready for instant server boot simulation
      </footer>

      <ApiModal isOpen={isApiModalOpen} onClose={() => setIsApiModalOpen(false)} />
    </div>
  );
}
