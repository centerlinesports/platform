// The app's version and what changed in each one. The newest version goes first.
// The big screen and the phones show a "What's new" popup once per version
// (public/whatsnew.js), and the Help page lists the whole history.
export const VERSION = '1.14.0';

export const CHANGES = [
  {
    version: '1.14.0',
    date: '2026-12-23',
    title: 'A new name: Rink Rally',
    items: [
      'The game is now called Rink Rally. Everything plays the same, and your name, hat and settings are still here.',
      'The new address is centerlinesports.app/rink-rally. Old links and codes bring you here.',
      'If the game is on your Home Screen under its old name, remove that icon and add Rink Rally again.',
    ],
  },
  {
    version: '1.13.1',
    date: '2026-12-20',
    title: 'Race counts',
    items: [
      'The game now counts, with GoatCounter, how often it is opened and which tracks are raced, so we can see what people play. No names, no cookies, nothing stored on your device, and Do Not Track is respected. Turn it off for the whole site on the Privacy page.',
    ],
  },
  {
    version: '1.13.0',
    date: '2026-12-20',
    title: 'Back to the main page',
    items: [
      'If your Center Line Home Screen icon shows the main page (you tapped Full website in the app folder), the start screen now has a Home button at the top left that takes you back to it.',
    ],
  },
  {
    version: '1.12.0',
    date: '2026-12-20',
    title: 'Back to all the apps',
    items: [
      'Put centerlinesports.app on your Home Screen and it opens as a folder of every Center Line app. Open Rink Rally from there and an Apps button (four squares) at the top left of the start screen takes you back to the folder.',
    ],
  },
  {
    version: '1.11.0',
    date: '2026-12-17',
    title: 'Race car sounds removed',
    items: [
      '🔊 The race car engine sounds are gone. The big screen plays the resurfacer hum again, and the Sound button simply turns sound on or off.',
    ],
  },
  {
    version: '1.10.0',
    date: '2026-12-17',
    title: 'Four race car sounds',
    items: [
      '🏎️ The Sound button now steps through the resurfacer hum and four race car sounds: V6 hybrid with a turbo whistle, V10 screamer, V8 rumble and the original racer. Then off.',
      'Hear them all side by side on the new Listen to the race car sounds page, linked from Help.',
    ],
  },
  {
    version: '1.9.0',
    date: '2026-12-17',
    title: 'Race car sound, pro rink and a TV-camera replay',
    items: [
      '🏎️ Race car sound: tap the Sound button to switch the resurfacer hum for a high-revving race car that shifts through the gears.',
      '🏒 Pro rink: full pro markings, two team benches full of players, and the penalty boxes.',
      '⏮ Start over (or Esc) goes back to the lobby at any time. During a race it asks first.',
      '🔍 Move the view: drag the rink, and scroll or pinch to zoom in. ⌖ Reset view shows it all again.',
      '⏪ Replays now come from a TV camera in the stands that follows the winner, with super slow motion at the line.',
    ],
  },
  {
    version: '1.8.2',
    date: '2026-12-17',
    title: 'Lobby fits phones, power-ups start off',
    items: [
      'On phones the Start race button no longer sits under the buttons at the bottom of the big screen.',
      '⚡ Power-ups and hazards now start off. Tick it in the lobby to turn them on.',
    ],
  },
  {
    version: '1.8.1',
    date: '2026-12-16',
    title: 'Sound on iPhone and iPad',
    items: [
      'Sound now plays on iPhones and iPads after the first tap, and keeps playing even with the ring/silent switch on silent (iOS 17 or later).',
    ],
  },
  {
    version: '1.8.0',
    date: '2026-12-16',
    title: 'Coach mode and a printable QR poster',
    items: [
      '🔒 Coach mode: lock the big screen\'s settings with a 4-digit PIN, so racers can only start races. It can also keep new drivers out of the room.',
      '🖨️ Print a QR poster: a one-page sign with this race\'s QR code, room code and how to join. Tape it up at a party or in a classroom.',
      'Optional privacy-friendly stats for the site owner: no cookies and nothing about you, only counts like "a race started on the Figure-8".',
    ],
  },
  {
    version: '1.7.0',
    date: '2026-12-16',
    title: 'Instant replay, photo finish, share cards and teams',
    items: [
      '▶ Replay finish: watch the last seconds of the race again in slow motion from the results screen (or press R).',
      '📸 Photo finish: when the top two cross the line less than half a second apart, the results show a photo of the winner at the line.',
      '📤 Share results: save or share a picture of the results from the big screen, or of your own result from your phone.',
      '👥 Teams: odd numbers race for ❄️ Team Frost, even numbers for 🔥 Team Blaze. Race points (or ice cleaned) add up for the team, and the season counts team wins.',
    ],
  },
  {
    version: '1.6.0',
    date: '2026-12-16',
    title: 'New tracks and custom resurfacers',
    items: [
      'Four tracks: the Oval, Slalom (weave through cone gates), Figure-8 (with a crossing at center ice) and Half rink (short and tight, behind a divider). Pick one in the big screen lobby.',
      'Pick a hat for your driver on your phone: toque, ball cap, helmet, cowboy hat, crown or party hat.',
      'Your name now rides along the side of your resurfacer. Turn it off on your phone if you like.',
      'CPU racers back out when they get pinned, and puddles can no longer trap a slow resurfacer.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-16',
    title: 'Install as an app, colorblind colors and bigger controls',
    items: [
      '📲 Install as an app: add Rink Rally to your Home Screen, Dock or desktop. It opens full screen and keeps working if the Wi-Fi blinks.',
      'Colorblind-safe colors: one tap swaps the resurfacer colors to a set everyone can tell apart (⚙︎ Display on the big screen, or Controls on a phone).',
      'Bigger controls and text for small hands and the back row.',
      'Reduced motion: no camera cuts or spins. It turns on by itself if your device asks for less motion.',
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-16',
    title: 'Solo play, CPU skill, kid assist and spectators',
    items: [
      'Play solo vs CPU: one screen, no phones. Drive with the arrow keys or the on-screen pads against three CPU racers.',
      'CPU skill: Easy, Normal or Hard, in the lobby.',
      '🧒 Kid assist: the gas stays on, steering is gentler and the resurfacer steers itself round the rink when let go. Turn it on under ⚙︎ Controls, or tap 🧒 next to a driver on the big screen.',
      'Watch on your phone: parents and fans scan the second QR code to see the race live on their own phone.',
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-16',
    title: 'Power-ups, hazards, rink themes and sound',
    items: [
      'Power-ups and hazards on the ice: ⚡ turbos, 💧 puddles, slush patches and loose pucks. Turn them off in the lobby.',
      'Rink themes on the big screen: Arena, Outdoor pond and Night game.',
      'Sound on the big screen: engine hum, countdown beeps, start horn, bumps, turbos and a crowd cheer. 🔊 Sound turns it off.',
      'Phones buzz on bumps, turbos, pucks and the finish (Android, and iPhones on iOS 18 or later when Safari allows). Turn it off under ⚙︎ Controls.',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-16',
    title: 'Clean the ice, season points and a podium',
    items: [
      'New game: Clean the ice. Drive anywhere; whoever cleans the most scuffed ice before time runs out wins. Pick it in the big screen lobby.',
      'Every resurfacer now scores the ice it cleans. The Cleanest sheet award earns 2 bonus points in lap races.',
      'Season points across races (10, 8, 6, 5, 4, 3, 2, 1), shown in the lobby and after each race. Reset season starts over.',
      'A podium for the top three, and each phone shows its points for the race and the season.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-16',
    title: 'Help, version number and What’s new',
    items: [
      'A Help page that explains every feature. Open it with the ? Help button on the big screen or the phone.',
      'The version number is shown on the big screen, the phones and the Help page.',
      'This popup: when an update adds features, it shows once on each device.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-16',
    title: 'Rink Rally',
    items: [
      'Phones steer numbered ice resurfacers on a big-screen ice rink, with a top view, a driver cam and live standings.',
      'CPU racers to fill the field or race alone.',
      'Tilt steering, gas and brake, with sensitivity and recalibrate.',
      'Driving view: Auto, Upright or Sideways, even with Portrait Orientation Lock on.',
    ],
  },
];

// -1, 0 or 1, comparing dotted version numbers like 1.10.0 and 1.9.2.
export function compareVersions(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return Math.sign(d);
  }
  return 0;
}

// The changes someone who last saw `seen` hasn't seen yet. A first visit
// (nothing seen) gets just the newest version, as a welcome.
export function unseenChanges(seen) {
  if (!seen) return CHANGES.slice(0, 1);
  return CHANGES.filter((c) => compareVersions(c.version, seen) > 0);
}
