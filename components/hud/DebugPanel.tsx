'use client';

import React, { useState, useEffect } from 'react';
import { Terminal, Users, ShieldAlert, Zap, Skull, CheckCircle, ChevronDown, ChevronUp, Activity } from 'lucide-react';
import { PlayerData, SabotageType } from '@/lib/types';

interface DebugPanelProps {
  player: PlayerData;
  playerCount: number;
  aliveCount: number;
  impostorCount: number;
  taskProgress: number;
  fps: number;
  currentRoom: string;
  logs: string[];
  onAddBot: () => void;
  onToggleRole: () => void;
  onKillNearest: () => void;
  onTriggerMeeting: () => void;
  onAutoCompleteTask: () => void;
  onTriggerSabotage: (type: SabotageType) => void;
}

export const DebugPanel: React.FC<DebugPanelProps> = ({
  player,
  playerCount,
  aliveCount,
  impostorCount,
  taskProgress,
  fps,
  currentRoom,
  logs,
  onAddBot,
  onToggleRole,
  onKillNearest,
  onTriggerMeeting,
  onAutoCompleteTask,
  onTriggerSabotage,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showLogs, setShowLogs] = useState(false);

  return (
    <div id="debug-panel-root" className="fixed top-4 right-4 z-40 select-none text-xs font-mono">
      <div className="rounded-xl border border-slate-700 bg-slate-950/85 backdrop-blur-md shadow-2xl overflow-hidden transition-all duration-200 w-72 sm:w-80">
        {/* Header Toggle */}
        <div
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center justify-between px-3 py-2 bg-slate-900/90 border-b border-slate-800 cursor-pointer hover:bg-slate-800 transition"
        >
          <div className="flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <span className="font-bold text-slate-200">DEBUG & TESTING TRAY</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
              {fps} FPS
            </span>
            {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </div>
        </div>

        {/* Expanded Panel */}
        {isOpen && (
          <div className="p-3 space-y-3">
            {/* Quick Status */}
            <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-400 bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
              <div>Role: <span className={player.role === 'impostor' ? 'text-red-400 font-bold' : 'text-cyan-400 font-bold'}>{player.role.toUpperCase()}</span></div>
              <div>Room: <span className="text-white font-semibold">{currentRoom || 'Corridor'}</span></div>
              <div>Players: <span className="text-white font-semibold">{aliveCount}/{playerCount}</span></div>
              <div>Impostors: <span className="text-red-400 font-semibold">{impostorCount}</span></div>
              <div>Pos: <span className="text-slate-300">{Math.round(player.x)}, {Math.round(player.z)}</span></div>
              <div>Tasks: <span className="text-emerald-400 font-semibold">{taskProgress}%</span></div>
            </div>

            {/* Action Buttons for Single-Client Testing */}
            <div className="grid grid-cols-2 gap-2">
              <button
                id="debug-add-bot-btn"
                onClick={onAddBot}
                className="flex items-center justify-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition active:scale-95"
                title="Hotkey: B"
              >
                <Users className="w-3.5 h-3.5 text-blue-400" />
                <span>Add Bot [B]</span>
              </button>

              <button
                id="debug-toggle-role-btn"
                onClick={onToggleRole}
                className="flex items-center justify-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition active:scale-95"
                title="Hotkey: R (when not near body)"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                <span>Swap Role [R]</span>
              </button>

              <button
                id="debug-kill-nearest-btn"
                onClick={onKillNearest}
                className="flex items-center justify-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition active:scale-95"
                title="Hotkey: K"
              >
                <Skull className="w-3.5 h-3.5 text-rose-400" />
                <span>Kill Dummy [K]</span>
              </button>

              <button
                id="debug-call-meeting-btn"
                onClick={onTriggerMeeting}
                className="flex items-center justify-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition active:scale-95"
                title="Hotkey: M"
              >
                <Activity className="w-3.5 h-3.5 text-yellow-400" />
                <span>Meeting [M]</span>
              </button>

              <button
                id="debug-autocomplete-task-btn"
                onClick={onAutoCompleteTask}
                className="flex items-center justify-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition active:scale-95 col-span-2"
                title="Hotkey: T"
              >
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>Auto Complete Task [T]</span>
              </button>
            </div>

            {/* Real-time State Log Toggle */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>State & Sync Logs</span>
              <button
                id="toggle-state-logs-btn"
                onClick={() => setShowLogs(!showLogs)}
                className="text-cyan-400 hover:underline"
              >
                {showLogs ? 'Hide' : 'Show Logs'}
              </button>
            </div>

            {showLogs && (
              <div className="max-h-28 overflow-y-auto bg-slate-950 p-2 rounded border border-slate-800 text-[10px] space-y-1 text-slate-400">
                {logs.length === 0 ? (
                  <div>No logs recorded yet.</div>
                ) : (
                  logs.slice(-12).map((log, idx) => (
                    <div key={idx} className="truncate text-slate-300">
                      &gt; {log}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
