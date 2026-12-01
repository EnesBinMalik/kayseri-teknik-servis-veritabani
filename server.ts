import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY tanımlı değil. Settings > Secrets panelinden API anahtarınızı ekleyin.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const SCHEMA_CONTEXT = `
Veritabanı Motoru: Apache OpenOffice Base (Gömülü HSQLDB 1.8)
Tablolar ve Alanlar:
1. "Musteriler" ("Musteri_ID" PK, "Ad_Soyad", "Firma_Adi", "Telefon" UQ, "Eposta", "Ilce", "Adres", "Kayit_Tarihi")
2. "Cihazlar" ("Cihaz_ID" PK, "Musteri_ID" FK->Musteriler, "Cihaz_Turu", "Marka", "Model", "Seri_No" UQ, "Satin_Alma_Tarihi", "Garanti_Bitis")
3. "Teknisyenler" ("Teknisyen_ID" PK, "Ad_Soyad", "Uzmanlik_Alani", "Telefon" UQ, "Saatlik_Ucret", "Aktif_Durum")
4. "Parcalar" ("Parca_ID" PK, "Parca_Kodu" UQ, "Parca_Adi", "Kategori", "Stok_Miktari", "Kritik_Stok", "Birim_Fiyat", "Tedarikci")
5. "Bakim_Kayitlari" ("Bakim_ID" PK, "Cihaz_ID" FK->Cihazlar, "Teknisyen_ID" FK->Teknisyenler, "Parca_ID" FK nullable->Parcalar, "Parca_Adedi", "Gelis_Tarihi", "Tamamlanma_Tarihi", "Ariza_Tanimi", "Yapilan_Islem", "Iscilik_Ucreti", "Durum")
`;

app.post('/api/ai/query', async (req: Request, res: Response) => {
  try {
    const { question, db } = req.body ?? {};
    if (typeof question !== 'string' || question.trim().length < 3 || question.length > 600) {
      res.status(400).json({ error: 'Lütfen 3 ile 600 karakter arasında geçerli bir soru girin.' });
      return;
    }
    if (!db || typeof db !== 'object') {
      res.status(400).json({ error: 'Veritabanı bağlamı eksik.' });
      return;
    }

    const ai = getAiClient();

    const prompt = `Sen kıdemli bir OpenOffice Base (HSQLDB 1.8) veritabanı uzmanısın.
Aşağıdaki şema ve canlı veritabanı JSON verisini kullanarak kullanıcının sorusunu yanıtla:

${SCHEMA_CONTEXT}

Canlı Veritabanı Verisi (JSON):
${JSON.stringify(db)}

Kullanıcı Sorusu: "${question.trim()}"

Kurallar:
1. "sql" alanında OpenOffice Base HSQLDB 1.8 uyumlu, tüm tablo ve sütun adları çift tırnak ("") içinde yazılmış geçerli bir SELECT sorgusu üret.
2. "summaryAnswer" alanında, yukarıdaki canlı JSON verisindeki gerçek sayıları/kayıtları hesaplayarak Türkçe net bir yanıt ver (asla veri uydurma).
3. "columns" ve "rows" alanlarını, sorgu çalıştırıldığında canlı veriden çıkacak gerçek sonuç tablosu olacak şekilde doldur (tüm hücre değerlerini okunabilir string olarak ver).
4. "traversedTables" alanında sorgunun birleştirdiği tablo adlarını sırayla listele (ör. ["Musteriler", "Cihazlar", "Bakim_Kayitlari"]).`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sql: { type: Type.STRING },
            explanation: { type: Type.STRING },
            summaryAnswer: { type: Type.STRING },
            traversedTables: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            columns: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            rows: {
              type: Type.ARRAY,
              items: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
          required: ['sql', 'explanation', 'summaryAnswer', 'traversedTables', 'columns', 'rows'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Yapay zeka sorgusu çalıştırılamadı.';
    const status = message.includes('GEMINI_API_KEY') ? 500 : 502;
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/diagnose', async (req: Request, res: Response) => {
  try {
    const { deviceId, symptom, db } = req.body ?? {};
    if (typeof symptom !== 'string' || symptom.trim().length < 5 || symptom.length > 800) {
      res.status(400).json({ error: 'Lütfen en az 5 karakterlik bir arıza belirtisi açıklayın.' });
      return;
    }
    if (!db || typeof db !== 'object') {
      res.status(400).json({ error: 'Veritabanı bağlamı eksik.' });
      return;
    }

    const ai = getAiClient();

    const selectedDevice = Array.isArray(db.cihazlar)
      ? db.cihazlar.find((c: { Cihaz_ID: number }) => c.Cihaz_ID === Number(deviceId))
      : null;

    const prompt = `Sen Kayseri'de çalışan kıdemli bir endüstriyel otomasyon ve elektronik teknik servis başmühendisisin.
Aşağıdaki cihaz, teknisyen kadrosu, parça stoğu ve geçmiş bakım kayıtlarına göre arıza ön teşhisi yap:

Seçili Cihaz: ${selectedDevice ? JSON.stringify(selectedDevice) : 'Genel / Belirtilmemiş'}
Arıza Belirtisi: "${symptom.trim()}"

Aktif Teknisyenler: ${JSON.stringify(
      Array.isArray(db.teknisyenler)
        ? db.teknisyenler.filter((t: { Aktif_Durum: boolean }) => t.Aktif_Durum)
        : []
    )}
Mevcut Yedek Parçalar: ${JSON.stringify(db.parcalar ?? [])}
Geçmiş Bakım Kayıtları: ${JSON.stringify(db.bakimKayitlari ?? [])}

Kurallar:
1. "recommendedTechnicianId" mutlaka Aktif Teknisyenler listesindeki geçerli bir Teknisyen_ID olmalıdır.
2. Eğer parça değişimi gerekiyorsa "recommendedPartId" Mevcut Yedek Parçalar listesindeki geçerli bir Parca_ID olmalı, parça değişimi gerekmiyorsa 0 döndür.
3. "estimatedLaborCost" gerçekçi TL işçilik ücreti (sayı) olmalıdır.
4. "testSteps" en az 3, en fazla 5 somut atölye ölçüm/kalibrasyon adımı içermelidir.
5. Tüm metinler teknik açıdan doğru ve net Türkçe olmalıdır.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            rootCause: { type: Type.STRING },
            recommendedTechnicianId: { type: Type.INTEGER },
            recommendedTechnicianName: { type: Type.STRING },
            recommendedPartId: { type: Type.INTEGER },
            recommendedPartName: { type: Type.STRING },
            estimatedLaborCost: { type: Type.NUMBER },
            estimatedDurationDays: { type: Type.INTEGER },
            testSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            suggestedActionSummary: { type: Type.STRING },
          },
          required: [
            'rootCause',
            'recommendedTechnicianId',
            'recommendedTechnicianName',
            'recommendedPartId',
            'recommendedPartName',
            'estimatedLaborCost',
            'estimatedDurationDays',
            'testSteps',
            'suggestedActionSummary',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Arıza teşhisi üretilemedi.';
    const status = message.includes('GEMINI_API_KEY') ? 500 : 502;
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
