import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { BedDouble, Building2, ChartNoAxesColumnIncreasing, Layers3, Network } from 'lucide-react';

const CITIES = [
  { name: 'London', lat: 51.5074, lon: -0.1278 },
  { name: 'Singapore', lat: 1.3521, lon: 103.8198 },
  { name: 'New York', lat: 40.7128, lon: -74.006 },
  { name: 'Dubai', lat: 25.2048, lon: 55.2708 },
  { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
  { name: 'Frankfurt', lat: 50.1109, lon: 8.6821 },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
  { name: 'Sao Paulo', lat: -23.5505, lon: -46.6333 },
  { name: 'Mumbai', lat: 19.076, lon: 72.8777 },
  { name: 'Paris', lat: 48.8566, lon: 2.3522 },
  { name: 'Los Angeles', lat: 34.0522, lon: -118.2437 },
  { name: 'Johannesburg', lat: -26.2041, lon: 28.0473 },
  { name: 'Bangkok', lat: 13.7563, lon: 100.5018 },
  { name: 'Hong Kong', lat: 22.3193, lon: 114.1694 },
  { name: 'Istanbul', lat: 41.0082, lon: 28.9784 },
];

const ROUTES: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 5], [2, 10], [2, 7], [3, 8], [3, 1],
  [1, 4], [1, 6], [1, 12], [4, 13], [0, 9], [5, 14], [3, 11],
];

const LANDMASS_POLYGONS = [
  [[-168, 70], [-145, 72], [-128, 57], [-124, 48], [-117, 32], [-105, 23], [-98, 18], [-83, 9], [-77, 8], [-80, 25], [-68, 47], [-58, 53], [-80, 61], [-96, 70], [-125, 73], [-150, 72]],
  [[-81, 12], [-70, 9], [-59, -4], [-48, -2], [-35, -8], [-39, -22], [-49, -34], [-54, -51], [-69, -55], [-76, -36], [-81, -7]],
  [[-12, 72], [12, 72], [31, 62], [49, 58], [40, 47], [28, 42], [18, 35], [4, 36], [-10, 44], [-18, 58]],
  [[-17, 36], [8, 37], [31, 31], [43, 12], [50, -12], [37, -34], [18, -35], [8, -27], [-1, -5], [-15, 11]],
  [[30, 70], [57, 72], [83, 70], [106, 76], [136, 69], [160, 61], [178, 53], [160, 44], [145, 38], [130, 32], [121, 21], [107, 9], [96, 8], [81, 7], [70, 21], [54, 25], [42, 37], [34, 50]],
  [[112, -11], [132, -10], [153, -17], [155, -29], [143, -39], [118, -35], [112, -22]],
  [[47, -13], [50, -16], [49, -25], [45, -24]],
] as number[][][];

function latLongToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function isInsidePolygon(lon: number, lat: number, polygon: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    const crosses = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function createLandPoints(radius: number, isMobile: boolean): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const latitudeStep = isMobile ? 5 : 3.3;
  const longitudeStep = isMobile ? 5 : 3.2;

  for (let lat = -55; lat <= 78; lat += latitudeStep) {
    for (let lon = -180; lon < 180; lon += longitudeStep) {
      if (!LANDMASS_POLYGONS.some((polygon) => isInsidePolygon(lon, lat, polygon))) continue;
      const position = latLongToVector3(lat, lon, radius + 0.012);
      positions.push(position.x, position.y, position.z);
      const brightness = 0.56 + Math.random() * 0.44;
      const color = new THREE.Color(0xd6d6ff).multiplyScalar(brightness);
      colors.push(color.r, color.g, color.b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function createGlobeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create the globe map texture.');

  context.fillStyle = '#13152f';
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (const polygon of LANDMASS_POLYGONS) {
    const points = polygon.map(([longitude, latitude]) => ({
      x: ((longitude + 180) / 360) * canvas.width,
      y: ((90 - latitude) / 180) * canvas.height,
    }));
    context.beginPath();
    points.forEach(({ x, y }, index) => {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
    context.fillStyle = 'rgba(99, 102, 241, 0.48)';
    context.fill();
    context.strokeStyle = 'rgba(214, 214, 255, 0.76)';
    context.lineWidth = 2;
    context.stroke();
  }

  for (let latitude = -52; latitude <= 76; latitude += 4) {
    for (let longitude = -176; longitude < 180; longitude += 4) {
      if (!LANDMASS_POLYGONS.some((polygon) => isInsidePolygon(longitude, latitude, polygon))) continue;
      const variation = Math.abs(Math.sin(latitude * 17 + longitude * 31));
      context.fillStyle = `rgba(218, 219, 255, ${0.22 + variation * 0.55})`;
      context.beginPath();
      context.arc(
        ((longitude + 180) / 360) * canvas.width,
        ((90 - latitude) / 180) * canvas.height,
        variation > 0.82 ? 2 : 1,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addHotel(
  scene: THREE.Group,
  position: THREE.Vector3,
  scale: number,
  materials: THREE.Material[],
): THREE.Group {
  const hotel = new THREE.Group();
  hotel.position.copy(position);
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x2e305f,
    roughness: 0.34,
    metalness: 0.35,
    emissive: 0x6366f1,
    emissiveIntensity: 0.5,
  });
  const roofMaterial = new THREE.MeshStandardMaterial({
    color: 0xd6d6ff,
    roughness: 0.35,
    emissive: 0x6366f1,
    emissiveIntensity: 0.35,
  });
  const windowMaterial = new THREE.MeshBasicMaterial({ color: 0xf3f4ff });
  materials.push(bodyMaterial, roofMaterial, windowMaterial);

  const floors = [
    { width: 0.52, height: 0.33, depth: 0.43, y: 0.17 },
    { width: 0.45, height: 0.29, depth: 0.39, y: 0.48 },
    { width: 0.37, height: 0.25, depth: 0.34, y: 0.75 },
  ];
  floors.forEach(({ width, height, depth, y }) => {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(width * scale, height * scale, depth * scale), bodyMaterial);
    floor.position.y = y * scale;
    hotel.add(floor);
    const windowGeometry = new THREE.BoxGeometry(0.055 * scale, 0.075 * scale, 0.012 * scale);
    for (let column = -1; column <= 1; column++) {
      const windowMesh = new THREE.Mesh(windowGeometry, windowMaterial);
      windowMesh.position.set(column * 0.13 * scale, y * scale, depth * scale / 2 + 0.008);
      hotel.add(windowMesh);
    }
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.055 * scale, 0.38 * scale), roofMaterial);
  roof.position.y = 0.91 * scale;
  hotel.add(roof);

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58 * scale, 0.62 * scale, 0.09 * scale, 48),
    new THREE.MeshStandardMaterial({
      color: 0x2e305f,
      roughness: 0.3,
      metalness: 0.55,
      emissive: 0x6366f1,
      emissiveIntensity: 0.42,
    }),
  );
  materials.push(platform.material as THREE.Material);
  platform.position.y = -0.06 * scale;
  hotel.add(platform);

  const haloMaterial = new THREE.MeshBasicMaterial({
    color: 0xd6d6ff,
    transparent: true,
    opacity: 0.68,
  });
  materials.push(haloMaterial);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.63 * scale, 0.012 * scale, 8, 72), haloMaterial);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = -0.08 * scale;
  hotel.add(halo);
  scene.add(hotel);
  return hotel;
}

export const HeroScene: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isMobile, powerPreference: 'high-performance' });
    } catch (error) {
      console.error('Unable to initialize the hero WebGL scene:', error);
      container.dataset.sceneFallback = 'true';
      return;
    }

    const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(39, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0, isMobile ? 7.8 : 6.15);

    scene.add(new THREE.AmbientLight(0x2e305f, 1.8));
    const keyLight = new THREE.PointLight(0xd6d6ff, 42, 14);
    keyLight.position.set(-2.2, 3.2, 4.4);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x6366f1, 58, 18);
    rimLight.position.set(2.8, -1.2, -2);
    scene.add(rimLight);
    const fillLight = new THREE.PointLight(0x6366f1, 22, 12);
    fillLight.position.set(2, 2, 3);
    scene.add(fillLight);

    const radius = 2.12;
    const stageX = isMobile ? 0.1 : 1.48;
    const stageY = isMobile ? -1.32 : 0.3;
    const globe = new THREE.Group();
    globe.position.set(stageX, stageY, 0);
    scene.add(globe);
    const globeTexture = createGlobeTexture();
    const oceanGeometry = new THREE.SphereGeometry(radius, 96, 96);
    const oceanMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: globeTexture,
      roughness: 0.58,
      metalness: 0.12,
      clearcoat: 0.65,
      clearcoatRoughness: 0.35,
      emissive: 0x131344,
      emissiveIntensity: 0.72,
    });
    globe.add(new THREE.Mesh(oceanGeometry, oceanMaterial));

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.045, 64, 64),
      new THREE.MeshBasicMaterial({
        color: 0x6366f1,
        transparent: true,
        opacity: 0.16,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    globe.add(atmosphere);

    const landGeometry = createLandPoints(radius, isMobile);
    const landMaterial = new THREE.PointsMaterial({
      size: isMobile ? 0.045 : 0.042,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      sizeAttenuation: true,
      depthWrite: false,
    });
    globe.add(new THREE.Points(landGeometry, landMaterial));

    const meridianMaterial = new THREE.LineBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.18,
    });
    for (let index = 0; index < 6; index++) {
      const points: THREE.Vector3[] = [];
      const longitude = (index / 6) * Math.PI;
      for (let step = 0; step <= 96; step++) {
        const latitude = (step / 96) * Math.PI;
        points.push(new THREE.Vector3(
          radius * 1.003 * Math.sin(latitude) * Math.cos(longitude),
          radius * 1.003 * Math.cos(latitude),
          radius * 1.003 * Math.sin(latitude) * Math.sin(longitude),
        ));
      }
      globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), meridianMaterial));
    }
    for (const latitude of [-60, -30, 0, 30, 60]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * Math.cos((latitude * Math.PI) / 180), 0.004, 4, 120),
        new THREE.MeshBasicMaterial({ color: 0xd6d6ff, transparent: true, opacity: 0.12 }),
      );
      ring.position.y = radius * Math.sin((latitude * Math.PI) / 180);
      globe.add(ring);
    }

    const cityVectors = CITIES.map((city) => latLongToVector3(city.lat, city.lon, radius * 1.012));
    const nodeMaterial = new THREE.MeshStandardMaterial({
      color: 0xd6d6ff,
      emissive: 0x6366f1,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    });
    const nodeGeometry = new THREE.SphereGeometry(0.047, 12, 12);
    cityVectors.forEach((position, index) => {
      const node = new THREE.Mesh(nodeGeometry, nodeMaterial);
      node.position.copy(position);
      globe.add(node);
      if (index % 3 === 0) {
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.075, 0.006, 5, 32),
          new THREE.MeshBasicMaterial({ color: 0xd6d6ff, transparent: true, opacity: 0.5 }),
        );
        halo.position.copy(position.clone().multiplyScalar(1.012));
        halo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), position.clone().normalize());
        globe.add(halo);
      }
    });

    const routeCurves: THREE.CatmullRomCurve3[] = [];
    const routeMaterials: THREE.LineBasicMaterial[] = [];
    ROUTES.forEach(([start, end]) => {
      const from = cityVectors[start];
      const to = cityVectors[end];
      const midpoint = from.clone().add(to).multiplyScalar(0.5).normalize().multiplyScalar(radius + 0.35);
      const curve = new THREE.CatmullRomCurve3([from, midpoint, to]);
      routeCurves.push(curve);
      const material = new THREE.LineBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.38 });
      routeMaterials.push(material);
      globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), material));
    });

    const particleCount = routeCurves.length * (isMobile ? 1 : 2);
    const particlePositions = new Float32Array(particleCount * 3);
    const particleProgress = new Float32Array(particleCount);
    for (let index = 0; index < particleCount; index++) particleProgress[index] = Math.random();
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: 0xd6d6ff,
      size: 0.055,
      transparent: true,
      opacity: 0.95,
    });
    globe.add(new THREE.Points(particleGeometry, particleMaterial));

    const core = new THREE.Group();
    core.position.set(stageX, stageY - 0.04, radius + 0.48);
    scene.add(core);
    const hexGeometry = new THREE.CylinderGeometry(0.55, 0.55, 0.34, 6, 1);
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x6366f1,
      metalness: 0.4,
      roughness: 0.18,
      transmission: 0.28,
      thickness: 0.5,
      transparent: true,
      opacity: 0.77,
      emissive: 0x6366f1,
      emissiveIntensity: 0.35,
    });
    const glass = new THREE.Mesh(hexGeometry, glassMaterial);
    glass.rotation.x = Math.PI / 2;
    core.add(glass);
    const edgeGeometry = new THREE.EdgesGeometry(hexGeometry);
    const edgeMaterial = new THREE.LineBasicMaterial({ color: 0xd6d6ff, transparent: true, opacity: 0.96 });
    const edges = new THREE.LineSegments(edgeGeometry, edgeMaterial);
    edges.rotation.x = Math.PI / 2;
    edges.scale.setScalar(1.035);
    core.add(edges);
    const innerHex = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.31, 0.03, 6),
      new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.62 }),
    );
    innerHex.rotation.x = Math.PI / 2;
    innerHex.position.z = 0.19;
    core.add(innerHex);

    const hotelMaterials: THREE.Material[] = [];
    const hotelStage = new THREE.Group();
    hotelStage.position.set(stageX, stageY, 0);
    scene.add(hotelStage);
    const hotels = [
      addHotel(hotelStage, new THREE.Vector3(-1.35, -1.9, 2.35), 0.58, hotelMaterials),
      addHotel(hotelStage, new THREE.Vector3(0.52, -1.9, 2.72), 1.05, hotelMaterials),
      addHotel(hotelStage, new THREE.Vector3(2.05, -1.72, 1.15), 0.5, hotelMaterials),
      addHotel(hotelStage, new THREE.Vector3(-2.35, -1.68, 0.7), 0.43, hotelMaterials),
    ];
    const hotelRoutes: THREE.Line[] = [];
    for (let index = 0; index < hotels.length - 1; index++) {
      const from = new THREE.Vector3(hotels[index].position.x, -2.14, hotels[index].position.z);
      const to = new THREE.Vector3(hotels[index + 1].position.x, -2.14, hotels[index + 1].position.z);
      const curve = new THREE.CatmullRomCurve3([
        from,
        new THREE.Vector3((from.x + to.x) / 2, -1.96, (from.z + to.z) / 2),
        to,
      ]);
      const route = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)),
        new THREE.LineBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.74 }),
      );
      hotelStage.add(route);
      hotelRoutes.push(route);
    }
    const hotelParticlePositions = new Float32Array(hotelRoutes.length * 3);
    const hotelParticleProgress = new Float32Array(hotelRoutes.length);
    hotelParticleProgress.fill(0);
    const hotelParticleGeometry = new THREE.BufferGeometry();
    hotelParticleGeometry.setAttribute('position', new THREE.BufferAttribute(hotelParticlePositions, 3));
    const hotelParticleMaterial = new THREE.PointsMaterial({ color: 0xd6d6ff, size: 0.07, transparent: true, opacity: 0.95 });
    hotelStage.add(new THREE.Points(hotelParticleGeometry, hotelParticleMaterial));

    const hotelCurves = hotelRoutes.map((route) => {
      const position = route.geometry.getAttribute('position');
      const points = Array.from({ length: position.count }, (_, index) =>
        new THREE.Vector3().fromBufferAttribute(position, index),
      );
      return new THREE.CatmullRomCurve3(points);
    });

    const starCount = isMobile ? 170 : 360;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let index = 0; index < starCount; index++) {
      starPositions[index * 3] = (Math.random() - 0.5) * 11;
      starPositions[index * 3 + 1] = (Math.random() - 0.5) * 7.5;
      starPositions[index * 3 + 2] = -1.8 - Math.random() * 3.5;
      const brightness = 0.5 + Math.random() * 0.5;
      starColors.set([brightness, brightness * 0.84, 1], index * 3);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({ size: 0.017, vertexColors: true, transparent: true, opacity: 0.55 }),
    );
    scene.add(stars);

    let pointerX = 0;
    let pointerY = 0;
    let scrollProgress = 0;
    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.16;
      pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.1;
    };
    const onScroll = () => {
      const rect = container.getBoundingClientRect();
      scrollProgress = THREE.MathUtils.clamp((window.innerHeight - rect.top) / (window.innerHeight + rect.height), 0, 1);
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const resizeObserver = new ResizeObserver(() => {
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let visible = true;
    let pageVisible = !document.hidden;
    let animating = false;
    let elapsed = 0;
    const animate = (time: number) => {
      animating = false;
      elapsed = time * 0.001;
      if (!reducedMotion) {
        globe.rotation.y += 0.0017;
        globe.rotation.x += (pointerY - globe.rotation.x) * 0.014;
        globe.position.x += (pointerX + stageX - globe.position.x) * 0.016;
        globe.position.y += (pointerY + stageY - globe.position.y) * 0.016;
        globe.scale.setScalar(1 - scrollProgress * 0.055);
        core.rotation.z = Math.sin(elapsed * 0.35) * 0.035;
        core.position.y = stageY - 0.04 + Math.sin(elapsed * 0.8) * 0.035 - scrollProgress * 0.12;
        core.scale.setScalar(1 + Math.sin(elapsed * 1.2) * 0.018);
        hotels.forEach((hotel, index) => {
          hotel.rotation.y = Math.sin(elapsed * 0.32 + index) * 0.025;
        });
        routeMaterials.forEach((material, index) => {
          material.opacity = 0.24 + (Math.sin(elapsed * 1.8 + index * 0.7) + 1) * 0.12;
        });
        for (let index = 0; index < particleCount; index++) {
          const route = routeCurves[index % routeCurves.length];
          particleProgress[index] = (particleProgress[index] + 0.0014) % 1;
          const point = route.getPoint(particleProgress[index]);
          particlePositions.set([point.x, point.y, point.z], index * 3);
        }
        particleGeometry.attributes.position.needsUpdate = true;
        hotelCurves.forEach((curve, index) => {
          hotelParticleProgress[index] = (hotelParticleProgress[index] + 0.002) % 1;
          const point = curve.getPoint(hotelParticleProgress[index]);
          hotelParticlePositions.set([point.x, point.y, point.z], index * 3);
        });
        hotelParticleGeometry.attributes.position.needsUpdate = true;
        stars.rotation.z = Math.sin(elapsed * 0.08) * 0.008;
      }
      renderer.render(scene, camera);
      scheduleFrame();
    };

    function scheduleFrame() {
      if (!reducedMotion && visible && pageVisible && !animating) {
        animating = true;
        frameId = requestAnimationFrame(animate);
      }
    }
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) scheduleFrame();
      else {
        cancelAnimationFrame(frameId);
        animating = false;
      }
    });
    intersectionObserver.observe(container);
    const onVisibilityChange = () => {
      pageVisible = !document.hidden;
      if (pageVisible) scheduleFrame();
      else {
        cancelAnimationFrame(frameId);
        animating = false;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    container.dataset.sceneReady = 'true';
    container.dataset.sceneFallback = 'false';
    if (reducedMotion) renderer.render(scene, camera);
    else scheduleFrame();

    return () => {
      cancelAnimationFrame(frameId);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
          object.geometry.dispose();
          const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
          objectMaterials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      globeTexture.dispose();
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="hero-space-glow absolute inset-0" />
      <div className="hero-orbit hero-orbit-one absolute" />
      <div className="hero-orbit hero-orbit-two absolute" />
      <div
        ref={containerRef}
        className="absolute inset-0"
        data-scene-ready="false"
        data-scene-fallback="true"
      />
      <div className="hero-core-caption absolute z-10 text-center">
        <span className="mb-1 block text-[9px] text-[#D6D6FF] sm:text-[10px]">✦</span>
        <span className="block text-[11px] font-medium leading-tight text-white sm:text-sm">Vervotech<br />Intelligence</span>
      </div>
      <a className="hero-orbit-panel hero-panel-supplier absolute z-10" href="#workflow-section" aria-label="Explore supplier data workflow">
        <Layers3 className="hero-panel-icon" aria-hidden="true" />
        <span>Supplier<br />Data</span>
      </a>
      <a className="hero-orbit-panel hero-panel-hotel absolute z-10" href="#platform-section" aria-label="Explore hotel mapping">
        <Building2 className="hero-panel-icon" aria-hidden="true" />
        <span>Hotel<br />Mapping</span>
      </a>
      <a className="hero-orbit-panel hero-panel-room absolute z-10" href="#platform-section" aria-label="Explore room mapping">
        <BedDouble className="hero-panel-icon" aria-hidden="true" />
        <span>Room<br />Mapping</span>
      </a>
      <a className="hero-orbit-panel hero-panel-profit absolute z-10" href="#platform-section" aria-label="Explore Profit Maximizer">
        <ChartNoAxesColumnIncreasing className="hero-panel-icon" aria-hidden="true" />
        <span>Profit<br />Maximizer</span>
      </a>
      <a className="hero-orbit-panel hero-panel-distribution absolute z-10" href="#workflow-section" aria-label="Explore travel distribution">
        <Network className="hero-panel-icon" aria-hidden="true" />
        <span>Travel<br />Distribution</span>
      </a>
    </div>
  );
};
