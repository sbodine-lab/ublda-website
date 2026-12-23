import { useEffect, useState } from "react";
import { onReturn } from "../../lib/useClock";
import { today } from "./calendarDay";

/** The date in Ann Arbor. Moves on in a tab that stays open overnight. */
export function useDay() {
  const [day, setDay] = useState(() => today());
  useEffect(() => {
    const look = () => setDay(today());
    const timer = setInterval(look, 60_000);
    const stop = onReturn(look);
    return () => {
      clearInterval(timer);
      stop();
    };
  }, []);
  return day;
}
