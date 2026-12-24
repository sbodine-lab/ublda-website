import { type RefObject, useEffect, useRef } from "react";
import { useMotionPaused } from "../motionPreference";
import { falls } from "./falls";
import type { Light } from "./light";
import "./falls.css";

/** Rain and snow for everyone who doesn't have the live drawing yet, or can't
    have it. It stands right after that drawing. */
export function Falls({ over, light }: { over: RefObject<HTMLCanvasElement | null>; light: Light | undefined }) {
  const held = useMotionPaused();
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef({ light, held });
  const wake = useRef<() => void>(undefined);
  useEffect(() => {
    const fall = falls(canvas.current!, over.current!, () => (now.current.light ? { light: now.current.light, held: now.current.held } : undefined));
    wake.current = fall.wake;
    return fall.stop;
  }, [over]);
  useEffect(() => {
    now.current = { light, held };
    wake.current?.();
  }, [light, held]);
  return <canvas ref={canvas} className="sky-falls" />;
}
