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
    dialogue = `${cible}, ${dialogue.charAt(0).toLowerCase()}${dialogue.slice(1)}`;
  }

  return { action, cible, dialogue };
}
