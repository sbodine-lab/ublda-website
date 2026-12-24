// Turns speech into words on the visitor's own device, off the main thread.
// The model is Moonshine tiny (English) and runs in ONNX Runtime. Both are
// served from this site in public/speech, so no sound leaves the browser.
// docs/speech.md says where the files come from and how to replace them.
import * as ort from "onnxruntime-web/wasm";

const RATE = 16_000;
const START = 1;
const END = 2;
const FILES = { engine: 3_799_557, hear: 6_077_260, words: 227_443, write: 22_560_836 };
const TOTAL = Object.values(FILES).reduce((a, b) => a + b);

const post = (message: unknown) => postMessage(message);
let loaded = 0;

/** One gzipped file from public/speech, opened here because the host can't. */
async function open(name: keyof typeof FILES) {
  const response = await fetch(`/speech/${name}.bin`);
  if (!response.ok || !response.body) throw new Error(`${name}: ${response.status}`);
  const counted = response.body.pipeThrough(
    new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(part, out) {
        loaded += part.byteLength;
        post({ loaded: Math.min(loaded / TOTAL, 1) });
        out.enqueue(part);
      },
    }),
  );
  return new Response(counted.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

async function load() {
  const [engine, hear, write, words] = await Promise.all([open("engine"), open("hear"), open("write"), open("words")]);
  ort.env.wasm.wasmBinary = engine;
  ort.env.wasm.numThreads = 1;
  const encoder = await ort.InferenceSession.create(new Uint8Array(hear));
  const decoder = await ort.InferenceSession.create(new Uint8Array(write));
  const tokens = new TextDecoder().decode(words).trim().split("\n")
    .map((line) => Uint8Array.from(atob(line.split(/\s/)[0]), (c) => c.charCodeAt(0)));
  return { encoder, decoder, tokens };
}

const whole = (values: number[], dims: number[]) => new ort.Tensor("int64", BigInt64Array.from(values.map(BigInt)), dims);

async function write(sound: Float32Array, { encoder, decoder, tokens }: Awaited<ReturnType<typeof load>>) {
  // Both halves take one mark per sample of sound. The decoder keeps every
  // 384th, so marks per frame it heard would fail on anything over 9 seconds.
  const mask = new ort.Tensor("int64", new BigInt64Array(sound.length).fill(1n), [1, sound.length]);
  const heard = (await encoder.run({
    input_values: new ort.Tensor("float32", sound, [1, sound.length]),
    attention_mask: mask,
  })).last_hidden_state;
  const kept = decoder.inputNames.filter((n) => n.startsWith("past_key_values"));
  const past: Record<string, ort.Tensor> = Object.fromEntries(kept.map((n) => [n, new ort.Tensor("float32", new Float32Array(0), [1, 8, 0, 36])]));
  const said: number[] = [];
  // People say up to about six tokens a second. More than that is a loop.
  const most = Math.ceil((sound.length / RATE) * 6.5) + 4;
  for (let i = 0, last = START; i < most; i++) {
    const out = await decoder.run({
      input_ids: whole([last], [1, 1]),
      encoder_attention_mask: mask,
      encoder_hidden_states: heard,
      use_cache_branch: new ort.Tensor("bool", Uint8Array.of(i ? 1 : 0), [1]),
      ...past,
    });
    const scores = out.logits.data as Float32Array;
    last = 0;
    for (let k = 1; k < scores.length; k++) if (scores[k] > scores[last]) last = k;
    if (last === END) break;
    said.push(last);
    // What the encoder heard never changes, so it is kept from the first step.
    for (const n of kept) if (!i || n.includes("decoder")) past[n] = out[n.replace("past_key_values", "present")];
  }
  const bytes = said.flatMap((id) => [...tokens[id]]);
  return new TextDecoder().decode(Uint8Array.from(bytes)).replaceAll("▁", " ").trim();
}

const ready = load();
ready.then(() => post({ ready: true }), () => post({ failed: true }));

addEventListener("message", async (e: MessageEvent<Float32Array>) => {
  try {
    post({ text: await write(e.data, await ready) });
  } catch {
    post({ failed: true });
  }
});
