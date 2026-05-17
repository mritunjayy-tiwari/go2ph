export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface InterviewQA {
  question: string;
  answer: string;
}

export interface Exercise {
  title: string;
  prompt: string;
  hints: string[];
  solution: string;
}

export interface Topic {
  title: string;
  difficulty: "intermediate" | "advanced";
  description: string;
  keyConcepts: string[];
  code: string;
  explanation: string[];
  expectedOutput: string;
  interviewQs: InterviewQA[];
  exercise: Exercise;
  quiz: QuizQuestion[];
}
