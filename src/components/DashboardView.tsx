import React, { useState } from 'react';
import {
  Mic,
  FileText,
  GraduationCap,
  BarChart3,
  Video,
  Sparkles,
  HelpCircle,
  CheckCircle2,
  ArrowRight,
  Settings,
  X,
  KeyRound,
  Globe,
} from 'lucide-react';
import { PerformanceReport, PracticeMode } from '../types/interview';
import { loadUserGeminiKey, saveUserGeminiKey } from '../utils/storage';

interface DashboardViewProps {
  studentName: string;
  reports: PerformanceReport[];
  onSelectMode: (mode: PracticeMode) => void;
  onOpenPerformance: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  studentName,
  reports,
  onSelectMode,
  onOpenPerformance,
}) => {
  const [showBeginnerGuide, setShowBeginnerGuide] = useState(reports.length === 0);
  const [showSettings, setShowSettings] = useState(false);
  const [geminiKey, setGeminiKey] = useState(() => loadUserGeminiKey());
  const [savedNotice, setSavedNotice] = useState(false);

  const latestScore = reports[0]?.overallScore;

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    saveUserGeminiKey(geminiKey);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-indigo-50/30">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-sm shadow-indigo-600/20">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-slate-900 text-base sm:text-lg tracking-tight block leading-none">
                AI Mock Interview Coach
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                Live Video-to-Video Interview Practice
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBeginnerGuide((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span className="hidden sm:inline">First-Time Guide</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              title="AI & Voice Settings"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectMode('voice')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-indigo-600/25 transition-all cursor-pointer"
            >
              <span>Start Interview</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-10 shadow-xl shadow-indigo-950/10">
          <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-indigo-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Real-time camera, voice & smart follow-up questions · English & Hindi</span>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                {studentName
                  ? `Welcome back, ${studentName}! Ready to practice like it's the real thing?`
                  : 'Feel confident before your real online interview.'}
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Meet your friendly AI interviewer face-to-face on video. Speak naturally into your
                microphone, get thoughtful follow-up questions tailored to your answers, and receive
                a clear performance report at the end.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectMode('voice')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm shadow-lg shadow-indigo-500/30 transition-all cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>Start Live Video Interview</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectMode('learning')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-sm transition-all cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4 text-amber-300" />
                  <span>Try Beginner Learning Mode</span>
                </button>
              </div>
            </div>

            {/* Quick Trust Stats */}
            <div className="grid grid-cols-2 gap-3 sm:w-72 shrink-0">
              <div className="rounded-2xl bg-white/10 border border-white/10 p-4 backdrop-blur-sm">
                <p className="text-xs text-slate-300">Interviews Done</p>
                <p className="text-2xl font-bold mt-1">{reports.length}</p>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/10 p-4 backdrop-blur-sm">
                <p className="text-xs text-slate-300">Latest Score</p>
                <p className="text-2xl font-bold mt-1 text-emerald-300">
                  {latestScore !== undefined ? `${latestScore}%` : '—'}
                </p>
              </div>
              <div className="col-span-2 rounded-2xl bg-white/10 border border-white/10 p-3.5 backdrop-blur-sm flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-indigo-300 shrink-0" />
                <span className="text-xs text-slate-200">
                  8 Interview Categories · English & हिंदी Support
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Beginner Friendly Walkthrough Banner */}
        {showBeginnerGuide && (
          <section className="rounded-2xl bg-indigo-50/70 border border-indigo-200/80 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base sm:text-lg flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-indigo-600" />
                  Never attended an interview before? You’re in the right place.
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Everything is guided step by step — no judgment, no tricky setup, and you can pause or switch to typing anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBeginnerGuide(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                aria-label="Close beginner guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div className="bg-white rounded-xl p-4 border border-indigo-100 flex gap-3">
                <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <div>
                  <h3 className="font-semibold text-sm text-slate-900">Quick 20-second setup</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Pick your role, difficulty (start with Beginner!), and language (English or Hindi).
                  </p>
                </div>
              </div>
              <div className="bg-white rounded-xl p-4 border border-indigo-100 flex gap-3">
                <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <h3 className="font-semibold text-sm text-slate-900">Talk like a Zoom call</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Test your camera & mic, then answer one question at a time. Our AI listens and adapts.
                  </p>
                </div>
              </div>
              <div className="bg-white rounded-xl p-4 border border-indigo-100 flex gap-3">
                <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                  3
                </span>
                <div>
                  <h3 className="font-semibold text-sm text-slate-900">Get friendly feedback</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    See your strengths, tips to improve, and track your score across sessions.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* FOUR MAIN DASHBOARD OPTIONS */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                Choose how you want to practice
              </h2>
              <p className="text-sm text-slate-500">
                Pick any mode below to begin right away.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Voice Interview */}
            <button
              type="button"
              onClick={() => onSelectMode('voice')}
              className="group text-left rounded-2xl bg-white border border-slate-200 hover:border-indigo-400 p-6 shadow-sm hover:shadow-lg hover:shadow-indigo-500/10 transition-all flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition-colors">
                  <Mic className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 mt-4">
                  Voice Interview
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Answer questions by speaking.
                </p>
                <p className="text-xs text-slate-400 mt-2">
                  Real-time video & voice conversation with live captions and smart follow-ups.
                </p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                <span>Start speaking</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            {/* 2. Resume Interview */}
            <button
              type="button"
              onClick={() => onSelectMode('resume')}
              className="group text-left rounded-2xl bg-white border border-slate-200 hover:border-blue-400 p-6 shadow-sm hover:shadow-lg hover:shadow-blue-500/10 transition-all flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center transition-colors">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 mt-4">
                  Resume Interview
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Practice questions from your CV.
                </p>
                <p className="text-xs text-slate-400 mt-2">
                  Upload or paste your resume so the AI asks directly about your skills & projects.
                </p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                <span>Use your CV</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            {/* 3. Learning Mode */}
            <button
              type="button"
              onClick={() => onSelectMode('learning')}
              className="group text-left rounded-2xl bg-white border border-slate-200 hover:border-amber-400 p-6 shadow-sm hover:shadow-lg hover:shadow-amber-500/10 transition-all flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white flex items-center justify-center transition-colors">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 mt-4">
                  Learning Mode
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Learn with hints and examples.
                </p>
                <p className="text-xs text-slate-400 mt-2">
                  Ideal for beginners! See answer frameworks, sample answers & instant coaching tips.
                </p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 group-hover:translate-x-0.5 transition-transform">
                <span>Practice with hints</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>

            {/* 4. My Performance */}
            <button
              type="button"
              onClick={onOpenPerformance}
              className="group text-left rounded-2xl bg-white border border-slate-200 hover:border-emerald-400 p-6 shadow-sm hover:shadow-lg hover:shadow-emerald-500/10 transition-all flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition-colors">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 mt-4">
                  My Performance
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Check your improvement.
                </p>
                <p className="text-xs text-slate-400 mt-2">
                  {reports.length > 0
                    ? `${reports.length} saved session${reports.length > 1 ? 's' : ''} · View scores & transcripts.`
                    : 'Review your communication, clarity, confidence scores & history.'}
                </p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 group-hover:translate-x-0.5 transition-transform">
                <span>View progress</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          </div>
        </section>

        {/* Supported Categories Preview */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h3 className="font-display font-bold text-slate-900 text-base">
              Built for every stage of your career
            </h3>
            <span className="text-xs text-slate-500">All 8 interview tracks included</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              'HR Interview',
              'Technical Interview',
              'Coding Interview',
              'Internship Interview',
              'Campus Placement Interview',
              'General Interview',
              'Resume-Based Interview',
              'Company-Specific Interview',
            ].map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                {cat}
              </span>
            ))}
          </div>
        </section>
      </main>

      {/* Optional Gemini AI Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-indigo-600" />
                AI Engine Settings
              </h3>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              The built-in Smart Interview Coach works immediately with zero API key needed. If you
              want live generative responses powered by Google Gemini, you can optionally paste a
              Gemini API key below (stored only in your browser).
            </p>
            <form onSubmit={handleSaveKey} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Optional Gemini API Key
                </label>
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="AIza..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                {savedNotice ? (
                  <span className="text-xs text-emerald-600 font-medium">Saved locally!</span>
                ) : (
                  <span className="text-[11px] text-slate-400">Leave blank to use built-in AI</span>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
