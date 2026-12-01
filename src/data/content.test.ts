import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { PLAYABLE_LEVELS, LEVELS, CHAPTERS } from '../levels/levels.ts';
import { hashVoiceScript, VoiceManifest } from '../utils/voiceHash.ts';
import { CHALLENGE_QUESTIONS, HOTSPOTS, SKILL_MODES } from './education.ts';
import { TUTORIAL_STEPS } from './tutorialSteps.ts';
import { getAllVoiceLines } from './voiceLines.ts';

const VOICE_DIR = path.resolve(import.meta.dirname, '../../public/audio/voiceover');

describe('Nội dung bài học', () => {
  it('mỗi câu hỏi trỏ tới đúng một nhãn của cùng kỹ năng', () => {
    for (const q of CHALLENGE_QUESTIONS) {
      const target = HOTSPOTS.find((h) => h.id === q.targetHotspotId);
      assert.ok(target, `${q.id} trỏ tới nhãn không tồn tại`);
      assert.equal(target.mode, q.mode, `${q.id} khác kỹ năng với nhãn`);
    }
  });

  it('nhãn nào cũng có hình để trẻ chưa đọc thạo nhận ra', () => {
    for (const h of HOTSPOTS) assert.ok(h.icon.trim(), `${h.id} thiếu hình`);
  });

  it('câu hỏi đủ ngắn để nghe một lần là hiểu (≤ 90 ký tự)', () => {
    for (const q of CHALLENGE_QUESTIONS) {
      assert.ok(q.prompt.length <= 90, `${q.id} dài ${q.prompt.length} ký tự`);
    }
  });

  it('mỗi kỹ năng trong bể 3D có đúng một màn chơi', () => {
    for (const skill of SKILL_MODES) {
      const levels = PLAYABLE_LEVELS.filter((l) => l.skillMode === skill.id);
      assert.equal(levels.length, 1, `kỹ năng ${skill.id}`);
    }
  });

  it('màn chơi thuộc chặng có thật và mã không trùng', () => {
    const chapterIds = new Set(CHAPTERS.map((c) => c.id));
    assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length);
    for (const l of LEVELS) assert.ok(chapterIds.has(l.chapter), l.id);
  });

  it('mã bước hướng dẫn không trùng', () => {
    assert.equal(new Set(TUTORIAL_STEPS.map((s) => s.id)).size, TUTORIAL_STEPS.length);
  });
});

describe('Lời thoại', () => {
  const lines = getAllVoiceLines();

  it('mã lời thoại không trùng và dùng được làm tên tệp', () => {
    assert.equal(new Set(lines.map((l) => l.id)).size, lines.length);
    for (const l of lines) assert.match(l.id, /^[a-z0-9-]+$/, l.id);
  });

  it('mã băm ổn định và đổi khi lời thoại đổi', () => {
    assert.equal(hashVoiceScript('Xin chào'), hashVoiceScript('  Xin chào '));
    assert.notEqual(hashVoiceScript('Xin chào'), hashVoiceScript('Xin chào!'));
  });

  it('manifest chỉ ghi những tệp WAV có thật và còn khớp lời thoại', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(VOICE_DIR, 'manifest.json'), 'utf8')
    ) as VoiceManifest;
    const byId = new Map(lines.map((l) => [l.id, l.script]));
    for (const [id, hash] of Object.entries(manifest)) {
      assert.ok(fs.existsSync(path.join(VOICE_DIR, `${id}.wav`)), `thiếu ${id}.wav`);
      assert.ok(byId.has(id), `${id} không còn dùng`);
      assert.equal(hash, hashVoiceScript(byId.get(id)!), `${id}.wav đã cũ`);
    }
  });
});
