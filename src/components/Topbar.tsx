import { Sun, Moon } from "lucide-react";

interface TopbarProps {
  dark: boolean;
  onToggleTheme: () => void;
}

export default function Topbar({ dark, onToggleTheme }: TopbarProps) {
  return (
    <header className="topbar">
      <a className="brand" href="#top" aria-label="Go2PH home">
        <span className="brand-mark">go</span>
        <span>Go2PH</span>
      </a>
      <nav className="top-nav" aria-label="Primary navigation">
        <a href="#topics">Topics</a>
        <a href="#practice">Practice</a>
        <a href="#setup">Setup</a>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          title={dark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </nav>
    </header>
  );
}
