// Loaded before every page test (see check.sh). A fixed wait there was a guess at how fast the machine is, and a slow one
// read the page before it had answered. Each wait now lasts as long as before and then, if the page is still asking for
// something, until that is answered. No check is changed.
const { chromium } = require('playwright');
const watch = p => {
  if (p.settles) return p;
  p.settles = true;
  const open = new Map(), sleep = p.waitForTimeout.bind(p);
  p.on('request', r => open.set(r, Date.now()));
  for (const end of ['requestfinished', 'requestfailed']) p.on(end, r => open.delete(r));
  // a request some test leaves unanswered on purpose is not waited for beyond three seconds
  const busy = () => [...open.values()].some(at => Date.now() - at < 3000);
  p.waitForTimeout = async ms => {
    await sleep(ms);
    for (const until = Date.now() + 10000; busy() && Date.now() < until;) {
      while (busy() && Date.now() < until) await sleep(20);
      await sleep(50);   // the page reads the answer, and may ask for the next thing
    }
  };
  return p;
};
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const b = await launch(...a), newPage = b.newPage.bind(b), newContext = b.newContext.bind(b);
  b.newPage = async (...x) => watch(await newPage(...x));
  b.newContext = async (...x) => { const c = await newContext(...x); c.on('page', watch); return c; };
  return b;
};
