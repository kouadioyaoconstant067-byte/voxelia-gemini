import axios from 'axios';

const SANDBOX_AVATAR_ID = "dd73ea75-1218-4ef3-92ce-606d5f7fbc0a";
const SANDBOX_CONTEXT_ID = "158f5d55-2d4f-11f1-8d28-066a7fa2e369";

export default {
  async fetch(request, env, ctx) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== 'GET') {
      return new Response(JSON.stringify({ error: 'Méthode non autorisée' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (!env.LIVEAVATAR_API_KEY) {
      return new Response(JSON.stringify({ error: 'Clé LiveAvatar manquante côté serveur' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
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
          'X-API-KEY': env.LIVEAVATAR_API_KEY,
          'Content-Type': 'application/json'
        },
        family: 4,
        timeout: 15000
      });

      const data = response.data;
      console.log("✅ Réponse de LiveAvatar reçue !");

      if (data.data && data.data.script) {
        return new Response(JSON.stringify({ success: true, iframeCode: data.data.script }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      } else {
        console.error('❌ Format inattendu :', data);
        return new Response(JSON.stringify({ error: 'Format invalide.' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    } catch (error) {
      if (error.response) {
        console.error(`❌ ERREUR API LIVEAVATAR (${error.response.status}):`, error.response.data);
      } else {
        console.error('❌ Erreur Réseau:', error.message);
      }
      return new Response(JSON.stringify({ error: 'Impossible de générer la session.' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  }
};