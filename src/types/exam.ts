export type CompetencyType = 'Literasi' | 'Numerasi';

export type McOptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export interface McOption {
  key: McOptionKey;
  text: string;
}

export interface McQuestion {
  number: number;
  competency: CompetencyType;
  topic: string;
  question: string;
  options: McOption[];
  correctAnswer: McOptionKey;
  explanation: string;
}

export interface EssayQuestion {
  number: number;
  competency: CompetencyType;
  topic: string;
  question: string;
  rubric: string[];
  maxPoints: number;
}

export interface EssayEvaluationItem {
  nomor: number;
  skor: number;
  kelebihan: string;
  perbaikan: string;
}

export interface AiEvaluationResult {
  hasil_esai: EssayEvaluationItem[];
  evaluasi_keseluruhan: string;
}

export type ViolationType =
  | 'tab_switch'
  | 'window_blur'
  | 'fullscreen_exit'
  | 'restricted_shortcut';

export interface ViolationLogItem {
  id: string;
  sessionId: string;
  type: ViolationType;
  description: string;
  occurrenceNumber: number;
  createdAtMs: number;
}

export type ExamSessionStatus = 'in_progress' | 'completed' | 'auto_submitted';

export interface ExamSessionRecord {
  sessionId: string;
  studentName: string;
  studentClass: string;
  nisn: string;
  status: ExamSessionStatus;
  mcAnswers: Record<string, McOptionKey>;
  essayAnswers: Record<string, string>;
  mcScore: number;
  essayScore: number;
  totalScore: number;
  predicate: string;
  literacyScore: number;
  numeracyScore: number;
  aiEvaluation?: AiEvaluationResult;
  violationCount: number;
  isLockedByViolation: boolean;
  durationSecondsUsed: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface McDetailResult {
  number: number;
  competency: CompetencyType;
  topic: string;
  studentAnswer: McOptionKey | null;
  correctAnswer: McOptionKey;
  isCorrect: boolean;
  points: number;
}

export interface McGradingSummary {
  mcScore: number;
  correctCount: number;
  literacyCorrect: number;
  literacyTotal: number;
  numeracyCorrect: number;
  numeracyTotal: number;
  details: McDetailResult[];
}
