import React, { useState } from 'react';
import { Power } from 'lucide-react';
import { motion } from 'motion/react';
import { serverAudio } from '../utils/audio';

interface BigPowerButtonProps {
  onPowerOn: () => void;
  disabled?: boolean;
}

export const BigPowerButton: React.FC<BigPowerButtonProps> = ({ onPowerOn, disabled = false }) => {
  const [isPressed, setIsPressed] = useState(false);

  const handleClick = () => {
    if (disabled) return;
    serverAudio.playPowerClick();
    setIsPressed(true);
    setTimeout(() => {
      setIsPressed(false);
      onPowerOn();
    }, 150);
  };

  return (
    <div className="flex flex-col items-center justify-center py-8 select-none">
      <div className="relative p-8 sm:p-10 rounded-3xl bg-zinc-900 border border-zinc-800 shadow-2xl flex flex-col items-center">
        {/* Subtle status header */}
        <div className="flex items-center gap-2.5 mb-8 text-zinc-500 font-mono text-xs tracking-wider">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span>SERVER STANDBY · READY FOR POWER ON</span>
        </div>

        {/* Outer Heavy Bezel */}
        <div className="relative p-4 sm:p-5 rounded-full bg-gradient-to-b from-zinc-700 via-zinc-800 to-zinc-950 shadow-[0_15px_30px_rgba(0,0,0,0.8),inset_0_2px_3px_rgba(255,255,255,0.15)]">
          <div className="p-3 sm:p-4 rounded-full bg-zinc-950 shadow-inner border border-red-950/40">
            {/* Big Clickable Power Button */}
            <motion.button
              type="button"
              onClick={handleClick}
              disabled={disabled}
              whileHover={{ scale: disabled ? 1 : 1.02 }}
              whileTap={{ scale: disabled ? 1 : 0.96 }}
              animate={isPressed ? { y: 5 } : { y: 0 }}
              className={`
                group relative w-52 h-52 sm:w-64 sm:h-64 rounded-full cursor-pointer
                flex flex-col items-center justify-center
                transition-all duration-150 outline-none
                focus-visible:ring-4 focus-visible:ring-red-500/50
                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
              `}
              style={{
                background: 'radial-gradient(circle at 35% 30%, #3f3f46 0%, #18181b 60%, #09090b 100%)',
                boxShadow: isPressed
                  ? 'inset 0 10px 20px rgba(0,0,0,0.9), 0 2px 4px rgba(0,0,0,0.5)'
                  : '0 12px 24px rgba(0,0,0,0.9), inset 0 2px 3px rgba(255,255,255,0.3), inset 0 -6px 12px rgba(0,0,0,0.8)',
              }}
              aria-label="Turn On"
            >
              {/* Inner glowing ring on hover */}
              <div
                className="absolute inset-4 rounded-full border border-red-500/30 transition-all duration-300 group-hover:border-red-500/60 pointer-events-none"
                style={{
                  boxShadow: '0 0 25px rgba(239, 68, 68, 0.25), inset 0 0 20px rgba(239, 68, 68, 0.2)',
                }}
              />

              {/* Power Icon */}
              <div className="relative mb-3 flex items-center justify-center">
                <Power
                  className="w-16 h-16 sm:w-20 sm:h-20 text-red-500 transition-all duration-300 group-hover:text-red-400 group-hover:scale-105 drop-shadow-[0_0_15px_rgba(239,68,68,0.7)]"
                  strokeWidth={2.5}
                />
              </div>

              {/* Button Text */}
              <span className="text-2xl sm:text-3xl font-extrabold tracking-wider text-zinc-100 uppercase group-hover:text-white drop-shadow-md">
                Turn On
              </span>
              <span className="text-xs font-mono tracking-widest text-zinc-400 uppercase mt-1">
                Power Up Server
              </span>
            </motion.button>
          </div>
        </div>

        {/* Caption */}
        <p className="mt-8 text-sm text-zinc-400 font-medium text-center">
          Click the button to start the server
        </p>
      </div>
    </div>
  );
};
