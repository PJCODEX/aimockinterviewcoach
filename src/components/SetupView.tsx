import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Sparkles,
  Upload,
  UserCheck,
  Clock,
  Globe,
  Briefcase,
  Building2,
} from 'lucide-react';
import {
  DifficultyLevel,
  EducationLevel,
  ExperienceLevel,
  InterviewCategory,
  InterviewSetup,
} from '../types/interview';
import { extractTextFromUploadedFile, parseResumeText } from '../utils/resumeParser';

interface SetupViewProps {
  setup: InterviewSetup;
  onChange: (next: InterviewSetup) => void;
  onBack: () => void;
  onContinue: () => void;
}

const CATEGORIES: InterviewCategory[] = [
  'HR Interview',
  'Technical Interview',
  'Coding Interview',
  'Internship Interview',
  'Campus Placement Interview',
  'General Interview',
  'Resume-Based Interview',
  'Company-Specific Interview',
];

const EDUCATION_LEVELS: EducationLevel[] = [
  'High School / Diploma',
  'Undergraduate (B.Tech / B.Sc / B.A)',
  'Postgraduate (M.Tech / MBA / M.Sc)',
  'Bootcamp / Self-Taught',
];

const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'First-Time Beginner',
  'College Student / Intern',
  'Fresher (0-1 Year)',
  'Experienced (1-3+ Years)',
];

const DEPARTMENTS = [
  'Computer Science & IT',
  'Electronics & Communication (ECE)',
  'Mechanical / Civil Engineering',
  'Commerce / Finance / Accounting',
  'Management / MBA / BBA',
  'Arts, Science & Humanities',
  'Other',
];

const QUICK_ROLES = [
  'Software Engineer',
  'Frontend Developer',
  'Data Analyst',
  'Python Developer',
  'Product Intern',
  'Business Analyst',
];

export const SetupView: React.FC<SetupViewProps> = ({
  setup,
  onChange,
  onBack,
  onContinue,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [nameError, setNameError] = useState(false);

  const update = <K extends keyof InterviewSetup>(key: K, value: InterviewSetup[K]) => {
    const next = { ...setup, [key]: value };
    if (key === 'resumeText') {
      next.parsedResume = parseResumeText(String(value));
    }
    onChange(next);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadNotice(null);
    const result = await extractTextFromUploadedFile(file);
    if (result.warning) {
      setUploadNotice(result.warning);
    }
    if (result.text) {
      const parsed = parseResumeText(result.text);
      onChange({
        ...setup,
        resumeText: result.text,
        parsedResume: parsed,
      });
      setUploadNotice(`Loaded "${file.name}" — detected ${parsed.skills.length} skills.`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!setup.studentName.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);
    onContinue();
  };

  const modeBadge =
    setup.mode === 'learning'
      ? { label: 'Learning Mode · Hints & Examples Enabled', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
      : setup.mode === 'resume'
        ? { label: 'Resume Interview · Tailored to Your CV', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
        : { label: 'Voice Interview · Real-Time Video Call', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };

  return (
    <div className="min-h-screen bg-slate-50 py-6 sm:py-10 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>
          <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${modeBadge.cls}`}>
            {modeBadge.label}
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-7"
        >
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Quick Interview Setup
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Tell your AI interviewer a little about yourself so questions match your level and goals.
            </p>
          </div>

          {/* 1. About You */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Student Name *
              </label>
              <input
                type="text"
                value={setup.studentName}
                onChange={(e) => {
                  setNameError(false);
                  update('studentName', e.target.value);
                }}
                placeholder="e.g., Rahul Sharma"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  nameError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300'
                }`}
              />
              {nameError && (
                <p className="text-xs text-rose-600 mt-1">Please enter your name so the interviewer can greet you.</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Education Level
              </label>
              <select
                value={setup.educationLevel}
                onChange={(e) => update('educationLevel', e.target.value as EducationLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {EDUCATION_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Department or Branch
              </label>
              <select
                value={setup.department}
                onChange={(e) => update('department', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Experience Level
              </label>
              <select
                value={setup.experienceLevel}
                onChange={(e) => update('experienceLevel', e.target.value as ExperienceLevel)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {EXPERIENCE_LEVELS.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2. Target Role */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
              <span>Target Job Role</span>
            </label>
            <input
              type="text"
              value={setup.targetRole}
              onChange={(e) => update('targetRole', e.target.value)}
              placeholder="e.g., Software Engineer, Data Analyst, Marketing Intern"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => update('targetRole', role)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    setup.targetRole === role
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Interview Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Interview Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => {
                const active = setup.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => update('category', cat)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-medium border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {setup.category === 'Company-Specific Interview' && (
              <div className="mt-3 flex items-center gap-2 bg-indigo-50/60 border border-indigo-200 rounded-xl p-3">
                <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                <input
                  type="text"
                  value={setup.companyName}
                  onChange={(e) => update('companyName', e.target.value)}
                  placeholder="Enter target company (e.g., Google, TCS, Infosys, Flipkart, Zoho)"
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* 4. Difficulty, Language, Duration, AI Interviewer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-1 gap-1.5">
                {(['Beginner', 'Intermediate', 'Advanced'] as DifficultyLevel[]).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => update('difficulty', diff)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      setup.difficulty === diff
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-indigo-600" />
                <span>Preferred Language</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-1 gap-1.5">
                {(['English', 'Hindi'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => update('language', lang)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      setup.language === lang
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {lang === 'Hindi' ? 'Hindi (हिंदी)' : 'English'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-600" />
                <span>Interview Duration</span>
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-1 gap-1.5">
                {([5, 10, 15] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => update('durationMinutes', mins)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      setup.durationMinutes === mins
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {mins} min ({mins === 5 ? '4 Qs' : mins === 10 ? '6 Qs' : '9 Qs'})
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                <span>AI Interviewer</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-1 gap-1.5">
                {(['Maya', 'Aarav'] as const).map((persona) => (
                  <button
                    key={persona}
                    type="button"
                    onClick={() => update('interviewerPersona', persona)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      setup.interviewerPersona === persona
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {persona} ({persona === 'Maya' ? 'Warm & Supportive' : 'Calm & Encouraging'})
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 5. Optional or Resume-Mode CV Section */}
          {(setup.mode === 'resume' || setup.category === 'Resume-Based Interview' || setup.resumeText.trim().length > 0) && (
            <div className="rounded-2xl bg-blue-50/60 border border-blue-200 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <h3 className="font-semibold text-sm text-slate-900">
                    Your Resume / CV Content
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload .txt / .pdf</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              <textarea
                rows={4}
                value={setup.resumeText}
                onChange={(e) => update('resumeText', e.target.value)}
                placeholder="Paste your skills, college projects, or internship summary here so the AI asks personalized questions..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              {uploadNotice && <p className="text-xs text-blue-700 font-medium">{uploadNotice}</p>}

              {setup.parsedResume && setup.parsedResume.skills.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-600 mr-1">
                    Detected Skills:
                  </span>
                  {setup.parsedResume.skills.slice(0, 8).map((skill) => (
                    <span
                      key={skill}
                      className="px-2 py-0.5 rounded-full bg-white border border-blue-200 text-[11px] font-medium text-blue-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>Next step: quick camera & mic check before entering the video room.</span>
            </p>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <span>Continue to Camera & Mic Check</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
