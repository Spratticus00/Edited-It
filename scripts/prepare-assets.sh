#!/usr/bin/env bash
# Downloads the pieces the app bundles: text fonts, the speech library and the Whisper speech model.
# Run after `npm install`. Used by the GitHub Actions build; you can run it locally too.
set -euo pipefail
cd "$(dirname "$0")/.."

# 1) Text-overlay fonts (open-licensed Google Fonts). Optional: the app falls back to system fonts.
mkdir -p app/fonts
fonts=https://raw.githubusercontent.com/google/fonts/main
getfont() { curl -fsSL -o "app/fonts/$1" "$fonts/$2" || echo "::warning::Could not download $1; text will fall back to a system font."; }
getfont BebasNeue.ttf ofl/bebasneue/BebasNeue-Regular.ttf
getfont Pacifico.ttf ofl/pacifico/Pacifico-Regular.ttf
getfont PermanentMarker.ttf apache/permanentmarker/PermanentMarker-Regular.ttf
getfont PlayfairDisplay.ttf "ofl/playfairdisplay/PlayfairDisplay%5Bwght%5D.ttf"
getfont Fredoka.ttf "ofl/fredoka/Fredoka%5Bwdth,wght%5D.ttf"

# 2) Speech library (transformers.js + its ONNX Runtime WebAssembly files).
lib=node_modules/@huggingface/transformers/dist
vendor=app/vendor/transformers
mkdir -p "$vendor"
find "$vendor" -mindepth 1 -maxdepth 1 -type f -delete
echo "transformers.js dist contents:"; ls "$lib"
cp "$lib"/*.js "$lib"/*.mjs "$vendor"/ 2>/dev/null || true
cp "$lib"/*.wasm "$vendor"/ 2>/dev/null || true
if ! ls "$vendor"/*.wasm >/dev/null 2>&1; then
  cp node_modules/onnxruntime-web/dist/ort-wasm*.wasm node_modules/onnxruntime-web/dist/ort-wasm*.mjs "$vendor"/ 2>/dev/null || true
fi
find "$vendor" -maxdepth 1 \( -name '*.cjs' -o -name '*.map' \) -delete
ls "$vendor"/*.wasm >/dev/null 2>&1 || { echo "::error::No ONNX Runtime .wasm files found"; exit 1; }

# 3) Whisper base speech model, quantized (about 80 MB).
model=app/models/Xenova/whisper-base
hf=https://huggingface.co/Xenova/whisper-base/resolve/main
mkdir -p "$model/onnx"
for f in config.json generation_config.json preprocessor_config.json tokenizer.json tokenizer_config.json onnx/encoder_model_quantized.onnx onnx/decoder_model_merged_quantized.onnx; do
  curl -fsSL --retry 3 -o "$model/$f" "$hf/$f"
done
for f in special_tokens_map.json added_tokens.json normalizer.json vocab.json merges.txt; do
  curl -fsSL --retry 3 -o "$model/$f" "$hf/$f" || find "$model" -maxdepth 1 -name "$f" -size 0 -delete
done
du -sh app/vendor app/models app/fonts
