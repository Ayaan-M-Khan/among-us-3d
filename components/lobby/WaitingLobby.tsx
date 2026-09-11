'use client';

import React, { useState } from 'react';
import { Copy, Check, Users, Play, Crown, Plus, Sliders, LogOut } from 'lucide-react';
import { GameState, GameSettings, PLAYER_COLORS, PlayerData } from '@/lib/types';
import { soundFx } from '@/lib/audio';

interface WaitingLobbyProps {
  state: GameState;
  localPlayerId: string;
  isHost: boolean;
  onUpdateSettings: (settings: Partial<GameSettings>) => void;
  onAddBot: () => void;
  onStartGame: () => void;
  onLeave: () => void;
}

export const WaitingLobby: React.FC<WaitingLobbyProps> = ({
  state,
  localPlayerId,
  isHost,
  onUpdateSettings,
  onAddBot,
  onStartGame,
  onLeave,
}) => {
  const [copied, setCopied] = useState(false);
  const players = Object.values(state.players);
  const canStart = players.length >= 1; // Can start with bots or real players

  const handleCopyCode = () => {
    soundFx.playClick();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(state.lobbyCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      id="waiting-lobby-container"
      className="relative w-full h-[100dvh] flex flex-col justify-between p-6 sm:p-8 bg-slate-950 text-slate-100 select-none overflow-y-auto"
    >
      {/* Background Starfield */}
      <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:28px_28px] opacity-20 pointer-events-none" />

      {/* Header Bar */}
      <div className="relative z-10 w-full max-w-6xl mx-auto flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-slate-900 px-4 py-2 rounded-xl border border-slate-800">
            <span className="text-xs font-mono text-slate-400">LOBBY CODE:</span>
            <span className="text-lg font-mono font-black tracking-widest text-cyan-400">
              {state.lobbyCode}
            </span>
            <button
              id="copy-lobby-code-btn"
              onClick={handleCopyCode}
              className="p-1 text-slate-400 hover:text-white transition"
              title="Copy Code"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <span className="text-xs font-mono text-slate-500 hidden sm:inline">
            Share this code for friends to join via WebRTC
          </span>
        </div>

        <button
          id="leave-lobby-btn"
          onClick={onLeave}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-400 hover:text-rose-400 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Leave</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="relative z-10 w-full max-w-6xl mx-auto my-auto py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Players Grid (Left 2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-cyan-400" />
              <h2 className="text-lg font-bold text-slate-100">
                Connected Crew ({players.length} / 10)
              </h2>
            </div>

            {/* Add Bot button */}
            {isHost && players.length < 10 && (
              <button
                id="lobby-add-bot-btn"
                onClick={() => {
                  soundFx.playClick();
                  onAddBot();
                }}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-cyan-300 transition active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Dummy Bot</span>
              </button>
            )}
          </div>

          {/* Player Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {players.map((p) => {
              const colorInfo = PLAYER_COLORS[p.color] || PLAYER_COLORS.red;
              const isPlayerHost = p.id === state.hostId;
              const isMe = p.id === localPlayerId;

              return (
                <div
                  key={p.id}
                  className={`relative p-4 rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                    isMe
                      ? 'bg-slate-900 border-cyan-500 shadow-md shadow-cyan-500/10'
                      : 'bg-slate-900/70 border-slate-800'
                  }`}
                >
                  {/* Host Crown */}
                  {isPlayerHost && (
                    <div className="absolute top-2 left-2 p-1 rounded bg-amber-500/20 text-amber-400">
                      <Crown className="w-3.5 h-3.5" />
                    </div>
                  )}

                  {/* Bot Tag */}
                  {p.isBot && (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-slate-800 text-[9px] font-mono text-slate-400">
                      BOT
                    </span>
                  )}

                  {/* Avatar graphic */}
                  <div
                    className="w-12 h-16 rounded-t-full rounded-b-md relative flex items-center justify-center border-2 border-black/40 my-2"
                    style={{ backgroundColor: colorInfo.hex }}
                  >
                    <div className="w-7 h-4 rounded-full bg-cyan-200 border border-slate-700 absolute top-3 shadow-inner" />
                  </div>

                  <span className="text-xs font-bold text-slate-200 truncate max-w-24 mt-1">
                    {p.name} {isMe ? '(You)' : ''}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{colorInfo.name}</span>
                </div>
              );
            })}

            {/* Empty Slots */}
            {Array.from({ length: Math.max(0, 10 - players.length) }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="p-4 rounded-xl border border-dashed border-slate-800/80 bg-slate-950/40 flex flex-col items-center justify-center text-slate-600 min-h-32"
              >
                <span className="text-xs font-mono">Empty Slot</span>
              </div>
            ))}
          </div>
        </div>

        {/* Match Settings Panel (Right 1 col) */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-md p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 border-b border-slate-800 pb-3 mb-4">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-slate-200">
                Match Settings {isHost ? '(Host)' : '(View Only)'}
              </h3>
            </div>

            <div className="space-y-4 text-xs font-mono">
              {/* Impostor count */}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Number of Impostors:</span>
                {isHost ? (
                  <select
                    value={state.settings.impostorCount}
                    onChange={(e) => onUpdateSettings({ impostorCount: Number(e.target.value) })}
                    className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-cyan-300 font-bold focus:outline-none"
                  >
                    <option value={1}>1 Impostor</option>
                    <option value={2}>2 Impostors</option>
                  </select>
                ) : (
                  <span className="text-cyan-300 font-bold">{state.settings.impostorCount}</span>
                )}
              </div>

              {/* Kill Cooldown */}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Kill Cooldown:</span>
                {isHost ? (
                  <select
                    value={state.settings.killCooldown}
                    onChange={(e) => onUpdateSettings({ killCooldown: Number(e.target.value) })}
                    className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-cyan-300 font-bold focus:outline-none"
                  >
                    <option value={15}>15s (Fast)</option>
                    <option value={25}>25s (Default)</option>
                    <option value={35}>35s (Tactical)</option>
                  </select>
                ) : (
                  <span className="text-cyan-300 font-bold">{state.settings.killCooldown}s</span>
                )}
              </div>

              {/* Move Speed */}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Player Speed:</span>
                {isHost ? (
                  <select
                    value={state.settings.playerSpeed}
                    onChange={(e) => onUpdateSettings({ playerSpeed: Number(e.target.value) })}
                    className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-cyan-300 font-bold focus:outline-none"
                  >
                    <option value={1.0}>1.0x (Normal)</option>
                    <option value={1.25}>1.25x (Brisk)</option>
                    <option value={1.5}>1.5x (Fast)</option>
                  </select>
                ) : (
                  <span className="text-cyan-300 font-bold">{state.settings.playerSpeed}x</span>
                )}
              </div>

              {/* Task Count */}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Task Assignments:</span>
                {isHost ? (
                  <select
                    value={state.settings.taskCount}
                    onChange={(e) => onUpdateSettings({ taskCount: Number(e.target.value) })}
                    className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-cyan-300 font-bold focus:outline-none"
                  >
                    <option value={2}>2 Tasks</option>
                    <option value={3}>3 Tasks</option>
                    <option value={4}>4 Tasks</option>
                    <option value={5}>5 Tasks</option>
                  </select>
                ) : (
                  <span className="text-cyan-300 font-bold">{state.settings.taskCount} Tasks</span>
                )}
              </div>

              {/* Discussion / Voting Time */}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Discussion / Voting:</span>
                <span className="text-slate-200">
                  {state.settings.discussionTime}s / {state.settings.votingTime}s
                </span>
              </div>
            </div>
          </div>

          {/* Launch Controls */}
          <div className="mt-8 pt-4 border-t border-slate-800 space-y-2">
            {isHost ? (
              <button
                id="start-game-btn"
                onClick={() => {
                  soundFx.playClick();
                  onStartGame();
                }}
                disabled={!canStart}
                className="w-full py-4 rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-extrabold text-sm tracking-widest uppercase shadow-lg shadow-emerald-600/30 active:scale-98 transition flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>START GAME</span>
              </button>
            ) : (
              <div className="text-center py-4 text-xs font-mono text-cyan-400 animate-pulse">
                WAITING FOR HOST TO LAUNCH MATCH...
              </div>
            )}
            <p className="text-[10px] text-center text-slate-500 font-mono">
              {players.length < 4
                ? 'Tip: Add bots or connect friends to fill 4+ players'
                : 'Ready for launch!'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
