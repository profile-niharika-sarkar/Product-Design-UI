"""Speaks narration.json as the walkthrough's voiceover (voiceover.m4a) and writes its subtitles.

Only needed when the words or the voice change: video.mjs adds the finished track by itself.

    pip install onnxruntime numpy espeakng-loader phonemizer-fork && pip install --no-deps kokoro-onnx
    python presentation/voiceover.py <model.onnx> <voices folder> [voice] [output.m4a]

The voice is Kokoro 82M (Apache 2.0). The model is in the npm package kokoro-q8-shards (join the parts), and the
voices are in kokoro-js. hf_ and hm_ are its Indian voices, female and male.
"""
import json
import subprocess
import sys
from importlib.util import find_spec
from pathlib import Path

import espeakng_loader
import numpy as np
import onnxruntime
from phonemizer.backend import EspeakBackend
from phonemizer.backend.espeak.wrapper import EspeakWrapper

here = Path(__file__).parent
rate, length = 24000, 90
model, voices = sys.argv[1:3]
voice = sys.argv[3] if len(sys.argv) > 3 else 'hf_beta'
output = Path(sys.argv[4]) if len(sys.argv) > 4 else here / 'voiceover.m4a'

EspeakWrapper.set_library(espeakng_loader.get_library_path())
EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
espeak = EspeakBackend('en-gb', preserve_punctuation=True, with_stress=True)
alphabet = json.loads((Path(find_spec('kokoro_onnx').origin).parent / 'config.json').read_text())['vocab']
network = onnxruntime.InferenceSession(model)
style = np.fromfile(f'{voices}/{voice}.bin', np.float32).reshape(-1, 1, 256)

# Indian English on top of British: steady e and o, dental th, t with the tongue curled back, one sound for v and w.
accent = [('dʒ', 'ʤ'), ('tʃ', 'ʧ'), ('eɪ', 'eː'), ('əʊ', 'oː'), ('θ', 'tʰ'), ('ð', 'd'), ('t', 'ʈ'), ('ʈʰ', 'tʰ'), ('w', 'ʋ'), ('v', 'ʋ'), ('ɹ', 'ɾ'), ('ɐ', 'ə'), ('aɪ', 'I'), ('aʊ', 'W'), ('ɔɪ', 'Y')]


def speak(text, speed):
    sounds = espeak.phonemize([text.replace('’', "'")], strip=True)[0]
    for plain, spoken in accent:
        sounds = sounds.replace(plain, spoken)
    ids = [alphabet[sound] for sound in sounds if sound in alphabet]
    names = [item.name for item in network.get_inputs()]
    sound = network.run(None, dict(zip(names, ([[0, *ids, 0]], style[len(ids)], np.array([speed], np.float32)))))[0].squeeze()
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    return sound[max(loud[0] - 600, 0) : loud[-1] + 2400]


def stamp(seconds):
    return f'00:{int(seconds // 60):02}:{seconds % 60:06.3f}'


track = np.zeros(rate * length, np.float32)
subtitles = ['WEBVTT\n']
for line in json.loads((here / 'narration.json').read_text()):
    room = line['until'] - line['at']
    speed = 0.88
    sound = speak(line['text'], speed)
    while len(sound) / rate > room and speed < 1.15:
        speed += 0.05
        sound = speak(line['text'], speed)
    seconds = len(sound) / rate
    print(f"{line['at']:5} {seconds:4.1f}s of {room:3.1f}s at {speed:.2f}  {line['text']}")
    if seconds > room:
        sys.exit('This line is too long for its scene.')
    start = int(line['at'] * rate)
    track[start : start + len(sound)] += sound
    subtitles.append(f"{stamp(line['at'])} --> {stamp(line['at'] + seconds)}\n{line['text']}\n")

subprocess.run(
    ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', 'highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000', '-c:a', 'aac', '-b:a', '128k', str(output)],
    input=track.tobytes(), check=True)
if output.parent == here:
    (here.parent / 'public/case-study/walkthrough.en.vtt').write_text('\n'.join(subtitles))
