'use client';

import React, { useState } from 'react';
import { Play, Users, PlusCircle, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { PlayerColorKey, PLAYER_COLORS } from '@/lib/types';
import { soundFx } from '@/lib/audio';

interface HomeScreenProps {
  playerName: string;
  playerColor: PlayerColorKey;
  onUpdateProfile: (name: string, color: PlayerColorKey) => void;
  onCreateGame: () => void;
  onJoinGame: (code: string) => void;
  onSoloPractice: () => void;
  isConnecting: boolean;
  errorMessage?: string;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  playerName,
  playerColor,
  onUpdateProfile,
  onCreateGame,
  onJoinGame,
  onSoloPractice,
  isConnecting,
  errorMessage,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [isMuted, setIsMuted] = useState(soundFx.getMuted());

  const handleColorSelect = (colorKey: PlayerColorKey) => {
    soundFx.playClick();
    onUpdateProfile(playerName, colorKey);
  };

  const handleToggleAudio = () => {
    const muted = soundFx.toggleMute();
    setIsMuted(muted);
  };

  const currentColorInfo = PLAYER_COLORS[playerColor] || PLAYER_COLORS.red;

  return (
    <div
      id="home-screen-container"
      className="relative w-full h-[100dvh] flex flex-col items-center justify-between p-6 sm:p-8 bg-slate-950 text-slate-100 select-none overflow-y-auto"
    >
      {/* Background Starfield */}
      <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:28px_28px] opacity-25 pointer-events-none" />

      {/* Top Bar with Audio Control */}
      <div className="relative z-10 w-full max-w-4xl flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-mono text-slate-400">SERVERLESS WEBRTC ACTIVE</span>
        </div>
        <button
          id="toggle-audio-btn"
          onClick={handleToggleAudio}
          className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition"
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Central Content Box */}
      <div className="relative z-10 w-full max-w-xl flex flex-col items-center my-auto">
        {/* Title Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-700/50 text-cyan-300 text-xs font-mono mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>3D SOCIAL DEDUCTION SIMULATOR</span>
          </div>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black tracking-widest text-transparent bg-clip-text bg-linear-to-r from-cyan-400 via-sky-200 to-blue-500 drop-shadow-[0_0_25px_rgba(56,189,248,0.4)]">
            THE SKELD
          </h1>
          <p className="mt-2 text-xs sm:text-sm font-mono text-slate-400">
            Work together to fix the ship. Beware the Impostors among us.
          </p>
        </div>

        {/* Profile Card */}
        <div className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-md shadow-2xl p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6">
            {/* Astronaut Avatar Preview */}
            <div className="flex flex-col items-center">
              <div
                className="w-20 h-28 rounded-t-full rounded-b-xl relative flex items-center justify-center border-4 border-black/50 shadow-2xl transition-all duration-300 transform hover:scale-105"
                style={{ backgroundColor: currentColorInfo.hex }}
              >
                {/* Visor */}
                <div className="w-12 h-6 rounded-full bg-cyan-200 border-2 border-slate-700 absolute top-5 shadow-inner" />
                {/* Backpack side preview */}
                <div
                  className="w-4 h-16 rounded-l-md absolute -left-4 top-6 border-2 border-black/40"
                  style={{ backgroundColor: currentColorInfo.darkHex }}
                />
              </div>
              <span className="text-[11px] font-mono text-slate-400 mt-2">{currentColorInfo.name}</span>
            </div>

            {/* Name input & Color Selector */}
            <div className="flex-1 w-full space-y-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">
                  Player Name
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  value={playerName}
                  onChange={(e) => onUpdateProfile(e.target.value.slice(0, 16), playerColor)}
                  placeholder="Enter your name..."
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-semibold placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                  maxLength={16}
                />
              </div>

              {/* Color Palette Grid */}
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">
                  Suit Color
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {Object.values(PLAYER_COLORS).map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => handleColorSelect(c.key)}
                      className={`w-8 h-8 rounded-lg border-2 transition-transform ${
                        playerColor === c.key
                          ? 'border-white scale-115 shadow-md shadow-white/20'
                          : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Error message if any */}
        {errorMessage && (
          <div className="w-full p-3 mb-4 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs font-mono text-center">
            {errorMessage}
          </div>
        )}

        {/* Actions Grid */}
        <div className="w-full space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Create Game */}
            <button
              id="create-game-btn"
              onClick={onCreateGame}
              disabled={isConnecting}
              className="flex items-center justify-center space-x-2 py-3.5 px-4 rounded-xl bg-linear-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold text-sm tracking-wider shadow-lg shadow-blue-500/25 active:scale-98 transition disabled:opacity-50"
            >
              <PlusCircle className="w-4 h-4" />
              <span>CREATE LOBBY</span>
            </button>

            {/* Solo Practice Mode */}
            <button
              id="solo-practice-btn"
              onClick={onSoloPractice}
              disabled={isConnecting}
              className="flex items-center justify-center space-x-2 py-3.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-bold text-sm tracking-wider shadow-md active:scale-98 transition disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              <span>PRACTICE / SOLO</span>
            </button>
          </div>

          {/* Join Code Input Tray */}
          <div className="flex items-center space-x-2 rounded-xl border border-slate-800 bg-slate-900/90 p-1.5">
            <input
              id="join-lobby-code-input"
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 8))}
              placeholder="ENTER LOBBY CODE"
              className="flex-1 px-3 py-2 bg-transparent text-sm font-mono tracking-widest text-center text-white uppercase placeholder-slate-600 focus:outline-none"
              maxLength={8}
            />
            <button
              id="join-game-btn"
              onClick={() => {
                if (joinCode.trim()) {
                  soundFx.playClick();
                  onJoinGame(joinCode.trim());
                }
              }}
              disabled={!joinCode.trim() || isConnecting}
              className="flex items-center space-x-1.5 px-5 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-bold text-xs tracking-wider transition active:scale-95"
            >
              <Users className="w-3.5 h-3.5" />
              <span>JOIN</span>
            </button>
          </div>
        </div>
      </div>

      {/* Footer info */}
      <div className="relative z-10 text-center text-[11px] font-mono text-slate-500">
        Three.js 3D Engine • PeerJS Serverless WebRTC • Built for modern desktop & mobile browsers
      </div>
    </div>
  );
};
