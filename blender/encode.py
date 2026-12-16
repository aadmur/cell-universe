"""Encode local Blender masters and generate small mobile renditions and posters."""
from pathlib import Path
from shutil import which
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'public/prologue'
OUT.mkdir(parents=True, exist_ok=True)
ffmpeg = which('ffmpeg')
if not ffmpeg:
    from imageio_ffmpeg import get_ffmpeg_exe
    ffmpeg = get_ffmpeg_exe()


def encode(i):
    movie = ROOT/f'release/studio/shot-{i}.mp4'
    if not movie.exists():
        raise FileNotFoundError(movie)
    base = [ffmpeg, '-v', 'error', '-y', '-threads', '3', '-i', str(movie)]
    for suffix, size, quality in [('', '1280:720', '88'), ('-thumb','480:270','82')]:
        subprocess.run([*base, '-ss', '2.5', '-frames:v', '1', '-vf', 'scale='+size,
                        '-quality', quality, str(OUT/f'{i}{suffix}.webp')], check=True)
    for suffix, width, bitrate, quality in [('','3840',16,19),('-small','1280',2,21)]:
        path = OUT/f'{i}{suffix}.mp4'
        subprocess.run([*base, '-an', '-map_metadata', '-1', '-vf', 'scale='+width+':-2',
                        '-threads', '4', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt','yuv420p',
                        '-crf', str(quality), '-maxrate', f'{bitrate}M', '-bufsize', f'{bitrate*2}M',
                        '-movflags', '+faststart', str(path)], check=True)
        print(path, path.stat().st_size, flush=True)


if __name__ == '__main__':
    for i in (sys.argv[1:] or range(1,6)):
        encode(i)
