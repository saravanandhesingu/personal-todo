import { useEffect, useRef, useState } from 'react';

export function useCelebrationBurst(isCompleted, durationMs = 950) {
  const [burstKey, setBurstKey] = useState(0);
  const [isCelebrating, setIsCelebrating] = useState(false);
  const prevCompletedRef = useRef(isCompleted);

  useEffect(() => {
    const wasCompleted = prevCompletedRef.current;
    prevCompletedRef.current = isCompleted;

    if (!wasCompleted && isCompleted) {
      setBurstKey((prev) => prev + 1);
      setIsCelebrating(true);
      const timer = setTimeout(() => {
        setIsCelebrating(false);
      }, durationMs);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isCompleted, durationMs]);

  return { burstKey, isCelebrating };
}
