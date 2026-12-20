"""Cut film v2 to the music's beat grid, grade it and mix the sound.

Usage: python3 edit.py WORK_DIR OUT_DIR

WORK_DIR holds footage/, renders/{A..F}/frames, audio/music and audio/sfx
(see film2 BRIEF.md). The v1 stock folder (for the 1990 Bush clip) must sit
next to it as ../stock. Writes ublda-film.mp4 (sound), ublda-film-loop.mp4
(silent, 720p, for the hero) and posters.
"""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 1920, 1080, 24
work, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(out, exist_ok=True)
seg_dir = os.path.join(out, "seg")
os.makedirs(seg_dir, exist_ok=True)
FT = os.path.join(work, "footage")
ST = os.path.join(work, "..", "stock")
R = os.path.join(work, "renders")
MUSIC = os.path.join(work, "audio", "music", "EDIT36_1_epic_hollywood_trailer.wav")
SFX = os.path.join(work, "audio", "sfx")


def beat(n):  # the track's beat grid: downbeat offset plus 120.02 BPM
    return 0.076 + 0.49995 * n


def fr(t):
    return round(t * FPS)


# (start in seconds, kind, source, in-point (s for video, frame for renders))
shots = [
    (0.0, "v", f"{FT}/01-braille-fingertips-macro.mp4", 14.0),
    (beat(1), "v", f"{FT}/03-pen-nib-ink-macro.mp4", 2.8),
    (beat(2), "v", f"{FT}/05-wheelchair-wheel-push-in.mp4", 5.8),
    (beat(3), "v", f"{FT}/08-keyboard-enter-key.mp4", 3.3),
    (beat(4), "v", f"{FT}/32-nara-1990-asl-interpreter-crowd.mp4", 2.6),
    (beat(7), "v", f"{FT}/33-nara-1990-crowd-applause.mp4", 9.0),
    (beat(9), "v", f"{ST}/20-ada-speech-close-1990.mp4", 24.4),
    (beat(13), "v", f"{FT}/35-harkin-asl-senate-1990.mp4", 14.3),
    (beat(15), "v", f"{FT}/34-nara-1990-child-wheelchair-flag.mp4", 7.2),
    (beat(17), "v", f"{FT}/14-lightbulb-on.mp4", 3.9),
    (beat(18), "r", "A", 1),
    (beat(25), "r", "B", 13),
    (beat(32), "v", f"{FT}/21-para-sprint-start.mp4", 7.2),
    (beat(34), "v", f"{FT}/07-hand-rim-red-spin.mp4", 0.0),
    (beat(35), "v", f"{FT}/31-warrior-games-wheelchair-bball.mp4", 6.0),
    (beat(36), "v", f"{FT}/19-wheelchair-bball-shot.mp4", 5.0),
    (beat(37), "v", f"{FT}/11-prosthetic-hand-fingers.mp4", 13.0),
    (beat(38), "v", f"{FT}/09-hands-signing-wall.mp4", 1.0),
    (beat(39), "v", f"{FT}/25-whiteboard-leader-wheelchair.mp4", 1.5),
    (beat(40), "v", f"{FT}/24-wheelchair-enters-office.mp4", 8.0),
    (beat(41), "v", f"{FT}/26-conference-presenter.mp4", 1.0),
    (beat(42), "v", f"{FT}/27-audience-applause.mp4", 10.0),
    (beat(43), "v", f"{FT}/12-prosthetic-blade-step.mp4", 5.5),
    (beat(44), "r", "C", 1),
    (beat(50), "r", "D", 25),
    (beat(56), "r", "E", 1),
    (beat(62), "hold", "E", 72),  # near-silence after the music's hard stop
    (beat(64), "r", "F", 30),
]
END = 36.0


def frames_dir(scene):
    d = os.path.join(R, scene, "frames")
    first = sorted(os.listdir(d))[0]
    prefix = first.rsplit("_", 1)[0]
    return d, prefix


fit = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1"
segs = []
for i, (t0, kind, src, inp) in enumerate(shots):
    t1 = shots[i + 1][0] if i + 1 < len(shots) else END
    n = fr(t1) - fr(t0)
    o = os.path.join(seg_dir, f"s{i:02d}.mp4")
    enc = ["-an", "-c:v", "libx264", "-crf", "12", "-preset", "fast", "-pix_fmt", "yuv420p", "-r", str(FPS)]
    if kind == "v":
        cmd = ["ffmpeg", "-y", "-v", "error", "-ss", str(inp), "-i", src,
               "-vf", f"fps={FPS},{fit}", "-frames:v", str(n)] + enc + [o]
    else:
        d, prefix = frames_dir(src)
        if kind == "hold":
            cmd = ["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", f"{d}/{prefix}_{inp:04d}.png",
                   "-vf", fit, "-frames:v", str(n)] + enc + [o]
        else:
            avail = len(os.listdir(d)) - inp + 1
            pad = max(0, n - avail)
            vf = fit + (f",tpad=stop_mode=clone:stop={pad}" if pad else "")
            cmd = ["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-start_number", str(inp),
                   "-i", f"{d}/{prefix}_%04d.png", "-vf", vf, "-frames:v", str(n)] + enc + [o]
    subprocess.run(cmd, check=True)
    segs.append(o)

with open(os.path.join(seg_dir, "list.txt"), "w") as f:
    f.writelines(f"file '{s}'\n" for s in segs)
cut = os.path.join(out, "cut.mp4")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i",
                os.path.join(seg_dir, "list.txt"), "-c", "copy", cut], check=True)

# One caption, set small: the date of the signing under the archive shot.
font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Palatino.ttc", 34)
cap = Image.new("RGBA", (W, H))
ImageDraw.Draw(cap).text((96, H - 120), "July 26, 1990", font=font, fill=(246, 241, 230, 235))
cap_path = os.path.join(out, "caption.png")
cap.save(cap_path)

# Finish: one grade for everything, film grain, a soft vignette.
grade = ("eq=contrast=1.06:saturation=0.9:gamma=0.98,"
         "colorbalance=rs=-0.02:bs=0.03:rh=0.03:bh=-0.03,"
         "noise=alls=5:allf=t,vignette=angle=PI/5")
c0, c1 = beat(9) + 0.2, beat(13) - 0.1
picture = os.path.join(out, "picture.mp4")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", cut, "-i", cap_path, "-filter_complex",
                f"[0:v]{grade}[g];[g][1:v]overlay=enable='between(t,{c0:.2f},{c1:.2f})'[v]",
                "-map", "[v]", "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-pix_fmt", "yuv420p",
                "-movflags", "+faststart", picture], check=True)

# Sound: the music, the Bush quote in sync with its picture, and effects on the cuts.
sfx = [  # (file, start s, gain)
    ("typewriter_key_single.mp3", 0.02, 0.8),
    ("pen_signature_01.mp3", beat(1), 0.7),
    ("tick_clock_01.mp3", beat(2), 0.6),
    ("keyboard_mech_key.mp3", beat(3) + 0.2, 0.9),
    ("crowd_cheer_clap_outdoor.mp3", beat(4), 0.35),
    ("stone_wall_falls_down.mp3", beat(18) + 0.95, 0.9),
    ("impact_cinematic_boom.mp3", beat(18) + 0.95, 0.7),
    ("whoosh_fast_03_transition.mp3", beat(25) - 0.25, 0.7),
    ("riser_short_01_3s.mp3", beat(32) - 3.0, 0.6),
    ("subdrop_sub_impact.mp3", beat(32), 0.9),
    ("impact_trailer_boom.mp3", beat(32), 0.6),
    ("whoosh_fast_05_swoosh.mp3", beat(44) - 0.2, 0.6),
    ("whoosh_slow_03_deep.mp3", beat(50) - 0.3, 0.6),
    ("swell_reverse_cymbal_2s.mp3", beat(56) - 2.0, 0.6),
    ("impact_bass_title_hit.mp3", beat(64), 0.9),
    ("subdrop_smooth.mp3", beat(64), 0.7),
]
q0 = beat(9)
inputs = ["-i", MUSIC, "-i", f"{ST}/20-ada-speech-close-1990.mp4"]
for f, _, _ in sfx:
    inputs += ["-i", os.path.join(SFX, f)]
duck = f"volume='if(between(t,{q0 - 0.2:.2f},{q0 + 7.6:.2f}),0.5,1)':eval=frame"
fc = [f"[1:a]atrim=0:{END},{duck}[m]",
      f"[2:a]atrim=24.4:32.0,asetpts=N/SR/TB,highpass=f=90,lowpass=f=7000,volume=1.7,"
      f"afade=t=in:d=0.1,afade=t=out:st=7.3:d=0.3,adelay={int(q0 * 1000)}|{int(q0 * 1000)}[q]"]
labels = ["[m]", "[q]"]
for k, (f, t, g) in enumerate(sfx):
    ms = int(max(0, t) * 1000)
    fc.append(f"[{k + 3}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={g},adelay={ms}|{ms}[x{k}]")
    labels.append(f"[x{k}]")
fc.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0:duration=first,"
          f"atrim=0:{END},afade=t=out:st={END - 1.2}:d=1.2,"
          "loudnorm=I=-14:TP=-1.0:LRA=9[a]")
film = os.path.join(out, "ublda-film.mp4")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", picture] + inputs +
               ["-filter_complex", ";".join(fc), "-map", "0:v", "-map", "[a]",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest",
                "-movflags", "+faststart", film], check=True)

# Silent hero loop: 720p, small.
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", picture, "-vf", "scale=1280:720", "-an",
                "-c:v", "libx264", "-crf", "27", "-preset", "slow", "-pix_fmt", "yuv420p",
                "-movflags", "+faststart", os.path.join(out, "ublda-film-loop.mp4")], check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(beat(52)), "-i", picture, "-frames:v", "1",
                "-q:v", "3", os.path.join(out, "ublda-film.jpg")], check=True)
print(json.dumps({"segments": len(segs), "out": out}))
