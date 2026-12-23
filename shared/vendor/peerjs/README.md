# PeerJS and the QR code maker (vendored)

- `peerjs.min.js`: [PeerJS](https://peerjs.com) 1.5.5 (npm `peerjs`, `dist/peerjs.min.js`, MIT License).
- `../qrcode/qrcode.mjs`: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 (npm `qrcode-generator`, `dist/qrcode.mjs`, MIT License).

Unchanged copies of the ones the race game uses. `shared/class/link.js` loads PeerJS when a class opens or a phone joins,
and `hockey/src/classroom.js` loads the QR code maker. Neither is part of a planner's one file.
