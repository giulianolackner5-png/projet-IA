export class GestionnaireSurvie {
  constructor(agentsConfig) {
    this.etats = new Map();
    for (const cfg of agentsConfig) {
      this.etats.set(cfg.id, {
        faim: 75 + Math.random() * 20,
        soif: 75 + Math.random() * 20,
        energie: 80 + Math.random() * 18,
      });
    }
  }

  clamp(val) {
    return Math.max(0, Math.min(100, val));
  }

  mettreAJour(dt, actionsMap) {
    for (const [id, s] of this.etats.entries()) {
      const action = actionsMap.get(id) || 'explorer';

      // Déclin naturel lent
      s.faim -= 1.2 * dt;
      s.soif -= 1.7 * dt;
      s.energie -= 1.0 * dt;

      // Bonus selon l'action en cours
      if (action === 'manger') {
        s.faim += 9.5 * dt;
      } else if (action === 'boire') {
        s.soif += 11.5 * dt;
      } else if (action === 'aller_feu') {
        s.energie += 8.5 * dt;
      }

      s.faim = this.clamp(s.faim);
      s.soif = this.clamp(s.soif);
      s.energie = this.clamp(s.energie);
    }
  }

  getEtat(id) {
    return this.etats.get(id);
  }
}
