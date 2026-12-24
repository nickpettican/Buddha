// Dev-only visual check: screenshot pages in each mode.
import puppeteer from 'puppeteer-core';

const OUT = process.env.SNAP_OUT || '/tmp';
const pages = process.argv[2] ? process.argv[2].split(',') : ['index.html'];
const modes = (process.argv[3] || 'sravaka,mahayana,vajrayana').split(',');
const scrollTo = Number(process.argv[4] || 0); // fraction of page height

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--use-angle=metal', '--hide-scrollbars'],
});
const page = await browser.newPage();
const W = Number(process.env.SNAP_W || 1440);
const H = Number(process.env.SNAP_H || 900);
await page.setViewport({ width: W, height: H, isMobile: W < 600, hasTouch: W < 600 });
page.on('pageerror', (e) => console.log('PAGEERROR:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE:', m.text().slice(0, 300)); });

for (const mode of modes) {
  for (const p of pages) {
    await page.evaluateOnNewDocument((m, l) => {
      localStorage.setItem('yana', m);
      localStorage.setItem('cookies', 'no');
      localStorage.setItem('lang', l);
    }, mode, process.env.SNAP_LANG || 'en');
    await page.goto(`http://localhost:5199/${p}`, { waitUntil: 'networkidle0', timeout: 60000 });
    await new Promise((r) => setTimeout(r, 2500));
    if (scrollTo) {
      await page.evaluate((f) => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * f), scrollTo);
      await new Promise((r) => setTimeout(r, 1500));
    }
    const name = `${OUT}/${p.replace('.html', '') || 'index'}-${mode}${scrollTo ? '-s' + scrollTo : ''}${W !== 1440 ? '-w' + W : ''}.png`;
    await page.screenshot({ path: name });
    console.log('saved', name);
  }
}
await browser.close();
