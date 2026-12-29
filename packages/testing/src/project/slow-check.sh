#!/bin/sh
# A slow check, such as a build or a test suite: it says that it runs, and ends when the test says
# so. A test project puts it on the PATH as `check`.
#
#   check all <label>               runs until the test ends <label>
#   check all <label> with <other>  starts `check all <other>` itself, and waits for that first
#   check one <label>               the same as `check all <label>`, by another name
#
# SLOW_CHECKS names the folder it and the test speak through.

run="$SLOW_CHECKS/$2"
echo "$2" >> "$SLOW_CHECKS/started"
echo "$$" > "$run.runs"
if [ "$3" = with ]; then check all "$4"; fi
while [ -d "$SLOW_CHECKS" ] && [ ! -f "$run.ends" ]; do sleep 0.05; done
echo over > "$run.over"
echo "checked $2"
exit "$(cat "$run.ends")"
