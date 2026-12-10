import React, { useEffect, useState } from 'react';
import { InterviewerPersona } from '../types/interview';

interface AIAvatarProps {
  persona: InterviewerPersona;
  status: 'speaking' | 'listening' | 'thinking' | 'idle';
  mouthEnergy: number; // 0 to 1
}

export const AIAvatar: React.FC<AIAvatarProps> = ({ persona, status, mouthEnergy }) => {
  const [isBlinking, setIsBlinking] = useState(false);

  // Natural periodic eye blinking
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2600;
      timeoutId = setTimeout(() => {
        setIsBlinking(true);
        setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 145);
      }, delay);
    };
    scheduleBlink();
    return () => clearTimeout(timeoutId);
  }, []);

  const openAmount = status === 'speaking' ? Math.max(0.12, Math.min(1, mouthEnergy)) : 0;
  const mouthHeight = 2 + openAmount * 14;
  const mouthWidth = 22 - openAmount * 3.5;
  const eyeScaleY = isBlinking ? 0.08 : 1;
  const browLift = status === 'speaking' ? -1.5 - openAmount * 1.6 : status === 'listening' ? -1 : 0;
  const nodRotate = status === 'listening' ? 'rotate-[0.6deg]' : status === 'speaking' ? 'rotate-[-0.5deg]' : '';

  const isMaya = persona === 'Maya';

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950/90 to-slate-900 select-none">
      {/* Soft office studio bokeh background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-12 -left-12 w-64 h-64 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="absolute top-1/4 right-1/4 w-32 h-32 rounded-full bg-emerald-400/10 blur-2xl" />
        {/* Subtle studio shelf silhouette */}
        <div className="hidden sm:block absolute bottom-12 left-8 w-24 h-28 rounded-xl bg-white/[0.03] border border-white/[0.06]" />
        <div className="hidden sm:block absolute top-10 right-10 w-20 h-20 rounded-full bg-amber-300/[0.05] blur-md" />
      </div>

      {/* Speaking Aura Ring */}
      {status === 'speaking' && (
        <div className="absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full border-2 border-indigo-400/50 animate-pulse-ring pointer-events-none" />
      )}

      {/* Animated Portrait SVG */}
      <div
        className={`relative z-10 h-[82%] max-h-64 aspect-[24/25] transition-transform duration-500 animate-breathe ${nodRotate}`}
      >
        <svg
          viewBox="0 0 240 250"
          className="w-full h-full drop-shadow-[0_18px_35px_rgba(0,0,0,0.45)]"
          role="img"
          aria-label={`AI Interviewer ${persona}`}
        >
          <defs>
            <linearGradient id="skinGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isMaya ? '#F6C8A8' : '#E8B490'} />
              <stop offset="100%" stopColor={isMaya ? '#E5A882' : '#D49770'} />
            </linearGradient>
            <linearGradient id="blazerGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isMaya ? '#312E81' : '#1E293B'} />
              <stop offset="100%" stopColor={isMaya ? '#1E1B4B' : '#0F172A'} />
            </linearGradient>
            <linearGradient id="hairGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isMaya ? '#291D1A' : '#1C1917'} />
              <stop offset="100%" stopColor={isMaya ? '#17100E' : '#0C0A09'} />
            </linearGradient>
          </defs>

          {/* Back Hair for Maya */}
          {isMaya && (
            <path
              d="M66 95 C60 135, 58 172, 68 194 L172 194 C182 172, 180 135, 174 95 Z"
              fill="url(#hairGrad)"
            />
          )}

          {/* Shoulders & Blazer */}
          <path
            d="M36 250 C40 198, 72 178, 120 178 C168 178, 200 198, 204 250 Z"
            fill="url(#blazerGrad)"
          />
          {/* Inner Shirt / Collar */}
          <path d="M96 178 L120 222 L144 178 Z" fill="#F8FAFC" />
          <path d="M92 178 L108 214 L96 226 L80 192 Z" fill={isMaya ? '#4338CA' : '#334155'} opacity="0.9" />
          <path d="M148 178 L132 214 L144 226 L160 192 Z" fill={isMaya ? '#4338CA' : '#334155'} opacity="0.9" />

          {/* Neck */}
          <rect x="104" y="148" width="32" height="36" rx="14" fill="url(#skinGrad)" />
          <path d="M104 160 Q120 172 136 160" fill="#B97B59" opacity="0.28" />

          {/* Ears */}
          <ellipse cx="73" cy="112" rx="7" ry="12" fill={isMaya ? '#E7AC87' : '#D59872'} />
          <ellipse cx="167" cy="112" rx="7" ry="12" fill={isMaya ? '#E7AC87' : '#D59872'} />

          {/* Subtle Earrings for Maya */}
          {isMaya && (
            <>
              <circle cx="72" cy="123" r="2.6" fill="#E0E7FF" />
              <circle cx="168" cy="123" r="2.6" fill="#E0E7FF" />
            </>
          )}

          {/* Face Shape */}
          <path
            d="M75 96 C75 60, 165 60, 165 96 C165 135, 148 162, 120 164 C92 162, 75 135, 75 96 Z"
            fill="url(#skinGrad)"
          />

          {/* Subtle Cheek Warmth */}
          <ellipse cx="91" cy="121" rx="10" ry="6" fill="#F43F5E" opacity="0.11" />
          <ellipse cx="149" cy="121" rx="10" ry="6" fill="#F43F5E" opacity="0.11" />

          {/* Hair Front */}
          {isMaya ? (
            <path
              d="M71 99 C70 55, 102 42, 126 44 C154 46, 171 65, 169 99 C160 76, 142 68, 122 68 C105 68, 86 78, 71 99 Z"
              fill="url(#hairGrad)"
            />
          ) : (
            <path
              d="M73 95 C72 56, 98 42, 124 43 C152 44, 169 62, 167 95 C160 76, 145 67, 120 69 C95 70, 82 78, 73 95 Z"
              fill="url(#hairGrad)"
            />
          )}

          {/* Eyebrows */}
          <g transform={`translate(0, ${browLift})`}>
            <path
              d="M90 91 Q100 86 110 90"
              stroke="#291D1A"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M130 90 Q140 86 150 91"
              stroke="#291D1A"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
          </g>

          {/* Eyes */}
          <g transform={`translate(100, 104) scale(1, ${eyeScaleY}) translate(-100, -104)`}>
            <ellipse cx="100" cy="104" rx="8.5" ry="6.2" fill="#FFFFFF" />
            <circle cx="100.5" cy="104" r="4.3" fill="#291D1A" />
            <circle cx="102" cy="102.3" r="1.4" fill="#FFFFFF" />
          </g>
          <g transform={`translate(140, 104) scale(1, ${eyeScaleY}) translate(-140, -104)`}>
            <ellipse cx="140" cy="104" rx="8.5" ry="6.2" fill="#FFFFFF" />
            <circle cx="139.5" cy="104" r="4.3" fill="#291D1A" />
            <circle cx="141" cy="102.3" r="1.4" fill="#FFFFFF" />
          </g>

          {/* Smart Glasses for Aarav */}
          {!isMaya && (
            <g stroke="#334155" strokeWidth="2.1" fill="none" opacity="0.88">
              <rect x="86" y="95" width="27" height="18" rx="5" />
              <rect x="127" y="95" width="27" height="18" rx="5" />
              <line x1="113" y1="103" x2="127" y2="103" />
            </g>
          )}

          {/* Nose */}
          <path
            d="M120 106 L117 123 Q120 126 124 123"
            stroke="#B97B59"
            strokeWidth="2.1"
            strokeLinecap="round"
            fill="none"
          />

          {/* Synchronized Animated Mouth */}
          {status === 'speaking' ? (
            <g>
              {/* Outer Lip / Mouth Cavity */}
              <ellipse
                cx="120"
                cy={138 + openAmount * 1.5}
                rx={mouthWidth / 2}
                ry={mouthHeight / 2}
                fill="#7F1D1D"
                stroke="#B95D53"
                strokeWidth="2.2"
              />
              {/* Upper Teeth hint when open */}
              {openAmount > 0.28 && (
                <path
                  d={`M${120 - mouthWidth * 0.34} ${138 + openAmount * 1.5 - mouthHeight * 0.34} Q120 ${
                    138 + openAmount * 1.5 - mouthHeight * 0.1
                  } ${120 + mouthWidth * 0.34} ${138 + openAmount * 1.5 - mouthHeight * 0.34} Z`}
                  fill="#F8FAFC"
                />
              )}
              {/* Tongue hint when wide open */}
              {openAmount > 0.5 && (
                <ellipse
                  cx="120"
                  cy={138 + openAmount * 1.5 + mouthHeight * 0.28}
                  rx={mouthWidth * 0.25}
                  ry={mouthHeight * 0.16}
                  fill="#E11D48"
                  opacity="0.7"
                />
              )}
            </g>
          ) : (
            /* Friendly Natural Smile when listening/thinking/idle */
            <path
              d={
                status === 'thinking'
                  ? 'M109 138 Q120 140 131 138'
                  : 'M106 135 Q120 146 134 135'
              }
              stroke="#9D4B43"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
          )}
        </svg>
      </div>

      {/* Bottom Nameplate & Live Voice Bars */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2.5 bg-slate-950/75 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full text-xs text-white">
          <span
            className={`w-2 h-2 rounded-full ${
              status === 'speaking'
                ? 'bg-indigo-400 animate-ping'
                : status === 'listening'
                  ? 'bg-emerald-400'
                  : status === 'thinking'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-slate-400'
            }`}
          />
          <span className="font-semibold">{persona}</span>
          <span className="text-slate-300">· AI Interviewer</span>
        </div>

        {/* Status & Animated Sound Wave */}
        <div className="flex items-center gap-2 bg-slate-950/75 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full text-xs">
          {status === 'speaking' && (
            <>
              <div className="flex items-center gap-0.5 h-3.5">
                <span className="w-0.5 h-3 bg-indigo-400 rounded-full animate-sound-bar" style={{ animationDelay: '0ms' }} />
                <span className="w-0.5 h-3.5 bg-indigo-300 rounded-full animate-sound-bar" style={{ animationDelay: '150ms' }} />
                <span className="w-0.5 h-2.5 bg-indigo-400 rounded-full animate-sound-bar" style={{ animationDelay: '300ms' }} />
                <span className="w-0.5 h-3.5 bg-indigo-300 rounded-full animate-sound-bar" style={{ animationDelay: '450ms' }} />
              </div>
              <span className="text-indigo-200 font-medium">Speaking</span>
            </>
          )}
          {status === 'listening' && <span className="text-emerald-300 font-medium">Listening carefully...</span>}
          {status === 'thinking' && <span className="text-amber-300 font-medium">Thinking...</span>}
          {status === 'idle' && <span className="text-slate-300">Ready</span>}
        </div>
      </div>
    </div>
  );
};
