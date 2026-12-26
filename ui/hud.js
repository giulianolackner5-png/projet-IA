import * as THREE from 'https://esm.sh/three@0.160.0';

export class HUD {
  constructor(agentsConfig, callbacks) {
    this.agentsConfig = agentsConfig;
    this.callbacks = callbacks;

    this.statsPanel = document.getElementById('stats-panel');
    this.logList = document.getElementById('log-list');
    this.bubblesLayer = document.getElementById('bubbles-layer');
    this.modeBadge = document.getElementById('mode-badge');
    this.btnToggleDemo = document.getElementById('btn-toggle-demo');
    this.btnPause = document.getElementById('btn-toggle-pause');
    this.statusDot = document.getElementById('status-dot');
    this.dayCounter = document.getElementById('day-counter');
    this.timeLabel = document.getElementById('time-label');
    this.cycleCountdown = document.getElementById('cycle-countdown');

    this.modal = document.getElementById('settings-modal');
    this.inputApiKey = document.getElementById('input-api-key');
    this.inputModel = document.getElementById('input-model');

    this.cardRefs = new Map();
    this.bubbleRefs = new Map();
    this.tempVec = new THREE.Vector3();

    this.buildCards();
    this.buildBubbles();
    this.bindEvents();
  }

  buildCards() {
    this.statsPanel.innerHTML = '';
    for (const cfg of this.agentsConfig) {
      const card = document.createElement('div');
      card.className = 'ai-card';
      card.innerHTML = `
        <div class="ai-card-header">
          <div class="ai-name-wrap">
            <span class="ai-dot" style="background:${cfg.color}"></span>
            <span>${cfg.nom}</span>
          </div>
          <span class="ai-action" data-role="action">PRÊT</span>
        </div>
        ${this.gaugeTemplate('Faim', 'hunger', 'var(--hunger)')}
        ${this.gaugeTemplate('Soif', 'thirst', 'var(--thirst)')}
        ${this.gaugeTemplate('Énergie', 'energy', 'var(--energy)')}
      `;
      this.statsPanel.appendChild(card);

      this.cardRefs.set(cfg.id, {
        action: card.querySelector('[data-role="action"]'),
        hungerBar: card.querySelector('[data-bar="hunger"]'),
        hungerVal: card.querySelector('[data-val="hunger"]'),
        thirstBar: card.querySelector('[data-bar="thirst"]'),
        thirstVal: card.querySelector('[data-val="thirst"]'),
        energyBar: card.querySelector('[data-bar="energy"]'),
        energyVal: card.querySelector('[data-val="energy"]'),
      });
    }
  }

  gaugeTemplate(label, key, color) {
    return `
      <div class="gauge-row">
        <span class="gauge-label">${label}</span>
        <div class="gauge-track">
          <div class="gauge-fill" data-bar="${key}" style="width:100%; background:${color}"></div>
        </div>
        <span class="gauge-val" data-val="${key}">100</span>
      </div>
    `;
  }

  buildBubbles() {
    this.bubblesLayer.innerHTML = '';
    for (const cfg of this.agentsConfig) {
      const el = document.createElement('div');
      el.className = 'speech-bubble';
      el.innerHTML = `
        <span class="bubble-author" style="color:${cfg.color}">${cfg.nom}</span>
        <span class="bubble-text"></span>
      `;
      this.bubblesLayer.appendChild(el);
      this.bubbleRefs.set(cfg.id, {
        el,
        text: el.querySelector('.bubble-text'),
        timeout: null,
      });
    }
  }

  bindEvents() {
    this.btnToggleDemo.addEventListener('click', () => {
      this.callbacks.onToggleDemo?.();
    });

    this.btnPause.addEventListener('click', () => {
      this.callbacks.onTogglePause?.();
    });

    document.getElementById('btn-clear-log').addEventListener('click', () => {
      this.logList.innerHTML = '';
    });

    document.getElementById('btn-open-settings').addEventListener('click', () => {
      this.modal.classList.remove('hidden');
    });

    document.getElementById('btn-close-settings').addEventListener('click', () => {
      this.modal.classList.add('hidden');
    });

    document.getElementById('btn-save-settings').addEventListener('click', () => {
      const key = this.inputApiKey.value.trim();
      const model = this.inputModel.value.trim() || 'openai/gpt-4o-mini';
      this.callbacks.onSaveApiConfig?.({ key, model });
      this.modal.classList.add('hidden');
    });

    document.getElementById('btn-disable-api').addEventListener('click', () => {
      this.callbacks.onForceDemo?.();
      this.modal.classList.add('hidden');
    });
  }

  setMode(isDemo) {
    this.modeBadge.textContent = isDemo ? 'Mode Démo' : 'OpenRouter API';
    this.btnToggleDemo.textContent = isDemo ? 'Mode Démo : ON' : 'Mode Démo : OFF';
  }

  setPaused(isPaused) {
    this.btnPause.textContent = isPaused ? 'Reprendre' : 'Pause';
    this.statusDot.classList.toggle('paused', isPaused);
  }

  updateStats(survieMap, actionMap) {
    for (const cfg of this.agentsConfig) {
      const ref = this.cardRefs.get(cfg.id);
      const s = survieMap.get(cfg.id);
      if (!ref || !s) continue;

      const faim = Math.round(s.faim);
      const soif = Math.round(s.soif);
      const energie = Math.round(s.energie);

      ref.hungerBar.style.width = `${faim}%`;
      ref.hungerVal.textContent = faim;
      ref.thirstBar.style.width = `${soif}%`;
      ref.thirstVal.textContent = soif;
      ref.energyBar.style.width = `${energie}%`;
      ref.energyVal.textContent = energie;
      ref.action.textContent = actionMap.get(cfg.id) || 'REPOS';
    }
  }

  updateTime(day, label, secondsLeft) {
    this.dayCounter.textContent = day;
    this.timeLabel.textContent = label;
    this.cycleCountdown.textContent = `Prochaine décision : ${Math.ceil(secondsLeft)}s`;
  }

  addLog(author, color, action, dialogue) {
    const item = document.createElement('div');
    item.className = 'log-item';
    item.style.borderLeftColor = color;
    const now = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    item.innerHTML = `
      <div class="log-meta"><strong style="color:${color}">${author}</strong> • ${action} • ${now}</div>
      <div>${dialogue}</div>
    `;
    this.logList.prepend(item);
    while (this.logList.children.length > 40) {
      this.logList.removeChild(this.logList.lastChild);
    }
  }

  showBubble(agentId, text, durationMs = 5200) {
    const b = this.bubbleRefs.get(agentId);
    if (!b || !text) return;
    b.text.textContent = text;
    b.el.classList.add('visible');
    if (b.timeout) clearTimeout(b.timeout);
    b.timeout = setTimeout(() => {
      b.el.classList.remove('visible');
    }, durationMs);
  }

  updateBubblePositions(charactersMap, camera, width, height) {
    for (const [id, charObj] of charactersMap.entries()) {
      const b = this.bubbleRefs.get(id);
      if (!b) continue;

      this.tempVec.copy(charObj.mesh.position);
      this.tempVec.y += 2.35;
      this.tempVec.project(camera);

      const x = (this.tempVec.x * 0.5 + 0.5) * width;
      const y = (-this.tempVec.y * 0.5 + 0.5) * height;
      const isVisibleOnScreen = this.tempVec.z < 1 && x > -50 && x < width + 50 && y > -50 && y < height + 50;

      if (isVisibleOnScreen) {
        b.el.style.left = `${x}px`;
        b.el.style.top = `${y}px`;
      } else {
        b.el.style.left = `-9999px`;
      }
    }
  }
}
