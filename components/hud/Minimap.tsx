'use client';

import React, { useState } from 'react';
import { MapPin, Maximize2, Minimize2, AlertTriangle } from 'lucide-react';
import { PlayerData, SabotageState } from '@/lib/types';
import { SKELD_ROOMS, SKELD_TASKS, SKELD_VENTS } from '@/lib/skeld-map';

interface MinimapProps {
  player: PlayerData;
  sabotage: SabotageState;
  isImpostor: boolean;
}

export const Minimap: React.FC<MinimapProps> = ({ player, sabotage, isImpostor }) => {
  const [expanded, setExpanded] = useState(false);

  // Map world coordinate bounding box
  // x: -44 to +40, z: -30 to +32
  const minX = -44;
  const maxX = 42;
  const minZ = -30;
  const maxZ = 34;

  const worldToMap = (wx: number, wz: number) => {
    const normX = (wx - minX) / (maxX - minX);
    const normY = (wz - minZ) / (maxZ - minZ);
    return {
      x: Math.max(0, Math.min(100, normX * 100)),
      y: Math.max(0, Math.min(100, normY * 100)),
    };
  };

  const playerPos = worldToMap(player.x, player.z);

  return (
    <div
      id="skeld-minimap-container"
      className={`fixed bottom-4 left-4 z-40 transition-all duration-200 select-none ${
        expanded ? 'w-80 h-72' : 'w-48 h-40'
      }`}
    >
      <div className="relative w-full h-full rounded-xl border border-slate-700 bg-slate-950/85 backdrop-blur-md shadow-2xl p-2 overflow-hidden flex flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between px-1 pb-1 text-[10px] font-mono text-slate-400 border-b border-slate-800">
          <div className="flex items-center space-x-1">
            <span className="font-bold text-slate-200">THE SKELD</span>
            {sabotage.active && (
              <span className="flex items-center text-rose-400 font-bold animate-pulse">
                <AlertTriangle className="w-3 h-3 mr-0.5" />
                {sabotage.type.toUpperCase()}
              </span>
            )}
          </div>
          <button
            id="toggle-minimap-size-btn"
            onClick={() => setExpanded(!expanded)}
            className="p-1 text-slate-400 hover:text-white rounded"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Blueprint Vector Radar */}
        <div className="relative flex-1 w-full mt-1 bg-slate-900/60 rounded border border-slate-800/80 overflow-hidden">
          {/* Subtle radar grid line */}
          <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:12px_12px] opacity-40 pointer-events-none" />

          {/* Rooms outlines */}
          {SKELD_ROOMS.map((r) => {
            const topLeft = worldToMap(r.x - r.w / 2, r.z - r.d / 2);
            const botRight = worldToMap(r.x + r.w / 2, r.z + r.d / 2);
            const width = botRight.x - topLeft.x;
            const height = botRight.y - topLeft.y;

            const isSabotaged =
              (sabotage.active && sabotage.type === 'reactor' && r.name === 'Reactor') ||
              (sabotage.active && sabotage.type === 'o2' && (r.name === 'O2' || r.name === 'Admin')) ||
              (sabotage.active && sabotage.type === 'lights' && r.name === 'Electrical');

            return (
              <div
                key={r.name}
                className={`absolute rounded-xs border transition-colors flex items-center justify-center ${
                  isSabotaged
                    ? 'border-rose-500 bg-rose-500/30 animate-pulse'
                    : 'border-cyan-800/50 bg-cyan-950/25'
                }`}
                style={{
                  left: `${topLeft.x}%`,
                  top: `${topLeft.y}%`,
                  width: `${width}%`,
                  height: `${height}%`,
                }}
              >
                {expanded && (
                  <span className="text-[7px] font-mono text-cyan-200/60 truncate pointer-events-none px-0.5">
                    {r.name}
                  </span>
                )}
              </div>
            );
          })}

          {/* Impostor Vents */}
          {isImpostor &&
            SKELD_VENTS.map((v) => {
              const pos = worldToMap(v.x, v.z);
              return (
                <div
                  key={v.id}
                  className="absolute w-2.5 h-2.5 -ml-1.25 -mt-1.25 rounded-xs bg-rose-500/80 border border-white/60 shadow-xs z-10 flex items-center justify-center"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  title={`Vent: ${v.room}`}
                >
                  <div className="w-1 h-1 bg-white rounded-full" />
                </div>
              );
            })}

          {/* Tasks icons (if player has incomplete task) */}
          {player.tasks
            .filter((t) => !t.completed)
            .map((t) => {
              const def = SKELD_TASKS.find((k) => k.id === t.taskId);
              if (!def) return null;
              const pos = worldToMap(def.x, def.z);
              return (
                <div
                  key={t.id}
                  className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-amber-400 border border-slate-900 flex items-center justify-center shadow-md animate-bounce z-20"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  title={`Task: ${t.name}`}
                >
                  <span className="text-[8px] font-bold text-slate-950 leading-none">!</span>
                </div>
              );
            })}

          {/* Local Player Marker */}
          <div
            className="absolute w-3.5 h-3.5 -ml-1.75 -mt-1.75 rounded-full border-2 border-white shadow-lg shadow-cyan-400/50 z-30 flex items-center justify-center transition-all duration-75"
            style={{
              left: `${playerPos.x}%`,
              top: `${playerPos.y}%`,
              backgroundColor: isImpostor ? '#ef4444' : '#38bdf8',
            }}
          >
            <div className="w-1 h-1 bg-white rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
