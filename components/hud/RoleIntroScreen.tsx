'use client';

import React, { useEffect, useState } from 'react';
import { PlayerData, PLAYER_COLORS } from '@/lib/types';

interface RoleIntroScreenProps {
  player: PlayerData;
  allPlayers: PlayerData[];
  onFinish: () => void;
}

export const RoleIntroScreen: React.FC<RoleIntroScreenProps> = ({ player, allPlayers, onFinish }) => {
  const [opacity, setOpacity] = useState(1);
  const isImpostor = player.role === 'impostor';
  const impostorCount = allPlayers.filter((p) => p.role === 'impostor').length;

  useEffect(() => {
    // Fade out after 3.2s
    const fadeTimer = setTimeout(() => {
      setOpacity(0);
    }, 2800);

    const doneTimer = setTimeout(() => {
      onFinish();
    }, 3300);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onFinish]);

  return (
    <div
      id="role-intro-splash"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black transition-opacity duration-500 select-none overflow-hidden"
      style={{ opacity }}
    >
      {/* Subtle Starfield background */}
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] opacity-20" />

      {/* Title */}
      <div className="relative z-10 text-center animate-zoom-in">
        <h1
          className={`text-6xl sm:text-7xl md:text-8xl font-black tracking-widest uppercase drop-shadow-2xl ${
            isImpostor
              ? 'text-red-600 drop-shadow-[0_0_35px_rgba(220,38,38,0.8)]'
              : 'text-cyan-400 drop-shadow-[0_0_35px_rgba(34,211,238,0.8)]'
          }`}
          style={{ letterSpacing: '0.15em' }}
        >
          {isImpostor ? 'IMPOSTOR' : 'CREWMATE'}
        </h1>

        <p className="mt-4 text-base sm:text-lg md:text-xl font-mono tracking-wider text-slate-300">
          {isImpostor ? (
            <span>
              Sabotage and eliminate everyone. <span className="text-red-500 font-bold">{impostorCount} Impostor{impostorCount > 1 ? 's' : ''} total.</span>
            </span>
          ) : (
            <span>
              There {impostorCount === 1 ? 'is' : 'are'}{' '}
              <span className="text-red-500 font-bold font-mono">
                {impostorCount} Impostor{impostorCount > 1 ? 's' : ''}
              </span>{' '}
              among us
            </span>
          )}
        </p>
      </div>

      {/* Crew Lineup Visual */}
      <div className="relative z-10 mt-12 flex items-center justify-center space-x-3 sm:space-x-5">
        {allPlayers.slice(0, 10).map((p, idx) => {
          const colorInfo = PLAYER_COLORS[p.color] || PLAYER_COLORS.red;
          const isMe = p.id === player.id;
          const isTargetImpostor = isImpostor && p.role === 'impostor';

          return (
            <div
              key={p.id}
              className={`flex flex-col items-center transition-transform duration-500 ${
                isMe ? 'scale-125 z-20' : 'scale-90 opacity-80'
              }`}
              style={{
                animationDelay: `${idx * 0.08}s`,
              }}
            >
              {/* Bean silhouette */}
              <div
                className="w-10 h-14 sm:w-12 sm:h-16 rounded-t-full rounded-b-md shadow-2xl relative flex items-center justify-center border-2 border-black/40"
                style={{ backgroundColor: colorInfo.hex }}
              >
                {/* Visor */}
                <div className="w-6 h-3.5 sm:w-7 sm:h-4 rounded-full bg-cyan-200 border border-slate-700 absolute top-3 shadow-inner" />
              </div>

              <span
                className={`mt-2 text-[10px] font-mono font-bold truncate max-w-16 ${
                  isTargetImpostor ? 'text-red-400' : isMe ? 'text-white' : 'text-slate-400'
                }`}
              >
                {p.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
