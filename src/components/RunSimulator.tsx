import { useState, useRef, useEffect } from "react";
import { Play, Loader } from "lucide-react";

interface RunSimulatorProps {
  expectedOutput: string;
}

export default function RunSimulator({ expectedOutput }: RunSimulatorProps) {
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const linesRef = useRef<string[]>([]);

  // Reset when expectedOutput changes (topic switch)
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setRunning(false);
    setOutput(null);
    linesRef.current = expectedOutput.split("\n");
  }, [expectedOutput]);

  const handleRun = () => {
    if (running) return;
    setRunning(true);

    const lines = linesRef.current;
    let currentOutput = "$ go run main.go\n";
    setOutput(currentOutput);
    let i = 0;

    const tick = () => {
      if (i < lines.length) {
        currentOutput += lines[i] + "\n";
        setOutput(currentOutput);
        i++;
        timerRef.current = setTimeout(tick, 180 + Math.random() * 120);
      } else {
        setRunning(false);
      }
    };

    timerRef.current = setTimeout(tick, 400);
  };

  return (
    <div className="run-simulator">
      <button className="run-btn" onClick={handleRun} disabled={running}>
        {running ? (
          <><Loader size={16} className="spin-icon" /> Running...</>
        ) : (
          <><Play size={16} /> Run</>
        )}
      </button>
      {output !== null && (
        <div className="run-output">
          {output}
          {running && <span className="run-cursor" />}
        </div>
      )}
    </div>
  );
}
