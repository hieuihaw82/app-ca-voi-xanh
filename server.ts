import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { TUTORIAL_STEPS } from './src/data/tutorialSteps.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const VOICEOVER_CACHE_DIR = path.resolve(
  __dirname,
  'public',
  'audio',
  'voiceover'
);

// Strict allowlist map from tutorial step ID -> approved Vietnamese voiceover script
const STEP_SCRIPT_MAP = new Map<string, string>(
  TUTORIAL_STEPS.map((step) => [step.id, step.voiceScript])
);

const memoryAudioCache = new Map<string, Buffer>();
const inflightRequests = new Map<string, Promise<Buffer>>();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateStepVoiceoverWav(
  stepId: string,
  script: string
): Promise<Buffer> {
  // 1. Check in-memory cache
  const cachedMem = memoryAudioCache.get(stepId);
  if (cachedMem) return cachedMem;

  // 2. Check on-disk static WAV cache (safe allowlisted filename)
  const diskPath = path.join(VOICEOVER_CACHE_DIR, `${stepId}.wav`);
  try {
    const fileBuf = await fs.readFile(diskPath);
    if (fileBuf.length > 44) {
      memoryAudioCache.set(stepId, fileBuf);
      return fileBuf;
    }
  } catch {
    // Not cached on disk yet — proceed to generate
  }

  // 3. Deduplicate concurrent requests for the same stepId
  const existingPromise = inflightRequests.get(stepId);
  if (existingPromise) {
    return existingPromise;
  }

  const generationPromise = (async () => {
    const ai = getGeminiClient();

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: script,
                speechMetadata: {
                  style:
                    'Warm, cheerful, gentle Vietnamese elementary school swimming teacher speaking clearly and encouragingly to young children',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });
    } catch (firstErr) {
      const firstStatus = (firstErr as { status?: number })?.status;
      if (firstStatus === 400) {
        response = await ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [{ text: script }],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
          },
        });
      } else {
        throw firstErr;
      }
    }

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      throw new Error('EMPTY_AUDIO_RESPONSE');
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    memoryAudioCache.set(stepId, wavBuffer);

    // Best-effort write to disk cache so future restarts serve instantly
    try {
      await fs.mkdir(VOICEOVER_CACHE_DIR, { recursive: true });
      await fs.writeFile(diskPath, wavBuffer);
    } catch {
      // Non-fatal if filesystem is read-only
    }

    return wavBuffer;
  })();

  inflightRequests.set(stepId, generationPromise);
  try {
    return await generationPromise;
  } finally {
    inflightRequests.delete(stepId);
  }
}

async function startServer() {
  const app = express();

  // Vietnamese tutorial voiceover WAV endpoint (strict allowlist per stepId)
  app.get('/api/voiceover/:stepId', async (req, res) => {
    const { stepId } = req.params;
    const script = STEP_SCRIPT_MAP.get(stepId);

    if (!script) {
      res.status(404).json({
        error: 'Không tìm thấy bước hướng dẫn tương ứng.',
      });
      return;
    }

    try {
      const wavBuffer = await generateStepVoiceoverWav(stepId, script);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(wavBuffer.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.status(200).send(wavBuffer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'UNKNOWN_ERROR';
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 502;

      if (msg === 'MISSING_API_KEY') {
        res.status(503).json({
          error:
            'Chưa cấu hình khóa Gemini API trong mục Settings > Secrets để phát giọng đọc tự nhiên.',
        });
        return;
      }

      console.error(`[voiceover] Failed for ${stepId} (status ${status}):`, msg);

      if (status === 403 || status === 401 || msg.includes('API_KEY_INVALID')) {
        res.status(status).json({
          error:
            'Khóa Gemini API chưa hợp lệ hoặc thiếu quyền. Hãy kiểm tra trong Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error:
            'Hệ thống giọng đọc đang bận (vượt hạn mức). Vui lòng thử lại sau ít giây.',
        });
        return;
      }

      res.status(502).json({
        error: 'Không thể tạo tệp âm thanh lời thoại lúc này. Vui lòng thử lại.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ca Voi Xanh server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
