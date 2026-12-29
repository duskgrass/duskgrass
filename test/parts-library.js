// The Library page, with made-up games and programs.
const main = ({ group, check, answers, sent, state }) => group('library', async ({ page, shot }) => {
  const games = [['101', 'Example Quest', true], ['102', 'Harbor Run', false], ['359550', "Tom Clancy's Rainbow Six® Siege X", false], ['103', 'Old Keep', false], ['104', 'Lantern', false]].map(([id, name, cover], i) => ({ id, name, cover, size: 1 << 30, played: i < 2 ? 1800000000 - i : 0 }));
  const kept = { hidden: [], filled: [], opened: { 'app:Paint': 1800000100 } };
  answers.library = b => { if (b.what === 'hide') kept.hidden.push(b.key); if (b.what === 'show') kept.hidden = kept.hidden.filter(k => k !== b.key); if (b.what === 'fill') kept.filled.push(b.key); if (b.what === 'unfill') kept.filled = kept.filled.filter(k => k !== b.key); if (b.what) return {}; return { games, apps: ['Claude', 'Discord', 'Excel', 'Notepad', 'Paint', 'Terminal', 'Zen'], ...kept }; };
  answers['library/cover'] = () => ({ bytes: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="270"><rect width="180" height="270" fill="#7a3b2c"/><circle cx="90" cy="110" r="50" fill="#c98a5a"/></svg>'), type: 'image/svg+xml' });
  answers.appicon = () => ({ bytes: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect x="4" y="4" width="24" height="24" rx="6" fill="#aab2ca"/></svg>'), type: 'image/svg+xml' });
  answers.do = () => ({}); answers.apps = () => []; answers.find = () => ({ whole: true, files: [] });
  const p = await page(); await p.evaluate(() => go('area', 'library')).catch(() => null);
  if (!await p.locator('.libshelves').count()) { await p.fill('#find', 'library'); await p.keyboard.press('Enter'); }
  await p.waitForSelector('.libshelves .tile');
  const titles = () => p.locator('.libshelves h3').allInnerTexts(), names = id => p.locator('.libshelves h3', { hasText: id }).locator('+ .tiles b').allInnerTexts();
  check('three shelves, the last used first', String(await titles()) === 'Go on with,Games,Apps' && String(await names('Go on with')) === 'Paint,Example Quest,Harbor Run', String(await names('Go on with')));
  check('names are tidied and counted', (await names('Games')).includes('Rainbow Six Siege X') && /5 games and 7 apps/.test(await p.locator('#open .under').innerText()));
  await shot(p, 'library');
  await p.locator('.libshelves .tile .open', { hasText: 'Old Keep' }).click(); await p.waitForTimeout(150);
  check('a game is started by its number, and noted', sent.some(s => s[0] === 'do' && s[1].what === 'game' && s[1].name === '103') && sent.some(s => s[0] === 'library' && s[1].what === 'opened' && s[1].key === 'game:103'));
  await p.getByRole('button', { name: 'Hide Lantern' }).click({ force: true }); await p.waitForFunction(() => !/Lantern/.test(document.querySelector('.libshelves').textContent));
  await p.getByRole('button', { name: 'Hidden' }).click(); check('a hidden one waits under Hidden', String(await names('Hidden')) === 'Lantern');
  await p.getByRole('button', { name: 'Put back Lantern' }).click({ force: true }); await p.waitForFunction(() => /Nothing is hidden/.test(document.querySelector('.libshelves').textContent)); check('and can be put back', !kept.hidden.length);
  // the details of a game: off until the button that says what goes out is pressed, shown with their source, and undone
  const arrive = async more => { await p.evaluate(s => receive('state', s), { ...state, options: { details: true, ...more } }); await p.waitForTimeout(120); };
  let ready = false; const value = (v, k) => [k, { value: v, source: 'Wikidata', link: 'https://www.wikidata.org/wiki/Q1' }];
  answers.set = () => ({}); answers['details/source'] = () => ({});
  answers.details = b => ready ? { found: { 'game:101': { fields: Object.fromEntries([value('2011', 'year'), value('Example Studio', 'developer')]) } }, waiting: 0 } : { found: {}, waiting: b.items.length };
  const panel = () => p.locator('.libshelves').innerText();
  await p.getByRole('button', { name: 'Everything' }).click();
  await p.getByRole('button', { name: 'Details of Example Quest' }).first().click({ force: true });
  check('nothing is asked before the person says so', /Sends this game’s Steam number to Wikidata/.test(await panel()) && !sent.some(s => s[0] === 'details'));
  await p.getByRole('button', { name: 'Turn on lookups and fill in' }).click(); await p.waitForFunction(() => /Looking it up/.test(document.querySelector('.libshelves').textContent));
  const last = sent.filter(s => s[0] === 'details').pop();
  check('pressing it turns lookups on and sends only the number', sent.some(s => s[0] === 'set' && s[1].what === 'details' && s[1].name === 'on') && JSON.stringify(last[1].items) === JSON.stringify([{ key: 'game:101', kind: 'game', have: { steam: '101' } }]), JSON.stringify(last));
  ready = true; await arrive({ arrived: 1 });
  check('what arrives is shown with its source', /2011[\s\S]*Came out[\s\S]*Wikidata/.test(await panel()) && /Example Studio/.test(await panel()), await panel());
  await shot(p, 'library-details');
  await p.getByRole('button', { name: 'Where "Came out" is from: Wikidata' }).click(); await p.waitForTimeout(80);
  check('the source opens', sent.some(s => s[0] === 'details/source' && s[1].link === 'https://www.wikidata.org/wiki/Q1'));
  await p.getByRole('button', { name: 'Undo' }).click(); await p.waitForTimeout(150);
  check('Undo takes them out', sent.some(s => s[0] === 'library' && s[1].what === 'unfill' && s[1].key === 'game:101') && !/Example Studio/.test(await panel()) && await p.getByRole('button', { name: 'Fill in missing details' }).count() === 1);
  await p.getByRole('button', { name: 'Back to the shelves' }).click(); check('and Back shows the shelves again', String(await names('Games')).includes('Example Quest'));
  check('a program has no Details', !await p.getByRole('button', { name: 'Details of Zen' }).count());
  await p.getByRole('button', { name: 'Everything' }).click(); await p.fill('.libtools input', 'quest'); check('finding narrows the shelves', String(await titles()) === 'Games' && String(await names('Games')) === 'Example Quest');
  await p.fill('.libtools input', 'zzz'); check('and says when nothing has the name', /Nothing has that name/.test(await p.locator('.libshelves').innerText()));
  await p.evaluate(s => receive('state', { ...s, hide: true }), state); await p.waitForTimeout(80); check('hidden details show no game and no program', !/Quest|Paint|Zen/.test(await p.locator('#open').innerText()) && /Details are hidden/.test(await p.locator('#open').innerText()));
});

// The four states of a page, at the two sizes they are looked at.
const states = ({ group, check, answers }) => group('library-states', async ({ page, shot }) => {
  answers.apps = () => []; answers.find = () => ({ whole: true, files: [] }); answers.appicon = () => ({ bytes: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect x="4" y="4" width="24" height="24" rx="6" fill="#aab2ca"/></svg>'), type: 'image/svg+xml' });
  const long = 'A Very Long Name That Goes On And On Without Stopping Deluxe Definitive Anniversary Edition';
  const states = { reading: () => new Promise(() => {}), broken: () => ({ error: 'Steam’s list could not be read' }), empty: () => ({ games: [], apps: [], hidden: [], opened: {} }), full: () => ({ games: [{ id: '1', name: long, size: 1 }], apps: Array.from({ length: 60 }, (_, i) => 'App ' + i), hidden: [], opened: {} }) };
  for (const [w, h] of [[1920, 1080], [1440, 900]]) for (const [name, a] of Object.entries(states)) {
    answers.library = a; const p = await page('/', w, h); await p.fill('#find', 'library'); await p.keyboard.press('Enter'); await p.waitForSelector('.libshelves'); await p.waitForTimeout(150);
    const t = await p.locator('#open').innerText();
    if (name === 'reading') check('it says it is reading', /Reading…/.test(t));
    if (name === 'broken') check('it says what failed, with Try again', /could not be read/.test(t) && await p.getByRole('button', { name: 'Try again' }).count() === 1);
    if (name === 'empty') check('it says how something gets there, never 0', /shows up here by itself/.test(t) && !/\b0 /.test(t));
    if (name === 'full') check('a long name never pushes sideways', await p.evaluate(() => { const s = document.querySelector('.libshelves'); return s.scrollWidth <= s.clientWidth; }));
    if (name === 'broken') { answers.library = states.empty; await p.getByRole('button', { name: 'Try again' }).click(); await p.waitForFunction(() => /shows up here/.test(document.querySelector('#open').innerText), null, { timeout: 15000 }).catch(() => {}); check('and Try again reads it', /shows up here/.test(await p.locator('#open').innerText()) && !await p.getByRole('button', { name: 'Try again' }).count()); answers.library = a; }
    else await shot(p, `library-${name}-${w}`);
    if (name === 'broken') { const q = await page('/', w, h); await q.fill('#find', 'library'); await q.keyboard.press('Enter'); await q.waitForSelector('.libretry'); await shot(q, `library-${name}-${w}`); await q.close(); }
    await p.close();
  }
});

module.exports = kit => { main(kit); states(kit); };
