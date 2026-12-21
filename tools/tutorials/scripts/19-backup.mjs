import { skipSplash, openSettings, closeModal, choose } from './_common.mjs';
export default {
  id: 'backup', order: 19, group: 'Your plans',
  title: 'Export, import and backups',
  blurb: 'Save a backup file, get plans back from it, and set the reminder.',
  sports: ['hockey'], shared: true, // app-wide: recorded in hockey, listed in every sport (publish.mjs)
  async run(t) {
    await skipSplash(t);
    await t.say('Your plans live on this device. A backup file keeps them safe, and moves them to another device.');
    await openSettings(t, 'data');
    await t.say('In Settings, Data and sync, tap Export all plans. It saves every plan, your library and roster in one file.');
    const file = await t.download('#dataBox [data-act=exportAll]', 1.5);
    await t.say('On iPhone or iPad, choose Save to Files, so it is in iCloud Drive.');
    await t.say('The reminder asks for a new backup every week. Pick how often here.');
    await choose(t, '#sBkEvery', '14');
    await t.hold(0.6);
    await closeModal(t);
    await t.say('Say a drill gets deleted by mistake.');
    await t.js(() => { G.plan.drills.splice(1, 1); G.drill = G.plan.drills[0]; saveNow(); renderAll(); });
    await t.hold(1.2);
    await t.say('Open the menu, Backup and import, then Import plans, and pick your backup file.');
    await t.menu('backup');
    const fc = t.page.waitForEvent('filechooser');
    await t.tap('#menu [data-act=importPlans]:visible, #menuFly [data-act=importPlans]:visible', { after: 0.2 });
    await (await fc).setFiles(file);
    await t.until(() => document.querySelector('#modal [data-choose]'), 10);
    await t.say('The app asks what to do with a plan that is already here. Tick Do the same for the others, then Replace with file. The drill is back.');
    if (await t.page.locator('#chooseAll').count()) await t.tap('#chooseAll', { after: 0.3 });
    await t.tap('#modal [data-choose=replace]', { after: 1.5 });
    await t.say('Export this plan, in the same menu, saves just one plan to send to another coach.');
  },
};
