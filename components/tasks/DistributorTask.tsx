'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, Check } from 'lucide-react';
import { soundFx } from '@/lib/audio';

interface DistributorTaskProps {
  roomName: string;
  onComplete: () => void;
  onClose: () => void;
}

export const DistributorTask: React.FC<DistributorTaskProps> = ({ roomName, onComplete, onClose }) => {
  const [stage, setStage] = useState(0); // 0, 1, 2
  const [angle, setAngle] = useState(0);
  const [completedStages, setCompletedStages] = useState([false, false, false]);

  const animRef = useRef<number | null>(null);
  const angleRef = useRef(0);

  useEffect(() => {
    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;
      const speed = 180 + stage * 60; // deg per sec
      angleRef.current = (angleRef.current + speed * dt) % 360;
      setAngle(angleRef.current);
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [stage]);

  const handleCalibrate = () => {
    // Target zone is around 90 degrees (facing right, near the connector contact)
    const currentA = angleRef.current;
    // Target is between 80 and 100 degrees
    const inTarget = currentA >= 75 && currentA <= 105;

    if (inTarget) {
      soundFx.playClick();
      const nextStages = [...completedStages];
      nextStages[stage] = true;
      setCompletedStages(nextStages);

      if (stage >= 2) {
        soundFx.playTaskComplete();
        setTimeout(() => {
          onComplete();
        }, 450);
      } else {
        setStage(stage + 1);
      }
    } else {
      // Failed calibration: reset to stage 0
      soundFx.playClick();
      setStage(0);
      setCompletedStages([false, false, false]);
    }
  };

  return (
    <div
      id="distributor-task-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none"
    >
      <div className="relative w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-6 text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-xl font-bold tracking-wide text-purple-400">
              {roomName.toUpperCase()}: CALIBRATE DISTRIBUTOR
            </h3>
            <p className="text-xs text-slate-400">Align node when node contacts the power terminal</p>
          </div>
          <button
            id="close-distributor-btn"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stage Progress indicators */}
        <div className="my-4 flex items-center justify-center space-x-6">
          {[0, 1, 2].map((s) => (
            <div key={s} className="flex items-center space-x-2">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center border-2 text-xs font-mono font-bold transition ${
                  completedStages[s]
                    ? 'bg-emerald-500 border-emerald-300 text-white'
                    : s === stage
                    ? 'bg-purple-600 border-purple-300 text-white animate-pulse'
                    : 'bg-slate-800 border-slate-700 text-slate-500'
                }`}
              >
                {completedStages[s] ? <Check className="w-4 h-4" /> : s + 1}
              </div>
            </div>
          ))}
        </div>

        {/* Dial Visualizer */}
        <div className="relative w-48 h-48 mx-auto my-6 flex items-center justify-center">
          {/* Dial Background Ring */}
          <div className="absolute inset-0 rounded-full border-4 border-slate-700 bg-slate-950 shadow-inner" />

          {/* Target Terminal at 90 deg (Right) */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 w-5 h-8 bg-purple-500 rounded-r-md shadow-lg shadow-purple-500/50" />

          {/* Center Hub */}
          <div className="w-12 h-12 rounded-full bg-slate-800 border-2 border-slate-600 z-10 flex items-center justify-center">
            <div className="w-4 h-4 rounded-full bg-purple-400 animate-ping" />
          </div>

          {/* Rotating Spinner Arm */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{ transform: `rotate(${angle}deg)` }}
          >
            <div className="w-1/2 h-2 bg-linear-to-r from-transparent via-purple-400 to-amber-300 translate-x-1/4 rounded-full flex items-center justify-end">
              <div className="w-4 h-4 rounded-full bg-amber-400 shadow-md shadow-amber-400/80 -mr-1" />
            </div>
          </div>
        </div>

        {/* Calibrate Button */}
        <div className="flex justify-center">
          <button
            id="calibrate-trigger-btn"
            onClick={handleCalibrate}
            className="w-full py-3.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold tracking-wider text-sm shadow-lg shadow-purple-600/30 active:scale-98 transition"
          >
            CALIBRATE STAGE {stage + 1}
          </button>
        </div>
      </div>
    </div>
  );
};
