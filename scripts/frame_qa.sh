#!/bin/sh
# Frame QA for a rendered reel (v17, from the Dec 15 frame audit). Prints one line per problem, then PASS or FAIL.
#  - flat frame: a frame that is almost one colour (light range under 40 levels), sampled 4 times a second
#  - still opening: the main picture does not change for 0.8 s or more inside the first 3 s (n=0.015 ignores the
#    twinkle and background drift; it caught the v16 sample, whose key word sat still for the first 1.9 s)
# Usage: sh scripts/frame_qa.sh reel.mp4
f="$1"; bad=0
flat=$(ffmpeg -nostdin -v error -i "$f" -vf "fps=4,signalstats,metadata=print:file=-" -f null - 2>/dev/null |
  awk '/pts_time/{split($0,a,"pts_time:");t=a[2]} /YMIN=/{split($0,b,"=");mn=b[2]} /YMAX=/{split($0,c,"=");if(c[2]-mn<40)printf "flat frame at %.2f s\n",t}')
[ -n "$flat" ] && { echo "$flat"; bad=1; }
still=$(ffmpeg -nostdin -v info -t 3 -i "$f" -vf "freezedetect=n=0.015:d=0.8" -f null - 2>&1 | grep -o "freeze_start: [0-9.]*")
[ -n "$still" ] && { echo "still opening, $still s"; bad=1; }
[ $bad = 0 ] && echo "PASS $(basename "$f")" || echo "FAIL $(basename "$f")"
