import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Mic, Square } from "lucide-react";
import { tidy } from "./heard";

const RATE = 16_000;
const LONGEST = 45_000;
const unstarted = "Your microphone didn’t start. Try again or type instead.";

const never = () => () => {};
const works = () =>
  Boolean(navigator.mediaDevices?.getUserMedia) && [typeof MediaRecorder, typeof Worker, typeof WebAssembly, typeof OfflineAudioContext, typeof DecompressionStream].every((t) => t !== "undefined");

type Reply = { loaded?: number; ready?: boolean; text?: string; failed?: boolean };
type State = "idle" | "asking" | "listening" | "writing";

/** The recording as one channel at the rate the model expects. */
async function samples(parts: Blob[]) {
  const sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await new Blob(parts, { type: parts[0]?.type }).arrayBuffer());
  const mixed = new Float32Array(sound.length);
  for (let c = 0; c < sound.numberOfChannels; c++) sound.getChannelData(c).forEach((v, i) => (mixed[i] += v / sound.numberOfChannels));
  return mixed;
}
const silent = (sound: Float32Array) => sound.length < RATE * 0.3 || !sound.some((v) => Math.abs(v) > 0.01);

/** Say it instead of typing it. The words are worked out on this device by
    hearing.worker.ts, and the sound is dropped as soon as they are. It never
    stops on a pause, because some people need long ones. The microphone goes
    wherever `children` puts it and what is happening shows underneath. */
export function Speak({ onText, children }: { onText: (text: string) => void; children: (mic: ReactNode) => ReactNode }) {
  const can = useSyncExternalStore(never, works, () => false);
  const [state, setState] = useState<State>("idle");
  const [loaded, setLoaded] = useState(0);
  const [note, setNote] = useState("");
  const worker = useRef<Worker | null>(null);
  const stop = useRef<(() => void) | null>(null);
  // Goes up on every start and cancel, so late answers are dropped.
  const turn = useRef(0);
  const button = useRef<HTMLButtonElement>(null);
  const heard = useRef(onText);
  useEffect(() => {
    heard.current = onText;
  });

  const quit = () => {
    turn.current++;
    stop.current?.();
    stop.current = null;
    worker.current?.terminate();
    worker.current = null;
  };
  useEffect(() => quit, []);

  const end = (message: string) => {
    setNote(message);
    setState("idle");
  };
  const fail = () => {
    quit();
    end(navigator.onLine ? "Speaking didn’t work. Try again or type instead." : "You’re offline. Speaking needs a connection the first time.");
  };

  const listen = async () => {
    const mine = ++turn.current;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    setNote("");
    setState("asking");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      if (mine !== turn.current) return;
      const { name } = e as DOMException;
      return end(name === "NotAllowedError" ? "Your microphone is blocked. Allow it in your browser settings to speak."
        : name === "NotFoundError" ? "No microphone found."
        : unstarted);
    }
    const release = () => stream.getTracks().forEach((t) => t.stop());
    if (mine !== turn.current) return release();

    // The model loads while the person talks, so they never wait to start.
    if (!worker.current) {
      setLoaded(0);
      const w = new Worker(new URL("./hearing.worker.ts", import.meta.url), { type: "module" });
      w.onerror = fail;
      w.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (data.failed) fail();
        else if (data.ready) setLoaded(1);
        else if (data.loaded !== undefined) setLoaded(Math.min(data.loaded, 0.99));
      };
      worker.current = w;
    }

    const parts: Blob[] = [];
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream);
      recorder.start();
    } catch {
      release();
      return end(unstarted);
    }
    const timer = setTimeout(() => recorder.state === "recording" && recorder.stop(), LONGEST);
    recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
    recorder.onstop = async () => {
      clearTimeout(timer);
      release();
      if (mine !== turn.current) return;
      setState("writing");
      try {
        const sound = await samples(parts);
        if (mine !== turn.current) return;
        const nothing = "Nothing heard. Try again or type instead.";
        if (silent(sound)) return end(nothing);
        const w = worker.current!;
        const got = ({ data }: MessageEvent<Reply>) => {
          if (data.text === undefined) return;
          w.removeEventListener("message", got);
          if (mine !== turn.current) return;
          const text = tidy(data.text);
          if (!/[a-z]/i.test(text)) return end(nothing);
          end("");
          heard.current(text);
        };
        w.addEventListener("message", got);
        w.postMessage(sound, [sound.buffer]);
      } catch {
        if (mine === turn.current) fail();
      }
    };
    stop.current = () => {
      clearTimeout(timer);
      if (recorder.state === "recording") recorder.stop();
      release();
    };
    setState("listening");
  };

  const done = () => stop.current?.();
  const cancel = () => {
    quit();
    end("");
    requestAnimationFrame(() => button.current?.focus());
  };

  const listening = state === "listening";
  const busy = state === "asking" || state === "writing";
  const name = listening ? "Done speaking" : "Speak";
  const mic = can && (
    <button
      type="button"
      ref={button}
      className="res-mic"
      onClick={() => (listening ? done() : !busy && void listen())}
      aria-disabled={busy || undefined}
      aria-label={name}
      title={name}
    >
      {listening ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
    </button>
  );
  return (
    <div
      className="res-speak"
      data-state={state}
      onKeyDownCapture={(e) => {
        if (e.key !== "Escape" || state === "idle") return;
        e.stopPropagation();
        cancel();
      }}
    >
      {children(mic)}
      <div className="res-heard">
        <p>
          <span role="status">
            {note || (listening ? "Listening" : state === "writing" ? (loaded < 1 ? "Getting speech ready" : "Writing it down") : "")}
          </span>
          {state === "writing" && loaded < 1 && <span aria-hidden="true"> {Math.round(loaded * 100)}%</span>}
        </p>
        {state !== "idle" && <button type="button" onClick={cancel}>Cancel</button>}
      </div>
    </div>
  );
}
