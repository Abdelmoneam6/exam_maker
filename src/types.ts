
export type QuestionType = 'MCQ' | 'TF' | 'ESSAY';

export interface Question {
  id: number;
  type: QuestionType;
  questionText: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  userAnswer?: string; // Local state for user's answer
}

export interface Exam {
  title: string;
  questions: Question[];
}

export interface UploadedFile {
  file: File;
  base64: string;
  id: string;
}
