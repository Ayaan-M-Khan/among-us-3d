'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import { soundFx } from '@/lib/audio';

interface WireTaskProps {
  onComplete: () => void;
  onClose: () => void;
}

const WIRE_COLORS = [
  { id: 'red', hex: '#ef4444', label: 'Red' },
  { id: 'blue', hex: '#3b82f6', label: 'Blue' },
  { id: 'yellow', hex: '#eab308', label: 'Yellow' },
  { id: 'magenta', hex: '#ec4899', label: 'Pink' },
];

export const WireTask: React.FC<WireTaskProps> = ({ onComplete, onClose }) => {
  const [rightOrder] = useState<string[]>(() => {
    const colors = [...WIRE_COLORS.map((c) => c.id)];
    colors.sort(() => Math.random() - 0.5);
    return colors;
  });
  const [connections, setConnections] = useState<
    Record<string, { x1: number; y1: number; x2: number; y2: number }>
  >({});
  const [activeWire, setActiveWire] = useState<{
    color: string;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const rightNodesRef = useRef<Record<string, HTMLDivElement | null>>({});

  const handlePointerDown = (color: string, e: React.PointerEvent) => {
    if (connections[color]) return; // already connected
    soundFx.playClick();
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect() || { left: 0, top: 0 };

    const startX = rect.right - containerRect.left;
    const startY = rect.top + rect.height / 2 - containerRect.top;

    setActiveWire({
      color,
      startX,
      startY,
      currentX: e.clientX - containerRect.left,
      currentY: e.clientY - containerRect.top,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activeWire || !containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    setActiveWire((prev) =>
      prev
        ? {
            ...prev,
            currentX: e.clientX - containerRect.left,
            currentY: e.clientY - containerRect.top,
          }
        : null
    );
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const containerEl = containerRef.current;
    if (!activeWire || !containerEl) return;

    // Check collision with right nodes
    let connected = false;
    rightOrder.forEach((color) => {
      const node = rightNodesRef.current[color];
      if (node) {
        const rect = node.getBoundingClientRect();
        if (
          e.clientX >= rect.left - 15 &&
          e.clientX <= rect.right + 15 &&
          e.clientY >= rect.top - 15 &&
          e.clientY <= rect.bottom + 15
        ) {
          if (activeWire.color === color) {
            // Correct connection!
            soundFx.playClick();
            const cRect = containerEl.getBoundingClientRect();
            const x2 = rect.left - cRect.left;
            const y2 = rect.top + rect.height / 2 - cRect.top;

            const nextConns = {
              ...connections,
              [color]: {
                x1: activeWire.startX,
                y1: activeWire.startY,
                x2,
                y2,
              },
            };
            setConnections(nextConns);
            connected = true;

            // Check if all connected
            if (Object.keys(nextConns).length === 4) {
              soundFx.playTaskComplete();
              setTimeout(() => {
                onComplete();
              }, 450);
            }
          }
        }
      }
    });

    setActiveWire(null);
  };

  const getColorHex = (id: string) => WIRE_COLORS.find((c) => c.id === id)?.hex || '#ffffff';

  return (
    <div
      id="wire-task-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <div
        ref={containerRef}
        className="relative w-full max-w-lg rounded-xl border border-slate-700 bg-slate-900 shadow-2xl p-6 text-slate-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-xl font-bold tracking-wide text-amber-400">ELECTRICAL: FIX WIRING</h3>
            <p className="text-xs text-slate-400">Drag each colored wire to the matching terminal</p>
          </div>
          <button
            id="close-wire-task-btn"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SVG wires layer */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
          {/* Completed wires */}
          {Object.entries(connections).map(([color, coords]) => (
            <line
              key={color}
              x1={coords.x1}
              y1={coords.y1}
              x2={coords.x2}
              y2={coords.y2}
              stroke={getColorHex(color)}
              strokeWidth="10"
              strokeLinecap="round"
            />
          ))}

          {/* Active dragging wire */}
          {activeWire && (
            <line
              x1={activeWire.startX}
              y1={activeWire.startY}
              x2={activeWire.currentX}
              y2={activeWire.currentY}
              stroke={getColorHex(activeWire.color)}
              strokeWidth="10"
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* Terminals Container */}
        <div className="flex justify-between items-center py-10 px-4 relative z-20">
          {/* Left Pins */}
          <div className="space-y-6">
            {WIRE_COLORS.map((wire) => {
              const isDone = Boolean(connections[wire.id]);
              return (
                <div key={wire.id} className="flex items-center space-x-3">
                  <span className="text-xs font-mono w-14 text-slate-400 uppercase">{wire.label}</span>
                  <div
                    onPointerDown={(e) => handlePointerDown(wire.id, e)}
                    className={`w-8 h-8 rounded-md flex items-center justify-center cursor-pointer border-2 transition ${
                      isDone ? 'opacity-80' : 'hover:scale-110'
                    }`}
                    style={{
                      backgroundColor: wire.hex,
                      borderColor: '#ffffff',
                    }}
                  >
                    <div className="w-2.5 h-2.5 rounded-full bg-white shadow-xs" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Pins */}
          <div className="space-y-6">
            {rightOrder.map((colorId) => {
              const wire = WIRE_COLORS.find((c) => c.id === colorId);
              if (!wire) return null;
              const isDone = Boolean(connections[colorId]);

              return (
                <div key={colorId} className="flex items-center space-x-3">
                  <div
                    ref={(el) => {
                      rightNodesRef.current[colorId] = el;
                    }}
                    className="w-8 h-8 rounded-md flex items-center justify-center border-2"
                    style={{
                      backgroundColor: wire.hex,
                      borderColor: isDone ? '#22c55e' : '#64748b',
                    }}
                  >
                    <div
                      className={`w-2.5 h-2.5 rounded-full transition ${
                        isDone ? 'bg-green-400' : 'bg-slate-900'
                      }`}
                    />
                  </div>
                  <span className="text-xs font-mono w-14 text-slate-400 uppercase">{wire.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer status */}
        <div className="mt-4 flex items-center justify-between text-xs font-mono text-slate-400 border-t border-slate-800 pt-3">
          <span>
            Connected: {Object.keys(connections).length} / 4
          </span>
          <span className={Object.keys(connections).length === 4 ? 'text-green-400 font-bold' : ''}>
            {Object.keys(connections).length === 4 ? 'SYSTEM ONLINE' : 'AWAITING CIRCUITS'}
          </span>
        </div>
      </div>
    </div>
  );
};
