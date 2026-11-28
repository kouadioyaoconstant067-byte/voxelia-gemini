import axios from 'axios';

const SANDBOX_AVATAR_ID = "dd73ea75-1218-4ef3-92ce-606d5f7fbc0a";
const SANDBOX_CONTEXT_ID = "158f5d55-2d4f-11f1-8d28-066a7fa2e369";

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  if (!process.env.LIVEAVATAR_API_KEY) {
    return res.status(503).json({ error: 'Clé LiveAvatar manquante côté serveur' });
  }

  console.log("⏳ Demande de session Avatar à LiveAvatar...");

  const payload = {
    avatar_id: SANDBOX_AVATAR_ID,
    context_id: SANDBOX_CONTEXT_ID,
    is_sandbox: true
  };

  try {
    const response = await axios.post('https://api.liveavatar.com/v2/embeddings', payload, {
      headers: {
        'X-API-KEY': process.env.LIVEAVATAR_API_KEY,
        'Content-Type': 'application/json'
      },
      family: 4,
      timeout: 15000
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
}