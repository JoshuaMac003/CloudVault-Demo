import { useEffect, useState } from 'react';

export default function AnimatedCounter({
  value,
  className = '',
}: {
  value: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (diff === 0) return;
    const steps = 24;
    let step = 0;
    const id = setInterval(() => {
      step += 1;
      setDisplay(Math.round(start + (diff * step) / steps));
      if (step >= steps) clearInterval(id);
    }, 35);
    return () => clearInterval(id);
  }, [value]);

  return <span className={className}>{display.toLocaleString()}</span>;
}
