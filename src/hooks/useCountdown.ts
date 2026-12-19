import { useCallback, useEffect, useState } from 'react';

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function useCountdown(totalSeconds: number) {
  const [deadline, setDeadline] = useState(() => Date.now() + totalSeconds * 1000);
  const [remaining, setRemaining] = useState(totalSeconds);

  useEffect(() => {
    const tick = () => {
      setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    };

    tick();
    const id = window.setInterval(() => {
      tick();
      if (deadline - Date.now() <= 0) {
        window.clearInterval(id);
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [deadline]);

  const reset = useCallback(() => {
    setDeadline(Date.now() + totalSeconds * 1000);
    setRemaining(totalSeconds);
  }, [totalSeconds]);

  return { remaining, isExpired: remaining <= 0, reset };
}
