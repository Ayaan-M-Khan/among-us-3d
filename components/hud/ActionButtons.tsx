'use client';

import React from 'react';
import { Megaphone, Skull, Wrench, Flame, Wind } from 'lucide-react';
import { DeadBody, PlayerData, VentLocation } from '@/lib/types';

interface ActionButtonsProps {
  player: PlayerData;
  isImpostor: boolean;
  canUse: boolean;
  useLabel: string;
  onUse: () => void;
  canKill: boolean;
  killCooldown: number;
  maxKillCooldown: number;
  onKill: () => void;
  canReport: boolean;
  reportedBody: DeadBody | null;
  onReport: () => void;
  canVent: boolean;
  inVent: boolean;
  onVent: () => void;
  onHopVent?: (dir: 'next' | 'prev') => void;
  onOpenSabotage: () => void;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  player,
  isImpostor,
  canUse,
  useLabel,
  onUse,
  canKill,
  killCooldown,
  maxKillCooldown,
  onKill,
  canReport,
  reportedBody,
  onReport,
  canVent,
  inVent,
  onVent,
  onHopVent,
  onOpenSabotage,
}) => {
  const killCooldownPercent = Math.max(0, Math.min(100, (killCooldown / (maxKillCooldown || 25)) * 100));

  return (
    <div id="skeld-action-tray" className="fixed bottom-6 right-6 z-40 flex items-end space-x-3 select-none">
      {/* Impostor Sabotage Button */}
      {isImpostor && player.isAlive && !inVent && (
        <button
          id="action-sabotage-btn"
          onClick={onOpenSabotage}
          className="relative w-16 h-16 rounded-2xl bg-slate-900/90 border-2 border-slate-700 hover:border-amber-400 flex flex-col items-center justify-center text-slate-300 hover:text-amber-400 active:scale-95 shadow-xl transition group"
        >
          <Flame className="w-6 h-6 text-amber-500 group-hover:scale-110 transition-transform" />
          <span className="text-[9px] font-bold font-mono tracking-wider mt-0.5">SABOTAGE</span>
          <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-[8px] font-mono text-slate-300">
            TAB
          </span>
        </button>
      )}

      {/* Impostor Vent / Hop Controls */}
      {isImpostor && player.isAlive && (
        <div className="flex flex-col items-center space-y-2">
          {inVent && onHopVent && (
            <div className="flex space-x-1.5">
              <button
                id="vent-prev-hop-btn"
                onClick={() => onHopVent('prev')}
                className="px-2.5 py-1 rounded-lg bg-cyan-800 text-white text-xs font-mono font-bold shadow-md hover:bg-cyan-700 active:scale-95"
              >
                ◀ HOP
              </button>
              <button
                id="vent-next-hop-btn"
                onClick={() => onHopVent('next')}
                className="px-2.5 py-1 rounded-lg bg-cyan-800 text-white text-xs font-mono font-bold shadow-md hover:bg-cyan-700 active:scale-95"
              >
                HOP ▶
              </button>
            </div>
          )}
          <button
            id="action-vent-btn"
            onClick={onVent}
            disabled={!canVent && !inVent}
            className={`relative w-16 h-16 rounded-2xl border-2 flex flex-col items-center justify-center shadow-xl transition active:scale-95 ${
              inVent
                ? 'bg-cyan-600 border-cyan-300 text-white animate-pulse'
                : canVent
                ? 'bg-slate-900/95 border-cyan-400 text-cyan-300 hover:bg-cyan-950/80 cursor-pointer'
                : 'bg-slate-950/60 border-slate-800 text-slate-600 cursor-not-allowed opacity-50'
            }`}
          >
            <Wind className="w-6 h-6" />
            <span className="text-[9px] font-bold font-mono tracking-wider mt-0.5">
              {inVent ? 'EXIT' : 'VENT'}
            </span>
            <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-[8px] font-mono text-slate-300">
              V
            </span>
          </button>
        </div>
      )}

      {/* Impostor Kill Button */}
      {isImpostor && player.isAlive && !inVent && (
        <div className="relative">
          <button
            id="action-kill-btn"
            onClick={onKill}
            disabled={!canKill || killCooldown > 0}
            className={`relative w-20 h-20 rounded-2xl border-2 flex flex-col items-center justify-center shadow-2xl transition overflow-hidden active:scale-95 ${
              canKill && killCooldown <= 0
                ? 'bg-red-600 border-red-300 text-white hover:bg-red-500 shadow-red-600/50 cursor-pointer animate-pulse'
                : 'bg-slate-950/85 border-slate-800 text-slate-600 cursor-not-allowed'
            }`}
          >
            {/* Cooldown progress overlay */}
            {killCooldown > 0 && (
              <div
                className="absolute inset-0 bg-slate-900/90 flex flex-col items-center justify-center z-10"
                style={{
                  clipPath: `inset(${100 - killCooldownPercent}% 0 0 0)`,
                }}
              />
            )}

            <Skull className="w-8 h-8 z-20" />
            <span className="text-[10px] font-black font-mono tracking-widest mt-0.5 z-20">KILL</span>

            {/* Countdown number */}
            {killCooldown > 0 && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 font-mono font-extrabold text-2xl text-red-400">
                {Math.ceil(killCooldown)}
              </div>
            )}

            <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-[8px] font-mono text-slate-300 z-30">
              Q
            </span>
          </button>
        </div>
      )}

      {/* REPORT Body Button (Megaphone in Red Explosion badge as in original game & screenshot!) */}
      {player.isAlive && (
        <button
          id="action-report-btn"
          onClick={onReport}
          disabled={!canReport}
          className={`relative w-20 h-20 rounded-2xl border-2 flex flex-col items-center justify-center shadow-2xl transition active:scale-95 ${
            canReport
              ? 'bg-linear-to-tr from-red-600 to-rose-500 border-white text-white hover:scale-105 shadow-red-600/60 animate-bounce cursor-pointer'
              : 'bg-slate-950/60 border-slate-800 text-slate-600 cursor-not-allowed opacity-50'
          }`}
        >
          <div className="relative">
            <Megaphone className="w-8 h-8 transform -rotate-12" />
          </div>
          <span className="text-[10px] font-black font-mono tracking-wider mt-0.5">REPORT</span>
          <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-[8px] font-mono text-slate-300">
            R
          </span>
        </button>
      )}

      {/* USE Task / Button Console Action */}
      {player.isAlive && !inVent && (
        <button
          id="action-use-btn"
          onClick={onUse}
          disabled={!canUse}
          className={`relative w-20 h-20 rounded-2xl border-2 flex flex-col items-center justify-center shadow-2xl transition active:scale-95 ${
            canUse
              ? 'bg-blue-600 border-cyan-300 text-white hover:bg-blue-500 shadow-blue-500/50 cursor-pointer'
              : 'bg-slate-950/60 border-slate-800 text-slate-600 cursor-not-allowed opacity-50'
          }`}
        >
          <Wrench className="w-8 h-8" />
          <span className="text-[10px] font-black font-mono tracking-wider mt-0.5 truncate max-w-16">
            {useLabel}
          </span>
          <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-slate-800 border border-slate-600 text-[8px] font-mono text-slate-300">
            E
          </span>
        </button>
      )}
    </div>
  );
};
