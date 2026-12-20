"""Make the quiet hero loop and the blurred footer loop from film v2's footage.

Usage: python3 hero_loop.py WORK_DIR OUT_DIR
The hero needs moving picture without words, so it uses footage and the wall
render only (no title scenes), three seconds a shot, graded like the film.
"""
import os, subprocess, sys

work, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
FT, R = f"{work}/footage", f"{work}/renders"
W, H, FPS, D = 1920, 1080, 24, 3.0
shots = [
    ("v", f"{FT}/01-braille-fingertips-macro.mp4", 12.0),
    ("v", f"{FT}/05-wheelchair-wheel-push-in.mp4", 4.5),
    ("v", f"{FT}/32-nara-1990-asl-interpreter-crowd.mp4", 2.0),
    ("r", f"{R}/A/frames/f_%04d.png", 14),
    ("v", f"{FT}/21-para-sprint-start.mp4", 6.0),
    ("v", f"{FT}/25-whiteboard-leader-wheelchair.mp4", 1.5),
    ("v", f"{FT}/26-conference-presenter.mp4", 1.0),
]
fit = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,fps={FPS}"
grade = ("eq=contrast=1.06:saturation=0.9:gamma=0.98,"
         "colorbalance=rs=-0.02:bs=0.03:rh=0.03:bh=-0.03")
n = round(D * FPS)
args, parts = [], []
for i, (kind, src, t) in enumerate(shots):
    if kind == "v":
        args += ["-ss", str(t), "-t", str(D + 0.5), "-i", src]
    else:
        args += ["-framerate", str(FPS), "-start_number", str(t), "-i", src]
    parts.append(f"[{i}:v]{fit},trim=end_frame={n},setpts=PTS-STARTPTS,{grade}[s{i}]")
cat = "".join(f"[s{i}]" for i in range(len(shots))) + f"concat=n={len(shots)}:v=1:a=0[v]"
os.makedirs(out, exist_ok=True)
master = f"{out}/hero-master.mp4"
subprocess.run(["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", ";".join(parts + [cat]),
                "-map", "[v]", "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", master], check=True)
enc = ["-an", "-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", master, "-vf", "scale=1440:810", "-crf", "27", *enc,
                f"{out}/hero.mp4"], check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", master, "-vf", "crop=810:1080,scale=608:810", "-crf", "28",
                *enc, f"{out}/hero-portrait.mp4"], check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", master, "-vf", "scale=480:270,gblur=sigma=14", "-crf", "30",
                *enc, f"{out}/footer-blur.mp4"], check=True)
for name, vf in [("hero.jpg", "scale=1440:810"), ("hero-portrait.jpg", "crop=810:1080,scale=608:810"),
                 ("footer-blur.jpg", "scale=480:270,gblur=sigma=14")]:
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", "0.5", "-i", master, "-frames:v", "1", "-vf", vf,
                    "-q:v", "4", f"{out}/{name}"], check=True)
