import type { Topic } from "../data/types";

interface TopicSidebarProps {
  topics: Topic[];
  activeIndex: number;
  completedTopics: Set<number>;
  onSelect: (index: number) => void;
}

export default function TopicSidebar({
  topics,
  activeIndex,
  completedTopics,
  onSelect,
}: TopicSidebarProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      onSelect(Math.min(activeIndex + 1, topics.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      onSelect(Math.max(activeIndex - 1, 0));
    }
  };

  return (
    <aside className="topic-menu" aria-label="Go topics" onKeyDown={handleKeyDown}>
      <p className="menu-title">Interview Topics</p>
      <div className="topic-buttons">
        {topics.map((topic, index) => (
          <button
            key={index}
            className={`topic-button${index === activeIndex ? " active" : ""}`}
            onClick={() => onSelect(index)}
            tabIndex={0}
          >
            <span className="topic-num">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>{topic.title}</span>
            {completedTopics.has(index) ? (
              <span className="check">✓</span>
            ) : (
              <span className={`difficulty-badge ${topic.difficulty}`}>
                {topic.difficulty === "advanced" ? "ADV" : "INT"}
              </span>
            )}
          </button>
        ))}
      </div>
    </aside>
  );
}
