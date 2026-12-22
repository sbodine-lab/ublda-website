#!/bin/bash
# Stand-in hero loop for the home page until the new film is ready.
# Usage: studio-src/hero_standin.sh <empty folder to keep the source clips in> [out dir]
# Missing clips are fetched from Pexels by id.
# Every clip is Pexels licensed; the pages are listed in public/prints/credits.txt.
#
# Each row: file | start | seconds of source | speed | reverse | crop width as a
# share of the frame | crop x and y (0 left/top, 1 right/bottom) | portrait
# centre x | brightness. The left half of the hero sits behind frosted glass,
# so wide crops push the subject into the right half. Five shots, about four
# seconds each and at real speed, so each one can be read: leading a meeting,
# signing, reading braille, working in a team, arriving at the office.
set -euo pipefail
SRC=$1; OUT=${2:-public/film}; T=$(mktemp -d); trap 'rm -r "$T"' EXIT
for f in 8132239-hd_1920_1080 6321265-hd_2048_1080 7264898-hd_1920_1080 7504981-uhd_2560_1440 8132025-hd_1920_1080; do
  id=${f%%-*}; [ -s "$SRC/$id.mp4" ] || curl -sf -o "$SRC/$id.mp4" "https://videos.pexels.com/video-files/$id/${f}_25fps.mp4"
done
SHOTS='
8132239.mp4|11.6|4.6|1.0|0|1|0|0|.66|-.05
6321265.mp4|35.0|4.6|1.0|0|.80|0|.6|.50|-.03
7264898.mp4|11.0|4.4|1.0|0|1|0|0|.56|-.13
7504981.mp4|5.9|4.2|1.0|0|1|0|0|.74|-.10
8132025.mp4|5.2|4.8|1.0|0|1|0|0|.62|.03
'
i=0; : > $T/w.txt; : > $T/p.txt
while IFS='|' read -r f ss len sp rev cw cx cy px br; do
  [ -z "$f" ] && continue
  n=$(printf %02d $i); i=$((i+1))
  r=null; [ "$rev" = 1 ] && r=reverse
  grade="eq=brightness=$br:saturation=1.02:contrast=1.04,curves=master='0/0.03 0.5/0.47 1/0.9':blue='0/0.03 1/0.97'"
  time="$r,setpts=(PTS-STARTPTS)/$sp,fps=24"
  ffmpeg -nostdin -v error -y -ss $ss -t $len -i "$SRC/$f" -an \
    -vf "crop=iw*$cw:iw*$cw*9/16:(iw-ow)*$cx:(ih-oh)*$cy,scale=1600:900:flags=lanczos,$time,$grade,setsar=1" \
    -c:v libx264 -crf 12 -preset fast -pix_fmt yuv420p $T/w$n.mp4
  ffmpeg -nostdin -v error -y -ss $ss -t $len -i "$SRC/$f" -an \
    -vf "crop=ih*9/16:ih:min(max(iw*$px-ow/2\,0)\,iw-ow):0,scale=720:1280:flags=lanczos,$time,$grade,setsar=1" \
    -c:v libx264 -crf 12 -preset fast -pix_fmt yuv420p $T/p$n.mp4
  echo "file w$n.mp4" >> $T/w.txt; echo "file p$n.mp4" >> $T/p.txt
done <<< "$SHOTS"
mkdir -p "$OUT"
enc="-an -c:v libx264 -preset slow -pix_fmt yuv420p -g 48 -movflags +faststart"
ffmpeg -nostdin -v error -y -f concat -i $T/w.txt $enc -crf 28 "$OUT/hero.mp4"
ffmpeg -nostdin -v error -y -f concat -i $T/p.txt $enc -crf 29 "$OUT/hero-portrait.mp4"
ffmpeg -nostdin -v error -y -i "$OUT/hero.mp4" -frames:v 1 -q:v 4 "$OUT/hero.jpg"
ffmpeg -nostdin -v error -y -i "$OUT/hero-portrait.mp4" -frames:v 1 -q:v 5 "$OUT/hero-portrait.jpg"
# Footer: the same loop, slowed and blurred down to colour. The browser adds the grain.
ffmpeg -nostdin -v error -y -i "$OUT/hero.mp4" -an -vf "scale=64:36:flags=area,gblur=sigma=5,eq=saturation=1.35,tmix=frames=36,setpts=1.6*PTS,fps=24,scale=640:360:flags=bicubic" \
  -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart "$OUT/footer-blur.mp4"
ffmpeg -nostdin -v error -y -ss 4 -i "$OUT/footer-blur.mp4" -frames:v 1 -q:v 4 "$OUT/footer-blur.jpg"
# Evidence card on the home page: the first shot blurred down to colour.
ffmpeg -nostdin -v error -y -ss 1 -i "$OUT/hero.mp4" -frames:v 1 -vf "scale=32:18:flags=area,gblur=sigma=2.6,eq=saturation=1.7:contrast=1.15:brightness=.06,scale=960:540:flags=bicubic,gblur=sigma=30" -q:v 4 "$OUT/wash.jpg"
ls -la "$OUT"
