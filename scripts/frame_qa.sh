#!/bin/sh
# Frame QA for a rendered reel (v17, from the Dec 15 frame audit). Prints one line per problem, then PASS or FAIL.
#  - flat frame: a frame that is almost one colour (light range under 40 levels), sampled 4 times a second
#  - still opening: some 0.8 s window inside the first 3 s where the picture never changes clearly
#    (scripts/still_check.js, v19: replaces ffmpeg freezedetect, which compared frame to frame and so also called
#    smooth zooms still; the new test still catches the v16 sample and the live v18 opener)
# Usage: sh scripts/frame_qa.sh reel.mp4
f="$1"; bad=0
flat=$(ffmpeg -nostdin -v error -i "$f" -vf "fps=4,signalstats,metadata=print:file=-" -f null - 2>/dev/null |
  awk '/pts_time/{split($0,a,"pts_time:");t=a[2]} /YMIN=/{split($0,b,"=");mn=b[2]} /YMAX=/{split($0,c,"=");if(c[2]-mn<40)printf "flat frame at %.2f s\n",t}')
[ -n "$flat" ] && { echo "$flat"; bad=1; }
still=$(node "$(dirname "$0")/still_check.js" "$f" | grep "^still opening")
[ -n "$still" ] && { echo "$still"; bad=1; }
[ $bad = 0 ] && echo "PASS $(basename "$f")" || echo "FAIL $(basename "$f")"
