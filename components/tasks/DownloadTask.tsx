'use client';

import React, { useState, useEffect } from 'react';
import { X, Download, HardDrive, ArrowRight } from 'lucide-react';
import { soundFx } from '@/lib/audio';

interface DownloadTaskProps {
  roomName: string;
  onComplete: () => void;
  onClose: () => void;
}

export const DownloadTask: React.FC<DownloadTaskProps> = ({ roomName, onComplete, onClose }) => {
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let timer: any = null;
    if (downloading && progress < 100) {
      timer = setInterval(() => {
        setProgress((prev) => {
          const next = prev + 5;
          if (next >= 100) {
            clearInterval(timer);
            soundFx.playTaskComplete();
            setTimeout(() => {
              onComplete();
            }, 500);
            return 100;
          }
          return next;
        });
      }, 150);
    }
    return () => clearInterval(timer);
  }, [downloading, progress, onComplete]);

  const handleStart = () => {
    soundFx.playClick();
    setDownloading(true);
  };

  return (
    <div
      id="download-task-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none"
    >
      <div className="relative w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-6 text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-xl font-bold tracking-wide text-blue-400">
              {roomName.toUpperCase()}: DOWNLOAD DATA
            </h3>
            <p className="text-xs text-slate-400">Transfer ship telemetry files to headquarters</p>
          </div>
          <button
            id="close-download-btn"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Transfer Visual Diagram */}
        <div className="my-8 flex items-center justify-around px-4">
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-blue-400 shadow-inner">
              <HardDrive className="w-8 h-8" />
            </div>
            <span className="text-xs font-mono mt-2 text-slate-400">{roomName}</span>
          </div>

          <div className="flex flex-col items-center">
            <div className={`flex items-center space-x-1 ${downloading ? 'text-blue-400 animate-pulse' : 'text-slate-600'}`}>
              <ArrowRight className="w-5 h-5" />
              <ArrowRight className="w-5 h-5" />
              <ArrowRight className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono text-slate-500 mt-1">
              {downloading ? `${progress}%` : 'STANDBY'}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 shadow-inner">
              <HardDrive className="w-8 h-8" />
            </div>
            <span className="text-xs font-mono mt-2 text-slate-400">HQ Server</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-slate-950 rounded-full h-4 border border-slate-800 overflow-hidden mb-6">
          <div
            className="bg-linear-to-r from-blue-500 to-cyan-400 h-full transition-all duration-150 rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-center">
          {!downloading ? (
            <button
              id="start-download-btn"
              onClick={handleStart}
              className="flex items-center space-x-2 px-8 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm tracking-wider shadow-lg shadow-blue-500/20 active:scale-95 transition"
            >
              <Download className="w-4 h-4" />
              <span>DOWNLOAD</span>
            </button>
          ) : (
            <div className="text-xs font-mono text-cyan-400 animate-pulse font-semibold">
              {progress >= 100 ? 'DOWNLOAD COMPLETE!' : 'TRANSFERRING PACKETS...'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
