// Print the tables for docs/13.md, without requiring a live browser task.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw Error('请传入 Maven 生成的 target/classes/server-script 目录');
const read = name => readFileSync(join(dir, name), 'utf8');
const members = read('playwright-members.md').split(/\r?\n/).filter(l => l.startsWith('- **'));
const declarations = read('browser-use.d.ts').split('interface BrowserUse {')[1].split('\n}')[0];
const methods = new Map();
for (const line of declarations.split(/\r?\n/).filter(l => l.includes('& ScriptOptions): Envelope;'))) {
  const [, name, fields] = line.match(/^  (\w+)\(params\??: \{(.*?)\} & ScriptOptions\): Envelope;$/);
  methods.set(name, fields.trim());
}
if (!members.length || !methods.size) throw Error('未找到生成的成员或注册方法');

console.log('## Playwright 子集\n');
console.log('以下是桥接成员，不代表支持 Node 版的每一种重载。句柄只在本次脚本中有效。\n');
console.log('| 对象 | 成员 |\n| --- | --- |');
for (const line of members) {
  const [, kind, names] = line.match(/^- \*\*(\w+)\*\*: (.+)$/);
  console.log(`| \`${kind}\` | ${names} |`);
}

console.log('\n## browserUse 注册方法\n');
console.log('同一行的注册名和驼峰名指向同一个函数。传一个参数对象，成功时从 `.data` 取值。`?` 表示可选；通用选项另见在线声明。虽然声明包含 `run_script`，脚本不能递归调用它。\n');
console.log('| 注册名 | 脚本调用 | 参数字段 |\n| --- | --- | --- |');
for (const [name, fields] of methods) {
  if (name !== name.toLowerCase()) continue;
  const alias = name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
  if (methods.get(alias) !== fields) throw Error(`缺少匹配的别名：${alias}`);
  const keys = fields.split('; ').filter(Boolean).map(f => '`' + f.split(':')[0] + '`');
  console.log(`| \`${name}\` | \`browserUse.${alias}\` | ${keys.join('、') || '—'} |`);
}
