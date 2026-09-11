'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, Skull, RotateCcw } from 'lucide-react';
import { PlayerData, PLAYER_COLORS } from '@/lib/types';
import { soundFx } from '@/lib/audio';

interface GameOverModalProps {
  winner: 'crewmates' | 'impostors';
  winReason: string | null;
  localPlayer: PlayerData;
  players: Record<string, PlayerData>;
  onPlayAgain: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  winner,
  winReason,
  localPlayer,
  players,
  onPlayAgain,
}) => {
  const isLocalWinner =
    (winner === 'crewmates' && localPlayer.role === 'crewmate') ||
    (winner === 'impostors' && localPlayer.role === 'impostor');

  useEffect(() => {
    if (isLocalWinner) {
      soundFx.playTaskComplete();
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {}
    }
  }, [isLocalWinner]);

  const impostors = Object.values(players).filter((p) => p.role === 'impostor');

  return (
    <div
      id="game-over-modal-container"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 select-none"
    >
      <div className="relative w-full max-w-lg rounded-2xl border-2 border-slate-700 bg-slate-950 shadow-2xl p-8 text-center flex flex-col items-center">
        {/* Banner */}
        <div className="mb-4">
          {winner === 'crewmates' ? (
            <div className="w-20 h-20 rounded-full bg-cyan-500/20 border-2 border-cyan-400 flex items-center justify-center text-cyan-400 mx-auto animate-bounce">
              <Trophy className="w-10 h-10" />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-full bg-red-500/20 border-2 border-red-500 flex items-center justify-center text-red-500 mx-auto animate-pulse">
              <Skull className="w-10 h-10" />
            </div>
          )}

          <h1
            className={`text-5xl font-black tracking-widest uppercase mt-4 ${
              winner === 'crewmates' ? 'text-cyan-400' : 'text-red-500'
            }`}
          >
            {winner === 'crewmates' ? 'VICTORY' : 'DEFEAT'}
          </h1>
          <p className="text-sm font-mono text-slate-300 mt-2">{winReason || 'Match has ended'}</p>
        </div>

        {/* Impostor Reveal */}
        <div className="my-6 w-full p-4 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-xs font-mono text-slate-400 mb-3 uppercase tracking-wider">
            Impostors this round
          </div>
          <div className="flex items-center justify-center space-x-6">
            {impostors.map((imp) => {
              const colorInfo = PLAYER_COLORS[imp.color] || PLAYER_COLORS.red;
              return (
                <div key={imp.id} className="flex flex-col items-center">
                  <div
                    className="w-10 h-14 rounded-t-full rounded-b-md relative flex items-center justify-center border-2 border-black/40 mb-1"
                    style={{ backgroundColor: colorInfo.hex }}
                  >
                    <div className="w-6 h-3.5 rounded-full bg-cyan-200 border border-slate-700 absolute top-3 shadow-inner" />
                  </div>
                  <span className="text-xs font-bold text-red-400 truncate max-w-20">{imp.name}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action button */}
        <button
          id="play-again-btn"
          onClick={onPlayAgain}
          className="flex items-center space-x-2 px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-base tracking-wider shadow-lg shadow-blue-600/30 active:scale-95 transition"
        >
          <RotateCcw className="w-5 h-5" />
          <span>PLAY AGAIN</span>
        </button>
      </div>
    </div>
  );
};
