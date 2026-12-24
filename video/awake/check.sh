#!/bin/sh
# check.sh file.mp4 WxH : decode end to end and compare with the brief
f="$1"
ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,pix_fmt,avg_frame_rate,nb_read_frames,color_space,sample_rate,channels,duration -of compact=nk=0 "$f"
ffmpeg -v error -i "$f" -f null - && echo "decodes cleanly"
ffmpeg -hide_banner -nostats -i "$f" -vf blackdetect=d=0.03:pix_th=0.05 -af ebur128=peak=true -f null - 2>&1 | grep -E "black_start|^ +(I|Peak):"
ls -la "$f" | awk '{printf "%.1f MB\n", $5/1048576}'
[ "$(ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0:s=x "$f")" = "$2" ] && echo "size ok"
