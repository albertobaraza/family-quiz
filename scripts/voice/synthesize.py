"""Makes the voice-over's missing audio files in data/voice (every one with --all). Runs in the voice image (docker/voice.Dockerfile),
through ./scripts/run.sh voice: the texts come on stdin, from scripts/voice/texts.js, and the voice model is in the image."""
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import sherpa_onnx

MODEL, OUT = os.environ['VOICE_MODEL'], os.environ.get('VOICE_DIR', '/voice')
texts = json.load(sys.stdin)
missing = [t for t in texts if '--all' in sys.argv or not os.path.exists(f"{OUT}/{t['clave']}.mp3")]
print(f'{len(texts)} texts, {len(missing)} to make')
tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
    num_threads=os.cpu_count() or 2,
    vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=f'{MODEL}/es_ES-davefx-medium.onnx', tokens=f'{MODEL}/tokens.txt', data_dir=f'{MODEL}/espeak-ng-data'))))


def save(text, samples, rate):
    path = f"{OUT}/{text['clave']}.mp3"
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-16:TP=-1.5',
                    '-ar', '44100', '-b:a', '64k', '-f', 'mp3', path + '.tmp'], input=(np.clip(samples, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
    os.replace(path + '.tmp', path)


with ThreadPoolExecutor() as pool:
    jobs = []
    for t in missing:
        audio = tts.generate(t['voz'] if t['voz'][-1] in '.?!:' else t['voz'] + '.', sid=0, speed=0.92)
        if not len(audio.samples):
            sys.exit(f"No audio for: {t['texto']}")
        jobs.append(pool.submit(save, t, np.array(audio.samples, dtype=np.float32), audio.sample_rate))
    for job in jobs:
        job.result()
print('Voice ready')
