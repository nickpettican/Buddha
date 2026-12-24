// Dev-only: open marks page, jump to mark N, screenshot the camera framing.
import puppeteer from 'puppeteer-core';

const OUT = process.env.SNAP_OUT || '/tmp';
const markIndex = Number(process.argv[2] || 0);

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--use-angle=metal', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.evaluateOnNewDocument((m) => { localStorage.setItem('yana', m); localStorage.setItem('cookies', 'no'); }, process.env.SNAP_MODE || 'mahayana');
await page.goto('http://localhost:5199/marks.html', { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((r) => setTimeout(r, 2000));
await page.click(`#marks-list button[data-i="${markIndex}"]`);
await new Promise((r) => setTimeout(r, 2200));
const name = `${OUT}/mark-${markIndex}.png`;
await page.screenshot({ path: name });
console.log('saved', name);
await browser.close();
