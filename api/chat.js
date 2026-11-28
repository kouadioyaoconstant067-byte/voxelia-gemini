import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  timeout: 30_000,
});

const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

const systemInstruction = `Tu es Amara, la professeure virtuelle de VOXELIA. Tu aides les apprenants à apprendre les langues. Sois chaleureuse, patiente et précise. Garde des réponses courtes (5 à 8 phrases max).`;

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({ error: 'Clé Groq manquante côté serveur' });
  }

  const message = req.body?.message?.trim();
  const history = req.body?.history || [];

  if (!message) {
    return res.status(400).json({ error: 'Message vide.' });
  }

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
}