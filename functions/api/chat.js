import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: (await import('worker-secrets')).GROQ_API_KEY, // Sera remplacé par env.GROQ_API_KEY dans le worker
  timeout: 30_000,
});

const MODEL = 'openai/gpt-oss-120b';

const systemInstruction = `Tu es Amara, la professeure virtuelle de VOXELIA. Tu aides les apprenants à apprendre les langues. Sois chaleureuse, patiente et précise. Garde des réponses courtes (5 à 8 phrases max).`;

// Pour Cloudflare Workers, on utilise export default avec fetch handler
export default {
  async fetch(request, env, ctx) {
    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Méthode non autorisée' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (!env.GROQ_API_KEY) {
      return new Response(JSON.stringify({ error: 'Clé Groq manquante côté serveur' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Initialiser Groq avec la clé de l'environnement
    const groqClient = new Groq({ apiKey: env.GROQ_API_KEY, timeout: 30_000 });

    try {
      const body = await request.json();
      const message = body?.message?.trim();
      const history = body?.history || [];

      if (!message) {
        return new Response(JSON.stringify({ error: 'Message vide.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const messages = [
        { role: 'system', content: systemInstruction },
        ...history.map(h => ({ role: h.role === 'model' ? 'assistant' : 'user', content: h.text })),
        { role: 'user', content: message }
      ];

      const completion = await groqClient.chat.completions.create({
        model: MODEL,
        messages,
        temperature: 0.7,
        max_tokens: 1000
      });

      const answer = completion.choices[0]?.message?.content?.trim();

      return new Response(JSON.stringify({ answer }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    } catch (error) {
      console.error('❌ Erreur Groq:', error.message);
      return new Response(JSON.stringify({ error: 'Erreur de l\'IA.' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  }
};