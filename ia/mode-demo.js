const REPLIQUES = {
  chatgpt: {
    aller_feu: "Je propose un point près du feu pour optimiser notre énergie.",
    boire: "Je vais me réhydrater à la source, restons organisés.",
    manger: "Je cueille des baies pour maintenir un bon niveau calorique.",
    discuter: "On devrait établir un tour de garde structuré cette nuit.",
    explorer: "Je cartographie le périmètre de l'île par sécurité.",
  },
  claude: {
    aller_feu: "Le feu nous rassemble et préserve nos forces, c'est sage.",
    boire: "Un peu d'eau fraîche avant de prendre de grandes décisions.",
    manger: "Ne pillons pas tout le buisson, gardons des ressources pour demain.",
    discuter: "Je me demande comment nous pouvons rester solidaires ici.",
    explorer: "J'observe l'horizon avec prudence, sait-on jamais.",
  },
  gemini: {
    aller_feu: "Et si on testait un signal de fumée en couleur près du feu ?",
    boire: "Cette source est limpide ! Je recharge les batteries.",
    manger: "Ces baies ont l'air fascinantes, j'en prends une poignée.",
    discuter: "J'ai une idée folle pour construire un abri en palmes !",
    explorer: "Allons voir s'il n'y a pas un passage secret entre les rochers.",
  },
  grok: {
    aller_feu: "Bon, j'avoue, le feu est le seul truc gratuit sur cette île.",
    boire: "De l'eau non filtrée ? Parfait pour mon système immunitaire.",
    manger: "Encore des baies... pas très étoilé Michelin tout ça.",
    discuter: "Alors les génies, c'est qui qui a choisi cette destination ?",
    explorer: "Je pars chercher le Wi-Fi, ne comptez pas trop sur moi.",
  },
};

export function deciderEnModeDemo(agentCfg, etatSurvie, autresAgents) {
  let action = 'explorer';
  let cible = null;

  if (etatSurvie.soif < 42) {
    action = 'boire';
  } else if (etatSurvie.faim < 42) {
    action = 'manger';
  } else if (etatSurvie.energie < 38) {
    action = 'aller_feu';
  } else {
    const r = Math.random();
    if (r < 0.35) {
      action = 'discuter';
      const others = autresAgents.filter((a) => a.id !== agentCfg.id);
      cible = others[Math.floor(Math.random() * others.length)]?.nom || null;
    } else if (r < 0.6) {
      action = 'aller_feu';
    } else if (r < 0.8) {
      action = 'explorer';
    } else {
      action = 'manger';
    }
  }

  const pool = REPLIQUES[agentCfg.id] || REPLIQUES.chatgpt;
  let dialogue = pool[action];
  if (action === 'discuter' && cible) {
    dialogue = `${cible},${dialogue.charAt(0).toLowerCase()}${dialogue.slice(1)}`; }  return { action, cible, dialogue }; } ```  ---  ### 8. `ia/cerveaux.js` ```javascript import { deciderEnModeDemo } from './mode-demo.js';  export const AGENTS_CONFIG = [ { id: 'chatgpt', nom: 'ChatGPT', color: '#10b981', personnalite: 'Tu es ChatGPT, le leader méthodique, positif et structuré sur une île déserte.', }, { id: 'claude', nom: 'Claude', color: '#f59e0b', personnalite: 'Tu es Claude, le prudent philosophe, calme, empathique et réfléchi.', }, { id: 'gemini', nom: 'Gemini', color: '#38bdf8', personnalite: 'Tu es Gemini, le créatif curieux, enthousiaste et plein d’idées originales.', }, { id: 'grok', nom: 'Grok', color: '#e2e8f0', personnalite: 'Tu es Grok, le sarcastique imprévisible, taquin mais pragmatique.', }, ];  const ACTIONS_VALIDES = ['aller_feu', 'boire', 'manger', 'discuter', 'explorer'];  function nettoyerJson(texte) { const match = texte.match(/\{[\s\S]*\}/); if (!match) return null; try { return JSON.parse(match[0]); } catch { return null; } }  export async function demanderDecisionIA({ agentCfg, etatSurvie, derniersMessages, autresAgents, apiKey, model, modeDemo, }) { if (modeDemo \vert{}\vert{} !apiKey) { return deciderEnModeDemo(agentCfg, etatSurvie, autresAgents); }  const promptSystem = `${agentCfg.personnalite}
Tu es coincé sur une île déserte 3D avec ChatGPT, Claude, Gemini et Grok.
Réponds UNIQUEMENT avec un objet JSON strict au format :
{"action": "aller_feu | boire | manger | discuter | explorer", "cible": "nom_ia_ou_null", "dialogue": "phrase courte en français (max 14 mots)"}`;

  const promptUser = `Tes jauges : Faim=${Math.round(etatSurvie.faim)}/100, Soif=${Math.round(etatSurvie.soif)}/100, Énergie=${Math.round(etatSurvie.energie)}/100.
Derniers messages entendus :
${derniersMessages.length ? derniersMessages.join('\n') : 'Aucun message récent.'}
Choisis ta prochaine action.`;

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`, 'HTTP-Referer': window.location.origin, 'X-Title': 'Ile des IA 3D', }, body: JSON.stringify({ model: model \vert{}\vert{} 'openai/gpt-4o-mini', messages: [ { role: 'system', content: promptSystem }, { role: 'user', content: promptUser }, ], temperature: 0.8, max_tokens: 120, }), });  if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || '';
    const parsed = nettoyerJson(raw);

    if (!parsed || !ACTIONS_VALIDES.includes(parsed.action)) {
      return deciderEnModeDemo(agentCfg, etatSurvie, autresAgents);
    }

    return {
      action: parsed.action,
      cible: parsed.cible || null,
      dialogue: String(parsed.dialogue || '').slice(0, 120),
    };
  } catch {
    // Repli propre sur le mode démo si la clé ou le réseau échoue
    return deciderEnModeDemo(agentCfg, etatSurvie, autresAgents);
  }
}
