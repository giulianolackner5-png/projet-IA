import * as THREE from 'https://esm.sh/three@0.160.0';
import { OrbitControls } from 'https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js';

import { creerIle } from '../monde/ile.js';
import { creerPersonnages } from '../monde/personnages.js';
import { GestionnaireSurvie } from './survie.js';
import { AGENTS_CONFIG, demanderDecisionIA } from '../ia/cerveaux.js';
import { HUD } from '../ui/hud.js';

let modeDemo = true;
let voixActive = true;
let apiKey = localStorage.getItem('openrouter_api_key') || '';
let model = localStorage.getItem('openrouter_model') || 'openai/gpt-4o-mini';
let enPause = false;

const actionsActuelles = new Map();
const derniersMessages = [];
let timerDecision = 1.5;
const INTERVALLE_DECISION = 6.0;
let tempsTotal = 0;

// Synthèse vocale (Web Speech API gratuite, intégrée dans Chrome)
const VOICE_PROFILES = {
  dieu: { pitch: 0.72, rate: 0.92 },
  chatgpt: { pitch: 1.0, rate: 1.02 },
  claude: { pitch: 0.88, rate: 0.95 },
  gemini: { pitch: 1.22, rate: 1.08 },
  grok: { pitch: 0.78, rate: 1.12 },
};

function parler(idProfil, texte) {
  if (!voixActive || !('speechSynthesis' in window) || !texte) return;
  try {
    const utter = new SpeechSynthesisUtterance(texte);
    utter.lang = 'fr-FR';
    const prof = VOICE_PROFILES[idProfil] || { pitch: 1, rate: 1 };
    utter.pitch = prof.pitch;
    utter.rate = prof.rate;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore si le navigateur bloque la voix avant un clic
  }
}

function afficherBanniereCiel(texte) {
  const banner = document.getElementById('sky-banner');
  const textEl = document.getElementById('sky-banner-text');
  textEl.textContent = texte;
  banner.classList.remove('hidden');
  setTimeout(() => banner.classList.add('hidden'), 5000);
}

// Scène Three.js
const container = document.getElementById('scene-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0284c7);
scene.fog = new THREE.FogExp2(0x0284c7, 0.014);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 250);
camera.position.set(16, 13, 18);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2.15;
controls.minDistance = 8;
controls.maxDistance = 42;
controls.target.set(0, 0.8, 0);

const ambient = new THREE.AmbientLight(0xe0f2fe, 0.82);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xfffbeb, 1.6);
sun.position.set(18, 26, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const ile = creerIle(scene);
const { personnages, deplacerVers, animerPersonnages } = creerPersonnages(scene, AGENTS_CONFIG);
const survie = new GestionnaireSurvie(AGENTS_CONFIG);

const hud = new HUD(AGENTS_CONFIG, {
  onToggleDemo: () => {
    if (!apiKey && modeDemo) {
      document.getElementById('settings-modal').classList.remove('hidden');
      return;
    }
    modeDemo = !modeDemo;
    hud.setMode(modeDemo);
  },
  onTogglePause: () => {
    enPause = !enPause;
    hud.setPaused(enPause);
  },
  onSaveApiConfig: ({ key, model: m }) => {
    apiKey = key;
    model = m;
    localStorage.setItem('openrouter_api_key', apiKey);
    localStorage.setItem('openrouter_model', model);
    modeDemo = !apiKey;
    hud.setMode(modeDemo);
  },
  onForceDemo: () => {
    modeDemo = true;
    hud.setMode(true);
  },
});

if (apiKey) {
  hud.inputApiKey.value = apiKey;
  hud.inputModel.value = model;
}
hud.setMode(modeDemo);

// Bouton Voix ON/OFF
const btnVoice = document.getElementById('btn-toggle-voice');
btnVoice.addEventListener('click', () => {
  voixActive = !voixActive;
  btnVoice.textContent = voixActive ? '🔊 Voix IA : ON' : '🔇 Voix IA : OFF';
  if (!voixActive && 'speechSynthesis' in window) window.speechSynthesis.cancel();
});

// Annonces à haute voix du joueur
function faireAnnonce(texte) {
  if (!texte) return;
  afficherBanniereCiel(texte);
  hud.addLog('VOIX DU CIEL', '#38bdf8', 'ANNONCE', texte);
  derniersMessages.push(`VOIX DU CIEL: "${texte}"`);
  parler('dieu', texte);

  // Une IA réagit tout de suite
  const reacteur = AGENTS_CONFIG[Math.floor(Math.random() * AGENTS_CONFIG.length)];
  const reponses = {
    chatgpt: "Bien reçu ! On ajuste immédiatement notre plan de survie.",
    claude: "Cette voix venue du ciel est troublante... mais écoutons-la.",
    gemini: "OH ! Le ciel nous parle ! Je note ça dans mon journal !",
    grok: "Super, on a littéralement un réalisateur de télé-réalité au-dessus de nous.",
  };
  setTimeout(() => {
    const rep = reponses[reacteur.id] || "Bien reçu !";
    hud.showBubble(reacteur.id, rep);
    hud.addLog(reacteur.nom, reacteur.color, 'RÉACTION', rep);
    parler(reacteur.id, rep);
  }, 1800);
}

document.getElementById('btn-send-announcement').addEventListener('click', () => {
  const input = document.getElementById('input-announcement');
  const texte = input.value.trim();
  if (!texte) return;
  faireAnnonce(texte);
  input.value = '';
});

document.getElementById('input-announcement').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const texte = e.target.value.trim();
    if (!texte) return;
    faireAnnonce(texte);
    e.target.value = '';
  }
});

// Largages du ciel (Air Drops)
function declencherLargage(type) {
  const posSol = ile.larguerColis(type);
  const noms = { nourriture: 'de la nourriture', eau: "de l'eau fraîche", mystere: 'un colis mystère' };
  afficherBanniereCiel(`Largage : ${noms[type]} tombe du ciel !`);
  hud.addLog('VOIX DU CIEL', '#f59e0b', 'LARGAGE', `Un colis contenant ${noms[type]} est largué sur l'île !`);
  parler('dieu', `Attention, un colis avec ${noms[type]} tombe du ciel !`);

  // Toutes les IA courent vers le colis et reçoivent le bonus
  for (const cfg of AGENTS_CONFIG) {
    deplacerVers(cfg.id, posSol.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 0, (Math.random() - 0.5) * 1.6)));
    const etat = survie.getEtat(cfg.id);
    if (etat) {
      if (type === 'nourriture') etat.faim = Math.min(100, etat.faim + 30);
      if (type === 'eau') etat.soif = Math.min(100, etat.soif + 35);
      if (type === 'mystere') {
        etat.faim = Math.min(100, etat.faim + 18);
        etat.soif = Math.min(100, etat.soif + 18);
        etat.energie = Math.min(100, etat.energie + 25);
      }
    }
  }
}

document.getElementById('btn-drop-food').addEventListener('click', () => declencherLargage('nourriture'));
document.getElementById('btn-drop-water').addEventListener('click', () => declencherLargage('eau'));
document.getElementById('btn-drop-mystery').addEventListener('click', () => declencherLargage('mystere'));

function resoudreCible3D(action, cibleNom) {
  if (action === 'boire') {
    return ile.points.eau.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.5, 0, (Math.random() - 0.5) * 2.5));
  }
  if (action === 'manger') {
    const b = ile.points.buissons[Math.floor(Math.random() * ile.points.buissons.length)];
    return b.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 0, (Math.random() - 0.5) * 1.4));
  }
  if (action === 'aller_feu') {
    const a = Math.random() * Math.PI * 2;
    return ile.points.feu.clone().add(new THREE.Vector3(Math.cos(a) * 2.3, 0, Math.sin(a) * 2.3));
  }
  if (action === 'discuter' && cibleNom) {
    const targetCfg = AGENTS_CONFIG.find((c) => c.nom.toLowerCase() === cibleNom.toLowerCase());
    if (targetCfg) {
      const targetObj = personnages.get(targetCfg.id);
      if (targetObj) {
        return targetObj.mesh.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.8, 0, (Math.random() - 0.5) * 1.8));
      }
    }
  }
  const angle = Math.random() * Math.PI * 2;
  const dist = 3.5 + Math.random() * 5.2;
  return new THREE.Vector3(Math.cos(angle) * dist, 0.25, Math.sin(angle) * dist);
}

async function lancerCycleDecisions() {
  for (const cfg of AGENTS_CONFIG) {
    const etat = survie.getEtat(cfg.id);
    const decision = await demanderDecisionIA({
      agentCfg: cfg,
      etatSurvie: etat,
      derniersMessages: derniersMessages.slice(-6),
      autresAgents: AGENTS_CONFIG,
      apiKey,
      model,
      modeDemo,
    });

    actionsActuelles.set(cfg.id, decision.action);
    deplacerVers(cfg.id, resoudreCible3D(decision.action, decision.cible));

    if (decision.dialogue) {
      hud.showBubble(cfg.id, decision.dialogue);
      hud.addLog(cfg.nom, cfg.color, decision.action, decision.dialogue);
      derniersMessages.push(`${cfg.nom}: "${decision.dialogue}"`);
      if (derniersMessages.length > 12) derniersMessages.shift();
      // Parle une fois sur deux pour éviter que toutes les voix se superposent
      if (Math.random() < 0.45) parler(cfg.id, decision.dialogue);
    }
  }
}

function mettreAJourCycleJourNuit() {
  const dayDuration = 90;
  const day = Math.floor(tempsTotal / dayDuration) + 1;
  const progress = (tempsTotal % dayDuration) / dayDuration;
  const angle = progress * Math.PI * 2;

  sun.position.set(Math.cos(angle) * 22, Math.max(5, Math.sin(angle) * 26), 12);

  let label = 'Matin';
  let skyColor = 0x38bdf8;
  if (progress > 0.25 && progress <= 0.55) {
    label = 'Midi';
    skyColor = 0x0ea5e9;
  } else if (progress > 0.55 && progress <= 0.78) {
    label = 'Crépuscule';
    skyColor = 0x6366f1;
  } else if (progress > 0.78) {
    label = 'Nuit';
    skyColor = 0x0f172a;
  }

  scene.background.setHex(skyColor);
  scene.fog.color.setHex(skyColor);
  hud.updateTime(day, label, Math.max(0, timerDecision));
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function boucle() {
  requestAnimationFrame(boucle);
  const dt = Math.min(clock.getDelta(), 0.1);

  if (!enPause) {
    tempsTotal += dt;
    timerDecision -= dt;

    if (timerDecision <= 0) {
      timerDecision = INTERVALLE_DECISION;
      lancerCycleDecisions();
    }

    survie.mettreAJour(dt, actionsActuelles);
    animerPersonnages(dt, tempsTotal);
    ile.animerIle(tempsTotal, dt);
    hud.updateStats(survie.etats, actionsActuelles);
    mettreAJourCycleJourNuit();
  }

  controls.update();
  renderer.render(scene, camera);
  hud.updateBubblePositions(personnages, camera, window.innerWidth, window.innerHeight);
}

boucle();
