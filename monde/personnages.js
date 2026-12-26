import * as THREE from 'https://esm.sh/three@0.160.0';

export function creerPersonnages(scene, agentsConfig) {
  const personnages = new Map();

  agentsConfig.forEach((cfg, index) => {
    const group = new THREE.Group();

    // Position de départ autour du feu
    const angle = (index / agentsConfig.length) * Math.PI * 2;
    const startX = Math.cos(angle) * 3.4;
    const startZ = Math.sin(angle) * 3.4;
    group.position.set(startX, 0.45, startZ);

    // Corps (cylindre arrondi)
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.color),
      roughness: 0.45,
      metalness: 0.1,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.72, 6, 12), bodyMat);
    body.position.y = 0.75;
    body.castShadow = true;
    group.add(body);

    // Tête
    const headMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 14), headMat);
    head.position.y = 1.55;
    head.castShadow = true;
    group.add(head);

    // Yeux simples pour voir la direction du regard
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
    leftEye.position.set(-0.11, 1.58, 0.29);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.11;
    group.add(leftEye, rightEye);

    // Halo au sol pour identifier l'IA
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.6, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(cfg.color),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    group.add(ring);

    scene.add(group);

    personnages.set(cfg.id, {
      id: cfg.id,
      nom: cfg.nom,
      mesh: group,
      cible: group.position.clone(),
      vitesse: 3.1,
      enMouvement: false,
      phase: index * 1.4,
    });
  });

  function deplacerVers(id, positionVec3) {
    const p = personnages.get(id);
    if (!p) return;
    p.cible.set(positionVec3.x, 0.45, positionVec3.z);
  }

  function animerPersonnages(dt, temps) {
    for (const p of personnages.values()) {
      const dx = p.cible.x - p.mesh.position.x;
      const dz = p.cible.z - p.mesh.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.18) {
        p.enMouvement = true;
        const step = Math.min(dist, p.vitesse * dt);
        p.mesh.position.x += (dx / dist) * step;
        p.mesh.position.z += (dz / dist) * step;
        p.mesh.rotation.y = Math.atan2(dx, dz);
        p.mesh.position.y = 0.45 + Math.abs(Math.sin(temps * 8 + p.phase)) * 0.14;
      } else {
        p.enMouvement = false;
        p.mesh.position.y = 0.45 + Math.sin(temps * 2.2 + p.phase) * 0.03;
      }
    }
  }

  return { personnages, deplacerVers, animerPersonnages };
}
