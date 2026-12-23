import { skipSplash, openSample, toDrill, openRow, closeDrawer, openSettings, closeModal, choose } from './_common.mjs';
const LIST = ['12 Sam Lee F', '7 Max Chen F', '19 Liam Ross F', '22 Noah Kim F', '9 Eli Ford F', '15 Ben Ortiz F', '4 Ava Diaz D', '5 Mia Stone D', '2 Leo Gray D', '8 Zoe Hart D', '30 Jo Park G'];
export default {
  id: 'roster', order: 14, group: 'Team and sharing',
  title: 'Roster, lines and Use lines',
  blurb: 'Add your players once, set your lines, and put their names on any drill.',
  sports: ['hockey'],
  async run(t) {
    await skipSplash(t);
    await openSample(t, 1);
    await t.say('Add your team once, and use the names everywhere. Open the menu, then Team and lines.');
    await t.menu(null, 'team');
    await t.say('Tap Paste a list. One player a line: number, name, and position.');
    await t.tap('#modal [data-act=rosPaste]', { after: 0.5 });
    await t.page.locator('#rosPasteTa').fill('');
    await t.tap('#rosPasteTa', { after: 0.1 });
    for (const l of LIST) { await t.page.keyboard.type(l); await t.page.keyboard.press('Enter'); await t.frame(); await t.frame(); await t.frame(); }
    await t.say('Tap Use this list. You can fix any player, or add one, right here.');
    await t.tap('#modal [data-act=rosPasteGo]', { after: 0.8 });
    await t.say('Lines sets your forward lines and D pairs. Fill empty spots does it for you.');
    await t.tap('#modal [data-act=teamTab][data-v=lines]', { after: 0.5 });
    await t.tap('#modal [data-act=linesFill]', { after: 1 });
    await t.tap('#modal [data-act=closeModal]', { after: 0.5 });
    await t.say(t.phone ? 'Now open the menu, tap the arrow on a drill, then Lines and video link, and tap Use lines.' : 'Now tap the arrow on any drill, then Lines and video link, and tap Use lines.');
    await toDrill(t); await openRow(t, 'team');
    await t.tap('#drawer [data-act=useLines]', { after: 0.6 });
    await t.say('Pick which line goes out. The players on the rink get those names.');
    const sels = t.page.locator('#modal select[data-ul]');
    for (let i = 0; i < await sels.count(); i++) {
      const p = await t.at(`#modal select[data-ul] >> nth=${i}`); await t.glide(p.x, p.y, 0.35);
      await sels.nth(i).selectOption({ index: 1 }); await t.wait(0.4);
    }
    await t.tap('#modal [data-act=useLinesGo]', { after: 0.8 });
    await closeDrawer(t);
    await t.hold(0.6);
    await t.say('To see the names on the rink, open Settings, and set Player labels to number and first name.');
    await openSettings(t, 'teams');
    await choose(t, '#sLab', 'jerseyName');
    await closeModal(t);
    await t.hold(1);
    await t.say('Names show on the drawing, in Run practice, and on the parent page. Attendance takes out who is missing.');
  },
};
