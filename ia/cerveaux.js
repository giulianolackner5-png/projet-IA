import { deciderEnModeDemo } from './mode-demo.js';

export const AGENTS_CONFIG = [
  {
    id: 'chatgpt',
    nom: 'ChatGPT',
    color: '#10b981',
    personnalite: 'le leader méthodique, positif et structuré',
  },
  {
    id: 'claude',
    nom: 'Claude',
    color: '#f59e0b',
    personnalite: 'le prudent philosophe, calme, empathique et réfléchi',
  },
  {
    id: 'gemini',
    nom: 'Gemini',
    color: '#38bdf8',
    personnalite: 'le créatif curieux, enthousiaste et plein d’idées originales',
  },
  {
    id: 'grok',
    nom: 'Grok',
    color: '#e2e8f0',
    personnalite: 'le sarcastique imprévisible, taquin mais pragmatique',
  },
];

const ACTIONS_VALIDES = ['aller_feu', 'boire', 'manger', 'discuter', 'explorer'];

function nettoyerJson(texte) {
  const match = texte.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

export async function demanderDecisionsGroupe({
  survie,
  derniersMessages,
  apiKey,
  model,
  modeDemo,
}) {
  // Uniquement si le joueur a activé le Mode Démo
  if (modeDemo) {
    const out = {};
    for (const cfg of AGENTS_CONFIG) {
      out[cfg.id] = deciderEnModeDemo(cfg, survie.getEtat(cfg.id), AGENTS_CONFIG);
    }
    return out;
  }

  if (!apiKey) {
    const err = { action: 'explorer', cible: null, dialogue: '[ERREUR : aucune clé API enregistrée]' };
    return { chatgpt: err, claude: err, gemini: err, grok: err };
  }

  const etatLignes = AGENTS_CONFIG.map((cfg) => {
    const s = survie.getEtat(cfg.id);
    return `- ${cfg.nom} (${cfg.personnalite}) : Faim=${Math.round(s.faim)}, Soif=${Math.round(s.soif)}, Énergie=${Math.round(s.energie)}`;
  }).join('\n');

  const promptSystem = `Tu es le cerveau unique qui simule 4 personnages coincés sur une île déserte 3D : ChatGPT, Claude, Gemini et Grok.
Réponds UNIQUEMENT avec un objet JSON strict ayant ces 4 clés exactes ("chatgpt", "claude", "gemini", "grok") :
{
  "chatgpt": {"action": "aller_feu", "cible": null, "dialogue": "phrase courte en français"},
  "claude": {"action": "boire", "cible": null, "dialogue": "phrase courte en français"},
  "gemini": {"action": "discuter", "cible": "Grok", "dialogue": "phrase courte en français"},
  "grok": {"action": "explorer", "cible": null, "dialogue": "phrase courte en français"}
}
Actions autorisées : aller_feu, boire, manger, discuter, explorer.`;

  const promptUser = `État des personnages :\n${etatLignes}\n\nDerniers messages :\n${derniersMessages.length ? derniersMessages.join('\n') : 'Aucun message récent.'}\n\nGénère le prochain tour des 4 personnages.`;

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Ile des IA 3D',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model || 'openrouter/free',
        messages: [
          { role: 'system', content: promptSystem },
          { role: 'user', content: promptUser },
        ],
        temperature: 0.8,
        max_tokens: 350,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`OpenRouter HTTP ${res.status}:`, errText);
      const err = { action: 'explorer', cible: null, dialogue: `[ERREUR API ${res.status}]` };
      return { chatgpt: err, claude: err, gemini: err, grok: err };
    }

    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || '';
    const parsed = nettoyerJson(raw);

    if (!parsed) {
      const err = { action: 'explorer', cible: null, dialogue: raw.slice(0, 110) || '[Réponse vide]' };
      return { chatgpt: err, claude: err, gemini: err, grok: err };
    }

    const resultats = {};
    for (const cfg of AGENTS_CONFIG) {
      const d = parsed[cfg.id] || {};
      resultats[cfg.id] = {
        action: ACTIONS_VALIDES.includes(d.action) ? d.action : 'explorer',
        cible: d.cible || null,
        dialogue: String(d.dialogue || '').slice(0, 120),
      };
    }
    return resultats;
  } catch (err) {
    console.error('Erreur réseau OpenRouter:', err);
    const e = { action: 'explorer', cible: null, dialogue: `[ERREUR RÉSEAU : ${err.message}]` };
    return { chatgpt: e, claude: e, gemini: e, grok: e };
  }
}
