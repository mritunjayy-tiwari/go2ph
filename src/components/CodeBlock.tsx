import { useEffect, useRef } from "react";
import { Copy } from "lucide-react";
import hljs from "highlight.js/lib/core";
import go from "highlight.js/lib/languages/go";
import "highlight.js/styles/atom-one-dark.css";

hljs.registerLanguage("go", go);

interface CodeBlockProps {
  code: string;
  onCopy: () => void;
}

export default function CodeBlock({ code, onCopy }: CodeBlockProps) {
  const codeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (codeRef.current) {
      codeRef.current.removeAttribute("data-highlighted");
      hljs.highlightElement(codeRef.current);
    }
  }, [code]);

  return (
    <div className="code-card">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div className="card-label">Example</div>
        <button
          className="icon-button"
          onClick={onCopy}
          style={{ margin: "10px 10px 0 0", minWidth: "auto", padding: "6px 12px", fontSize: ".82rem", display: "inline-flex", alignItems: "center", gap: "6px" }}
        >
          <Copy size={14} /> Copy
        </button>
      </div>
      <pre>
        <code ref={codeRef} className="language-go">
          {code}
        </code>
      </pre>
    </div>
  );
}
