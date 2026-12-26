import * as THREE from 'https://esm.sh/three@0.160.0';

export function creerIle(scene) {
  const groupeIle = new THREE.Group();

  // Points d'intérêt utilisés par la logique de survie et les IA
  const points = {
    feu: new THREE.Vector3(0, 0.25, 0),
    eau: new THREE.Vector3(-7.5, 0.25, 5.2),
    buissons: [
      new THREE.Vector3(7.2, 0.25, -4.5),
      new THREE.Vector3(5.8, 0.25, 6.2),
      new THREE.Vector3(-6.2, 0.25, -6.0),
    ],
  };

  // Océan animé
  const waterGeo = new THREE.PlaneGeometry(160, 160, 24, 24);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.22,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88,
  });
  const ocean = new THREE.Mesh(waterGeo, waterMat);
  ocean.position.y = -0.35;
  ocean.receiveShadow = true;
  groupeIle.add(ocean);

  // Base de l'île (sable)
  const sandGeo = new THREE.CylinderGeometry(13.5, 16.5, 1.3, 40);
  const sandMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.95,
  });
  const sand = new THREE.Mesh(sandGeo, sandMat);
  sand.position.y = -0.4;
  sand.receiveShadow = true;
  groupeIle.add(sand);

  // Plateau herbeux central
  const grassGeo = new THREE.CylinderGeometry(9.8, 11.2, 0.45, 32);
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    roughness: 0.9,
  });
  const grass = new THREE.Mesh(grassGeo, grassMat);
  grass.position.y = 0.22;
  grass.receiveShadow = true;
  groupeIle.add(grass);

  // Feu de camp central
  const fireGroup = new THREE.Group();
  fireGroup.position.copy(points.feu);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), stoneMat);
    stone.position.set(Math.cos(angle) * 0.95, 0.18, Math.sin(angle) * 0.95);
    stone.castShadow = true;
    fireGroup.add(stone);
  }

  const logMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 });
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i / 3) * Math.PI;
    log.position.y = 0.22;
    log.castShadow = true;
    fireGroup.add(log);
  }

  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xff6b00,
    emissive: 0xff4500,
    emissiveIntensity: 1.8,
    roughness: 0.3,
  });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 7), flameMat);
  flame.position.y = 0.72;
  fireGroup.add(flame);

  const fireLight = new THREE.PointLight(0xff8c42, 3.2, 18);
  fireLight.position.set(0, 1.6, 0);
  fireGroup.add(fireLight);

  groupeIle.add(fireGroup);

  // Source d'eau douce (petit lac / bassin)
  const springGroup = new THREE.Group();
  springGroup.position.copy(points.eau);
  const pool = new THREE.Mesh(
    new THREE.CylinderGeometry(2.0, 2.2, 0.18, 24),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.15,
    })
  );
  pool.position.y = 0.16;
  springGroup.add(pool);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + (i % 2) * 0.12, 0), stoneMat);
    rock.position.set(Math.cos(a) * 2.0, 0.22, Math.sin(a) * 2.0);
    rock.castShadow = true;
    springGroup.add(rock);
  }
  groupeIle.add(springGroup);

  // Buissons à baies (nourriture)
  const bushLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
  for (const pos of points.buissons) {
    const bush = new THREE.Group();
    bush.position.copy(pos);
    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), bushLeafMat);
    main.position.y = 0.55;
    main.castShadow = true;
    bush.add(main);

    for (let i = 0; i < 5; i++) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), berryMat);
      const a = (i / 5) * Math.PI * 2;
      berry.position.set(Math.cos(a) * 0.62, 0.62 + (i % 2) * 0.22, Math.sin(a) * 0.62);
      bush.add(berry);
    }
    groupeIle.add(bush);
  }

  // Palmiers
  const palmPositions = [
    [-9.5, 0.2, -3.5],
    [8.8, 0.2, 2.2],
    [2.5, 0.2, -9.2],
    [-3.0, 0.2, 9.6],
    [9.2, 0.2, -7.8],
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });

  for (const [x, y, z] of palmPositions) {
    const palm = new THREE.Group();
    palm.position.set(x, y, z);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 4.2, 8), trunkMat);
    trunk.position.y = 2.1;
    trunk.rotation.z = (Math.random() - 0.5) * 0.14;
    trunk.castShadow = true;
    palm.add(trunk);

    for (let i = 0; i < 5; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.3, 5), leafMat);
      frond.position.set(0, 4.2, 0);
      frond.rotation.z = Math.PI * 0.42;
      frond.rotation.y = (i / 5) * Math.PI * 2;
      frond.translateY(0.9);
      frond.castShadow = true;
      palm.add(frond);
    }
    groupeIle.add(palm);
  }

  scene.add(groupeIle);

  // Animation douce (eau + flamme)
  function animerIle(temps) {
    ocean.position.y = -0.35 + Math.sin(temps * 1.4) * 0.08;
    const scale = 1 + Math.sin(temps * 9) * 0.08 + Math.cos(temps * 13) * 0.05;
    flame.scale.set(1, scale, 1);
    fireLight.intensity = 2.8 + Math.sin(temps * 11) * 0.5;
  }

  return { points, animerIle };
}
