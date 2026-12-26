import * as THREE from 'https://esm.sh/three@0.160.0';

export function creerIle(scene) {
  const groupeIle = new THREE.Group();

  const points = {
    feu: new THREE.Vector3(0, 0.25, 0),
    eau: new THREE.Vector3(-7.5, 0.25, 5.2),
    buissons: [
      new THREE.Vector3(7.2, 0.25, -4.5),
      new THREE.Vector3(5.8, 0.25, 6.2),
      new THREE.Vector3(-6.2, 0.25, -6.0),
    ],
  };

  // Océan turquoise plus lumineux
  const waterGeo = new THREE.PlaneGeometry(180, 180, 32, 32);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.15,
    roughness: 0.18,
    metalness: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  const ocean = new THREE.Mesh(waterGeo, waterMat);
  ocean.position.y = -0.35;
  ocean.receiveShadow = true;
  groupeIle.add(ocean);

  // Sable doré
  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(13.8, 17.2, 1.35, 48),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.92 })
  );
  sand.position.y = -0.4;
  sand.receiveShadow = true;
  groupeIle.add(sand);

  // Herbe tropicale étagée
  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(10.0, 11.5, 0.45, 40),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 })
  );
  grass.position.y = 0.22;
  grass.receiveShadow = true;
  groupeIle.add(grass);

  const hill = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 7.2, 0.35, 32),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.88 })
  );
  hill.position.set(1.2, 0.42, -1.0);
  hill.receiveShadow = true;
  groupeIle.add(hill);

  // Feu de camp central
  const fireGroup = new THREE.Group();
  fireGroup.position.copy(points.feu);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), stoneMat);
    stone.position.set(Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95);
    stone.castShadow = true;
    fireGroup.add(stone);
  }
  const logMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 });
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.3, 8), logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i / 3) * Math.PI;
    log.position.y = 0.25;
    log.castShadow = true;
    fireGroup.add(log);
  }
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.35, 7),
    new THREE.MeshStandardMaterial({ color: 0xff7b00, emissive: 0xff3b00, emissiveIntensity: 2.2, roughness: 0.25 })
  );
  flame.position.y = 0.85;
  fireGroup.add(flame);

  const fireLight = new THREE.PointLight(0xff9f43, 4.0, 22);
  fireLight.position.set(0, 1.8, 0);
  fireGroup.add(fireLight);

  // Étincelles du feu
  const sparks = [];
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), sparkMat);
    s.position.set((Math.random() - 0.5) * 0.5, 0.8 + Math.random() * 1.6, (Math.random() - 0.5) * 0.5);
    fireGroup.add(s);
    sparks.push({ mesh: s, speed: 0.9 + Math.random() * 1.2 });
  }
  groupeIle.add(fireGroup);

  // Source d'eau cristalline
  const springGroup = new THREE.Group();
  springGroup.position.copy(points.eau);
  const pool = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.35, 0.18, 28),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.1 })
  );
  pool.position.y = 0.16;
  springGroup.add(pool);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + (i % 2) * 0.12, 0), stoneMat);
    rock.position.set(Math.cos(a) * 2.1, 0.24, Math.sin(a) * 2.1);
    rock.castShadow = true;
    springGroup.add(rock);
  }
  groupeIle.add(springGroup);

  // Buissons à baies
  const bushLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.25 });
  for (const pos of points.buissons) {
    const bush = new THREE.Group();
    bush.position.copy(pos);
    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 1), bushLeafMat);
    main.position.y = 0.58;
    main.castShadow = true;
    bush.add(main);
    for (let i = 0; i < 6; i++) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), berryMat);
      const a = (i / 6) * Math.PI * 2;
      berry.position.set(Math.cos(a) * 0.68, 0.65 + (i % 2) * 0.22, Math.sin(a) * 0.68);
      bush.add(berry);
    }
    groupeIle.add(bush);
  }

  // Palmiers
  const palmPositions = [[-9.5, 0.2, -3.5], [8.8, 0.2, 2.2], [2.5, 0.2, -9.2], [-3.0, 0.2, 9.6], [9.2, 0.2, -7.8], [-8.8, 0.2, 2.8]];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 });
  for (const [x, y, z] of palmPositions) {
    const palm = new THREE.Group();
    palm.position.set(x, y, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 4.6, 8), trunkMat);
    trunk.position.y = 2.3;
    trunk.rotation.z = (Math.random() - 0.5) * 0.16;
    trunk.castShadow = true;
    palm.add(trunk);
    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.48, 2.5, 5), leafMat);
      frond.position.set(0, 4.5, 0);
      frond.rotation.z = Math.PI * 0.42;
      frond.rotation.y = (i / 6) * Math.PI * 2;
      frond.translateY(1.0);
      frond.castShadow = true;
      palm.add(frond);
    }
    groupeIle.add(palm);
  }

  // Rochers décoratifs sur la plage
  const beachRocks = [[11.5, 0.1, 4.5], [-11.8, 0.1, -1.5], [5.5, 0.1, -11.5], [-6.5, 0.1, 11.2]];
  for (const [x, y, z] of beachRocks) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), stoneMat);
    rock.position.set(x, y, z);
    rock.scale.set(1.2, 0.7, 1.0);
    rock.castShadow = true;
    groupeIle.add(rock);
  }

  // Nuages flottants dans le ciel
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.88 });
  for (let i = 0; i < 6; i++) {
    const cloud = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 10), cloudMat);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(1.0, 10, 10), cloudMat);
    b2.position.set(1.1, -0.2, 0.2);
    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), cloudMat);
    b3.position.set(-1.1, -0.2, -0.2);
    cloud.add(b1, b2, b3);
    const angle = (i / 6) * Math.PI * 2;
    cloud.position.set(Math.cos(angle) * 20, 14 + (i % 3) * 2.2, Math.sin(angle) * 20);
    scene.add(cloud);
    clouds.push({ group: cloud, angle, radius: 18 + (i % 3) * 4, speed: 0.04 + i * 0.008 });
  }

  // Système de colis largués du ciel (parachutes)
  const dropsActifs = [];
  function larguerColis(type) {
    const couleurs = {
      nourriture: 0xf59e0b,
      eau: 0x38bdf8,
      mystere: 0xc084fc,
    };
    const crateGroup = new THREE.Group();
    const angle = Math.random() * Math.PI * 2;
    const dist = 2.6 + Math.random() * 4.5;
    const targetX = Math.cos(angle) * dist;
    const targetZ = Math.sin(angle) * dist;
    crateGroup.position.set(targetX, 18, targetZ);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.9, 0.9),
      new THREE.MeshStandardMaterial({ color: couleurs[type] || 0xf59e0b, emissive: couleurs[type] || 0xf59e0b, emissiveIntensity: 0.25 })
    );
    box.castShadow = true;
    crateGroup.add(box);

    const parachute = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })
    );
    parachute.position.y = 1.35;
    crateGroup.add(parachute);

    scene.add(crateGroup);
    const posSol = new THREE.Vector3(targetX, 0.65, targetZ);
    dropsActifs.push({ group: crateGroup, parachute, posSol, type, atterri: false, life: 16 });
    return posSol;
  }

  scene.add(groupeIle);

  function animerIle(temps, dt = 0.016) {
    ocean.position.y = -0.35 + Math.sin(temps * 1.5) * 0.09;
    const scale = 1 + Math.sin(temps * 9) * 0.1 + Math.cos(temps * 13) * 0.06;
    flame.scale.set(1, scale, 1);
    fireLight.intensity = 3.6 + Math.sin(temps * 11) * 0.6;

    for (const sp of sparks) {
      sp.mesh.position.y += sp.speed * dt;
      if (sp.mesh.position.y > 2.6) {
        sp.mesh.position.y = 0.7;
        sp.mesh.position.x = (Math.random() - 0.5) * 0.5;
        sp.mesh.position.z = (Math.random() - 0.5) * 0.5;
      }
    }

    for (const c of clouds) {
      c.angle += c.speed * dt;
      c.group.position.x = Math.cos(c.angle) * c.radius;
      c.group.position.z = Math.sin(c.angle) * c.radius;
    }

    for (let i = dropsActifs.length - 1; i >= 0; i--) {
      const d = dropsActifs[i];
      if (!d.atterri) {
        d.group.position.y -= 4.2 * dt;
        d.group.rotation.y += 0.8 * dt;
        if (d.group.position.y <= d.posSol.y) {
          d.group.position.y = d.posSol.y;
          d.atterri = true;
          d.parachute.visible = false;
        }
      } else {
        d.life -= dt;
        if (d.life <= 0) {
          scene.remove(d.group);
          dropsActifs.splice(i, 1);
        }
      }
    }
  }

  return { points, animerIle, larguerColis };
}
