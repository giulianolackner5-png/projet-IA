import * as THREE from 'https://esm.sh/three@0.160.0';
import { OrbitControls } from 'https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js';

import { creerIle } from '../monde/ile.js';
import { creerPersonnages } from '../monde/personnages.js';
import { GestionnaireSurvie } from './survie.js';
import { AGENTS_CONFIG, demanderDecisionIA } from '../ia/cerveaux.js';
import { HUD } from '../ui/hud.js';

// État global
let modeDemo = true;
let apiKey = localStorage.getItem('openrouter_api_key') || '';
let model = localStorage.getItem('openrouter_model') || 'openai/gpt-4o-mini';
let enPause = false;

const actionsActuelles = new Map();
const derniersMessages = [];
let timerDecision = 1.5; // Première décision rapide au démarrage
const INTERVALLE_DECISION = 6.0;
let tempsTotal = 0;

// Scène Three.js
const container = document.getElementById('scene-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c4a6e);
scene.fog = new THREE.FogExp2(0x0c4a6e, 0.018);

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

// Lumières
const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xfff7ed, 1.35);
sun.position.set(18, 26, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

// Création du monde et des personnages
const ile = creerIle(scene);
const { personnages, deplacerVers, animerPersonnages } = creerPersonnages(scene, AGENTS_CONFIG);
const survie = new GestionnaireSurvie(AGENTS_CONFIG);

// HUD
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
  // Explorer : point aléatoire sur l'île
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
    const cibleVec = resoudreCible3D(decision.action, decision.cible);
    deplacerVers(cfg.id, cibleVec);

    if (decision.dialogue) {
      hud.showBubble(cfg.id, decision.dialogue);
      hud.addLog(cfg.nom, cfg.color, decision.action, decision.dialogue);
      derniersMessages.push(`${cfg.nom}: "${decision.dialogue}"`);
      if (derniersMessages.length > 12) derniersMessages.shift();
    }
  }
}

function mettreAJourCycleJourNuit() {
  const dayDuration = 90; // 90s = 1 jour complet
  const day = Math.floor(tempsTotal / dayDuration) + 1;
  const progress = (tempsTotal % dayDuration) / dayDuration;
  const angle = progress * Math.PI * 2;

  sun.position.set(Math.cos(angle) * 22, Math.max(4, Math.sin(angle) * 26), 12);

  let label = 'Matin';
  let skyColor = 0x0c4a6e;
  if (progress > 0.25 && progress <= 0.55) {
    label = 'Midi';
    skyColor = 0x0284c7;
  } else if (progress > 0.55 && progress <= 0.78) {
    label = 'Crépuscule';
    skyColor = 0x3b2f63;
  } else if (progress > 0.78) {
    label = 'Nuit';
    skyColor = 0x0f172a;
  }

  scene.background.setHex(skyColor);
  scene.fog.color.setHex(skyColor);
  hud.updateTime(day, label, Math.max(0, timerDecision));
}

// Redimensionnement
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Boucle principale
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
    ile.animerIle(tempsTotal);
    hud.updateStats(survie.etats, actionsActuelles);
    mettreAJourCycleJourNuit();
  }

  controls.update();
  renderer.render(scene, camera);
  hud.updateBubblePositions(personnages, camera, window.innerWidth, window.innerHeight);
}

boucle();
