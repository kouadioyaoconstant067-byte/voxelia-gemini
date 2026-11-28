# 🚀 Guide de déploiement VOXELIA

Ce projet utilise **Groq** (LLM) + **LiveAvatar** (avatar vidéo) avec un frontend statique + backend serverless.

---

## 📋 Prérequis

1. Compte **Vercel** / **Netlify** / **Cloudflare Pages**
2. Clé API **Groq** → https://console.groq.com/keys
3. Clé API **LiveAvatar** → https://liveavatar.com

---

## 🎯 Option 1 : Vercel (Recommandé - Le plus simple)

### 1. Push sur GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/TON_USER/voxelia.git
git push -u origin main
```

### 2. Importer sur Vercel
- Va sur https://vercel.com/new
- Importe ton repo GitHub
- **Framework Preset** : Other
- **Build Command** : `npm install`
- **Output Directory** : `public`

### 3. Variables d'environnement (Vercel Dashboard → Settings → Environment Variables)
| Nom | Valeur |
|-----|--------|
| `GROQ_API_KEY` | `gsk_...` (ta clé Groq) |
| `LIVEAVATAR_API_KEY` | `ta_clé_liveavatar` |

### 4. Déployer
- Clique **Deploy**
- Attends la fin → Ton app est en ligne sur `https://voxelia.vercel.app`

---

## 🎯 Option 2 : Netlify

### 1. Push sur GitHub (même chose)

### 2. Importer sur Netlify
- https://app.netlify.com/start
- Importe le repo
- **Build command** : `npm install`
- **Publish directory** : `public`

### 3. Variables d'environnement (Site settings → Environment variables)
| Nom | Valeur |
|-----|--------|
| `GROQ_API_KEY` | `gsk_...` |
| `LIVEAVATAR_API_KEY` | `ta_clé_liveavatar` |

### 4. Déployer

---

## 🎯 Option 3 : Cloudflare Pages

### 1. Push sur GitHub

### 2. Importer sur Cloudflare Pages
- https://dash.cloudflare.com/pages
- Connect to Git → Ton repo
- **Build command** : `npm install`
- **Build output directory** : `public`

### 3. Variables d'environnement (Settings → Environment variables)
| Nom | Valeur |
|-----|--------|
| `GROQ_API_KEY` | `gsk_...` |
| `LIVEAVATAR_API_KEY` | `ta_clé_liveavatar` |

### 4. Déployer

---

## 🔧 Développement local

```bash
# Installer les dépendances
npm install

# Créer .env (copie depuis .env.example)
cp .env.example .env
# Édite .env avec tes clés

# Lancer en dev (avec hot reload)
npm run dev
# → http://localhost:3000
```

---

## 📁 Structure du projet

```
voxelia/
├── api/                    # Vercel Serverless Functions
│   ├── chat.js
│   └── avatar-token.js
├── netlify/functions/      # Netlify Functions
│   ├── chat.js
│   └── avatar-token.js
├── functions/api/          # Cloudflare Pages Functions
│   ├── chat.js
│   └── avatar-token.js
├── public/                 # Frontend statique (servi tel quel)
│   ├── index.html
│   ├── app.js
│   ├── style.css
│   └── data.json
├── server.js               # Serveur Express local (dev seulement)
├── package.json
├── vercel.json             # Config Vercel
├── netlify.toml            # Config Netlify
├── wrangler.toml           # Config Cloudflare
└── .env                    # Variables locales (PAS commité)
```

---

## ⚠️ Points importants

### Clés API
- **JAMAIS** commiter `.env` (déjà dans `.gitignore`)
- Sur chaque plateforme, ajoute les variables dans le dashboard (pas dans le code)

### CORS
- Les fonctions serverless incluent déjà les headers CORS
- `Access-Control-Allow-Origin: *` → OK pour dev, à restreindre en prod

### Timeouts
- **Vercel** : 30s max (configuré dans `vercel.json`)
- **Netlify** : 26s par défaut (peut être augmenté)
- **Cloudflare** : 30s (workers) / illimité (pages functions payantes)

### LiveAvatar Sandbox
- Utilise les IDs sandbox gratuits (déjà dans le code)
- Pour la prod : remplacer par tes vrais `avatar_id` / `context_id`

---

## 🐛 Dépannage

| Problème | Solution |
|----------|----------|
| `503 Clé manquante` | Vérifie les variables d'env sur la plateforme + redéploie |
| `CORS error` | Vérifie que l'URL du frontend appelle bien `/api/...` (pas localhost) |
| `502 Erreur IA` | Clé Groq invalide / quota épuisé / modèle indisponible |
| Avatar ne charge pas | Clé LiveAvatar invalide / sandbox expiré / IPv6 bloqué (force IPv4 dans le code) |

---

## 📝 Scripts utiles

```bash
npm run dev      # Lance server.js local (port 3000)
npm start        # Lance en production local
```

---

## 🔗 Liens utiles

- [Vercel Docs](https://vercel.com/docs)
- [Netlify Functions](https://docs.netlify.com/functions/overview/)
- [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
- [Groq API](https://console.groq.com/docs/api-reference)
- [LiveAvatar API](https://docs.liveavatar.com)