// How screens talk to each other.
// 'server': the Node server runs the race and relays over WebSockets (npm start).
// 'p2p': the big screen's browser runs the race and phones connect to it directly
// over WebRTC, so the pages can be hosted anywhere static (npm run build:web).
export const MODE = 'server';
// For 'p2p': the PeerJS broker phones use to find the big screen. null = the free public one.
export const BROKER = null;
