import React, { useEffect, useState } from 'react';
import { Fan, Cpu, HardDrive, Terminal } from 'lucide-react';
import { motion } from 'motion/react';
import { serverAudio } from '../utils/audio';
import { BootPhase } from '../types/server';

interface BootSequenceProps {
  bootStartedAt?: number | null;
  serverBootPhase?: BootPhase;
  onComplete: () => void;
}

type LocalBootPhase = 'BIOS' | 'OS_LOADING';

export const BootSequence: React.FC<BootSequenceProps> = ({
  bootStartedAt,
  serverBootPhase,
  onComplete,
}) => {
  const initialElapsed = bootStartedAt ? Math.max(0, Date.now() - bootStartedAt) : 0;
  const [phase, setPhase] = useState<LocalBootPhase>(
    serverBootPhase === 'OS_LOADING' || initialElapsed >= 1300 ? 'OS_LOADING' : 'BIOS'
  );
  const [biosProgress, setBiosProgress] = useState(() =>
    Math.min(100, Math.round((initialElapsed / 1200) * 100))
  );
  const [osMessage, setOsMessage] = useState(() => {
    if (initialElapsed >= 5300) return 'Welcome to Windows XP Professional';
    if (initialElapsed >= 3800) return 'Applying computer settings...';
    if (initialElapsed >= 2300) return 'Loading personal settings and desktop...';
    return 'Windows is starting up...';
  });

  useEffect(() => {
    if (serverBootPhase === 'OS_LOADING') {
      setPhase('OS_LOADING');
    } else if (serverBootPhase === 'BIOS') {
      setPhase('BIOS');
    }
  }, [serverBootPhase]);

  useEffect(() => {
    const elapsed = bootStartedAt ? Math.max(0, Date.now() - bootStartedAt) : 0;
    const timers: Array<ReturnType<typeof setTimeout>> = [];

    // 1. Spool cooling fans during BIOS
    if (elapsed < 1000) {
      serverAudio.playFanSpool(Math.max(0.5, (1500 - elapsed) / 1000));
    }

    // 2. Play classic BIOS POST beep at 1.1s
    if (elapsed < 1200) {
      timers.push(
        setTimeout(() => {
          serverAudio.playBiosBeep();
        }, Math.max(0, 1100 - elapsed))
      );
    }

    // 3. Update BIOS progress bar up to 100%
    const biosInterval = setInterval(() => {
      setBiosProgress((prev) => {
        if (prev >= 100) {
          clearInterval(biosInterval);
          return 100;
        }
        return Math.min(100, prev + 6);
      });
    }, 60);

    // 4. Switch from BIOS to "OS is loading" at 1.3s
    if (elapsed < 1300) {
      timers.push(
        setTimeout(() => {
          setPhase('OS_LOADING');
        }, 1300 - elapsed)
      );
    }

    // 5. Windows XP startup sound triggered during OS loading
    if (elapsed < 2800) {
      timers.push(
        setTimeout(() => {
          serverAudio.playWinXpStartup();
          setOsMessage('Loading personal settings and desktop...');
        }, Math.max(0, 2300 - elapsed))
      );
    }

    // Intermediate OS loading messages across the 5s window:
    if (elapsed < 3800) {
      timers.push(
        setTimeout(() => {
          setOsMessage('Applying computer settings...');
        }, 3800 - elapsed)
      );
    }

    if (elapsed < 5300) {
      timers.push(
        setTimeout(() => {
          setOsMessage('Welcome to Windows XP Professional');
        }, 5300 - elapsed)
      );
    }

    // 6. Safety fallback sync after server boot window (6.3s)
    timers.push(
      setTimeout(() => {
        onComplete();
      }, Math.max(150, 6400 - elapsed))
    );

    return () => {
      clearInterval(biosInterval);
      timers.forEach((t) => clearTimeout(t));
    };
  }, [bootStartedAt, onComplete]);

  // Phase 1: Motherboard BIOS POST Check (~1.3s)
  if (phase === 'BIOS') {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-8">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
              <span className="font-mono text-sm font-semibold text-amber-400">
                Server BIOS POST Check
              </span>
            </div>
            <span className="font-mono text-xs text-zinc-400 tabular-nums">
              {biosProgress}%
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 my-6">
            <div className="flex items-center gap-2.5 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
              <Fan className="w-5 h-5 text-amber-400 animate-fan-fast" />
              <div className="font-mono text-xs text-zinc-300">Cooling Fan</div>
            </div>
            <div className="flex items-center gap-2.5 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
              <Cpu className="w-5 h-5 text-sky-400 animate-pulse" />
              <div className="font-mono text-xs text-zinc-300">BIOS Test</div>
            </div>
            <div className="flex items-center gap-2.5 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
              <HardDrive className="w-5 h-5 text-emerald-400" />
              <div className="font-mono text-xs text-zinc-300">Boot Media</div>
            </div>
          </div>

          <div className="w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden p-0.5 border border-zinc-800 mb-5">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400"
              style={{ width: `${biosProgress}%` }}
              transition={{ ease: 'linear' }}
            />
          </div>

          <div className="bg-zinc-950 rounded-xl p-3.5 border border-zinc-800/80 font-mono text-xs text-zinc-300 flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-zinc-500 shrink-0" />
            <span className="text-zinc-500">&gt;</span>
            <span className="text-amber-400">Motherboard hardware test in progress... (listening for POST beep)</span>
          </div>
        </div>
      </div>
    );
  }

  // Phase 2: Authentic Windows XP "OS is loading..." Screen (5.0s after beep)
  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="bg-black border border-zinc-800 rounded-2xl p-8 sm:p-12 shadow-2xl flex flex-col items-center justify-center min-h-[380px] relative overflow-hidden"
      >
        {/* Windows XP Logo Lockup */}
        <div className="flex flex-col items-center mb-10 select-none">
          {/* Windows 4-color flag */}
          <div className="relative w-16 h-14 mb-4">
            {/* Red tile */}
            <div className="absolute top-0 left-0 w-7 h-6 bg-gradient-to-br from-red-400 to-red-600 rounded-tl-md shadow-sm transform -skew-y-6" />
            {/* Green tile */}
            <div className="absolute top-0 right-0 w-7 h-6 bg-gradient-to-br from-green-400 to-green-600 rounded-tr-md shadow-sm transform -skew-y-6" />
            {/* Blue tile */}
            <div className="absolute bottom-0 left-0 w-7 h-6 bg-gradient-to-br from-blue-400 to-blue-600 rounded-bl-md shadow-sm transform -skew-y-6" />
            {/* Yellow tile */}
            <div className="absolute bottom-0 right-0 w-7 h-6 bg-gradient-to-br from-yellow-300 to-amber-500 rounded-br-md shadow-sm transform -skew-y-6" />
          </div>

          {/* Microsoft Windows XP text */}
          <div className="text-zinc-400 text-xs font-serif tracking-widest uppercase mb-0.5">
            Microsoft
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-white text-3xl font-bold tracking-tight font-sans">
              Windows
            </span>
            <span className="text-amber-500 text-3xl font-black italic tracking-tighter">
              XP
            </span>
          </div>
          <div className="text-zinc-500 text-[10px] tracking-widest font-mono uppercase mt-0.5">
            Professional · Server Edition
          </div>
        </div>

        {/* The Iconic Windows XP 3-Block Loading Track */}
        <div className="w-48 h-4 rounded-md bg-zinc-950 border-2 border-zinc-700/80 p-0.5 relative overflow-hidden mb-6 shadow-inner">
          <div className="absolute inset-0 bg-gradient-to-b from-zinc-950 via-zinc-900 to-black pointer-events-none" />

          {/* The 3 blue sliding squares */}
          <div className="relative h-full flex items-center animate-xp-marquee">
            <div className="w-2.5 h-2 bg-gradient-to-b from-sky-300 via-blue-500 to-blue-700 rounded-xs mx-0.5 shadow-sm" />
            <div className="w-2.5 h-2 bg-gradient-to-b from-sky-300 via-blue-500 to-blue-700 rounded-xs mx-0.5 shadow-sm" />
            <div className="w-2.5 h-2 bg-gradient-to-b from-sky-300 via-blue-500 to-blue-700 rounded-xs mx-0.5 shadow-sm" />
          </div>
        </div>

        {/* Dynamic OS loading text */}
        <motion.div
          key={osMessage}
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs font-mono text-zinc-400 tracking-wide text-center"
        >
          {osMessage}
        </motion.div>

        {/* Bottom indicator */}
        <div className="absolute bottom-3 text-[10px] font-mono text-zinc-600">
          OS loading sequence · Authentic Windows XP Audio
        </div>
      </motion.div>
    </div>
  );
};
