#!/usr/bin/env bash
# Finalisasi lokal: frames dari GitHub Actions + mix_raw.wav -> final + preview + contact sheet.
set -e
cd "$(dirname "$0")"
echo "frames: $(ls frames/f*.jpg | wc -l)"
mkdir -p out
ffmpeg -v error -y -i mix_raw.wav -af "loudnorm=I=-14:TP=-1.5:LRA=7" -ar 48000 -ac 2 mix.wav
ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -map 0:v:0 -map 1:a:0 \
  -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart \
  out/pocong-keliling-final.mp4
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_type,width,height,r_frame_rate -of compact out/pocong-keliling-final.mp4
echo "--- QA freeze/black (kosong = bersih)"
ffmpeg -i out/pocong-keliling-final.mp4 -vf "freezedetect=n=0.0005:d=0.4,blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "freeze_start|black_start" || true
ffmpeg -i out/pocong-keliling-final.mp4 -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
python3 - <<'PY'
from PIL import Image
frames=[20,90,190,280,360,450,540,630,740,880,990,1070,1150,1210,1280,1340]
ims=[Image.open(f"frames/f{f:04d}.jpg").resize((270,480)) for f in frames]
cols=4; rows=(len(ims)+cols-1)//cols
sh=Image.new("RGB",(270*cols,480*rows))
for i,im in enumerate(ims): sh.paste(im,((i%cols)*270,(i//cols)*480))
sh.save("out/pocong-keliling-contact.jpg",quality=85)
print("contact ok", sh.size)
PY
~/workspace/tools/media-preview.sh out/pocong-keliling-final.mp4
~/workspace/tools/media-preview.sh out/pocong-keliling-contact.jpg
ls -lh out/
