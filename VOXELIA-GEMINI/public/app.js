const $ = (id) => document.getElementById(id);
const languageSelect = $('languageSelect');
const chatWindow = $('chatWindow');
let recognition = null;

// Variables globales pour les données
let words = [];
let tongueTwisters = [];
let wordIndex = 0;
let currentTarget = '';
let currentTongue = null;

// Retire les symboles Markdown (**, *, #, `) pour l'affichage et la voix
function cleanText(text){
  return String(text).replace(/[*_#`]/g,'').replace(/\s{2,}/g,' ').trim();
}

// Fonction pour faire parler le navigateur
function speak(text, lang=languageSelect.value){
  if(!('speechSynthesis' in window)){ $('listeningHint').textContent='La synthèse vocale n’est pas prise en charge par ce navigateur.'; return; }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(cleanText(text));
  utterance.lang = lang;
  utterance.rate = .88;
  speechSynthesis.speak(utterance);
}

function addMessage(text, who='assistant'){
  const wrap=document.createElement('div'); wrap.className='message '+who;
  const avatar=document.createElement('span'); avatar.className='message-avatar'; avatar.textContent=who==='assistant'?'A':'YK';
  const body=document.createElement('div'); const small=document.createElement('small'); small.textContent=who==='assistant'?'AMARA · PROFESSEURE IA':'TOI';
  const p=document.createElement('p'); p.textContent=who==='assistant'?cleanText(text):text; body.append(small,p); wrap.append(avatar,body); chatWindow.append(wrap); chatWindow.scrollTop=chatWindow.scrollHeight;
}

const conversationHistory = [];

async function replyTo(text){
  const thinking=document.createElement('div');
  thinking.className='message assistant';
  thinking.id='amaraThinking';
  thinking.innerHTML='<span class="message-avatar">A</span><div><small>AMARA · RÉFLEXION</small><p>Je prépare ma réponse…</p></div>';
  chatWindow.append(thinking);
  chatWindow.scrollTop=chatWindow.scrollHeight;
  
  try {
   const response=await fetch('/.netlify/functions/chat',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({message:text,history:conversationHistory})
    });
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||'Une erreur est survenue.');
    thinking.remove();
    conversationHistory.push({role:'user',text});
    conversationHistory.push({role:'model',text:data.answer});
    addMessage(data.answer);
    
    // Fait parler le navigateur
    speak(data.answer); 
    
  } catch(error) {
    thinking.remove();
    const message=error.message||'Connexion impossible.';
    addMessage('Je rencontre un problème : '+message+' Vérifie le serveur et ta connexion Internet.');
    $('listeningHint').textContent=message;
  }
}

function sendMessage(text){
  const value=(text||$('messageInput').value).trim();
  if(!value)return;
  addMessage(value,'user');
  $('messageInput').value='';
  replyTo(value);
}

$('sendButton').addEventListener('click',()=>sendMessage());
$('messageInput').addEventListener('keydown',e=>{if(e.key==='Enter')sendMessage();});

function setupRecognition(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){$('listeningHint').textContent='La reconnaissance vocale n’est pas disponible ici. Essaie avec Chrome ou Edge, puis autorise le microphone.';return null;}
  const r=new SR();r.lang=languageSelect.value;r.interimResults=false;r.maxAlternatives=1;return r;
}

function startListening(onText, hintEl=$('listeningHint'), button=$('micButton')){
  recognition=setupRecognition();if(!recognition)return;
  button.classList.add('recording');hintEl.textContent='Je t’écoute… parle maintenant.';
  recognition.onresult=e=>{const text=e.results[0][0].transcript;onText(text);};
  recognition.onerror=e=>{hintEl.textContent='Microphone : '+(e.error==='not-allowed'?'autorisation refusée. Autorise le micro dans ton navigateur.':'impossible de reconnaître la voix ('+e.error+').');};
  recognition.onend=()=>button.classList.remove('recording');
  recognition.start();
}

// =========================================
// 🚀 FONCTIONS DE MISE A JOUR DES DONNEES
// =========================================
function updateWordUI(w) {
  if(!w) return;
  $('targetWord').textContent = w.word;
  document.querySelector('.phonetic').textContent = w.phonetic;
  document.querySelector('.definition').textContent = w.definition;
}

function updateTongueUI(t) {
  if(!t) return;
  const tongueSection = document.querySelector('#view-tongue');
  tongueSection.querySelector('h3').textContent = t.title;
  tongueSection.querySelector('.tongue-text').textContent = `« ${t.text} »`;
}

async function loadData() {
  try {
    const response = await fetch('data.json');
    if (!response.ok) throw new Error('Fichier data.json introuvable');
    const data = await response.json();
    
    words = data.words || [];
    tongueTwisters = data.tongueTwisters || [];
    
    if (words.length > 0) {
      wordIndex = 0;
      currentTarget = words[0].word;
      updateWordUI(words[0]);
    }
    
    if (tongueTwisters.length > 0) {
      currentTongue = tongueTwisters[0];
      updateTongueUI(currentTongue);
    }
    console.log("✅ Données chargées avec succès !");
  } catch (error) {
    console.error("❌ Erreur de chargement des données :", error);
  }
}

// =========================================
// 🚀 ÉVÉNEMENTS
// =========================================
$('micButton').addEventListener('click',()=>startListening(text=>{ $('listeningHint').textContent='J’ai compris : « '+text+' »';sendMessage(text); }));

$('listenWord').addEventListener('click',()=> {
  if(currentTarget) speak(currentTarget, languageSelect.value);
});

$('recordWord').addEventListener('click',()=>startListening(text=>{
  if(!currentTarget) return;
  const normalize = (str) => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const ok = normalize(text) === normalize(currentTarget);
  $('pronunciationResult').textContent='Transcription reconnue : « '+text+' ». '+(ok?'Le mot semble correctement reconnu !':'Compare la transcription avec le mot modèle, puis réessaie.');
}, $('pronunciationResult'), $('recordWord')));

$('nextWord').addEventListener('click',()=>{
  if (words.length === 0) return;
  wordIndex = (wordIndex + 1) % words.length;
  const w = words[wordIndex];
  currentTarget = w.word;
  updateWordUI(w);
  $('pronunciationResult').textContent = 'Nouveau mot chargé. Écoute-le puis répète-le.';
});

$('listenTongue').addEventListener('click',()=> {
  if(currentTongue) speak(currentTongue.text, currentTongue.lang);
});

$('recordTongue').addEventListener('click',()=>startListening(text=>{
  $('tongueResult').textContent='Voici ce que le navigateur a reconnu : « '+text+' ». Essaie encore en ralentissant les groupes de mots.';
}, $('tongueResult'), $('recordTongue')));

$('lookupButton').addEventListener('click',()=>{
  const word=$('dictionaryInput').value.trim();
  if(!word){$('dictionaryResult').textContent='Saisis d’abord un mot.';return;}
  const syllables=word.match(/[aeiouyàâäéèêëîïôöùûüÿœ]+[^aeiouyàâäéèêëîïôöùûüÿœ]*/gi)||[word];
  $('dictionaryResult').innerHTML='';
  const title=document.createElement('b');title.textContent=word;
  const info=document.createElement('p');info.textContent='Découpage indicatif : '+syllables.join(' · ');
  const button=document.createElement('button');button.className='text-button';button.textContent='▶ Écouter le mot';
  button.addEventListener('click',()=>speak(word));
  $('dictionaryResult').append(title,info,button);
});

function showView(name){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  $('view-'+name).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
}

document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.go)));
languageSelect.addEventListener('change',()=>{if(recognition)recognition.lang=languageSelect.value;});

// =========================================
// 🚀 CONNEXION LIVEAVATAR
// =========================================
document.addEventListener('DOMContentLoaded', async () => {
  // 1. Charger les données JSON
  await loadData();

  // 2. Charger l'avatar
  const wrapper = document.getElementById('live-avatar-wrapper');
  if (!wrapper) return;

  
  try {
   const response = await fetch('/api/avatar-token');
    const data = await response.json();
    
    if (data.success && data.iframeCode) {
      wrapper.innerHTML = '';
      wrapper.innerHTML = data.iframeCode;
      
      const scripts = wrapper.querySelectorAll('script');
      scripts.forEach(oldScript => {
        const newScript = document.createElement('script');
        Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
        newScript.appendChild(document.createTextNode(oldScript.innerHTML));
        oldScript.parentNode.replaceChild(newScript, oldScript);
      });
      console.log("✅ Avatar LiveAvatar chargé avec succès !");
    } else {
      throw new Error("Format invalide");
    }
  } catch (error) {
    console.error("❌ Erreur chargement Avatar:", error);
    wrapper.innerHTML = `
      <div class="avatar-placeholder" style="color: #ef4444;">
        <span>Erreur de connexion à l'avatar.<br><small>Vérifiez la clé API et le serveur.</small></span>
      </div>
    `;
  }
});