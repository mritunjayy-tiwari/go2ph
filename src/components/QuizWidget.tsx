import { useState } from "react";
import { ClipboardCheck, CheckCircle2, XCircle } from "lucide-react";
import type { QuizQuestion } from "../data/types";

interface QuizWidgetProps {
  quiz: QuizQuestion[];
  topicIndex: number;
  onPass: () => void;
}

export default function QuizWidget({ quiz, topicIndex, onPass }: QuizWidgetProps) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  // Reset when topic changes
  const [lastTopic, setLastTopic] = useState(topicIndex);
  if (topicIndex !== lastTopic) {
    setAnswers({});
    setRevealed({});
    setLastTopic(topicIndex);
  }

  const handleAnswer = (qIndex: number, optionIndex: number) => {
    if (revealed[qIndex]) return;
    setAnswers((prev) => ({ ...prev, [qIndex]: optionIndex }));
    setRevealed((prev) => ({ ...prev, [qIndex]: true }));

    // Check if all answered correctly
    const newAnswers = { ...answers, [qIndex]: optionIndex };
    const allAnswered = quiz.every((_, i) => newAnswers[i] !== undefined);
    const allCorrect = quiz.every((q, i) => newAnswers[i] === q.correctIndex);
    if (allAnswered && allCorrect) {
      setTimeout(onPass, 600);
    }
  };

  const correctCount = quiz.filter(
    (q, i) => revealed[i] && answers[i] === q.correctIndex
  ).length;
  const allRevealed = quiz.every((_, i) => revealed[i]);

  return (
    <div className="quiz-widget">
      <h4><ClipboardCheck size={18} /> Quick Quiz</h4>
      {quiz.map((q, qIndex) => (
        <div key={`${topicIndex}-${qIndex}`} className="quiz-question" style={{ animationDelay: `${qIndex * 0.1}s` }}>
          <p>{qIndex + 1}. {q.question}</p>
          <div className="quiz-options">
            {q.options.map((opt, oIndex) => {
              let cls = "quiz-option";
              if (revealed[qIndex]) {
                if (oIndex === q.correctIndex) cls += " correct";
                else if (oIndex === answers[qIndex]) cls += " wrong";
              }
              return (
                <button
                  key={oIndex}
                  className={cls}
                  disabled={!!revealed[qIndex]}
                  onClick={() => handleAnswer(qIndex, oIndex)}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {allRevealed && (
        <div className="quiz-score">
          {correctCount === quiz.length
            ? <><CheckCircle2 size={16} /> Perfect! {correctCount}/{quiz.length}</>
            : <><XCircle size={16} /> {correctCount}/{quiz.length} correct — review and try the next topic!</>}
        </div>
      )}
    </div>
  );
}
