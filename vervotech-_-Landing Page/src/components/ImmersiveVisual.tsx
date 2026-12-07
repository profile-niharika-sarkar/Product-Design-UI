import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type VisualScene = 'fragmented' | 'core' | 'hotel' | 'room' | 'analytics' | 'process' | 'capabilities' | 'portal';

interface ImmersiveVisualProps {
  scene: VisualScene;
  className?: string;
  label?: string;
}

const PURPLE = 0x6366f1;
const LAVENDER = 0xd6d6ff;
const SURFACE = 0x2e305f;

const makeMaterial = (color: number, opacity = 1, roughness = 0.4) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.35,
    transparent: opacity < 1,
    opacity,
    emissive: color,
    emissiveIntensity: 0.16,
  });

function addHotel(group: THREE.Group, scale = 1) {
  const bodyMaterial = makeMaterial(PURPLE);
  const roofMaterial = makeMaterial(LAVENDER);
  const windowMaterial = new THREE.MeshBasicMaterial({ color: 0xf3f4ff });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7 * scale, 1 * scale, 0.52 * scale), bodyMaterial);
  body.position.y = 0.5 * scale;
  group.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.78 * scale, 0.08 * scale, 0.58 * scale), roofMaterial);
  roof.position.y = 1.05 * scale;
  group.add(roof);
  for (let floor = 0; floor < 4; floor++) {
    for (let col = -1; col <= 1; col++) {
      const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.075 * scale, 0.09 * scale, 0.015 * scale), windowMaterial);
      windowMesh.position.set(col * 0.18 * scale, (0.18 + floor * 0.2) * scale, 0.27 * scale);
      group.add(windowMesh);
    }
  }
  return group;
}

function addConnection(scene: THREE.Scene, from: THREE.Vector3, to: THREE.Vector3, opacity = 0.45) {
  const material = new THREE.LineBasicMaterial({ color: LAVENDER, transparent: true, opacity });
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), material));
}

function buildScene(scene: THREE.Scene, mode: VisualScene, isMobile: boolean) {
  const animated: THREE.Object3D[] = [];
  const groups = new THREE.Group();
  scene.add(groups);
  const orbitMaterial = new THREE.MeshBasicMaterial({ color: PURPLE, transparent: true, opacity: 0.55 });

  if (mode === 'fragmented') {
    for (let i = 0; i < 13; i++) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.12 + Math.random() * 0.15, 0.12 + Math.random() * 0.15, 0.12 + Math.random() * 0.15),
        makeMaterial(i % 2 ? PURPLE : LAVENDER, 0.62),
      );
      mesh.position.set((Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 1.4);
      mesh.rotation.set(Math.random() * 1.5, Math.random() * 2, Math.random() * 1.5);
      groups.add(mesh);
      animated.push(mesh);
    }
    [-1, 0, 1].forEach((x) => {
      const hotel = addHotel(new THREE.Group(), 0.36);
      hotel.position.set(x * 1.3, -0.5 + (Math.abs(x) === 1 ? 0.18 : 0), 0.15);
      groups.add(hotel);
      animated.push(hotel);
    });
  } else if (mode === 'core') {
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 2), makeMaterial(PURPLE, 0.94, 0.22));
    groups.add(core);
    animated.push(core);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05 + i * 0.18, 0.012, 8, 120), orbitMaterial);
      ring.rotation.set(i * 0.7, i * 0.55, i * 0.4);
      groups.add(ring);
      animated.push(ring);
    }
    const count = isMobile ? 90 : 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.8 + Math.random() * 1.3;
      positions.set([Math.cos(angle) * radius, (Math.random() - 0.5) * 2.6, Math.sin(angle) * radius], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(geometry, new THREE.PointsMaterial({ color: LAVENDER, size: 0.035, transparent: true, opacity: 0.8 }));
    groups.add(particles);
    animated.push(particles);
  } else if (mode === 'hotel') {
    const hotel = addHotel(new THREE.Group(), 1.05);
    hotel.position.set(0, -0.55, 0);
    groups.add(hotel);
    animated.push(hotel);
    for (const [index, position] of [[-1.6, 0.75, 0], [1.55, 0.55, 0], [0.1, 1.65, -0.25]].entries()) {
      const [x, y, z] = position as number[];
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), makeMaterial(index === 1 ? LAVENDER : PURPLE));
      node.position.set(x, y, z);
      groups.add(node);
      animated.push(node);
      addConnection(scene, node.position, new THREE.Vector3(0, 0.1, 0));
    }
  } else if (mode === 'room') {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.65), makeMaterial(SURFACE));
    floor.position.y = -0.65;
    groups.add(floor);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.15, 0.08), makeMaterial(PURPLE, 0.6));
    backWall.position.set(0, -0.04, -0.78);
    groups.add(backWall);
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 1.55), makeMaterial(LAVENDER, 0.35));
    sideWall.position.set(-1.16, -0.04, 0);
    groups.add(sideWall);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.25, 0.72), makeMaterial(LAVENDER, 0.9));
    bed.position.set(0.25, -0.42, 0);
    groups.add(bed);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.08), makeMaterial(PURPLE));
    headboard.position.set(0.25, -0.2, -0.37);
    groups.add(headboard);
    const detailLayer = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.035, 1.4), makeMaterial(PURPLE, 0.6));
    detailLayer.position.set(0, 0.25, 0);
    groups.add(detailLayer);
    animated.push(detailLayer);
  } else if (mode === 'analytics') {
    const barMaterial = makeMaterial(PURPLE, 0.85);
    for (let i = 0; i < 7; i++) {
      const height = 0.45 + Math.abs(Math.sin(i * 0.8)) * 1.35;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, height, 0.18), i % 2 ? barMaterial : makeMaterial(LAVENDER, 0.85));
      bar.position.set((i - 3) * 0.34, (height - 1.5) / 2, 0);
      groups.add(bar);
      animated.push(bar);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.014, 8, 120), orbitMaterial);
    ring.rotation.set(0.85, 0.25, 0.4);
    groups.add(ring);
    animated.push(ring);
  } else if (mode === 'process') {
    const points = Array.from({ length: 6 }, (_, index) => new THREE.Vector3(-2.2 + index * 0.88, Math.sin(index * 1.2) * 0.5, 0));
    points.forEach((point, index) => {
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), makeMaterial(index === 2 ? LAVENDER : PURPLE));
      node.position.copy(point);
      groups.add(node);
      animated.push(node);
      if (index < points.length - 1) addConnection(scene, point, points[index + 1], 0.6);
    });
  } else if (mode === 'capabilities') {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const position = new THREE.Vector3(Math.cos(angle) * 1.45, Math.sin(angle) * 0.9, Math.sin(angle * 2) * 0.2);
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.19), makeMaterial(i % 2 ? LAVENDER : PURPLE));
      node.position.copy(position);
      groups.add(node);
      animated.push(node);
      addConnection(scene, position, new THREE.Vector3(0, 0, 0), 0.32);
    }
    const center = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), makeMaterial(PURPLE));
    groups.add(center);
    animated.push(center);
  } else if (mode === 'portal') {
    const portal = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.05 - i * 0.16, 0.035, 12, 100),
        new THREE.MeshBasicMaterial({ color: i === 1 ? LAVENDER : PURPLE, transparent: true, opacity: 0.7 - i * 0.1 }),
      );
      ring.scale.y = 1.42;
      ring.rotation.z = (i - 1) * 0.08;
      portal.add(ring);
      animated.push(ring);
    }
    const gateway = new THREE.Mesh(new THREE.CircleGeometry(0.8, 48), new THREE.MeshBasicMaterial({ color: PURPLE, transparent: true, opacity: 0.15, side: THREE.DoubleSide }));
    gateway.scale.y = 1.35;
    gateway.position.z = -0.04;
    portal.add(gateway);
    groups.add(portal);
    animated.push(portal);
  }

  return { groups, animated };
}

export const ImmersiveVisual: React.FC<ImmersiveVisualProps> = ({ scene: mode, className = '', label }) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let active = false;
    let disposed = false;
    let frameId = 0;
    let observer: IntersectionObserver | undefined;
    let renderer: THREE.WebGLRenderer | undefined;
    let scene: THREE.Scene | undefined;
    let group: THREE.Group | undefined;
    let animated: THREE.Object3D[] = [];
    let pointerX = 0;
    let pointerY = 0;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobile = window.matchMedia('(max-width: 767px)').matches;

    const start = () => {
      if (disposed || active || !host.clientWidth || !host.clientHeight) return;
      active = true;
      scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, host.clientWidth / host.clientHeight, 0.1, 50);
      camera.position.set(0, 0, mobile ? 7.5 : 6);
      const webgl = document.createElement('canvas').getContext('webgl2');
      const isSoftware = !webgl || /SwiftShader|llvmpipe|softpipe|Software/i.test(
        webgl.getExtension('WEBGL_debug_renderer_info')
          ? String(webgl.getParameter(webgl.getExtension('WEBGL_debug_renderer_info')!.UNMASKED_RENDERER_WEBGL))
          : '',
      );
      webgl?.getExtension('WEBGL_lose_context')?.loseContext();

      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isSoftware, powerPreference: 'low-power' });
      } catch {
        host.dataset.sceneFallback = 'true';
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : mobile ? 1.25 : 1.5));
      renderer.setSize(host.clientWidth, host.clientHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      host.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight(SURFACE, 1.7));
      const keyLight = new THREE.PointLight(LAVENDER, 32, 18);
      keyLight.position.set(3, 3, 4);
      scene.add(keyLight);
      const fillLight = new THREE.PointLight(PURPLE, 28, 16);
      fillLight.position.set(-3, -1, 2);
      scene.add(fillLight);
      const built = buildScene(scene, mode, mobile);
      group = built.groups;
      animated = built.animated;

      const resizeObserver = new ResizeObserver(() => {
        if (!renderer) return;
        const width = host.clientWidth;
        const height = host.clientHeight;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
      });
      resizeObserver.observe(host);
      const onPointerMove = (event: PointerEvent) => {
        const bounds = host.getBoundingClientRect();
        pointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.25;
        pointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.18;
      };
      host.addEventListener('pointermove', onPointerMove, { passive: true });

      let tick = 0;
      const render = () => {
        frameId = 0;
        if (!renderer || !scene || !group || disposed || !active) return;
        tick += 0.006;
        if (!reduceMotion) {
          group.rotation.y += (pointerX + Math.sin(tick * 0.35) * 0.0015 - group.rotation.y) * 0.018;
          group.rotation.x += (-pointerY + Math.sin(tick * 0.5) * 0.001 - group.rotation.x) * 0.018;
          animated.forEach((object, index) => {
            object.rotation.y += 0.002 + (index % 3) * 0.0007;
            if (mode === 'core' && object instanceof THREE.Mesh && object.geometry instanceof THREE.IcosahedronGeometry) {
              const pulse = 1 + Math.sin(tick * 1.5) * 0.025;
              object.scale.setScalar(pulse);
            }
          });
        }
        renderer.render(scene, camera);
        if (!reduceMotion) frameId = requestAnimationFrame(render);
      };
      render();

      const onVisibilityChange = () => {
        if (document.hidden) {
          active = false;
          cancelAnimationFrame(frameId);
          frameId = 0;
        } else if (host.isConnected && host.getBoundingClientRect().bottom > 0 && host.getBoundingClientRect().top < innerHeight) {
          active = true;
          render();
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);
      host.dataset.sceneFallback = 'false';

      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          active = true;
          if (!frameId && !reduceMotion) render();
        } else {
          active = false;
          cancelAnimationFrame(frameId);
          frameId = 0;
        }
      }, { rootMargin: '100px' });
      observer.observe(host);

      host.dataset.sceneReady = 'true';
      host.addEventListener('scene-dispose', () => {
        resizeObserver.disconnect();
        host.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }, { once: true });
    };

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        visibilityObserver.disconnect();
        start();
      }
    }, { rootMargin: '150px' });
    visibilityObserver.observe(host);

    return () => {
      disposed = true;
      active = false;
      cancelAnimationFrame(frameId);
      frameId = 0;
      observer?.disconnect();
      visibilityObserver.disconnect();
      host.dispatchEvent(new Event('scene-dispose'));
      group?.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      scene?.traverse((object) => {
        if (object instanceof THREE.Line) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer?.dispose();
      if (renderer?.domElement.parentElement === host) host.removeChild(renderer.domElement);
    };
  }, [mode]);

  return (
    <div
      ref={hostRef}
      className={`relative overflow-hidden ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.12),transparent_68%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,#080817_100%)]" />
    </div>
  );
};
