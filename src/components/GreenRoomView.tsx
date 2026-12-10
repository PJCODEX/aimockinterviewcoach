import React, { useEffect, useRef } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { InterviewSetup } from '../types/interview';
import { PermissionState } from '../hooks/useMediaDevices';

interface GreenRoomViewProps {
  setup: InterviewSetup;
  stream: MediaStream | null;
  cameraEnabled: boolean;
  micEnabled: boolean;
  permissionState: PermissionState;
  errorMessage: string | null;
  audioLevel: number;
  onRequestPermissions: () => Promise<boolean>;
  onToggleCamera: () => void;
  onToggleMic: () => void;
  onBack: () => void;
  onJoinInterview: () => void;
}

export const GreenRoomView: React.FC<GreenRoomViewProps> = ({
  setup,
  stream,
  cameraEnabled,
  micEnabled,
  permissionState,
  errorMessage,
  audioLevel,
  onRequestPermissions,
  onToggleCamera,
  onToggleMic,
  onBack,
  onJoinInterview,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (permissionState === 'idle') {
      void onRequestPermissions();
    }
  }, [permissionState, onRequestPermissions]);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center py-8 px-4">
      <div className="max-w-4xl w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Edit Setup</span>
          </button>
          <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Your video stays private in your browser</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-center bg-slate-900/80 border border-slate-800 rounded-3xl p-5 sm:p-8 shadow-2xl">
          {/* Camera Preview */}
          <div className="lg:col-span-3 space-y-3">
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
              {stream && cameraEnabled && stream.getVideoTracks().length > 0 ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className="text-center p-6 space-y-2">
                  <div className="w-14 h-14 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                    <VideoOff className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-300">
                    {permissionState === 'requesting'
                      ? 'Asking for camera & microphone permission...'
                      : 'Camera is off or unavailable'}
                  </p>
                  <p className="text-xs text-slate-500">
                    You can still practice with voice or typing.
                  </p>
                </div>
              )}

              {/* Bottom Controls Overlay */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2.5 bg-slate-950/80 backdrop-blur-md border border-white/10 px-3 py-2 rounded-full">
                <button
                  type="button"
                  onClick={onToggleMic}
                  className={`p-2.5 rounded-full transition-colors cursor-pointer ${
                    micEnabled
                      ? 'bg-slate-800 hover:bg-slate-700 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white'
                  }`}
                  title={micEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
                >
                  {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={onToggleCamera}
                  className={`p-2.5 rounded-full transition-colors cursor-pointer ${
                    cameraEnabled
                      ? 'bg-slate-800 hover:bg-slate-700 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white'
                  }`}
                  title={cameraEnabled ? 'Turn Camera Off' : 'Turn Camera On'}
                >
                  {cameraEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Live Mic Level Bar */}
            <div className="flex items-center gap-3 bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-2.5">
              <Mic className={`w-4 h-4 shrink-0 ${micEnabled ? 'text-emerald-400' : 'text-slate-500'}`} />
              <div className="flex-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                  <span>{micEnabled ? 'Say "Hello" to test your microphone' : 'Microphone muted'}</span>
                  <span>{micEnabled ? `${audioLevel}%` : 'Muted'}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-indigo-400 transition-all duration-100"
                    style={{ width: `${micEnabled ? audioLevel : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Ready Info & Join CTA */}
          <div className="lg:col-span-2 space-y-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Ready to join
              </span>
              <h1 className="font-display text-2xl font-bold text-white mt-1">
                {setup.interviewerPersona} is waiting in the room
              </h1>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                You’re about to start a <strong className="text-white">{setup.durationMinutes}-minute {setup.category}</strong> for{' '}
                <strong className="text-white">{setup.targetRole}</strong> ({setup.language}).
              </p>
            </div>

            {errorMessage && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-200 flex gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                <div className="space-y-2">
                  <p>{errorMessage}</p>
                  <button
                    type="button"
                    onClick={() => void onRequestPermissions()}
                    className="inline-flex items-center gap-1 text-amber-300 hover:text-white font-semibold underline cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry Camera & Mic Permission</span>
                  </button>
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-slate-800/60 border border-slate-700/60 p-4 space-y-2 text-xs text-slate-300">
              <p className="font-semibold text-white">Quick tips before you enter:</p>
              <ul className="space-y-1.5 list-disc list-inside text-slate-300">
                <li>Speak naturally — click <strong>Send Answer</strong> when you finish speaking.</li>
                <li>Take your time! Beginners can use hints or type anytime.</li>
                <li>Make sure your speakers or headphones are turned on.</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onJoinInterview}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm shadow-lg shadow-indigo-500/30 transition-all cursor-pointer"
            >
              <span>Join Live Interview</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
