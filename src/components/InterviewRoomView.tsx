import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  MessageSquare,
  Lightbulb,
  Send,
  Volume2,
  VolumeX,
  Sparkles,
  User,
  Clock,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import {
  AIQuestionTurn,
  ConversationContextMemory,
  InterviewSetup,
  PerformanceReport,
  TranscriptMessage,
} from '../types/interview';
import { AIAvatar } from './AIAvatar';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import {
  createInitialGreeting,
  generateNextInterviewTurn,
  generatePerformanceReport,
  getMaxQuestionsForDuration,
} from '../engine/interviewEngine';

interface InterviewRoomViewProps {
  setup: InterviewSetup;
  stream: MediaStream | null;
  cameraEnabled: boolean;
  micEnabled: boolean;
  audioLevel: number;
  onToggleCamera: () => void;
  onToggleMic: () => void;
  onFinishReport: (report: PerformanceReport) => void;
}

function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const InterviewRoomView: React.FC<InterviewRoomViewProps> = ({
  setup,
  stream,
  cameraEnabled,
  micEnabled,
  audioLevel,
  onToggleCamera,
  onToggleMic,
  onFinishReport,
}) => {
  const maxQuestions = getMaxQuestionsForDuration(setup.durationMinutes);
  const [questionIndex, setQuestionIndex] = useState(0); // 0 = warmup check-in, 1..maxQuestions = interview Qs
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [currentTurn, setCurrentTurn] = useState<AIQuestionTurn | null>(null);
  const [aiState, setAiState] = useState<'speaking' | 'listening' | 'thinking' | 'idle'>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showTranscript, setShowTranscript] = useState(true);
  const [showCoachPanel, setShowCoachPanel] = useState(setup.mode === 'learning');
  const [showExampleAnswer, setShowExampleAnswer] = useState(false);
  const [typedDraft, setTypedDraft] = useState('');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [lastCoachingTip, setLastCoachingTip] = useState<string | null>(null);

  const memoryRef = useRef<ConversationContextMemory>({
    mentionedSkills: setup.parsedResume?.skills || [],
    mentionedProjects: setup.parsedResume?.projects || [],
    mentionedGoals: [],
    askedTopics: [],
    detectedNervousness: false,
    averageWordCount: 0,
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  const isSubmittingRef = useRef(false);

  const { isSpeaking, mouthEnergy, speechRate, setSpeechRate, speak, stop: stopSpeaking } =
    useSpeechSynthesis();
  const {
    isSupported: sttSupported,
    isListening,
    combinedTranscript,
    setFinalText,
    startListening,
    stopListening,
    resetTranscript,
    error: sttError,
  } = useSpeechRecognition(setup.language);

  // Sync candidate video stream
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  // Timer
  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Scroll transcript to bottom
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, combinedTranscript]);

  // Sync speech-to-text into editable draft while user speaks
  useEffect(() => {
    if (combinedTranscript) {
      setTypedDraft(combinedTranscript);
    }
  }, [combinedTranscript]);

  // Stop listening if user mutes mic
  useEffect(() => {
    if (!micEnabled && isListening) {
      stopListening();
    }
  }, [micEnabled, isListening, stopListening]);

  const speakTurn = useCallback(
    async (fullText: string, shouldListenAfter = true) => {
      stopListening();
      if (voiceMuted) {
        setAiState(shouldListenAfter ? 'listening' : 'idle');
        if (shouldListenAfter && micEnabled && sttSupported) {
          startListening();
        }
        return;
      }

      setAiState('speaking');
      await speak(fullText, setup.language, setup.interviewerPersona);
      if (shouldListenAfter) {
        setAiState('listening');
        if (micEnabled && sttSupported) {
          startListening();
        }
      } else {
        setAiState('idle');
      }
    },
    [micEnabled, setup.interviewerPersona, setup.language, speak, startListening, stopListening, sttSupported, voiceMuted]
  );

  // Start interview with friendly welcome
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const greeting = createInitialGreeting(setup);
    setCurrentTurn(greeting);

    const welcomeMsg: TranscriptMessage = {
      id: `ai_0_${Date.now()}`,
      speaker: 'ai',
      text: greeting.nextQuestion,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      questionIndex: 0,
    };
    setTranscript([welcomeMsg]);
    void speakTurn(greeting.nextQuestion, true);

    return () => {
      stopSpeaking();
      stopListening();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finalizeAndOpenReport = useCallback(
    async (finalTranscript: TranscriptMessage[]) => {
      setIsGeneratingReport(true);
      stopSpeaking();
      stopListening();
      const report = await generatePerformanceReport({
        setup,
        transcript: finalTranscript,
        durationSeconds: elapsedSeconds,
      });
      onFinishReport(report);
    },
    [elapsedSeconds, onFinishReport, setup, stopListening, stopSpeaking]
  );

  const handleSubmitAnswer = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isSubmittingRef.current || isGeneratingReport) return;

    const answerText = typedDraft.trim();
    if (!answerText) return;

    isSubmittingRef.current = true;
    stopListening();
    stopSpeaking();
    resetTranscript();
    setTypedDraft('');
    setShowExampleAnswer(false);

    const candidateMsg: TranscriptMessage = {
      id: `cand_${Date.now()}`,
      speaker: 'candidate',
      text: answerText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      questionIndex,
    };

    const nextHistory = [...transcript, candidateMsg];
    setTranscript(nextHistory);
    setAiState('thinking');

    const nextQIndex = questionIndex + 1;
    const { turn, memory } = await generateNextInterviewTurn({
      setup,
      history: nextHistory,
      questionIndex: nextQIndex,
      maxQuestions,
      candidateAnswer: answerText,
      memory: memoryRef.current,
    });
    memoryRef.current = memory;

    if (turn.coachingFeedback) {
      setLastCoachingTip(turn.coachingFeedback);
      candidateMsg.coachingFeedback = turn.coachingFeedback;
    }

    const spokenResponse = turn.acknowledgement
      ? `${turn.acknowledgement} ${turn.nextQuestion}`
      : turn.nextQuestion;

    const aiMsg: TranscriptMessage = {
      id: `ai_${nextQIndex}_${Date.now()}`,
      speaker: 'ai',
      text: spokenResponse,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      questionIndex: nextQIndex,
    };

    const updatedTranscript = [...nextHistory, aiMsg];
    setTranscript(updatedTranscript);
    setCurrentTurn(turn);
    setQuestionIndex(nextQIndex);
    isSubmittingRef.current = false;

    if (turn.isClosing) {
      await speakTurn(spokenResponse, false);
      await finalizeAndOpenReport(updatedTranscript);
    } else {
      await speakTurn(spokenResponse, true);
    }
  };

  const handleManualMicToggle = () => {
    if (micEnabled) {
      stopListening();
    } else if (aiState !== 'speaking' && sttSupported) {
      setTimeout(() => startListening(), 150);
    }
    onToggleMic();
  };

  const handleRepeatQuestion = () => {
    if (!currentTurn) return;
    const text = currentTurn.nextQuestion;
    void speakTurn(text, true);
  };

  const progressPercent = Math.min(100, Math.round((questionIndex / maxQuestions) * 100));
  const candidateSpeaking = micEnabled && (audioLevel > 14 || isListening);

  return (
    <div className="h-screen bg-slate-950 text-white flex flex-col overflow-hidden">
      {/* Top Meeting Header */}
      <header className="h-14 shrink-0 border-b border-slate-800/80 bg-slate-900/90 backdrop-blur-md px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <span className="font-display font-bold text-sm sm:text-base truncate">
              {setup.category}
            </span>
          </div>
          <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs">
            {setup.targetRole}
          </span>
          {setup.mode === 'learning' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-medium">
              <GraduationCap className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Learning Mode</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="hidden sm:flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-full text-slate-200">
            <span>
              {questionIndex === 0
                ? 'Warm-up'
                : `Question ${Math.min(questionIndex, maxQuestions)} of ${maxQuestions}`}
            </span>
            <div className="w-16 h-1.5 rounded-full bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-indigo-400 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-full font-mono text-slate-200">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            <span>{formatTime(elapsedSeconds)}</span>
          </div>
        </div>
      </header>

      {/* Main Content Area: Video Stage + Side Panel */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Video Call Stage + Answer Bar */}
        <div className="flex-1 min-h-0 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
          {/* Dual Video Tiles */}
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Tile 1: AI Interviewer */}
            <div
              className={`relative rounded-2xl overflow-hidden border-2 transition-colors bg-slate-900 ${
                aiState === 'speaking'
                  ? 'border-indigo-400 shadow-lg shadow-indigo-500/20'
                  : 'border-slate-800'
              }`}
            >
              <AIAvatar
                persona={setup.interviewerPersona}
                status={isSpeaking ? 'speaking' : aiState}
                mouthEnergy={mouthEnergy}
              />

              {/* Voice Control Pills top-right */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5 z-20">
                <button
                  type="button"
                  onClick={handleRepeatQuestion}
                  className="px-2.5 py-1 rounded-full bg-slate-950/75 hover:bg-slate-900 border border-white/10 text-[11px] text-slate-200 flex items-center gap-1 cursor-pointer"
                  title="Repeat current question"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">Repeat</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const rates = [0.9, 1.0, 1.15];
                    const next = rates[(rates.indexOf(speechRate) + 1) % rates.length] || 1.0;
                    setSpeechRate(next);
                  }}
                  className="px-2.5 py-1 rounded-full bg-slate-950/75 hover:bg-slate-900 border border-white/10 text-[11px] text-slate-200 cursor-pointer"
                  title="Adjust AI speaking speed"
                >
                  {speechRate}x
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!voiceMuted) stopSpeaking();
                    setVoiceMuted((v) => !v);
                  }}
                  className="p-1.5 rounded-full bg-slate-950/75 hover:bg-slate-900 border border-white/10 text-slate-200 cursor-pointer"
                  title={voiceMuted ? 'Unmute AI Voice' : 'Mute AI Voice'}
                >
                  {voiceMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Tile 2: Candidate Live Camera */}
            <div
              className={`relative rounded-2xl overflow-hidden border-2 transition-colors bg-slate-900 flex items-center justify-center ${
                candidateSpeaking
                  ? 'border-emerald-400 shadow-lg shadow-emerald-500/15'
                  : 'border-slate-800'
              }`}
            >
              {stream && cameraEnabled && stream.getVideoTracks().length > 0 ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <div className="w-20 h-20 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
                    <User className="w-9 h-9" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-200">
                      {setup.studentName || 'Candidate'}
                    </p>
                    <p className="text-xs text-slate-400">
                      {cameraEnabled ? 'Camera unavailable' : 'Camera turned off'}
                    </p>
                  </div>
                </div>
              )}

              {/* Candidate Nameplate & Mic Indicator */}
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 bg-slate-950/75 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full text-xs">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      !micEnabled
                        ? 'bg-rose-500'
                        : audioLevel > 12
                          ? 'bg-emerald-400 animate-ping'
                          : 'bg-emerald-500'
                    }`}
                  />
                  <span className="font-semibold">{setup.studentName || 'You'}</span>
                  <span className="text-slate-300">· Candidate</span>
                </div>

                <div className="flex items-center gap-2 bg-slate-950/75 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full text-xs">
                  {micEnabled ? (
                    <>
                      <Mic className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300 font-medium">
                        {isListening ? 'Listening to you' : 'Mic On'}
                      </span>
                    </>
                  ) : (
                    <>
                      <MicOff className="w-3.5 h-3.5 text-rose-400" />
                      <span className="text-rose-300 font-medium">Muted</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Live Question Caption Strip */}
          {currentTurn && (
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 px-4 py-3 flex items-start gap-3 shrink-0">
              <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-indigo-300 font-semibold mb-0.5">
                  {setup.interviewerPersona} asks:
                </p>
                <p className="text-sm sm:text-base text-slate-100 leading-snug">
                  {currentTurn.nextQuestion}
                </p>
              </div>
            </div>
          )}

          {/* Candidate Response Input Bar (Voice Speech-to-Text + Editable Text Fallback) */}
          <form
            onSubmit={handleSubmitAnswer}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5 shrink-0"
          >
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                <span>
                  {isListening
                    ? 'Speak into your mic — your words appear live below (edit anytime):'
                    : 'Type or unmute mic to speak your answer:'}
                </span>
                {sttError && <span className="text-amber-300">{sttError}</span>}
              </div>
              <textarea
                rows={2}
                value={typedDraft}
                onChange={(e) => {
                  setTypedDraft(e.target.value);
                  setFinalText(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmitAnswer();
                  }
                }}
                placeholder={
                  setup.language === 'Hindi'
                    ? 'बोलें या यहाँ अपना उत्तर लिखें... (भेजने के लिए Enter दबाएं)'
                    : 'Speak naturally or type your answer here... (Press Enter to send)'
                }
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-slate-500 resize-none focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {sttSupported && micEnabled && (
                <button
                  type="button"
                  onClick={() => (isListening ? stopListening() : startListening())}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {isListening ? 'Listening...' : 'Resume Mic STT'}
                </button>
              )}

              <button
                type="submit"
                disabled={!typedDraft.trim() || aiState === 'thinking' || isGeneratingReport}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-45 disabled:hover:bg-indigo-500 text-white font-semibold text-sm transition-all cursor-pointer"
              >
                <span>{aiState === 'thinking' ? 'Thinking...' : 'Send Answer'}</span>
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

        {/* Right Sidebar: Live Transcript & Learning Coach Hints */}
        {(showTranscript || showCoachPanel) && (
          <aside className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/70 flex flex-col max-h-[38vh] lg:max-h-none shrink-0">
            {/* Sidebar Tabs */}
            <div className="flex border-b border-slate-800 px-3 pt-2 gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowTranscript(true);
                  setShowCoachPanel(false);
                }}
                className={`flex-1 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  showTranscript && !showCoachPanel
                    ? 'border-indigo-400 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Live Transcript</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCoachPanel(true);
                  setShowTranscript(false);
                }}
                className={`flex-1 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  showCoachPanel
                    ? 'border-amber-400 text-amber-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>Hints & Coach</span>
              </button>
            </div>

            {/* Panel Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {showCoachPanel ? (
                <div className="space-y-4">
                  {lastCoachingTip && (
                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3.5 space-y-1">
                      <p className="text-xs font-semibold text-emerald-300">
                        Coach Feedback on Your Last Answer
                      </p>
                      <p className="text-xs text-slate-200 leading-relaxed">{lastCoachingTip}</p>
                    </div>
                  )}

                  {currentTurn && (
                    <>
                      <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-amber-300">
                            Beginner Hint
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200">
                            {currentTurn.framework}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed">
                          {currentTurn.hint || 'Take a calm breath and answer in 2–4 clear sentences.'}
                        </p>
                      </div>

                      {currentTurn.exampleAnswer && (
                        <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3.5 space-y-2">
                          <button
                            type="button"
                            onClick={() => setShowExampleAnswer((v) => !v)}
                            className="w-full flex items-center justify-between text-xs font-semibold text-indigo-300 cursor-pointer"
                          >
                            <span>See Example Answer</span>
                            {showExampleAnswer ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                          {showExampleAnswer && (
                            <p className="text-xs text-slate-200 leading-relaxed pt-1 border-t border-slate-700/70">
                              "{currentTurn.exampleAnswer}"
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <>
                  {transcript.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl p-3 text-xs leading-relaxed ${
                        msg.speaker === 'ai'
                          ? 'bg-slate-800/90 border border-slate-700/80 text-slate-100'
                          : 'bg-indigo-600/25 border border-indigo-500/30 text-indigo-50 ml-4'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`font-semibold ${
                            msg.speaker === 'ai' ? 'text-indigo-300' : 'text-emerald-300'
                          }`}
                        >
                          {msg.speaker === 'ai'
                            ? setup.interviewerPersona
                            : setup.studentName || 'You'}
                        </span>
                        <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                      </div>
                      <p>{msg.text}</p>
                    </div>
                  ))}

                  {isListening && combinedTranscript && (
                    <div className="rounded-xl p-3 text-xs bg-emerald-500/10 border border-emerald-500/25 text-emerald-100 ml-4 italic">
                      <span className="font-semibold block not-italic text-emerald-300 mb-0.5">
                        Speaking live...
                      </span>
                      {combinedTranscript}
                    </div>
                  )}
                  <div ref={transcriptEndRef} />
                </>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Zoom-Style Control Bar */}
      <footer className="h-16 shrink-0 border-t border-slate-800/80 bg-slate-900 px-4 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleManualMicToggle}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
            micEnabled
              ? 'bg-slate-800 hover:bg-slate-700 text-white'
              : 'bg-rose-600 hover:bg-rose-500 text-white'
          }`}
        >
          {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          <span className="hidden sm:inline">{micEnabled ? 'Mute' : 'Unmute'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleCamera}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
            cameraEnabled
              ? 'bg-slate-800 hover:bg-slate-700 text-white'
              : 'bg-rose-600 hover:bg-rose-500 text-white'
          }`}
        >
          {cameraEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          <span className="hidden sm:inline">{cameraEnabled ? 'Camera On' : 'Camera Off'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowTranscript((prev) => !prev);
            setShowCoachPanel(false);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
            showTranscript && !showCoachPanel
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span className="hidden sm:inline">Transcript</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowCoachPanel((prev) => !prev);
            setShowTranscript(false);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
            showCoachPanel
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
          }`}
        >
          <Lightbulb className="w-4 h-4" />
          <span className="hidden sm:inline">Hints</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmEnd(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer ml-2"
        >
          <PhoneOff className="w-4 h-4" />
          <span>End Interview</span>
        </button>
      </footer>

      {/* End Interview Confirmation Modal */}
      {confirmEnd && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-display font-bold text-lg text-white">
              End interview & view report?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              We’ll wrap up the call and generate your detailed performance report based on the answers
              you’ve given so far.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmEnd(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Continue Talking
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmEnd(false);
                  void finalizeAndOpenReport(transcript);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
              >
                Finish & See Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Generating Overlay */}
      {isGeneratingReport && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600/30 border border-indigo-400/50 flex items-center justify-center animate-pulse">
            <Sparkles className="w-7 h-7 text-indigo-300" />
          </div>
          <h3 className="font-display font-bold text-xl text-white">
            Generating Your Performance Report...
          </h3>
          <p className="text-sm text-slate-300 max-w-md">
            {setup.interviewerPersona} is reviewing your clarity, confidence, and answer structure.
          </p>
        </div>
      )}
    </div>
  );
};
