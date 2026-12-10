export type AppView =
  | 'dashboard'
  | 'setup'
  | 'greenroom'
  | 'interview'
  | 'report'
  | 'performance';

export type PracticeMode = 'voice' | 'resume' | 'learning';

export type InterviewCategory =
  | 'HR Interview'
  | 'Technical Interview'
  | 'Coding Interview'
  | 'Internship Interview'
  | 'Campus Placement Interview'
  | 'General Interview'
  | 'Resume-Based Interview'
  | 'Company-Specific Interview';

export type EducationLevel =
  | 'High School / Diploma'
  | 'Undergraduate (B.Tech / B.Sc / B.A)'
  | 'Postgraduate (M.Tech / MBA / M.Sc)'
  | 'Bootcamp / Self-Taught';

export type ExperienceLevel =
  | 'First-Time Beginner'
  | 'College Student / Intern'
  | 'Fresher (0-1 Year)'
  | 'Experienced (1-3+ Years)';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type PreferredLanguage = 'English' | 'Hindi';
export type InterviewerPersona = 'Maya' | 'Aarav';

export interface ParsedResume {
  skills: string[];
  projects: string[];
  education: string[];
  experience: string[];
  rawSummary: string;
}

export interface InterviewSetup {
  mode: PracticeMode;
  studentName: string;
  educationLevel: EducationLevel;
  department: string;
  experienceLevel: ExperienceLevel;
  targetRole: string;
  category: InterviewCategory;
  companyName: string;
  difficulty: DifficultyLevel;
  language: PreferredLanguage;
  durationMinutes: 5 | 10 | 15;
  interviewerPersona: InterviewerPersona;
  resumeText: string;
  parsedResume?: ParsedResume;
}

export interface TranscriptMessage {
  id: string;
  speaker: 'ai' | 'candidate';
  text: string;
  timestamp: string;
  questionIndex?: number;
  coachingFeedback?: string;
}

export interface AIQuestionTurn {
  acknowledgement: string;
  nextQuestion: string;
  hint: string;
  framework: string;
  exampleAnswer: string;
  coachingFeedback?: string;
  isClosing: boolean;
}

export interface QuestionFeedbackItem {
  question: string;
  userAnswerSummary: string;
  rating: 'Strong' | 'Good' | 'Needs Practice';
  tip: string;
}

export interface PerformanceReport {
  id: string;
  createdAt: string;
  setup: InterviewSetup;
  durationSeconds: number;
  questionsAnswered: number;
  overallScore: number;
  communicationScore: number;
  clarityScore: number;
  confidenceScore: number;
  relevanceScore: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  nextSteps: string[];
  questionFeedback: QuestionFeedbackItem[];
  transcript: TranscriptMessage[];
}

export interface ConversationContextMemory {
  mentionedSkills: string[];
  mentionedProjects: string[];
  mentionedGoals: string[];
  askedTopics: string[];
  detectedNervousness: boolean;
  averageWordCount: number;
}
