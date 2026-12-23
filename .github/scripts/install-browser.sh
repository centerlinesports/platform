#!/usr/bin/env bash
# Installs one Playwright browser and the system packages it needs, with a time limit and retries.
#
#   install-browser.sh webkit
#
# It normally takes 15 to 40 seconds. Now and then GitHub's Ubuntu package mirror slows to a crawl
# and the same step took 13 to 48 minutes, so each try has a limit. The second try uses Ubuntu's
# main server instead. Packages that already arrived are kept, so a retry carries on, not over.
# INSTALL_LIMITS sets the seconds allowed for each try (its length is the number of tries).
set -uo pipefail
browser=${1:?usage: install-browser.sh chromium|webkit}
limits=(${INSTALL_LIMITS:-180 300 600})
slow=azure.archive.ubuntu.com main=archive.ubuntu.com

use_mirror() { # from, to
  local f
  for f in /etc/apt/apt-mirrors.txt /etc/apt/sources.list /etc/apt/sources.list.d/*; do
    [ -f "$f" ] && sudo sed -i -E "s#(https?://)${1//./\\.}#\1$2#g" "$f"
  done
}
# apt runs as root through sudo, so stopping playwright leaves it running and holding apt's lock.
# apt-get is stopped (downloading is safe to stop); a dpkg already unpacking gets time to finish.
clear_apt() {
  sudo pkill -TERM -x apt-get; sleep 2
  for _ in $(seq 30); do pgrep -x 'apt-get|dpkg' >/dev/null || break; sleep 2; done
  sudo pkill -KILL -x 'apt-get|dpkg'
  sudo dpkg --configure -a
}

# A connection that goes silent is dropped after 30 seconds and tried again.
printf 'Acquire::http::Timeout "30";\nAcquire::Retries "3";\n' | sudo tee /etc/apt/apt.conf.d/99ci-timeouts >/dev/null

for i in "${!limits[@]}"; do
  try=$((i + 1))
  echo "Installing $browser: try $try of ${#limits[@]}, up to ${limits[$i]} seconds"
  timeout -k 10 "${limits[$i]}" npx playwright install --with-deps "$browser" && exit 0
  code=$?
  why="failed (exit $code)"; [ $code -eq 124 ] || [ $code -eq 137 ] && why="took longer than ${limits[$i]} seconds"
  echo "::warning::Installing $browser $why on try $try of ${#limits[@]}"
  clear_apt
  if [ $((try % 2)) -eq 1 ]; then use_mirror $slow $main; else use_mirror $main $slow; fi
done
echo "::error::Could not install $browser after ${#limits[@]} tries"
exit 1
