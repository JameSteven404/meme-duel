import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const output = process.env.DESIGN_QA_OUTPUT;
const levels = ['high', 'medium', 'low'];
const unix = (path) => path.replaceAll('\\', '/');
const cell = (value) => String(value).replaceAll('|', '\\|').replace(/[\r\n]+/g, ' ');
const emptyCounts = () => ({ high: 0, medium: 0, low: 0 });

export default class AuditReporter {
  cases = [];
  probe = null;

  onTestEnd(test, result) {
    if (test.parent.project().name === 'probe') {
      const body = result.attachments.find(({ name }) => name === 'probe-audit')?.body;
      this.probe = { status: result.status, measurements: body ? JSON.parse(body.toString()) : null };
      return;
    }
    const project = test.parent.project().name;
    const attachment = result.attachments.find(({ name }) => name === 'audit');
    const json = attachment?.body ?? (attachment?.path && readFileSync(attachment.path));
    const audit = json ? JSON.parse(json.toString()) : { pathname: test.title, findings: [] };
    const files = result.attachments
      .filter(({ path, contentType }) => path && contentType.startsWith('image/'))
      .map(({ name, path }) => ({ name, path: unix(relative(output, path)) }));
    const { current, ...data } = audit;
    this.cases.push({
      ...data,
      project,
      status: result.status,
      expected: audit.expected && existsSync(audit.expected) ? unix(relative(output, audit.expected)) : null,
      current: current && existsSync(current) ? unix(relative(output, current)) : null,
      screenshots: files,
      errors: result.errors.map(({ message }) => message),
    });
  }

  onEnd() {
    this.cases.sort((a, b) => a.pathname.localeCompare(b.pathname, 'en') || a.project.localeCompare(b.project, 'en'));
    const pages = new Map();
    const totals = emptyCounts();
    for (const item of this.cases) {
      const page = pages.get(item.pathname) ?? { ...emptyCounts(), cases: 0, failed: 0, load: [] };
      page.cases++;
      if (item.status !== 'passed') page.failed++;
      if (item.timings?.loadMs != null) page.load.push(item.timings.loadMs);
      for (const finding of item.findings) {
        page[finding.severity]++;
        totals[finding.severity]++;
      }
      pages.set(item.pathname, page);
    }
    const failed = this.cases.filter((item) => item.status !== 'passed').length;
    const report = { totals, failed, probe: this.probe, cases: this.cases };
    const json = join(output, 'report.json');
    writeFileSync(json, JSON.stringify(report, null, 2) + '\n');

    const lines = [
      '# Kiểm giao diện Meme Duel',
      '',
      `Edge ${[...new Set(this.cases.flatMap(({ browser }) => browser ? [browser] : []))].join(', ')} · ${pages.size} trang · ${this.cases.length} cấu hình · ${failed} lượt lỗi chạy hoặc ảnh.`,
      `Mẫu đối chứng · ${this.probe?.status ?? 'chưa chạy'}.`,
      '',
      '| Trang | Cấu hình | Cao | Vừa | Thấp | Lỗi chạy/ảnh | Load min–max (ms) |',
      '|---|---:|---:|---:|---:|---:|---:|',
    ];
    for (const [pathname, page] of pages) {
      const timings = page.load.length ? `${Math.min(...page.load)}–${Math.max(...page.load)}` : '—';
      lines.push(`| ${cell(pathname)} | ${page.cases} | ${page.high} | ${page.medium} | ${page.low} | ${page.failed} | ${timings} |`);
    }
    lines.push('', '## Chi tiết từng cấu hình', '', 'Mọi phép đo và selector nằm trong [report.json](report.json).', '',
      '| Trang | Cấu hình | Rộng tài liệu/viewport (px) | DCL (ms) | Load (ms) | FCP (ms) | Sẵn sàng (ms) | Ảnh |',
      '|---|---|---:|---:|---:|---:|---:|---|');
    for (const item of this.cases) {
      const { timings, layout } = item;
      const links = [
        ...(item.expected ? [{ name: 'chuẩn', path: item.expected }] : []),
        ...(item.current ? [{ name: 'hiện tại', path: item.current }] : []),
        ...item.screenshots,
      ].map(({ name, path }) => `[${name}](${encodeURI(path)})`).join(' · ');
      const width = layout ? `${layout.viewport.scrollWidth}/${layout.viewport.documentWidth}` : '—';
      lines.push(`| ${cell(item.pathname)} | ${item.project} | ${width} | ${timings?.domContentLoadedMs ?? '—'} | ${timings?.loadMs ?? '—'} | ${timings?.firstContentfulPaintMs ?? '—'} | ${timings?.readyMs ?? '—'} | ${item.status} ${links} |`);
    }
    writeFileSync(join(output, 'report.md'), lines.join('\n') + '\n');

    console.log(`QA · cao ${totals.high} · vừa ${totals.medium} · thấp ${totals.low} · ${failed} lượt lỗi chạy hoặc ảnh\n${json}`);
    const threshold = levels.indexOf(process.env.DESIGN_QA_FAIL_ON);
    if (threshold >= 0 && levels.slice(0, threshold + 1).some((level) => totals[level])) {
      console.log(`Có phát hiện ở mức ${process.env.DESIGN_QA_FAIL_ON} trở lên.`);
      return { status: 'failed' };
    }
  }
}
