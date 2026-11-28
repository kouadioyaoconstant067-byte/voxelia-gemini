import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Groq from 'groq-sdk';
import cors from 'cors';
import axios from 'axios'; // <-- NOUVEL IMPORT

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const apiKey = process.env.GROQ_API_KEY;
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const LIVEAVATAR_API_KEY = process.env.LIVEAVATAR_API_KEY;

// ID officiels pour le mode Sandbox gratuit de LiveAvatar
const SANDBOX_AVATAR_ID = "dd73ea75-1218-4ef3-92ce-606d5f7fbc0a";
const SANDBOX_CONTEXT_ID = "158f5d55-2d4f-11f1-8d28-066a7fa2e369"; 

const groq = new Groq({ apiKey, timeout: 30_000 });

const app = express();
app.use(cors());
app.use(express.json({ limit: '30kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ───────────── ROUTE CHAT (Groq) ─────────────
app.post('/api/chat', async (req, res) => {
  if (!apiKey) return res.status(503).json({ error: 'Clé Groq manquante.' });
  
  const message = req.body?.message?.trim();
  const history = req.body?.history || [];

  if (!message) return res.status(400).json({ error: 'Message vide.' });

  const systemInstruction = `Tu es Amara, la professeure virtuelle de VOXELIA. Tu aides les apprenants à apprendre les langues. Sois chaleureuse, patiente et précise. Garde des réponses courtes (5 à 8 phrases max).`;
  
  const messages = [
    { role: 'system', content: systemInstruction },
    ...history.map(h => ({ role: h.role === 'model' ? 'assistant' : 'user', content: h.text })),
    { role: 'user', content: message }
  ];

  try {
    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 1000
    });
    const answer = completion.choices[0]?.message?.content?.trim();
    res.json({ answer });
  } catch (error) {
    console.error('❌ Erreur Groq:', error.message);
    res.status(502).json({ error: 'Erreur de l\'IA.' });
  }
});

// ───────────── ROUTE LIVEAVATAR (Via Axios) ─────────────
app.get('/api/avatar-token', async (req, res) => {
  if (!LIVEAVATAR_API_KEY) {
    return res.status(503).json({ error: 'Clé LiveAvatar manquante dans .env' });
  }

  console.log("⏳ Demande de session Avatar à LiveAvatar...");

  const payload = {
    avatar_id: SANDBOX_AVATAR_ID,
    context_id: SANDBOX_CONTEXT_ID,
    is_sandbox: true
  };

  try {
    // Utilisation d'Axios pour éviter l'erreur "fetch failed"
   const response = await axios.post('https://api.liveavatar.com/v2/embeddings', payload, {
  headers: {
    'X-API-KEY': LIVEAVATAR_API_KEY,
    'Content-Type': 'application/json'
  },
  family: 4, // <-- Force l'utilisation d'IPv4
  timeout: 15000 // 15 secondes de délai max
});

    const data = response.data;
    console.log("✅ Réponse de LiveAvatar reçue !");

    if (data.data && data.data.script) {
      res.json({ success: true, iframeCode: data.data.script });
    } else {
      console.error('❌ Format inattendu :', data);
      res.status(500).json({ error: 'Format invalide.' });
    }
  } catch (error) {
    if (error.response) {
      console.error(`❌ ERREUR API LIVEAVATAR (${error.response.status}):`, error.response.data);
    } else {
      console.error('❌ Erreur Réseau:', error.message);
    }
    res.status(502).json({ error: 'Impossible de générer la session.' });
  }
});

// ───────────── DÉMARRAGE ─────────────
const server = app.listen(PORT, () => {
  console.log(`\n🚀 SERVEUR PRÊT sur http://localhost:${PORT}`);
  console.log(`🔑 Clé Groq: ${apiKey ? 'OK ✅' : 'MANQUANTE ❌'}`);
  console.log(`🔑 Clé LiveAvatar: ${LIVEAVATAR_API_KEY ? 'OK ✅' : 'MANQUANTE ❌'}\n`);
});

server.on('error', (err) => {
  console.error('💥 Erreur fatale:', err.message);
});