#!/usr/bin/env bash
# Renders the title, architecture and outro cards to 1080p MP4 with ffmpeg (no other tools needed).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
FONT="${FONT:-$(fc-list : file | grep -i -E 'DejaVuSans-Bold|LiberationSans-Bold' | head -1 | cut -d: -f1)}"
BG="0x0b1220"; BRAND="0x3b82f6"; FG="white"
# fade in/out; ease is approximated by ffmpeg's default cubic fade curve
card() { # name seconds drawtext-chain
  ffmpeg -y -loglevel error -f lavfi -i "color=c=$BG:s=1920x1080:r=30:d=$2" \
    -vf "$3,fade=t=in:st=0:d=0.6,fade=t=out:st=$(echo "$2-0.6" | bc):d=0.6,format=yuv420p" \
    -c:v libx264 -crf 18 "out/$1.mp4"
}
T() { echo "drawtext=fontfile=$FONT:text='$1':fontcolor=$FG:fontsize=$2:x=${4:-(w-text_w)/2}:y=$3"; }
card title 5 "$(T 'Sunroot' 140 360),$(T 'Study AI that works when your data does not' 54 540),$(T 'Built with Firebase AI Logic hybrid inference' 36 680),drawbox=x=760:y=500:w=400:h=6:color=$BRAND:t=fill"
card architecture 8 "$(T 'One call. Two places it can run.' 64 140),drawbox=x=160:y=420:w=440:h=200:color=$BRAND:t=4,$(T 'Browser' 44 500 260),drawbox=x=760:y=420:w=440:h=200:color=$BRAND:t=4,$(T 'PREFER_ON_DEVICE' 34 505 790),drawbox=x=1320:y=300:w=440:h=160:color=white:t=4,$(T 'Gemini Nano on device' 32 365 1345),drawbox=x=1320:y=600:w=440:h=160:color=white:t=4,$(T 'Cloud Gemini via AI Logic' 32 665 1345),$(T 'The badge reads response.inferenceSource' 40 900)"
card outro 5 "$(T 'Sunroot' 140 360),$(T 'Study AI that works when your data does not' 54 540),$(T 'sunrootlearn.com' 48 680)"
ls -l out
