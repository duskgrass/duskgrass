// Moving in and out, and the page of changes. Run by parts.js.
module.exports = ({ group, check, answers, sent, state }) => group('moving', async ({ page, shot }) => {
  answers.moving = () => ({ found: [{ name: 'Edge', files: 1 }, { name: 'Chrome', files: 2 }], places: [{ folder: 'C:\\Users\\Example\\Documents\\Duskgrass copies', name: 'Documents', note: '' }], said: '' });
  answers['moving/in'] = () => ({ asked: true }); answers['moving/out'] = () => ({ file: 'C:\\Example\\export.zip', files: 9 });
  let list = [{ id: 'bar', title: 'Duskgrass bar', now: 'It stands in for the Windows taskbar', button: 'Bring back the taskbar', removal: true }, { id: 'starts:x', title: 'Example Player', now: 'No longer starts with Windows', button: 'Put it back', removal: false }];
  answers.putback = () => ({ list, unsure: null, not: ['Removing a program'] }); answers.answer = {};
  let p = await page(); const t = () => p.innerText('#open'), last = () => JSON.stringify(sent.at(-1));
  await p.evaluate(() => receive('page', 'settings')); await p.getByRole('button', { name: /^Move in or out/ }).click(); await p.getByRole('button', { name: 'Export everything' }).waitFor();
  check('it says the export is not locked', /not locked/.test(await t()), await t());
  sent.length = 0; await p.getByRole('button', { name: 'Edge', exact: true }).click(); for (let n = 0; n < 100 && !(last()?.includes('Edge')); n++) await p.waitForTimeout(50); check('bringing in is asked of the helper by name', last() === JSON.stringify(['moving/in', { name: 'Edge' }]), last());
  await p.getByLabel('Or the path of an exported bookmarks file').fill('C:\\Example\\bookmarks.html'); await p.getByRole('button', { name: 'Bring them in' }).click(); for (let n = 0; n < 100 && !(last()?.includes('bookmarks.html')); n++) await p.waitForTimeout(50); check('or by a file', last() === JSON.stringify(['moving/in', { file: 'C:\\Example\\bookmarks.html' }]), last());
  await p.getByRole('button', { name: 'Export everything' }).click(); await p.waitForFunction(() => /Saved 9 files/.test(document.querySelector('#open').innerText)); check('the export goes to the chosen folder', last() === JSON.stringify(['moving/out', { folder: 'C:\\Users\\Example\\Documents\\Duskgrass copies' }]), last()); await p.mouse.move(5, 5); await shot(p, 'moving');
  await p.keyboard.press('Escape'); await p.getByRole('button', { name: /^Changes to this PC/ }).click(); await p.getByRole('button', { name: 'Put it back: Example Player' }).waitFor();
  check('it says what removal would leave', /Example Player[\s\S]*leaves this as it is/.test(await t()) && !/taskbar\. Removing/.test(await t()), await t()); await shot(p, 'putback');
  list = list.slice(1); await p.getByRole('button', { name: 'Bring back the taskbar: Duskgrass bar' }).click(); for (let n = 0; n < 100 && !(last()?.includes('"putback"')); n++) await p.waitForTimeout(50); check('a way back names its change', last() === JSON.stringify(['putback', { id: 'bar' }]), last());
  await p.waitForFunction(() => /1 thing is different/.test(document.querySelector('#open').innerText)); check('and the list follows', true);
  list = []; await p.evaluate(() => receive('page', 'settings')); await p.getByRole('button', { name: /^Changes to this PC/ }).click(); await p.waitForFunction(() => /Nothing to take back/.test(document.querySelector('#open').innerText)); check('nothing changed is said in words', true); await shot(p, 'putback-empty');
  // a button above reads the list again 0.3 and 3 seconds later, which could take Try again away just before the click, so this part has a page of its own
  await p.close(); p = await page(); await p.evaluate(() => receive('page', 'settings'));
  const good = answers.putback; answers.putback = { error: 'Windows did not answer' }; await p.getByRole('button', { name: /^Changes to this PC/ }).click(); await p.getByRole('button', { name: 'Try again' }).waitFor(); check('a reading that failed says why', /did not answer/.test(await t())); await shot(p, 'putback-failed');
  answers.putback = good; await p.getByRole('button', { name: 'Try again' }).click(); await p.waitForFunction(() => /Nothing to take back/.test(document.querySelector('#open').innerText)); check('and trying again works', true);
  await p.evaluate(s => receive('state', { ...s, hide: true }), state); await p.waitForTimeout(60); check('hidden details show no change', !/Example Player/.test(await t()), await t()); await p.close();
});
