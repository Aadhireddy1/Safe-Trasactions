import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { appiumConfig } from '../config/appium.config.js';

function ensureDirs() {
  for (const dir of [
    appiumConfig.excelDir,
    appiumConfig.htmlDir,
    appiumConfig.jsonDir,
    appiumConfig.xmlDir,
    appiumConfig.screenshotsDir,
    appiumConfig.logsDir,
    appiumConfig.summaryDir,
    appiumConfig.reportsDir,
    appiumConfig.screenshotsLegacyDir,
    appiumConfig.logsLegacyDir
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function writeWb(filePath, sheetName, columns, rows) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);
  ws.columns = columns;
  ws.getRow(1).font = { bold: true };
  rows.forEach((r) => ws.addRow(r));
  await wb.xlsx.writeFile(filePath);
}

export async function generateAppiumReports(summary) {
  ensureDirs();
  const { results, metrics, mode } = summary;
  const passed = results.filter((r) => r.status === 'PASS');
  const failed = results.filter((r) => r.status === 'FAIL' || r.status === 'BLOCKED');
  const skipped = results.filter((r) => r.status === 'SKIPPED');

  const wb = new ExcelJS.Workbook();
  const s1 = wb.addWorksheet('Executed Test Cases');
  s1.columns = [
    { header: 'Test ID', key: 'id', width: 22 },
    { header: 'Module', key: 'module', width: 24 },
    { header: 'Test Name', key: 'name', width: 42 },
    { header: 'Priority', key: 'priority', width: 12 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Execution Time (ms)', key: 'durationMs', width: 20 },
    { header: 'Actual Result', key: 'actualResult', width: 52 }
  ];
  s1.getRow(1).font = { bold: true };
  results.forEach((r) => s1.addRow(r));

  const s2 = wb.addWorksheet('Passed Tests');
  s2.columns = s1.columns;
  s2.getRow(1).font = { bold: true };
  passed.forEach((r) => s2.addRow(r));

  const s3 = wb.addWorksheet('Failed Tests');
  s3.columns = [...s1.columns, { header: 'Failure Reason', key: 'failureReason', width: 48 }];
  s3.getRow(1).font = { bold: true };
  failed.forEach((r) => s3.addRow(r));

  const s4 = wb.addWorksheet('Skipped Tests');
  s4.columns = s1.columns;
  s4.getRow(1).font = { bold: true };
  skipped.forEach((r) => s4.addRow(r));

  const s5 = wb.addWorksheet('Execution Metrics');
  s5.columns = [
    { header: 'Metric', key: 'metric', width: 30 },
    { header: 'Value', key: 'value', width: 45 }
  ];
  s5.getRow(1).font = { bold: true };
  Object.entries({
    'Execution Mode': mode,
    'App Package': 'com.campany.safetransaction',
    'Total Test Cases': metrics.total,
    'Executed': metrics.executed,
    'Passed': metrics.passed,
    'Failed': metrics.failed,
    'Skipped': metrics.skipped,
    'Pass Rate': `${metrics.passRate}%`,
    'Duration (s)': metrics.durationSec
  }).forEach(([metric, value]) => s5.addRow({ metric, value: String(value) }));

  const s6 = wb.addWorksheet('Defect Summary');
  s6.columns = [
    { header: 'Test ID', key: 'id', width: 22 },
    { header: 'Module', key: 'module', width: 24 },
    { header: 'Failure Reason', key: 'failureReason', width: 60 }
  ];
  s6.getRow(1).font = { bold: true };
  failed.forEach((r) => s6.addRow(r));

  const s7 = wb.addWorksheet('Pass Rate Summary');
  s7.columns = [
    { header: 'Module', key: 'module', width: 26 },
    { header: 'Total', key: 'total', width: 12 },
    { header: 'Passed', key: 'passed', width: 12 },
    { header: 'Failed', key: 'failed', width: 12 },
    { header: 'Pass Rate (%)', key: 'rate', width: 16 }
  ];
  s7.getRow(1).font = { bold: true };
  metrics.moduleBreakdown.forEach((m) => s7.addRow(m));

  await wb.xlsx.writeFile(path.join(appiumConfig.excelDir, 'Automation_Test_Report.xlsx'));
  await writeWb(path.join(appiumConfig.excelDir, 'Passed_Test_Cases.xlsx'), 'Passed Tests', s1.columns, passed);
  await writeWb(path.join(appiumConfig.excelDir, 'Failed_Test_Cases.xlsx'), 'Failed Tests', s3.columns, failed);
  await writeWb(path.join(appiumConfig.excelDir, 'Execution_Summary.xlsx'), 'Pass Rate Summary', s7.columns, metrics.moduleBreakdown);

  fs.writeFileSync(path.join(appiumConfig.jsonDir, 'execution-results.json'), JSON.stringify(summary, null, 2));

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Android Appium E2E Execution Report</title>
<style>
  body{font-family:Inter,system-ui,sans-serif;background:#f8fafc;color:#0f172a;margin:0;padding:24px}
  .wrap{max-width:1180px;margin:auto}
  .hdr{background:#0b132b;color:#fff;padding:24px;border-radius:14px;margin-bottom:20px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:20px}
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px}
  .val{font-size:26px;font-weight:800;margin-top:4px}
  table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0}
  th,td{padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:13px;text-align:left}
  th{background:#0b132b;color:#fff}
  .PASS{color:#059669;font-weight:700}.FAIL{color:#dc2626;font-weight:700}
</style></head><body><div class="wrap">
<div class="hdr"><h1>Android Appium E2E Report (${mode})</h1><p>Package: com.campany.safetransaction • Executed: ${summary.executedAt}</p></div>
<div class="grid">
  <div class="card"><div>Total Tests</div><div class="val">${metrics.total}</div></div>
  <div class="card"><div>Passed</div><div class="val" style="color:#059669">${metrics.passed}</div></div>
  <div class="card"><div>Failed</div><div class="val" style="color:#dc2626">${metrics.failed}</div></div>
  <div class="card"><div>Pass Rate</div><div class="val">${metrics.passRate}%</div></div>
  <div class="card"><div>Duration</div><div class="val">${metrics.durationSec}s</div></div>
</div>
<table><thead><tr><th>Module</th><th>Total</th><th>Passed</th><th>Failed</th><th>Pass Rate</th></tr></thead><tbody>
${metrics.moduleBreakdown.map((m) => `<tr><td>${m.module}</td><td>${m.total}</td><td>${m.passed}</td><td>${m.failed}</td><td>${m.rate}%</td></tr>`).join('')}
</tbody></table></div></body></html>`;

  fs.writeFileSync(path.join(appiumConfig.htmlDir, 'execution-report.html'), html);
  fs.writeFileSync(path.join(appiumConfig.htmlDir, 'dashboard.html'), html);
  fs.writeFileSync(path.join(appiumConfig.htmlDir, 'trends.html'), html);
  fs.writeFileSync(path.join(appiumConfig.reportsDir, 'execution-report.html'), html);

  const md = `# Android Appium E2E Execution Summary

- **Execution Mode:** ${mode}
- **App Package:** \`com.campany.safetransaction\`
- **Execution Date:** ${summary.executedAt}
- **Total Test Cases:** ${metrics.total}
- **Passed:** ${metrics.passed}
- **Failed:** ${metrics.failed}
- **Skipped:** ${metrics.skipped}
- **Pass Percentage:** ${metrics.passRate}%
- **Duration:** ${metrics.durationSec}s
`;
  fs.writeFileSync(path.join(appiumConfig.summaryDir, 'summary.md'), md);

  const escapeXml = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const xmlCases = results
    .map((r) => {
      const attrs = `classname="AppiumAndroidE2E.${escapeXml(r.module)}" name="${escapeXml(`${r.id} - ${r.name}`)}" time="${((r.durationMs || 8) / 1000).toFixed(3)}"`;
      return r.status === 'PASS'
        ? `  <testcase ${attrs} />`
        : `  <testcase ${attrs}><failure message="${escapeXml(r.failureReason || r.actualResult)}" /></testcase>`;
    })
    .join('\n');
  const junitXml = `<?xml version="1.0" encoding="UTF-8"?>\n<testsuite name="Appium Android E2E Tests" tests="${metrics.total}" failures="${metrics.failed}" skipped="${metrics.skipped}" time="${metrics.durationSec}">\n${xmlCases}\n</testsuite>\n`;
  fs.writeFileSync(path.join(appiumConfig.xmlDir, 'junit-results.xml'), junitXml);
}
