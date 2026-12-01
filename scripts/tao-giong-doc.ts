/**
 * Thu sẵn giọng đọc tiếng Việt cho mọi lời thoại trong app (Gemini TTS).
 *
 *   npm run giong-doc              # thu các lời thoại còn thiếu hoặc đã sửa
 *   npm run giong-doc:kiem-tra     # chỉ liệt kê, không gọi API
 *   npm run giong-doc -- --xuat-noi-dung   # ghi docs/noi-dung-loi-thoai.md cho giáo viên duyệt
 *
 * Cần GEMINI_API_KEY trong tệp .env (không commit tệp này).
 * App vẫn chạy khi chưa thu: lời thoại thiếu được đọc bằng giọng trình duyệt.
 */
import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAllVoiceLines, VoiceLine } from '../src/data/voiceLines.ts';
import { hashVoiceScript, VoiceManifest } from '../src/utils/voiceHash.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VOICE_DIR = path.join(ROOT, 'public', 'audio', 'voiceover');
const MANIFEST_PATH = path.join(VOICE_DIR, 'manifest.json');
const REVIEW_DOC_PATH = path.join(ROOT, 'docs', 'noi-dung-loi-thoai.md');

const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const TTS_VOICE = 'Kore';
const TTS_STYLE =
  'Warm, cheerful, gentle Vietnamese primary school swimming teacher speaking clearly and slowly to young children';

async function readManifest(): Promise<VoiceManifest> {
  try {
    return JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8')) as VoiceManifest;
  } catch {
    return {};
  }
}

async function writeManifest(manifest: VoiceManifest): Promise<void> {
  const sorted = Object.fromEntries(
    Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b))
  );
  await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(sorted, null, 2)}\n`);
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

/** Gemini trả về PCM 16-bit thô; bọc thêm phần đầu WAV để trình duyệt phát được. */
export function pcmToWav(pcm: Buffer, sampleRate = 24000, channels = 1): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * 2;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(channels * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function synthesize(line: VoiceLine): Promise<Buffer> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Thiếu GEMINI_API_KEY. Thêm khoá vào tệp .env rồi chạy lại.');
  }
  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: TTS_MODEL,
    contents: [
      {
        role: 'user',
        parts: [{ text: line.script, speechMetadata: { style: TTS_STYLE } } as never],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: TTS_VOICE } } },
    },
  });

  const inline = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inline?.data) throw new Error('Gemini không trả về âm thanh.');
  const audio = Buffer.from(inline.data, 'base64');
  if (audio.subarray(0, 4).toString('ascii') === 'RIFF') return audio;
  const rate = Number(/rate=(\d+)/.exec(inline.mimeType ?? '')?.[1] ?? 24000);
  return pcmToWav(audio, rate);
}

async function writeReviewDoc(lines: VoiceLine[]): Promise<void> {
  const groups = new Map<string, VoiceLine[]>();
  for (const line of lines) {
    groups.set(line.group, [...(groups.get(line.group) ?? []), line]);
  }
  let md =
    '# Nội dung lời thoại — bản chờ giáo viên duyệt\n\n' +
    'Tệp này được tạo tự động bằng `npm run giong-doc -- --xuat-noi-dung`. ' +
    'Đây là toàn bộ câu Cá Voi Xanh nói với trẻ trong app. ' +
    'Giáo viên đánh dấu ✅ hoặc ghi sửa trực tiếp bên dưới từng dòng.\n';
  for (const [group, items] of groups) {
    md += `\n## ${group}\n\n`;
    for (const item of items) {
      md += `- [ ] **${item.id}**: ${item.script}\n`;
    }
  }
  await fs.mkdir(path.dirname(REVIEW_DOC_PATH), { recursive: true });
  await fs.writeFile(REVIEW_DOC_PATH, md);
  console.log(`Đã ghi ${path.relative(ROOT, REVIEW_DOC_PATH)} (${lines.length} lời thoại).`);
}

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const lines = getAllVoiceLines();
  const ids = new Set(lines.map((l) => l.id));
  if (ids.size !== lines.length) throw new Error('Có hai lời thoại trùng mã.');

  if (args.has('--xuat-noi-dung')) {
    await writeReviewDoc(lines);
    return;
  }

  await fs.mkdir(VOICE_DIR, { recursive: true });
  const manifest = await readManifest();
  const pending: VoiceLine[] = [];
  for (const line of lines) {
    const wav = path.join(VOICE_DIR, `${line.id}.wav`);
    if (manifest[line.id] !== hashVoiceScript(line.script) || !(await fileExists(wav))) {
      pending.push(line);
    }
  }

  // Dọn các tệp không còn lời thoại nào dùng
  const orphanIds = Object.keys(manifest).filter((id) => !ids.has(id));

  console.log(`Tổng ${lines.length} lời thoại · đã thu ${lines.length - pending.length} · cần thu ${pending.length}`);
  for (const line of pending) console.log(`  - ${line.id}: ${line.script.slice(0, 70)}…`);
  if (orphanIds.length) console.log(`Tệp thừa sẽ xoá: ${orphanIds.join(', ')}`);

  if (args.has('--kiem-tra')) return;

  for (const id of orphanIds) {
    delete manifest[id];
    await fs.rm(path.join(VOICE_DIR, `${id}.wav`), { force: true });
  }

  let failures = 0;
  for (const line of pending) {
    try {
      const wav = await synthesize(line);
      await fs.writeFile(path.join(VOICE_DIR, `${line.id}.wav`), wav);
      manifest[line.id] = hashVoiceScript(line.script);
      await writeManifest(manifest);
      console.log(`✓ ${line.id}`);
    } catch (err) {
      failures++;
      console.error(`✗ ${line.id}: ${err instanceof Error ? err.message : err}`);
      if (err instanceof Error && err.message.startsWith('Thiếu GEMINI_API_KEY')) break;
    }
  }
  await writeManifest(manifest);
  if (failures) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
