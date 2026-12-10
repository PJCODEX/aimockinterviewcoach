import { InterviewSetup, PerformanceReport } from '../types/interview';

const REPORTS_KEY = 'ai_mock_interview_reports_v1';
const PROFILE_KEY = 'ai_mock_interview_profile_v1';
const GEMINI_KEY_STORAGE = 'ai_mock_interview_gemini_key_v1';

export const DEFAULT_SETUP: InterviewSetup = {
  mode: 'voice',
  studentName: '',
  educationLevel: 'Undergraduate (B.Tech / B.Sc / B.A)',
  department: 'Computer Science & IT',
  experienceLevel: 'First-Time Beginner',
  targetRole: 'Software Engineer',
  category: 'General Interview',
  companyName: '',
  difficulty: 'Beginner',
  language: 'English',
  durationMinutes: 10,
  interviewerPersona: 'Maya',
  resumeText: '',
};

export function loadSavedProfile(): Partial<InterviewSetup> {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<InterviewSetup>;
  } catch {
    return {};
  }
}

export function saveProfileDefaults(setup: InterviewSetup): void {
  try {
    const toSave: Partial<InterviewSetup> = {
      studentName: setup.studentName,
      educationLevel: setup.educationLevel,
      department: setup.department,
      experienceLevel: setup.experienceLevel,
      targetRole: setup.targetRole,
      language: setup.language,
      interviewerPersona: setup.interviewerPersona,
      resumeText: setup.resumeText,
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(toSave));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadReports(): PerformanceReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveReport(report: PerformanceReport): void {
  try {
    const existing = loadReports();
    const updated = [report, ...existing].slice(0, 30);
    localStorage.setItem(REPORTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearReports(): void {
  try {
    localStorage.removeItem(REPORTS_KEY);
  } catch {
    // Ignore
  }
}

export function loadUserGeminiKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveUserGeminiKey(key: string): void {
  try {
    if (!key.trim()) {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    } else {
      localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
    }
  } catch {
    // Ignore
  }
}
