// New names for several files. Run by parts.js.
module.exports = ({ group, check, answers, sent }) => group('rename', async ({ page, shot }) => {
  answers.files = () => ({ path: 'C:\\Users\\Example\\Pictures', places: [{ name: 'Pictures', path: 'C:\\Users\\Example\\Pictures' }], items: ['IMG_0001.jpg', 'IMG_0002.jpg', 'notes.txt'].map(name => ({ name, size: 10, time: 1 })) });
  const p = await page(), rows = () => p.innerText('.renames'), last = () => JSON.stringify(sent.at(-1)?.[1]); await p.evaluate(() => receive('page', 'folder C:\\Users\\Example\\Pictures')); await p.getByRole('checkbox', { name: 'Choose IMG_0001.jpg' }).click(); await p.getByRole('checkbox', { name: 'Choose IMG_0002.jpg' }).click();
  await p.getByRole('button', { name: 'Rename', exact: true }).click(); await p.waitForSelector('.renames'); check('nothing changes until something is typed', await p.getByRole('button', { name: 'Rename', exact: true }).isDisabled());
  await p.getByLabel('New name, numbered').fill('Trip'); check('numbered, each kind kept, and only the chosen', /Trip 1\.jpg[\s\S]*Trip 2\.jpg/.test(await rows()) && !/notes/.test(await rows()), await rows());
  // the two boxes are filled by their place, and again if the bar was redrawn in between, which empties them
  for (let n = 0; n < 3 && !/Holiday 0001/.test(await rows()); n++) { await p.locator('.filetools .name').nth(0).fill('img_'); await p.locator('.filetools .name').nth(1).fill('Holiday '); }
  check('found without minding capitals, and replaced', /Holiday 0001\.jpg[\s\S]*Holiday 0002\.jpg/.test(await rows()), await rows()); await p.mouse.move(5, 5); await shot(p, 'rename');
  sent.length = 0; await p.getByRole('button', { name: 'Rename 2' }).click(); for (let n = 0; n < 100 && !(sent.length); n++) await p.waitForTimeout(50); check('old and new names go together', sent[0]?.[1].what === 'renames' && JSON.stringify([sent[0][1].names, sent[0][1].tos]) === '[["IMG_0001.jpg","IMG_0002.jpg"],["Holiday 0001.jpg","Holiday 0002.jpg"]]', JSON.stringify(sent));
  await p.close();
});
