'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { soundFx } from '@/lib/audio';

interface ManifoldsTaskProps {
  onComplete: () => void;
  onClose: () => void;
}

export const ManifoldsTask: React.FC<ManifoldsTaskProps> = ({ onComplete, onClose }) => {
  const [numbers, setNumbers] = useState<number[]>(() => {
    const arr = Array.from({ length: 10 }, (_, i) => i + 1);
    arr.sort(() => Math.random() - 0.5);
    return arr;
  });
  const [currentExpected, setCurrentExpected] = useState<number>(1);

  const handleClick = (num: number) => {
    if (num === currentExpected) {
      soundFx.playClick();
      if (num === 10) {
        soundFx.playTaskComplete();
        setCurrentExpected(11);
        setTimeout(() => {
          onComplete();
        }, 450);
      } else {
        setCurrentExpected(num + 1);
      }
    } else if (num > currentExpected) {
      // Misclick: reset
      soundFx.playClick();
      setCurrentExpected(1);
    }
  };

  return (
    <div
      id="manifolds-task-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none"
    >
      <div className="relative w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-6 text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-xl font-bold tracking-wide text-cyan-400">REACTOR: UNLOCK MANIFOLDS</h3>
            <p className="text-xs text-slate-400">Press numbers in ascending order (1 to 10)</p>
          </div>
          <button
            id="close-manifolds-btn"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 5x2 Grid */}
        <div className="my-6 grid grid-cols-5 gap-2.5">
          {numbers.map((num) => {
            const isPressed = num < currentExpected;
            return (
              <button
                key={num}
                onClick={() => handleClick(num)}
                disabled={isPressed || currentExpected > 10}
                className={`h-16 rounded-lg text-lg font-bold font-mono border-2 transition-all flex items-center justify-center ${
                  isPressed
                    ? 'bg-emerald-600/60 border-emerald-400 text-emerald-100 shadow-inner'
                    : 'bg-slate-800 border-slate-600 text-cyan-300 hover:bg-slate-700 hover:border-cyan-400 active:scale-95'
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-t border-slate-800 pt-3">
          <span>Next: #{Math.min(currentExpected, 10)}</span>
          <span className={currentExpected > 10 ? 'text-emerald-400 font-bold' : ''}>
            {currentExpected > 10 ? 'MANIFOLDS UNLOCKED' : 'ALIGNING SYSTEM'}
          </span>
        </div>
      </div>
    </div>
  );
};
