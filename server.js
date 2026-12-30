import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);

if (!process.env.GEMINI_API_KEY) {
  throw new Error('Chiave Gemini mancante');
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/status', (_req, res) => {
  res.json({
    name: 'ASTRA 6 UI',
    status: 'online',
    version: '1.0.0',
    mode: 'gemini'
  });
});

app.post('/api/chat', async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim();

    if (!message) {
      return res.status(400).json({
        error: 'Scrivi prima un messaggio.'
      });
    }

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: message
    });

    res.json({
      reply: response.text || 'Nessuna risposta ricevuta.'
    });
  } catch (error) {
    console.error('Errore Gemini:', error.message);
    res.status(500).json({
      error: 'Errore di comunicazione con Gemini.'
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('ASTRA 6 UI con Gemini reale attiva sulla porta ' + PORT);
});
