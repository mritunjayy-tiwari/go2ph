import { useState } from "react";
import type { Topic } from "../data/types";
import {
  BookOpen,
  Code2,
  Dumbbell,
  ClipboardCheck,
  Mic,
  Lightbulb,
  EyeOff,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import CodeBlock from "./CodeBlock";
import RunSimulator from "./RunSimulator";
import QuizWidget from "./QuizWidget";

interface TopicPanelProps {
  topic: Topic;
  topicIndex: number;
  onCopy: () => void;
  onQuizPass: () => void;
}

type TabId = "concepts" | "code" | "exercise" | "quiz";

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: "concepts", label: "Concepts", icon: <BookOpen size={16} /> },
  { id: "code", label: "Code", icon: <Code2 size={16} /> },
  { id: "exercise", label: "Exercise", icon: <Dumbbell size={16} /> },
  { id: "quiz", label: "Quiz", icon: <ClipboardCheck size={16} /> },
];

function formatInlineCode(text: string) {
  const parts = text.split(/\*\*([^*]+)\*\*/g);
  return parts.map((part, i) => {
    if (i % 2 === 1) return <strong key={i}>{part}</strong>;
    const codeParts = part.split(/`([^`]+)`/g);
    return codeParts.map((cp, j) =>
      j % 2 === 1 ? <code key={`${i}-${j}`}>{cp}</code> : <span key={`${i}-${j}`}>{cp}</span>
    );
  });
}

function InterviewAccordion({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="interview-qa">
      <button className="interview-q" onClick={() => setOpen(!open)}>
        <span>{question}</span>
        <span className={`toggle-icon${open ? " open" : ""}`}>
          <ChevronDown size={16} />
        </span>
      </button>
      {open && <div className="interview-a">{answer}</div>}
    </div>
  );
}

export default function TopicPanel({ topic, topicIndex, onCopy, onQuizPass }: TopicPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>("concepts");
  const [showHints, setShowHints] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  // Reset tab state on topic change
  const [lastTopic, setLastTopic] = useState(topicIndex);
  if (topicIndex !== lastTopic) {
    setActiveTab("concepts");
    setShowHints(false);
    setShowSolution(false);
    setLastTopic(topicIndex);
  }

  return (
    <section className="topic-panel" key={topicIndex}>
      <div className="topic-heading animate-in">
        <div>
          <p className="eyebrow">Topic {String(topicIndex + 1).padStart(2, "0")}</p>
          <h2>{topic.title}</h2>
          <p className="topic-description">{topic.description}</p>
        </div>
        <span className={`difficulty-badge ${topic.difficulty}`}>
          {topic.difficulty}
        </span>
      </div>

      {/* Tab Bar */}
      <div className="tab-bar">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn${activeTab === tab.id ? " active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="tab-content" key={`${topicIndex}-${activeTab}`}>
        {activeTab === "concepts" && (
          <>
            <div className="concepts-list">
              {topic.keyConcepts.map((concept, i) => (
                <div className="concept-item" key={i}>
                  {formatInlineCode(concept)}
                </div>
              ))}
            </div>
            <div className="interview-section">
              <h4><Mic size={18} /> Golang Interview Questions</h4>
              <script type="application/ld+json">
                {JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  "mainEntity": topic.interviewQs.map((qa) => ({
                    "@type": "Question",
                    "name": qa.question,
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": qa.answer
                    }
                  }))
                })}
              </script>
              {topic.interviewQs.map((qa, i) => (
                <InterviewAccordion key={i} question={qa.question} answer={qa.answer} />
              ))}
            </div>
          </>
        )}

        {activeTab === "code" && (
          <>
            <div className="code-tab-grid">
              <CodeBlock code={topic.code} onCopy={onCopy} />
              <div className="explain-card">
                <div className="card-label">How it works</div>
                <ul>
                  {topic.explanation.map((item, i) => (
                    <li key={i}>{formatInlineCode(item)}</li>
                  ))}
                </ul>
              </div>
            </div>
            <RunSimulator expectedOutput={topic.expectedOutput} />
          </>
        )}

        {activeTab === "exercise" && (
          <div className="exercise-card">
            <h4><Dumbbell size={18} /> {topic.exercise.title}</h4>
            <p className="exercise-prompt">{topic.exercise.prompt}</p>
            <button className="hint-toggle" onClick={() => setShowHints(!showHints)}>
              {showHints ? <><EyeOff size={15} /> Hide Hints</> : <><Lightbulb size={15} /> Show Hints</>}
            </button>
            <button className="solution-toggle" onClick={() => setShowSolution(!showSolution)}>
              {showSolution ? <><EyeOff size={15} /> Hide Solution</> : <><CheckCircle2 size={15} /> Show Solution</>}
            </button>
            {showHints && (
              <ol className="hints-list">
                {topic.exercise.hints.map((hint, i) => (
                  <li key={i}>{hint}</li>
                ))}
              </ol>
            )}
            {showSolution && (
              <div className="solution-block">
                <CodeBlock code={topic.exercise.solution} onCopy={onCopy} />
              </div>
            )}
          </div>
        )}

        {activeTab === "quiz" && (
          <QuizWidget quiz={topic.quiz} topicIndex={topicIndex} onPass={onQuizPass} />
        )}
      </div>
    </section>
  );
}
