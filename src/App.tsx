import { useState, useEffect, useCallback } from "react";
import { topics } from "./data/topics";
import Topbar from "./components/Topbar";
import Hero from "./components/Hero";
import SetupBand from "./components/SetupBand";
import TopicSidebar from "./components/TopicSidebar";
import TopicPanel from "./components/TopicPanel";
import PracticeSection from "./components/PracticeSection";
import Footer from "./components/Footer";

function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [completedTopics, setCompletedTopics] = useState<Set<number>>(() => {
    try {
      const stored = localStorage.getItem("gostart-completed");
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem("gostart-theme");
    if (stored) return stored === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    localStorage.setItem("gostart-theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    localStorage.setItem(
      "gostart-completed",
      JSON.stringify(Array.from(completedTopics))
    );
  }, [completedTopics]);

  const toggleTheme = useCallback(() => setDark((d) => !d), []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1500);
  }, []);

  const handleCopy = useCallback(() => {
    const text = topics[activeIndex].code;
    navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    });
    showToast("Copied to clipboard ✓");
  }, [activeIndex, showToast]);

  const handleQuizPass = useCallback(() => {
    setCompletedTopics((prev) => {
      const next = new Set(prev);
      next.add(activeIndex);
      return next;
    });
  }, [activeIndex]);

  const progress = (completedTopics.size / topics.length) * 100;

  return (
    <>
      <div className="progress-bar-wrap">
        <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
      </div>

      <Topbar dark={dark} onToggleTheme={toggleTheme} />

      <main>
        <Hero />
        <SetupBand />

        <section id="topics" className="learning-layout">
          <TopicSidebar
            topics={topics}
            activeIndex={activeIndex}
            completedTopics={completedTopics}
            onSelect={setActiveIndex}
          />
          <TopicPanel
            topic={topics[activeIndex]}
            topicIndex={activeIndex}
            onCopy={handleCopy}
            onQuizPass={handleQuizPass}
          />
        </section>

        <PracticeSection />
      </main>

      <Footer />

      {toast && <div className="copy-toast">{toast}</div>}
    </>
  );
}

export default App;
