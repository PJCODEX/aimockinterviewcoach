import { ParsedResume } from '../types/interview';

const KNOWN_SKILLS = [
  'Python', 'Java', 'C++', 'C#', 'C', 'JavaScript', 'TypeScript', 'React', 'Next.js',
  'Angular', 'Vue', 'Node.js', 'Express', 'Django', 'Flask', 'Spring Boot', 'HTML', 'CSS',
  'Tailwind', 'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Firebase', 'Redis', 'AWS', 'Azure',
  'Docker', 'Kubernetes', 'Git', 'GitHub', 'Linux', 'Machine Learning', 'Deep Learning',
  'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Scikit-learn', 'NLP', 'Data Analysis',
  'Power BI', 'Tableau', 'Excel', 'Figma', 'UI/UX', 'REST API', 'GraphQL', 'Android',
  'Kotlin', 'Swift', 'Flutter', 'OOP', 'DSA', 'Data Structures', 'Algorithms', 'DBMS',
  'Operating Systems', 'Computer Networks', 'System Design', 'Agile', 'Communication',
  'Leadership', 'Problem Solving', 'Project Management', 'Marketing', 'Financial Analysis',
];

export function parseResumeText(text: string): ParsedResume {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) {
    return {
      skills: [],
      projects: [],
      education: [],
      experience: [],
      rawSummary: '',
    };
  }

  const lower = cleaned.toLowerCase();
  const skills = KNOWN_SKILLS.filter((skill) => {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    return regex.test(lower);
  });

  const lines = cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 3);

  const projects: string[] = [];
  const education: string[] = [];
  const experience: string[] = [];

  for (const line of lines) {
    const l = line.toLowerCase();
    if (
      (l.includes('project') || l.includes('built') || l.includes('developed') || l.includes('created') || l.includes('app') || l.includes('system')) &&
      projects.length < 4 &&
      line.length > 15 &&
      line.length < 180
    ) {
      projects.push(line.replace(/^[-•*]\s*/, ''));
    } else if (
      (l.includes('b.tech') || l.includes('b.e') || l.includes('b.sc') || l.includes('m.tech') || l.includes('mba') || l.includes('university') || l.includes('college') || l.includes('degree') || l.includes('cgpa') || l.includes('gpa')) &&
      education.length < 3
    ) {
      education.push(line.replace(/^[-•*]\s*/, ''));
    } else if (
      (l.includes('intern') || l.includes('engineer') || l.includes('developer') || l.includes('analyst') || l.includes('experience') || l.includes('worked')) &&
      experience.length < 4 &&
      line.length > 15 &&
      line.length < 180
    ) {
      experience.push(line.replace(/^[-•*]\s*/, ''));
    }
  }

  return {
    skills: Array.from(new Set(skills)).slice(0, 14),
    projects,
    education,
    experience,
    rawSummary: cleaned.slice(0, 1500),
  };
}

export async function extractTextFromUploadedFile(file: File): Promise<{ text: string; warning?: string }> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || name.endsWith('.md') || file.type.startsWith('text/')) {
    const text = await file.text();
    return { text };
  }

  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const decoded = new TextDecoder('latin1').decode(bytes);

    // Extract text strings from PDF text operators (Tj / TJ) for text-based PDFs
    const matches: string[] = [];
    const parenRegex = /\(([^()\\]{2,120}(?:\\.[^()\\]*)*)\)\s*(?:Tj|'|")/g;
    let match: RegExpExecArray | null;
    while ((match = parenRegex.exec(decoded)) !== null) {
      const cleaned = match[1]
        .replace(/\\n/g, ' ')
        .replace(/\\r/g, ' ')
        .replace(/\\([()\\])/g, '$1')
        .replace(/[^\x20-\x7E]/g, ' ')
        .trim();
      if (cleaned.length > 1) {
        matches.push(cleaned);
      }
    }

    const extracted = matches.join(' ').replace(/\s+/g, ' ').trim();
    if (extracted.length >= 60) {
      return { text: extracted };
    }

    return {
      text: '',
      warning:
        'This PDF appears to use compressed streams or scanned images. Please paste your resume text directly below (takes 5 seconds!) or upload a .txt/.md file.',
    };
  }

  return {
    text: '',
    warning: 'Unsupported file format. Please upload a .txt, .md, or text-based .pdf file, or paste your resume text below.',
  };
}
