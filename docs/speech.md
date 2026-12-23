# Speaking and reading aloud on /resources

What someone says into the search can be about their health, so nothing here uses a speech service. Keep it that way, and keep `/privacy` in step with it.

## Speaking

`Speak.tsx` records, `hearing.worker.ts` turns the sound into words on the visitor's device and `heard.ts` tidies them. The files are about 33 MB and are fetched only when someone presses the microphone. The browser's own speech recognition isn't used because most browsers send the sound to their maker.

The files in `public/speech` are gzipped, because GitHub Pages doesn't compress `.bin`:

| File | What it is |
| --- | --- |
| `hear.bin` | `encoder_model.ort` |
| `write.bin` | `decoder_model_merged.ort` |
| `words.bin` | `tokens.txt` |
| `engine.bin` | `ort-wasm-simd-threaded.wasm` from `onnxruntime-web` |

The first three are Moonshine tiny English (MIT), from [the sherpa-onnx release](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-moonshine-tiny-en-quantized-2026-02-27.tar.bz2). Licenses are in `public/licenses`.

After updating `onnxruntime-web`, a test fails until the engine matches:

```
gzip -9nc node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm > public/speech/engine.bin
```

Then put the new sizes in `FILES` in `hearing.worker.ts`.

It is weakest on names and on spelled-out letters. Add common mistakes to `heard.ts`.

## Reading aloud

`ReadAloud.tsx` uses the browser's voices, but only ones marked `localService`. Without one, the button doesn't show.
