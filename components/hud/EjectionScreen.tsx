'use client';

import React, { useEffect, useState } from 'react';
import { PlayerColorKey, PLAYER_COLORS } from '@/lib/types';

interface EjectionScreenProps {
  ejectedData: {
    id: string;
    name: string;
    color: PlayerColorKey;
    wasImpostor: boolean;
    isTie: boolean;
    isSkipped: boolean;
  } | null;
  remainingImpostors: number;
  onFinish: () => void;
}

export const EjectionScreen: React.FC<EjectionScreenProps> = ({
  ejectedData,
  remainingImpostors,
  onFinish,
}) => {
  const [stage, setStage] = useState<'tumble' | 'reveal_role' | 'done'>('tumble');

  useEffect(() => {
    const t1 = setTimeout(() => {
      setStage('reveal_role');
    }, 1800);

    const t2 = setTimeout(() => {
      onFinish();
    }, 4500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onFinish]);

  const colorInfo = ejectedData ? PLAYER_COLORS[ejectedData.color] || PLAYER_COLORS.red : PLAYER_COLORS.red;

  return (
    <div
      id="ejection-screen-container"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black select-none overflow-hidden"
    >
      {/* Moving Space Stars */}
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1.2px,transparent_1.2px)] [background-size:28px_28px] opacity-40 animate-pulse" />

      {/* Tumbling Astronaut */}
      {ejectedData && !ejectedData.isSkipped && !ejectedData.isTie && (
        <div className="absolute animate-[tumble_4.5s_linear_forwards] left-0">
          <div
            className="w-14 h-20 rounded-t-full rounded-b-md relative flex items-center justify-center border-2 border-black/60 shadow-2xl animate-spin"
            style={{ backgroundColor: colorInfo.hex, animationDuration: '3s' }}
          >
            <div className="w-8 h-4 rounded-full bg-cyan-200 border border-slate-700 absolute top-3 shadow-inner" />
          </div>
        </div>
      )}

      {/* Text Ejection Notice */}
      <div className="relative z-10 text-center px-4 max-w-2xl">
        {ejectedData?.isSkipped ? (
          <h2 className="text-3xl sm:text-4xl font-bold font-mono text-slate-200 tracking-wide">
            No one was ejected. (Skipped)
          </h2>
        ) : ejectedData?.isTie ? (
          <h2 className="text-3xl sm:text-4xl font-bold font-mono text-slate-200 tracking-wide">
            No one was ejected. (Tie)
          </h2>
        ) : (
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold font-mono text-slate-100 tracking-wide">
              {ejectedData?.name} was ejected.
            </h2>

            {stage === 'reveal_role' && (
              <p
                className={`mt-4 text-xl sm:text-2xl font-mono font-bold tracking-wider animate-fade-in ${
                  ejectedData?.wasImpostor ? 'text-red-500' : 'text-cyan-400'
                }`}
              >
                {ejectedData?.name} was {ejectedData?.wasImpostor ? 'an Impostor.' : 'not an Impostor.'}
              </p>
            )}
          </div>
        )}

        <p className="mt-6 text-sm sm:text-base font-mono text-slate-400">
          {remainingImpostors === 0
            ? '0 Impostors remain.'
            : `${remainingImpostors} Impostor${remainingImpostors > 1 ? 's' : ''} remain.`}
        </p>
      </div>

      <style jsx>{`
        @keyframes tumble {
          0% {
            transform: translateX(-10vw) translateY(10vh) rotate(0deg);
          }
          100% {
            transform: translateX(110vw) translateY(-10vh) rotate(720deg);
          }
        }
      `}</style>
    </div>
  );
};
