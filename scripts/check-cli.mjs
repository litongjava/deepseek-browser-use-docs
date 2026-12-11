import { spawnSync } from 'node:child_process';

// Search source (including new pages), not VitePress's ignored build output.
const removed = '(run|batch|js|state|list_methods)';
const check = spawnSync('git', ['grep', '--untracked', '-nE',
  `dsb[[:blank:]]+(--[[:alnum:]-]+([[:blank:]]+[[:alnum:]_.:/-]+)?[[:blank:]]+)*${removed}\\b`, '--', 'docs/'], {encoding: 'utf8'});
if (check.error || ![0, 1].includes(check.status)) throw check.error || Error(check.stderr);
const matches = check.stdout.trimEnd().split('\n').filter(Boolean);
const note = /^docs\/03_client\.md:\d+:\*\*迁移说明：\*\* /;
if (matches.length !== 1 || !note.test(matches[0])) {
  console.error('旧命令只能出现在客户端页的迁移说明中。', ...matches);
  process.exit(1);
}
console.log('迁移说明以外的旧命令：0；' + matches[0].split(':').slice(0, 2).join(':'));
