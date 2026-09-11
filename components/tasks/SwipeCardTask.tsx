'use client';

import React, { useState, useRef } from 'react';
import { X, CreditCard, ArrowRight } from 'lucide-react';
import { soundFx } from '@/lib/audio';

interface SwipeCardTaskProps {
  onComplete: () => void;
  onClose: () => void;
}

export const SwipeCardTask: React.FC<SwipeCardTaskProps> = ({ onComplete, onClose }) => {
  const [cardInWallet, setCardInWallet] = useState(true);
  const [status, setStatus] = useState<'IDLE' | 'SWIPING' | 'ACCEPTED' | 'TOO_FAST' | 'TOO_SLOW' | 'BAD_READ'>('IDLE');
  const [cardX, setCardX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startTimeRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const handleTakeCard = () => {
    soundFx.playClick();
    setCardInWallet(false);
    setStatus('IDLE');
    setCardX(0);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (cardInWallet || status === 'ACCEPTED') return;
    soundFx.playClick();
    isDraggingRef.current = true;
    setIsDragging(true);
    startTimeRef.current = performance.now();
    setStatus('SWIPING');
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || !trackRef.current) return;
    const trackRect = trackRef.current.getBoundingClientRect();
    const relativeX = e.clientX - trackRect.left;
    const maxX = trackRect.width - 120;
    const clampedX = Math.max(0, Math.min(maxX, relativeX));
    setCardX(clampedX);

    // If dragged to the far right end
    if (clampedX >= maxX - 10) {
      isDraggingRef.current = false;
      setIsDragging(false);
      const duration = performance.now() - startTimeRef.current;

      if (duration < 280) {
        soundFx.playClick();
        setStatus('TOO_FAST');
        setCardX(0);
      } else if (duration > 1150) {
        soundFx.playClick();
        setStatus('TOO_SLOW');
        setCardX(0);
      } else {
        // Just right!
        soundFx.playTaskComplete();
        setStatus('ACCEPTED');
        setTimeout(() => {
          onComplete();
        }, 500);
      }
    }
  };

  const handlePointerUp = () => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      setIsDragging(false);
      if (status === 'SWIPING') {
        setStatus('BAD_READ');
        setCardX(0);
      }
    }
  };

  return (
    <div
      id="swipe-card-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none"
      onPointerUp={handlePointerUp}
    >
      <div className="relative w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-6 text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-xl font-bold tracking-wide text-emerald-400">ADMIN: SWIPE CARD</h3>
            <p className="text-xs text-slate-400">Swipe your ID card through the reader</p>
          </div>
          <button
            id="close-swipe-card-btn"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Reader Display */}
        <div className="my-5 rounded-lg bg-slate-950 border border-slate-800 p-4 text-center">
          <div
            className={`text-sm font-mono font-bold tracking-wider ${
              status === 'ACCEPTED'
                ? 'text-emerald-400'
                : status === 'TOO_FAST' || status === 'TOO_SLOW' || status === 'BAD_READ'
                ? 'text-rose-400'
                : 'text-amber-400'
            }`}
          >
            {status === 'IDLE' && 'PLEASE SWIPE CARD'}
            {status === 'SWIPING' && 'READING CARD...'}
            {status === 'TOO_FAST' && 'TOO FAST. TRY AGAIN.'}
            {status === 'TOO_SLOW' && 'TOO SLOW. TRY AGAIN.'}
            {status === 'BAD_READ' && 'BAD READ. TRY AGAIN.'}
            {status === 'ACCEPTED' && 'ACCEPTED. THANK YOU.'}
          </div>
        </div>

        {/* Card Track Reader */}
        <div
          ref={trackRef}
          onPointerMove={handlePointerMove}
          className="relative h-28 bg-slate-800 rounded-lg border-2 border-slate-700 overflow-hidden flex items-center px-2"
        >
          {/* Card Slit line */}
          <div className="absolute top-1/2 left-0 right-0 h-1.5 bg-slate-950 -translate-y-1/2" />

          {/* Prompt arrow */}
          {!cardInWallet && status !== 'ACCEPTED' && (
            <div className="absolute right-4 flex items-center text-slate-500 text-xs font-mono">
              <span>SWIPE</span>
              <ArrowRight className="w-4 h-4 ml-1 animate-pulse" />
            </div>
          )}

          {/* Draggable Card */}
          {!cardInWallet && (
            <div
              onPointerDown={handlePointerDown}
              className="absolute z-20 w-28 h-20 bg-linear-to-br from-cyan-600 to-blue-700 rounded-md border border-cyan-300 shadow-lg p-2.5 cursor-grab active:cursor-grabbing select-none"
              style={{
                transform: `translateX(${cardX}px)`,
                transition: isDragging ? 'none' : 'transform 0.2s ease-out',
              }}
            >
              <div className="flex items-center justify-between text-[10px] text-cyan-100 font-mono">
                <span>SKELD-ID</span>
                <CreditCard className="w-3.5 h-3.5" />
              </div>
              <div className="mt-2 text-xs font-bold text-white tracking-wider">CREWMATE</div>
              <div className="mt-1 text-[9px] text-cyan-200">AUTH #84920</div>
            </div>
          )}
        </div>

        {/* Wallet / Retrieval Area */}
        <div className="mt-6 flex justify-center">
          {cardInWallet ? (
            <button
              id="retrieve-card-btn"
              onClick={handleTakeCard}
              className="group flex items-center space-x-3 px-6 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 transition"
            >
              <div className="w-12 h-8 bg-cyan-600 rounded border border-cyan-300 flex items-center justify-center text-white text-[9px] font-mono group-hover:-translate-y-1 transition-transform">
                ID
              </div>
              <span className="text-sm font-semibold text-slate-200">Tap to Take ID Card from Wallet</span>
            </button>
          ) : (
            <div className="text-xs text-slate-500 font-mono">Card in hand. Drag it through the reader track.</div>
          )}
        </div>
      </div>
    </div>
  );
};
