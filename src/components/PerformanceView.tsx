import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { PerformanceReport } from '../types/interview';

interface PerformanceViewProps {
  activeReport: PerformanceReport | null;
  allReports: PerformanceReport[];
  onSelectReport: (report: PerformanceReport) => void;
  onBackDashboard: () => void;
  onPracticeAgain: () => void;
  onClearHistory: () => void;
}

function ScoreBar({ label, score, color }: { label: string; score: number; color: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-slate-700">{label}</span>
        <span className="text-slate-900">{score}%</span>
      </div>
      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

export const PerformanceView: React.FC<PerformanceViewProps> = ({
  activeReport,
  allReports,
  onSelectReport,
  onBackDashboard,
  onPracticeAgain,
  onClearHistory,
}) => {
  const [showTranscript, setShowTranscript] = useState(false);

  const avgScore =
    allReports.length > 0
      ? Math.round(allReports.reduce((acc, r) => acc + r.overallScore, 0) / allReports.length)
      : 0;
  const bestScore =
    allReports.length > 0 ? Math.max(...allReports.map((r) => r.overallScore)) : 0;

  // Empty state if user visits "My Performance" before taking an interview
  if (!activeReport && allReports.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 py-10 px-4">
        <div className="max-w-3xl mx-auto space-y-6">
          <button
            type="button"
            onClick={onBackDashboard}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>

          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <BarChart3 className="w-8 h-8" />
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              No Interviews Completed Yet
            </h1>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Complete your first Voice, Resume, or Learning Mode mock interview to see your
              readiness score, strengths, and improvement plan here.
            </p>
            <button
              type="button"
              onClick={onPracticeAgain}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Start Your First Mock Interview</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const report = activeReport || allReports[0];

  return (
    <div className="min-h-screen bg-slate-50 py-6 sm:py-10 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackDashboard}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>

          <div className="flex items-center gap-2.5">
            {allReports.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-xs font-medium text-slate-600 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History</span>
              </button>
            )}
            <button
              type="button"
              onClick={onPracticeAgain}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Practice Again</span>
            </button>
          </div>
        </div>

        {/* Overall Progress Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Sessions</p>
              <p className="text-xl font-bold text-slate-900">{allReports.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Average Readiness</p>
              <p className="text-xl font-bold text-slate-900">{avgScore}%</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Personal Best</p>
              <p className="text-xl font-bold text-slate-900">{bestScore}%</p>
            </div>
          </div>
        </div>

        {/* Active Detailed Report */}
        <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-100 pb-6">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                  {report.setup.category}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                  {report.setup.targetRole}
                </span>
                <span className="text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {Math.max(1, Math.round(report.durationSeconds / 60))} min · {report.questionsAnswered} answers
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Interview Performance Report
              </h1>
              <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">{report.summary}</p>
            </div>

            {/* Score Circle */}
            <div className="shrink-0 flex flex-col items-center justify-center w-32 h-32 rounded-3xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-600/20">
              <span className="text-3xl font-extrabold">{report.overallScore}%</span>
              <span className="text-[11px] text-indigo-100 font-medium mt-0.5">
                Overall Score
              </span>
            </div>
          </div>

          {/* 4 Metric Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <ScoreBar
              label="Communication & Fluency"
              score={report.communicationScore}
              color="bg-indigo-600"
            />
            <ScoreBar label="Clarity & Structure" score={report.clarityScore} color="bg-blue-600" />
            <ScoreBar
              label="Confidence & Tone"
              score={report.confidenceScore}
              color="bg-emerald-600"
            />
            <ScoreBar
              label="Role & Skill Relevance"
              score={report.relevanceScore}
              color="bg-amber-500"
            />
          </div>

          {/* Strengths, Improvements, Next Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-4 space-y-2.5">
              <h3 className="font-semibold text-sm text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>What You Did Well</span>
              </h3>
              <ul className="space-y-2 text-xs text-emerald-950/90 leading-relaxed">
                {report.strengths.map((s, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-bold text-emerald-600">•</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-4 space-y-2.5">
              <h3 className="font-semibold text-sm text-amber-950 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-amber-600" />
                <span>Areas to Improve</span>
              </h3>
              <ul className="space-y-2 text-xs text-amber-950/90 leading-relaxed">
                {report.improvements.map((item, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-bold text-amber-600">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200/80 p-4 space-y-2.5">
              <h3 className="font-semibold text-sm text-indigo-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Recommended Next Steps</span>
              </h3>
              <ul className="space-y-2 text-xs text-indigo-950/90 leading-relaxed">
                {report.nextSteps.map((step, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-bold text-indigo-600">{idx + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Question-by-Question Review */}
          {report.questionFeedback.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display font-bold text-base text-slate-900">
                Question-by-Question Feedback
              </h3>
              <div className="space-y-2.5">
                {report.questionFeedback.map((qf, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900">
                        Q{i + 1}: {qf.question}
                      </p>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          qf.rating === 'Strong'
                            ? 'bg-emerald-100 text-emerald-700'
                            : qf.rating === 'Good'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {qf.rating}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 italic">"{qf.userAnswerSummary}"</p>
                    <p className="text-xs text-indigo-700 font-medium">Coach Tip: {qf.tip}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Expandable Full Transcript */}
          <div>
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{showTranscript ? 'Hide Full Transcript' : 'View Full Conversation Transcript'}</span>
            </button>

            {showTranscript && (
              <div className="mt-3 rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 max-h-80 overflow-y-auto">
                {report.transcript.map((m) => (
                  <div key={m.id} className="text-xs">
                    <span className="font-semibold text-slate-900">
                      {m.speaker === 'ai' ? report.setup.interviewerPersona : report.setup.studentName || 'You'}:
                    </span>{' '}
                    <span className="text-slate-700">{m.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Past Sessions List */}
        {allReports.length > 1 && (
          <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-slate-900">
              Recent Practice History
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {allReports.map((item) => {
                const isSelected = item.id === report.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectReport(item)}
                    className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/50'
                        : 'border-slate-200 hover:border-indigo-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-indigo-600">
                        {item.setup.category}
                      </span>
                      <span className="text-sm font-bold text-slate-900">{item.overallScore}%</span>
                    </div>
                    <p className="text-xs font-medium text-slate-800 truncate">
                      {item.setup.targetRole}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {new Date(item.createdAt).toLocaleDateString()} · {item.questionsAnswered} answers
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
