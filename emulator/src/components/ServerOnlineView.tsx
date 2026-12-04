import React, { useState, useEffect } from 'react';
import { RotateCcw, Power } from 'lucide-react';

interface ServerOnlineViewProps {
  onlineSince?: number | null;
  onReboot: () => void;
  onPowerOff: () => void;
}

export const ServerOnlineView: React.FC<ServerOnlineViewProps> = ({
  onlineSince,
  onReboot,
  onPowerOff,
}) => {
  const computeUptime = () =>
    onlineSince ? Math.max(0, Math.floor((Date.now() - onlineSince) / 1000)) : 0;

  const [uptime, setUptime] = useState<number>(computeUptime);

  useEffect(() => {
    setUptime(computeUptime());
    const timer = setInterval(() => {
      setUptime(onlineSince ? Math.max(0, Math.floor((Date.now() - onlineSince) / 1000)) : prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [onlineSince]);

  const formatUptime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-4 sm:py-8">
      {/* Server Status Box */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
        {/* Status Bar */}
        <div className="bg-zinc-950 px-5 py-3 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="font-mono text-sm font-semibold text-emerald-400">
              Server is UP and running
            </span>
            <span className="text-xs text-zinc-500 font-mono hidden sm:inline">
              · Uptime: {formatUptime(uptime)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onReboot}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-mono text-zinc-200 transition-colors border border-zinc-700 cursor-pointer"
              title="Reboot server"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>
            <button
              onClick={onPowerOff}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/50 text-red-300 text-xs font-mono transition-colors border border-red-900/40 cursor-pointer"
              title="Turn off server"
            >
              <Power className="w-3.5 h-3.5" />
              <span>Turn Off</span>
            </button>
          </div>
        </div>

        {/* Embedded YouTube Video Container */}
        <div className="p-3 sm:p-5 bg-black">
          <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950">
            <iframe
              className="w-full h-full"
              src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1&enablejsapi=1"
              title="Server Online Video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>

        {/* Simple Server Stats Footer */}
        <div className="px-5 py-3 bg-zinc-950/80 border-t border-zinc-800/80 flex items-center justify-between text-xs font-mono text-zinc-400">
          <span>Status: 100% Operational</span>
          <span>Port 80 / 443 Listening</span>
        </div>
      </div>
    </div>
  );
};
