'use client';

import React from 'react';
import { X, Flame, Zap, Wind, Radio, AlertOctagon } from 'lucide-react';
import { SabotageType, SabotageState } from '@/lib/types';
import { soundFx } from '@/lib/audio';

interface SabotageModalProps {
  currentSabotage: SabotageState;
  onTriggerSabotage: (type: SabotageType) => void;
  onClose: () => void;
}

export const SabotageModal: React.FC<SabotageModalProps> = ({
  currentSabotage,
  onTriggerSabotage,
  onClose,
}) => {
  const handleSelect = (type: SabotageType) => {
    soundFx.playSabotageAlert();
    onTriggerSabotage(type);
    onClose();
  };

  return (
    <div
      id="sabotage-modal-container"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none"
    >
      <div className="relative w-full max-w-lg rounded-2xl border-2 border-rose-600/60 bg-slate-950 shadow-2xl p-6 text-slate-100">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Flame className="w-6 h-6 text-rose-500 animate-pulse" />
            <div>
              <h3 className="text-xl font-bold tracking-wider text-rose-500">IMPOSTOR SABOTAGE</h3>
              <p className="text-xs text-slate-400">Trigger ship emergencies to disrupt crew and split them up</p>
            </div>
          </div>
          <button
            id="close-sabotage-btn"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sabotage Options Grid */}
        <div className="my-6 grid grid-cols-2 gap-4">
          {/* Reactor Meltdown */}
          <button
            id="sabotage-reactor-btn"
            onClick={() => handleSelect('reactor')}
            disabled={currentSabotage.active}
            className="p-4 rounded-xl border border-slate-800 bg-slate-900 hover:border-rose-500 hover:bg-rose-950/30 text-left transition group disabled:opacity-50 disabled:pointer-events-none"
          >
            <div className="w-10 h-10 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 mb-3 group-hover:scale-110 transition-transform">
              <AlertOctagon className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-slate-100 group-hover:text-rose-400">Reactor Meltdown</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              30s critical countdown. Two crewmates must press pads in Reactor to abort.
            </p>
          </button>

          {/* Oxygen Depletion */}
          <button
            id="sabotage-o2-btn"
            onClick={() => handleSelect('o2')}
            disabled={currentSabotage.active}
            className="p-4 rounded-xl border border-slate-800 bg-slate-900 hover:border-emerald-500 hover:bg-emerald-950/30 text-left transition group disabled:opacity-50 disabled:pointer-events-none"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mb-3 group-hover:scale-110 transition-transform">
              <Wind className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-slate-100 group-hover:text-emerald-400">O2 Depletion</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              30s critical countdown. Crewmates must input override codes in O2 and Admin.
            </p>
          </button>

          {/* Electrical / Lights */}
          <button
            id="sabotage-lights-btn"
            onClick={() => handleSelect('lights')}
            disabled={currentSabotage.active}
            className="p-4 rounded-xl border border-slate-800 bg-slate-900 hover:border-amber-500 hover:bg-amber-950/30 text-left transition group disabled:opacity-50 disabled:pointer-events-none"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 mb-3 group-hover:scale-110 transition-transform">
              <Zap className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-slate-100 group-hover:text-amber-400">Sabotage Lights</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Severe visibility loss for Crewmates. Impostor vision remains untouched.
            </p>
          </button>

          {/* Communications */}
          <button
            id="sabotage-comms-btn"
            onClick={() => handleSelect('none')}
            className="p-4 rounded-xl border border-slate-800 bg-slate-900 hover:border-cyan-500 hover:bg-cyan-950/30 text-left transition group"
          >
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 mb-3 group-hover:scale-110 transition-transform">
              <Radio className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-slate-100 group-hover:text-cyan-400">Cancel / Clear</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Close sabotage console without deploying disruptions.
            </p>
          </button>
        </div>

        {currentSabotage.active && (
          <div className="flex items-center justify-between p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs font-mono">
            <span>ACTIVE: {currentSabotage.type.toUpperCase()}</span>
            <span>TIME REMAINING: {Math.ceil(currentSabotage.timer)}s</span>
          </div>
        )}
      </div>
    </div>
  );
};
