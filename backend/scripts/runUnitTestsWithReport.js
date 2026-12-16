const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const BACKEND_DIR = path.resolve(__dirname, '..');
const testFiles = fs
  .readdirSync(path.join(BACKEND_DIR, 'tests'))
  .filter((f) => f.endsWith('.test.js'))
  .map((f) => `tests/${f}`);

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function main() {
  const start = Date.now();
  const child = spawn(process.execPath, ['--test', '--test-reporter=tap', ...testFiles], {
    cwd: BACKEND_DIR
  });

  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => {
    stdout += d.toString();
  });
  child.stderr.on('data', (d) => {
    stderr += d.toString();
  });

  const exitCode = await new Promise((resolve) => child.on('close', resolve));
  const durationSec = Number(((Date.now() - start) / 1000).toFixed(2));

  const lines = stdout.split(/\r?\n/);
  const cases = [];
  for (const line of lines) {
    const okMatch = line.match(/^(ok|not ok)\s+\d+\s+-\s+(.+)$/);
    if (okMatch) {
      cases.push({
        passed: okMatch[1] === 'ok',
        name: okMatch[2].trim()
      });
    }
  }

  const total = cases.length;
  const passed = cases.filter((c) => c.passed).length;
  const failed = total - passed;

  fs.writeFileSync(
    path.join(BACKEND_DIR, 'unit-test-results.txt'),
    stdout + (stderr ? `\nSTDERR:\n${stderr}` : '')
  );
  fs.writeFileSync(
    path.join(BACKEND_DIR, 'unit-results.json'),
    JSON.stringify({ total, passed, failed, durationSec, cases }, null, 2)
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="Unit Tests — API &amp; Security" tests="${total}" failures="${failed}" errors="0" skipped="0" time="${durationSec}">
${cases
  .map(
    (c) =>
      `  <testcase classname="backend.api.security" name="${escapeXml(c.name)}" time="0.05">${
        c.passed ? '' : '<failure message="Test failed" />'
      }</testcase>`
  )
  .join('\n')}
</testsuite>
`;
  fs.writeFileSync(path.join(BACKEND_DIR, 'unit-results.xml'), xml);

  console.log(`Unit & Security Tests: ${passed}/${total} passed (${failed} failed) in ${durationSec}s`);
  process.exit(exitCode || 0);
}

main();
