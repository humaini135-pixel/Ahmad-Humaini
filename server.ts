import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { ESSAY_QUESTIONS } from './src/data/questionBank.ts';

dotenv.config();

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

// Session signing secret in memory if not configured via env
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// First-run admin PIN fallback hash (if ADMIN_PIN env var is not configured)
let claimedPinSalt: string | null = null;
let claimedPinHash: string | null = null;
const activeAdminTokens = new Set<string>();

function isEnvPinConfigured(): boolean {
  return Boolean(process.env.ADMIN_PIN && process.env.ADMIN_PIN.trim().length > 0);
}

function verifySecretString(input: string, expected: string): boolean {
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

function hashPin(pin: string, salt: string): string {
  return crypto.scryptSync(pin, salt, 64).toString('hex');
}

function issueAdminToken(): string {
  const nonce = crypto.randomBytes(24).toString('hex');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(nonce)
    .digest('hex');
  const token = `${nonce}.${sig}`;
  activeAdminTokens.add(token);
  return token;
}

function isValidAdminToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  return activeAdminTokens.has(token);
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/admin/status', (req, res) => {
  const envConfigured = isEnvPinConfigured();
  const claimed = Boolean(claimedPinHash);
  const authenticated = isValidAdminToken(req.headers.authorization);
  res.json({
    pinConfigured: envConfigured || claimed,
    requiresSetup: !envConfigured && !claimed,
    authenticated,
  });
});

app.post('/api/admin/setup-pin', (req, res) => {
  if (isEnvPinConfigured() || claimedPinHash) {
    res.status(409).json({
      error: 'PIN Admin sudah dikonfigurasi. Silakan masuk menggunakan PIN Guru.',
    });
    return;
  }

  const rawPin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (rawPin.length < 4 || rawPin.length > 32) {
    res.status(400).json({
      error: 'PIN Guru harus terdiri dari 4 hingga 32 karakter.',
    });
    return;
  }

  claimedPinSalt = crypto.randomBytes(16).toString('hex');
  claimedPinHash = hashPin(rawPin, claimedPinSalt);
  const token = issueAdminToken();
  res.json({ ok: true, token });
});

app.post('/api/admin/login', (req, res) => {
  const rawPin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (!rawPin) {
    res.status(400).json({ error: 'PIN Guru wajib diisi.' });
    return;
  }

  if (isEnvPinConfigured()) {
    const expected = (process.env.ADMIN_PIN || '').trim();
    if (!verifySecretString(rawPin, expected)) {
      res.status(401).json({ error: 'PIN Guru tidak sesuai.' });
      return;
    }
    const token = issueAdminToken();
    res.json({ ok: true, token });
    return;
  }

  if (!claimedPinHash || !claimedPinSalt) {
    res.status(400).json({
      error: 'PIN Admin belum dibuat. Silakan atur PIN Guru terlebih dahulu.',
    });
    return;
  }

  const candidateHash = hashPin(rawPin, claimedPinSalt);
  if (!verifySecretString(candidateHash, claimedPinHash)) {
    res.status(401).json({ error: 'PIN Guru tidak sesuai.' });
    return;
  }

  const token = issueAdminToken();
  res.json({ ok: true, token });
});

app.post('/api/admin/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    activeAdminTokens.delete(authHeader.slice(7).trim());
  }
  res.json({ ok: true });
});

// Gemini AI Server-Side Essay Grading Route
app.post('/api/grade-essays', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(500).json({
        error:
          'GEMINI_API_KEY belum tersedia di konfigurasi server. Silakan periksa Settings > Secrets.',
      });
      return;
    }

    const essayAnswersInput = req.body?.essayAnswers;
    const studentName =
      typeof req.body?.studentName === 'string'
        ? req.body.studentName.slice(0, 100)
        : 'Siswa';
    const mcLiteracyCorrect = Number(req.body?.mcLiteracyCorrect ?? 0);
    const mcNumeracyCorrect = Number(req.body?.mcNumeracyCorrect ?? 0);

    if (!essayAnswersInput || typeof essayAnswersInput !== 'object') {
      res.status(400).json({ error: 'Format jawaban esai tidak valid.' });
      return;
    }

    const formattedItems = ESSAY_QUESTIONS.map((q) => {
      const rawAns = essayAnswersInput[String(q.number)];
      const safeAns =
        typeof rawAns === 'string' ? rawAns.trim().slice(0, 5000) : '';
      return {
        nomor: q.number,
        kompetensi: q.competency,
        topik: q.topic,
        pertanyaan: q.question,
        rubrik: q.rubric,
        jawaban_siswa: safeAns || '(Siswa tidak mengisi jawaban untuk soal ini)',
      };
    });

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `Anda adalah Guru Produktif SMK Jurusan Manajemen Perkantoran dan Layanan Bisnis (MPLB) yang objektif, konstruktif, dan teliti.
Nilai jawaban 5 soal esai HOTS materi "Customer Service dan Support" untuk siswa bernama "${studentName}" berdasarkan rubrik resmi berikut.

Data Performa Pilihan Ganda Siswa (sebagai konteks evaluasi keseluruhan):
- Literasi PG benar: ${mcLiteracyCorrect} dari 5 soal
- Numerasi PG benar: ${mcNumeracyCorrect} dari 5 soal

Daftar Soal, Rubrik Penilaian (masing-masing maks 10 poin), dan Jawaban Siswa:
${JSON.stringify(formattedItems, null, 2)}

Aturan Penilaian Ketat:
1. Jika jawaban siswa kosong atau tidak relevan sama sekali dengan pertanyaan, berikan skor 0.
2. Evaluasi setiap soal nomor 1 sampai 5 secara berurutan dengan skor bilangan bulat atau desimal 0 hingga 10 (maksimal 10).
3. Pada kolom "kelebihan", jelaskan secara spesifik bagian mana dari jawaban siswa yang sudah tepat sesuai rubrik (jika kosong, tulis "Belum ada poin jawaban yang memenuhi rubrik.").
4. Pada kolom "perbaikan", berikan masukan konkret dan edukatif mengenai hal yang perlu dilengkapi atau diperbaiki siswa agar mencapai skor maksimal.
5. Pada "evaluasi_keseluruhan", berikan ringkasan analitis kompetensi siswa pada aspek LITERASI (komunikasi bisnis, pemulihan layanan, analisis sistem layanan) dan NUMERASI (perhitungan utilisasi beban kerja dan keputusan manajerial berbasis data) dalam bahasa Indonesia yang jelas dan memotivasi.`;

    let lastError: unknown = null;
    let rawJsonText = '';

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: {
            systemInstruction:
              'Anda adalah guru produktif SMK MPLB penilai ujian HOTS Customer Service dan Support. Selalu balas menggunakan JSON valid sesuai skema dalam bahasa Indonesia formal dan edukatif.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                hasil_esai: {
                  type: Type.ARRAY,
                  description: 'Daftar hasil evaluasi 5 soal esai.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      nomor: {
                        type: Type.INTEGER,
                        description: 'Nomor soal esai (1 sampai 5).',
                      },
                      skor: {
                        type: Type.NUMBER,
                        description: 'Skor soal esai antara 0 sampai 10.',
                      },
                      kelebihan: {
                        type: Type.STRING,
                        description:
                          'Poin yang sudah tepat dalam jawaban siswa sesuai rubrik.',
                      },
                      perbaikan: {
                        type: Type.STRING,
                        description:
                          'Hal yang perlu diperbaiki atau dilengkapi siswa.',
                      },
                    },
                    required: ['nomor', 'skor', 'kelebihan', 'perbaikan'],
                  },
                },
                evaluasi_keseluruhan: {
                  type: Type.STRING,
                  description:
                    'Ringkasan performa kompetensi literasi dan numerasi siswa.',
                },
              },
              required: ['hasil_esai', 'evaluasi_keseluruhan'],
            },
          },
        });

        rawJsonText = (response.text ?? '').trim();
        if (rawJsonText) break;
      } catch (err) {
        lastError = err;
        const delayMs = 700 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    if (!rawJsonText) {
      const msg =
        lastError instanceof Error
          ? lastError.message
          : 'Gagal terhubung ke layanan evaluasi Gemini AI.';
      res.status(502).json({ error: msg });
      return;
    }

    const parsed = JSON.parse(rawJsonText);
    const normalizedItems = ESSAY_QUESTIONS.map((q) => {
      const found = Array.isArray(parsed.hasil_esai)
        ? parsed.hasil_esai.find(
            (item: { nomor?: number }) => Number(item.nomor) === q.number
          )
        : undefined;
      const rawScore = Number(found?.skor ?? 0);
      const clampedScore = Math.max(
        0,
        Math.min(10, Math.round(rawScore * 10) / 10)
      );
      return {
        nomor: q.number,
        skor: Number.isFinite(clampedScore) ? clampedScore : 0,
        kelebihan:
          typeof found?.kelebihan === 'string' && found.kelebihan.trim()
            ? found.kelebihan.trim().slice(0, 1200)
            : 'Belum ada poin jawaban yang memenuhi rubrik.',
        perbaikan:
          typeof found?.perbaikan === 'string' && found.perbaikan.trim()
            ? found.perbaikan.trim().slice(0, 1200)
            : 'Lengkapi analisis sesuai indikator rubrik penilaian.',
      };
    });

    const overall =
      typeof parsed.evaluasi_keseluruhan === 'string' &&
      parsed.evaluasi_keseluruhan.trim()
        ? parsed.evaluasi_keseluruhan.trim().slice(0, 3500)
        : 'Evaluasi keseluruhan selesai diproses.';

    res.json({
      hasil_esai: normalizedItems,
      evaluasi_keseluruhan: overall,
    });
  } catch (error) {
    console.error('Error grading essays with Gemini:', error);
    const message =
      error instanceof Error
        ? error.message
        : 'Terjadi kesalahan saat memeriksa esai dengan AI.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server CBT MPLB berjalan di http://localhost:${PORT}`);
  });
}

startServer();
