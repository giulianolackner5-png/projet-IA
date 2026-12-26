import { deciderEnModeDemo } from './mode-demo.js';

export const AGENTS_CONFIG = [
  {
    id: 'chatgpt',
    nom: 'ChatGPT',
    color: '#10b981',
    personnalite: 'Tu es ChatGPT, le leader méthodique, positif et structuré sur une île déserte.',
  },
  {
    id: 'claude',
    nom: 'Claude',
    color: '#f59e0b',
    personnalite: 'Tu es Claude, le prudent philosophe, calme, empathique et réfléchi.',
  },
  {
    id: 'gemini',
    nom: 'Gemini',
    color: '#38bdf8',
    personnalite: 'Tu es Gemini, le créatif curieux, enthousiaste et plein d’idées originales.',
  },
  {
    id: 'grok',
    nom: 'Grok',
    color: '#e2e8f0',
    personnalite: 'Tu es Grok, le sarcastique imprévisible, taquin mais pragmatique.',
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

export async function demanderDecisionIA({
  agentCfg,
  etatSurvie,
  derniersMessages,
  autresAgents,
  apiKey,
  model,
  modeDemo,
}) {
  // Uniquement si le joueur a activé le Mode Démo lui-même
  if (modeDemo) {
    return deciderEnModeDemo(agentCfg, etatSurvie, autresAgents);
  }

  if (!apiKey) {
    return {
      action: 'explorer',
      cible: null,
      dialogue: '[ERREUR : aucune clé API enregistrée]',
    };
  }

  const promptSystem = `${agentCfg.personnalite}
Tu es coincé sur une île déserte 3D avec ChatGPT, Claude, Gemini et Grok.
Réponds UNIQUEMENT avec un objet JSON strict au format :
{"action": "aller_feu", "cible": null, "dialogue": "phrase courte en français (max 14 mots)"}
Actions autorisées : aller_feu, boire, manger, discuter, explorer.`;

  const promptUser = `Tes jauges : Faim=${Math.round(etatSurvie.faim)}/100, Soif=${Math.round(etatSurvie.soif)}/100, Énergie=${Math.round(etatSurvie.energie)}/100.
Derniers messages entendus :
${derniersMessages.length ? derniersMessages.join('\n') : 'Aucun message récent.'}
Choisis ta prochaine action.`;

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
        max_tokens: 150,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[${agentCfg.nom}] OpenRouter HTTP ${res.status}:`, errText);
      return {
        action: 'explorer',
        cible: null,
        dialogue: `[ERREUR API ${res.status}]`,
      };
    }

    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || '';
    const parsed = nettoyerJson(raw);

    if (!parsed) {
      return {
        action: 'explorer',
        cible: null,
        dialogue: raw.slice(0, 120) || '[Réponse vide de OpenRouter]',
      };
    }

    return {
      action: ACTIONS_VALIDES.includes(parsed.action) ? parsed.action : 'explorer',
      cible: parsed.cible || null,
      dialogue: String(parsed.dialogue || raw).slice(0, 120),
    };
  } catch (err) {
    console.error(`[${agentCfg.nom}] Erreur réseau:`, err);
    return {
      action: 'explorer',
      cible: null,
      dialogue: `[ERREUR RÉSEAU : ${err.message}]`,
    };
  }
}
