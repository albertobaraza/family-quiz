# Makes the voice-over's audio files (./scripts/run.sh voice). The voice is in the image, so once it is built nothing the family
# wrote leaves this machine. sherpa-onnx stays at 1.13.x: 2.x no longer carries the Spanish phonemes this voice needs.
FROM python:3.15-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir sherpa-onnx==1.13.8 numpy

ENV VOICE_MODEL=/opt/voice/vits-piper-es_ES-davefx-medium
ADD --checksum=sha256:a3f6beb54a9cb893279f72978a22f807a4d9fc9c7848157b524d5cc7b7f58b22 https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-es_ES-davefx-medium.tar.bz2 /tmp/voice.tar.bz2
RUN mkdir -p /opt/voice && python -c "import tarfile; tarfile.open('/tmp/voice.tar.bz2').extractall('/opt/voice', filter='data')" && chmod -R a+rX /opt/voice && rm /tmp/voice.tar.bz2

COPY --chmod=644 scripts/voice/synthesize.py /opt/voice/synthesize.py

ENTRYPOINT ["python", "/opt/voice/synthesize.py"]
