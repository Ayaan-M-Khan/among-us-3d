'use client';

import React, { useState, useEffect } from 'react';
import { Megaphone, MessageSquare, Send, Check, Slash, AlertCircle } from 'lucide-react';
import { PlayerData, MeetingState, ChatMessage, PLAYER_COLORS } from '@/lib/types';
import { soundFx } from '@/lib/audio';

interface MeetingModalProps {
  localPlayer: PlayerData;
  meeting: MeetingState;
  players: Record<string, PlayerData>;
  chatMessages: ChatMessage[];
  onVote: (targetId: string | 'skip') => void;
  onSendChat: (text: string) => void;
}

export const MeetingModal: React.FC<MeetingModalProps> = ({
  localPlayer,
  meeting,
  players,
  chatMessages,
  onVote,
  onSendChat,
}) => {
  const [selectedVote, setSelectedVote] = useState<string | 'skip' | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [showChat, setShowChat] = useState(false);

  const reporter = meeting.reporterId ? players[meeting.reporterId] : null;
  const isAlive = localPlayer.isAlive;
  const hasVoted = Boolean(meeting.votes[localPlayer.id]);
  const playerList = Object.values(players);

  // Auto-switch to voting phase after timer
  const isDiscussion = meeting.phase === 'discussion';
  const isVoting = meeting.phase === 'voting';
  const isResults = meeting.phase === 'results';

  const handleVoteSubmit = (target: string | 'skip') => {
    if (!isAlive || hasVoted || isDiscussion || isResults) return;
    soundFx.playVoteCast();
    setSelectedVote(target);
    onVote(target);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput.trim());
    setChatInput('');
  };

  // Calculate vote tallies for results
  const voteTallies: Record<string, number> = {};
  Object.values(meeting.votes).forEach((target) => {
    voteTallies[target] = (voteTallies[target] || 0) + 1;
  });

  return (
    <div
      id="emergency-meeting-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 select-none"
    >
      <div className="relative w-full max-w-5xl h-[90vh] max-h-[720px] rounded-2xl border-2 border-slate-700 bg-slate-950 shadow-2xl flex flex-col overflow-hidden">
        {/* Meeting Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-red-600/20 border border-red-500/40 text-red-500 animate-bounce">
              <Megaphone className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-wider text-slate-100 uppercase">
                {meeting.isEmergencyButton ? 'EMERGENCY MEETING' : 'DEAD BODY REPORTED'}
              </h2>
              {reporter && (
                <p className="text-xs text-slate-400 font-mono">
                  Called by <span className="font-bold text-white">{reporter.name}</span>
                </p>
              )}
            </div>
          </div>

          {/* Phase & Countdown Timer */}
          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-xs font-mono text-slate-400 uppercase">
                {isDiscussion ? 'Discussion Phase' : isVoting ? 'Voting Phase' : 'Results'}
              </div>
              <div className="text-2xl font-black font-mono text-amber-400">
                {Math.max(0, Math.ceil(meeting.timer))}s
              </div>
            </div>

            {/* Toggle Chat button */}
            <button
              id="toggle-meeting-chat-btn"
              onClick={() => setShowChat(!showChat)}
              className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl border text-sm font-semibold transition ${
                showChat
                  ? 'bg-blue-600 border-blue-400 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Chat</span>
              {chatMessages.length > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full bg-blue-500 text-[10px] text-white">
                  {chatMessages.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex overflow-hidden">
          {/* Players Grid Area */}
          <div className="flex-1 p-6 flex flex-col justify-between overflow-y-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {playerList.map((p) => {
                const colorInfo = PLAYER_COLORS[p.color] || PLAYER_COLORS.red;
                const isTargetReporter = p.id === meeting.reporterId;
                const targetHasVoted = Boolean(meeting.votes[p.id]);
                const isSelected = selectedVote === p.id;
                const votesReceived = voteTallies[p.id] || 0;

                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      if (p.isAlive && !hasVoted && isVoting && isAlive) {
                        handleVoteSubmit(p.id);
                      }
                    }}
                    className={`relative p-3.5 rounded-xl border-2 transition-all flex flex-col items-center justify-center ${
                      !p.isAlive
                        ? 'bg-slate-900/40 border-slate-800/60 opacity-50 cursor-not-allowed'
                        : isSelected
                        ? 'bg-red-950/40 border-red-500 shadow-lg shadow-red-500/20 scale-102'
                        : isVoting && isAlive && !hasVoted
                        ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 hover:border-cyan-400 cursor-pointer active:scale-98'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    {/* Reporter Badge */}
                    {isTargetReporter && (
                      <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[9px] font-bold text-amber-400">
                        REPORTER
                      </span>
                    )}

                    {/* Voted Checkmark */}
                    {targetHasVoted && !isResults && (
                      <span className="absolute top-2 right-2 p-1 rounded-full bg-emerald-500/20 text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}

                    {/* Avatar Icon */}
                    <div
                      className={`w-12 h-16 rounded-t-full rounded-b-md relative flex items-center justify-center border-2 border-black/40 my-2 ${
                        !p.isAlive ? 'grayscale rotate-90 scale-75' : ''
                      }`}
                      style={{ backgroundColor: colorInfo.hex }}
                    >
                      <div className="w-7 h-4 rounded-full bg-cyan-200 border border-slate-700 absolute top-3 shadow-inner" />
                    </div>

                    {/* Name */}
                    <span className="text-xs font-bold text-slate-100 truncate max-w-28 mt-1">
                      {p.name} {p.id === localPlayer.id ? '(You)' : ''}
                    </span>

                    {/* Status text */}
                    <span
                      className={`text-[10px] font-mono mt-0.5 ${
                        !p.isAlive ? 'text-rose-400 font-bold' : 'text-slate-400'
                      }`}
                    >
                      {!p.isAlive ? 'DEAD' : targetHasVoted ? 'Voted' : 'Thinking...'}
                    </span>

                    {/* Vote tallies revealed in results phase */}
                    {isResults && votesReceived > 0 && (
                      <div className="mt-2 px-2 py-0.5 rounded-full bg-red-500/30 border border-red-500 text-xs font-bold text-red-300 font-mono">
                        {votesReceived} vote{votesReceived > 1 ? 's' : ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Skip Vote Button Tray */}
            <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between">
              <div className="text-xs font-mono text-slate-400">
                {!isAlive
                  ? 'Ghosts cannot vote. You can still discuss in chat.'
                  : hasVoted
                  ? 'Your vote has been cast. Waiting for remaining players...'
                  : isDiscussion
                  ? 'Discussion in progress. Voting unlocks shortly...'
                  : 'Select an avatar above to vote, or skip below.'}
              </div>

              {isAlive && !hasVoted && isVoting && (
                <button
                  id="skip-vote-btn"
                  onClick={() => handleVoteSubmit('skip')}
                  className="flex items-center space-x-2 px-6 py-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 hover:border-slate-500 text-slate-200 text-sm font-bold active:scale-95 transition"
                >
                  <Slash className="w-4 h-4" />
                  <span>SKIP VOTE</span>
                </button>
              )}

              {isResults && (
                <div className="text-sm font-mono text-cyan-400 font-bold">
                  Skipped Votes: {voteTallies['skip'] || 0}
                </div>
              )}
            </div>
          </div>

          {/* Chat Side Drawer */}
          {showChat && (
            <div className="w-80 border-l border-slate-800 bg-slate-900/90 flex flex-col">
              <div className="p-3 border-b border-slate-800 text-xs font-bold font-mono text-slate-300">
                MEETING CHAT
              </div>

              {/* Messages list */}
              <div className="flex-1 p-3 overflow-y-auto space-y-2.5">
                {chatMessages.length === 0 ? (
                  <div className="text-center text-xs text-slate-500 py-8">
                    No messages yet. Ask where the body was!
                  </div>
                ) : (
                  chatMessages.map((msg) => {
                    const colorInfo = PLAYER_COLORS[msg.senderColor] || PLAYER_COLORS.red;
                    return (
                      <div key={msg.id} className="text-xs bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold truncate" style={{ color: colorInfo.hex }}>
                            {msg.senderName}
                          </span>
                          <span className="text-[9px] text-slate-500">
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-slate-200 break-words">{msg.text}</p>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Send form */}
              <form onSubmit={handleSend} className="p-2.5 border-t border-slate-800 flex items-center space-x-2">
                <input
                  id="meeting-chat-input"
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message..."
                  maxLength={100}
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  className="p-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
