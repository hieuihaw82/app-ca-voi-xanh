import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { STORAGE_KEYS, STORAGE_PREFIX } from './storageKeys.ts';

const SRC = path.resolve(import.meta.dirname, '..');

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(p);
    return /\.(ts|tsx)$/.test(e.name) && !e.name.endsWith('.test.ts') ? [p] : [];
  });
}

describe('Chạy dưới đường dẫn con /hanh-trinh/', () => {
  it('mọi khoá localStorage có tiền tố riêng, không trùng nhau', () => {
    const keys = Object.values(STORAGE_KEYS);
    assert.equal(new Set(keys).size, keys.length);
    for (const k of keys) assert.ok(k.startsWith(STORAGE_PREFIX), k);
  });

  it('không có khoá localStorage viết cứng ngoài storageKeys.ts', () => {
    for (const f of sourceFiles(SRC)) {
      if (f.endsWith('storageKeys.ts')) continue;
      const text = fs.readFileSync(f, 'utf8');
      assert.doesNotMatch(text, /localStorage\.\w+\(\s*['"`]/, path.relative(SRC, f));
    }
  });

  it('không viết cứng đường dẫn tuyệt đối tới tệp tĩnh (phải theo BASE_URL)', () => {
    for (const f of sourceFiles(SRC)) {
      const text = fs.readFileSync(f, 'utf8');
      assert.doesNotMatch(
        text,
        /['"`]\/(audio|assets|images|api|public)\//,
        path.relative(SRC, f)
      );
    }
  });
});
