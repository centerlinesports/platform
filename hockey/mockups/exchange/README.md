# Drill exchange mockup (not part of the app)

A clickable picture of the proposed **Drill exchange** for the hockey planner, for review only.
`index.html` is a copy of the built `hockey.html` with the service worker turned off and
`mock.js` added. The exchange drills live in memory: nothing is sent, published or saved.

Click paths: 📚 Library opens the library with **My drills | 🌐 Exchange** tabs; tap a drill card;
⋯ → Share a drill lists the exchange; the drill panel has **🌐 Share to exchange**.
Screens from the console: `EXM.browse()`, `EXM.view('x9')`, `EXM.send()`, `EXM.sent()`,
`EXM.email()`, `EXM.review()`, `EXM.admin(true)`, `EXM.publish()`, `EXM.report()`, `EXM.menu()`.

Delete this folder when the real feature is built.
