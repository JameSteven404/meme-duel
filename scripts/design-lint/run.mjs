import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { lintProject } from './project.mjs';

function main() {
  const { values: args } = parseArgs({ options: {
    report: { type: 'boolean' }, summary: { type: 'boolean' }, json: { type: 'boolean' },
    scope: { type: 'string', default: '' }, help: { type: 'boolean', short: 'h' },
  } });
  if (args.help) {
    console.log('npm run design-lint -- [--summary | --json] [--report] [--scope design/tokens]');
    return 0;
  }
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const scope = args.scope.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/$/, '');
  const result = lintProject(root, scope);
  if (!result.scannedFiles) throw new Error(`Không có tệp giao diện trong phạm vi ${scope}`);
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else {
    if (!args.summary) {
      for (const { file, line, column, rule, message } of result.diagnostics) {
        console.log(`${file}:${line}:${column} [${rule}] ${message}`);
      }
    }
    for (const { file, message } of result.errors) console.error(`${file}: ${message}`);
    for (const { file, files, total } of result.pages) console.log(`${file}  ${total} vi phạm (${files} tệp)`);
    console.log(`${result.total} vi phạm duy nhất trong ${result.scannedFiles} tệp, ${result.unlinked} chưa quy về trang, ${result.errors.length} lỗi phân tích.`);
  }
  if (result.errors.length) return 2;
  return result.total && !args.report ? 1 : 0;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(`design-lint: ${error.message}`);
  process.exitCode = 2;
}
