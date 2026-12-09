import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface FragmentState {
  home: THREE.Vector3;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  rotation: THREE.Euler;
  spin: THREE.Vector3;
  scale: THREE.Vector3;
  phase: number;
  outward: THREE.Vector3;
}

function smoothstep(start: number, end: number, value: number): number {
  const t = THREE.MathUtils.clamp((value - start) / (end - start), 0, 1);
  return t * t * (3 - 2 * t);
}

function pointInTriangle(
  point: THREE.Vector2,
  a: THREE.Vector2,
  b: THREE.Vector2,
  c: THREE.Vector2
): boolean {
  const ab = b.clone().sub(a);
  const ac = c.clone().sub(a);
  const ap = point.clone().sub(a);
  const d1 = ab.cross(ap);
  const d2 = ab.cross(ac);
  if (d1 * d2 < 0) return false;
  const bc = c.clone().sub(b);
  const bp = point.clone().sub(b);
  const d3 = bc.cross(bp);
  if (d3 * d2 < 0) return false;
  const ca = a.clone().sub(c);
  const cp = point.clone().sub(c);
  return ca.cross(cp) * d2 >= 0;
}

function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function PrismAnimation() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-5, 5, 3, -3, 0.1, 40);
    camera.position.set(0, 0, 12);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = environment;

    scene.add(new THREE.HemisphereLight(0xddeeff, 0x27324a, 1.5));
    const keyLight = new THREE.DirectionalLight(0xeaf8ff, 3);
    keyLight.position.set(-3, 5, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x82aaff, 1.2);
    rimLight.position.set(5, -2, 5);
    scene.add(rimLight);

    const prism = new THREE.Group();
    prism.position.set(0.15, 0.05, 0);
    scene.add(prism);

    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xcce6f5,
      metalness: 0,
      roughness: 0.08,
      transmission: 0.72,
      thickness: 0.65,
      ior: 1.48,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
      envMapIntensity: 1.2,
    });

    const edgeMaterial = new THREE.LineBasicMaterial({
      color: 0xeaf8ff,
      transparent: true,
      opacity: 0.78,
      depthTest: true,
    });

    function extrudedTriangle(
      points: THREE.Vector2[],
      material: THREE.MeshPhysicalMaterial
    ): THREE.Mesh {
      const shape = new THREE.Shape();
      shape.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i += 1) shape.lineTo(points[i].x, points[i].y);
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.38,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.035,
        bevelThickness: 0.025,
        curveSegments: 1,
      });
      geometry.translate(0, 0, -0.19);
      return new THREE.Mesh(geometry, material);
    }

    const apex = new THREE.Vector2(0, 2.35);
    const left = new THREE.Vector2(-2.45, -1.55);
    const right = new THREE.Vector2(2.45, -1.55);
    const baseCenter = new THREE.Vector2(0, -0.7);

    const leftPanel = extrudedTriangle([apex, left, baseCenter], glassMaterial);
    leftPanel.position.z = -0.02;
    prism.add(leftPanel);

    const rightPanel = extrudedTriangle([apex, baseCenter, right], glassMaterial.clone());
    rightPanel.position.z = -0.02;
    prism.add(rightPanel);

    const bottomPanel = extrudedTriangle([left, right, baseCenter], glassMaterial.clone());
    bottomPanel.position.z = -0.04;
    prism.add(bottomPanel);

    const outerEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(leftPanel.geometry, 18),
      edgeMaterial
    );
    outerEdges.position.z = 0.21;
    prism.add(outerEdges);
    const rightEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(rightPanel.geometry, 18),
      edgeMaterial.clone()
    );
    rightEdges.position.z = 0.21;
    prism.add(rightEdges);
    const bottomEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(bottomPanel.geometry, 18),
      edgeMaterial.clone()
    );
    bottomEdges.position.z = 0.19;
    prism.add(bottomEdges);

    function addFacetLine(a: THREE.Vector3, b: THREE.Vector3, opacity = 0.58): THREE.Mesh {
      const direction = b.clone().sub(a);
      const length = direction.length();
      const geometry = new THREE.CylinderGeometry(0.018, 0.018, length, 8);
      geometry.rotateZ(Math.PI / 2);
      const material = new THREE.MeshPhysicalMaterial({
        color: 0xd9effa,
        roughness: 0.12,
        transmission: 0.7,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      const line = new THREE.Mesh(geometry, material);
      line.position.copy(a).add(b).multiplyScalar(0.5);
      line.lookAt(b);
      return line;
    }

    const facets = new THREE.Group();
    facets.add(addFacetLine(new THREE.Vector3(-2.38, -1.48, 0.24), new THREE.Vector3(0, -0.68, 0.24)));
    facets.add(addFacetLine(new THREE.Vector3(0, 2.28, 0.24), new THREE.Vector3(0, -0.68, 0.24)));
    facets.add(addFacetLine(new THREE.Vector3(2.38, -1.48, 0.24), new THREE.Vector3(0, -0.68, 0.24)));
    facets.add(addFacetLine(new THREE.Vector3(-2.38, -1.48, 0.24), new THREE.Vector3(2.38, -1.48, 0.24), 0.42));
    prism.add(facets);

    const crackMaterial = new THREE.LineBasicMaterial({
      color: 0xbbeaff,
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    const crackLines: THREE.LineSegments[] = [];
    for (let i = 0; i < 18; i += 1) {
      const angle = (i / 18) * Math.PI * 2;
      const length = 0.28 + (i % 4) * 0.09;
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(1.45, -0.55, 0.48),
        new THREE.Vector3(
          1.45 + Math.cos(angle) * length,
          -0.55 + Math.sin(angle) * length,
          0.48
        ),
      ]);
      const line = new THREE.LineSegments(geometry, crackMaterial.clone());
      prism.add(line);
      crackLines.push(line);
    }

    const beamMaterial = new THREE.MeshBasicMaterial({
      color: 0xdff8ff,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
    });
    const beamCore = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.025, 0.018), beamMaterial);
    beamCore.position.set(-4.15, 0.02, 0.7);
    beamCore.scale.x = 0;
    scene.add(beamCore);
    const beamGlow = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.16, 0.01),
      new THREE.MeshBasicMaterial({
        color: 0x91dfff,
        transparent: true,
        opacity: 0.16,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      })
    );
    beamGlow.position.copy(beamCore.position);
    beamGlow.scale.x = 0;
    scene.add(beamGlow);

    const spectrumColors = [0xff3155, 0xff9138, 0xffe45c, 0x55d78a, 0x55d9ef, 0x4f7cff, 0x9b62ff];
    const rainbowLines: THREE.Mesh[] = [];
    for (let i = 0; i < spectrumColors.length; i += 1) {
      const vertical = (i - (spectrumColors.length - 1) / 2) * 0.115;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.2, -0.55 + vertical * 0.25, 0.45),
        new THREE.Vector3(2.2, -0.42 + vertical * 0.75, 0.35),
        new THREE.Vector3(3.3, -0.05 + vertical * 1.15, 0.25),
        new THREE.Vector3(4.9, 0.42 + vertical * 1.35, 0.2),
      ]);
      const geometry = new THREE.TubeGeometry(curve, 28, 0.018, 6, false);
      const material = new THREE.MeshBasicMaterial({
        color: spectrumColors[i],
        transparent: true,
        opacity: 0.8,
        depthTest: false,
        blending: THREE.NormalBlending,
      });
      const band = new THREE.Mesh(geometry, material);
      band.scale.x = 0.001;
      band.visible = false;
      scene.add(band);
      rainbowLines.push(band);
    }

    const fragmentCount = 360;
    const random = seededRandom(20261209);
    const fragmentStates: FragmentState[] = [];
    const fragmentGeometry = new THREE.DodecahedronGeometry(0.11, 0);
    const fragmentMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xcceaf8,
      roughness: 0.09,
      metalness: 0,
      transmission: 0.58,
      thickness: 0.22,
      ior: 1.46,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      envMapIntensity: 1.35,
      side: THREE.DoubleSide,
    });
    const fragments = new THREE.InstancedMesh(fragmentGeometry, fragmentMaterial, fragmentCount);
    fragments.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    fragments.visible = false;
    prism.add(fragments);

    const triangleA = new THREE.Vector2(0.1, 2.25);
    const triangleB = new THREE.Vector2(0.25, -1.42);
    const triangleC = new THREE.Vector2(2.35, -1.42);

    for (let i = 0; i < fragmentCount; i += 1) {
      let x = 0;
      let y = 0;
      for (let attempt = 0; attempt < 30; attempt += 1) {
        x = 0.05 + random() * 2.38;
        y = -1.48 + random() * 3.72;
        if (pointInTriangle(new THREE.Vector2(x, y), triangleA, triangleB, triangleC)) break;
      }
      const z = (random() - 0.5) * 0.32;
      const home = new THREE.Vector3(x, y, z);
      const outward = home.clone().sub(new THREE.Vector3(1.25, -0.45, 0)).normalize();
      outward.z += (random() - 0.5) * 0.35;
      outward.normalize();
      const size = 0.55 + random() * 0.75;
      fragmentStates.push({
        home,
        position: home.clone(),
        velocity: new THREE.Vector3(),
        rotation: new THREE.Euler(random() * 2.2, random() * 2.2, random() * 2.2),
        spin: new THREE.Vector3(
          (random() - 0.5) * 0.16,
          (random() - 0.5) * 0.16,
          (random() - 0.5) * 0.16
        ),
        scale: new THREE.Vector3(size, size * (0.72 + random() * 0.5), size * (0.7 + random() * 0.45)),
        phase: random() * Math.PI * 2,
        outward,
      });
      const hueMix = i % 24 === 0 ? 0.12 : 0;
      fragments.setColorAt(i, new THREE.Color().setHSL(0.54 + hueMix, 0.28 + random() * 0.22, 0.78));
    }
    fragments.instanceColor!.needsUpdate = true;

    const pointer = new THREE.Vector2(-100, -100);
    let pointerInside = false;
    let pointerWorld = new THREE.Vector3();
    let frustumHeight = 6;
    let frustumWidth = 10;

    const updatePointer = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      ) {
        pointerInside = false;
        pointer.set(-100, -100);
        return;
      }
      pointerInside = true;
      const nx = (event.clientX - rect.left) / rect.width;
      const ny = (event.clientY - rect.top) / rect.height;
      pointer.set(nx, ny);
      pointerWorld.set(
        (nx - 0.5) * frustumWidth,
        (0.5 - ny) * frustumHeight,
        0.8
      );
    };

    const clearPointer = () => {
      pointerInside = false;
      pointer.set(-100, -100);
    };

    window.addEventListener('pointermove', updatePointer, { passive: true });
    window.addEventListener('pointerleave', clearPointer);

    const startTime = performance.now() / 1000;
    let previousTime = startTime;
    let animationFrame = 0;

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      renderer.setSize(width, height, false);

      const aspect = width / height;
      frustumHeight = 6;
      frustumWidth = frustumHeight * aspect;
      camera.left = -frustumWidth / 2;
      camera.right = frustumWidth / 2;
      camera.top = frustumHeight / 2;
      camera.bottom = -frustumHeight / 2;
      camera.updateProjectionMatrix();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const deltaLimit = 0.033;

    const animate = () => {
      if (document.hidden) {
        animationFrame = window.requestAnimationFrame(animate);
        return;
      }

      const nowSeconds = performance.now() / 1000;
      const rawDelta = Math.min(Math.max(nowSeconds - previousTime, 0), deltaLimit);
      previousTime = nowSeconds;
      const elapsed = reducedMotion ? 3.4 : nowSeconds - startTime;

      const beamProgress = smoothstep(0.28, 1.08, elapsed);
      beamCore.scale.x = beamProgress;
      beamGlow.scale.x = beamProgress;
      beamCore.visible = elapsed < 1.55;
      beamGlow.visible = elapsed < 1.55;

      const rainbowProgress = smoothstep(1.05, 2.15, elapsed);
      for (let i = 0; i < rainbowLines.length; i += 1) {
        const bandDelay = i * 0.018;
        const lineProgress = smoothstep(1.05 + bandDelay, 2.05 + bandDelay, elapsed);
        rainbowLines[i].visible = lineProgress > 0;
        rainbowLines[i].scale.x = Math.max(0.001, lineProgress);
        const material = rainbowLines[i].material as THREE.MeshBasicMaterial;
        material.opacity = 0.45 + lineProgress * 0.38;
      }

      const fracture = smoothstep(1.55, 2.72, elapsed);
      const rightMaterials = [
        (rightPanel.material as THREE.MeshPhysicalMaterial),
      ];
      rightMaterials[0].opacity = 0.38 * (1 - fracture);
      rightEdges.material.opacity = 0.78 * (1 - fracture);
      (rightEdges.material as THREE.LineBasicMaterial).opacity *= 1;

      for (const line of crackLines) {
        (line.material as THREE.LineBasicMaterial).opacity = smoothstep(1.55, 2.12, elapsed) * (1 - fracture * 0.85);
      }

      fragments.visible = elapsed >= 1.72;
      fragments.material.opacity = 0.72 * smoothstep(1.72, 2.42, elapsed);

      const now = elapsed;
      for (let i = 0; i < fragmentCount; i += 1) {
        const state = fragmentStates[i];
        const floatX = Math.sin(now * 0.65 + state.phase) * 0.018;
        const floatY = Math.cos(now * 0.52 + state.phase * 1.3) * 0.022;
        const floatZ = Math.sin(now * 0.45 + state.phase * 0.7) * 0.012;
        let target = state.home.clone();
        target.x += floatX;
        target.y += floatY;
        target.z += floatZ;

        target.addScaledVector(state.outward, fracture * (0.02 + (i % 5) * 0.012));

        if (pointerInside) {
          const dx = state.position.x - pointerWorld.x;
          const dy = state.position.y - pointerWorld.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const radius = 1.18;
          if (distance < radius) {
            const strength = (1 - distance / radius) * (1 - distance / radius);
            const safeDistance = Math.max(distance, 0.12);
            target.x += (dx / safeDistance) * strength * 0.48;
            target.y += (dy / safeDistance) * strength * 0.48;
            target.z += strength * 0.12;
          }
        }

        state.velocity.addScaledVector(target.sub(state.position), 38 * rawDelta);
        state.velocity.multiplyScalar(Math.pow(0.72, rawDelta * 60));
        state.position.addScaledVector(state.velocity, rawDelta);

        state.rotation.x += state.spin.x * rawDelta * (0.25 + fracture);
        state.rotation.y += state.spin.y * rawDelta * (0.25 + fracture);
        state.rotation.z += state.spin.z * rawDelta * (0.25 + fracture);

        quaternion.setFromEuler(state.rotation);
        scale.copy(state.scale);
        matrix.compose(state.position, quaternion, scale);
        fragments.setMatrixAt(i, matrix);
      }
      fragments.instanceMatrix.needsUpdate = true;

      prism.rotation.y = reducedMotion ? 0 : Math.sin(now * 0.18) * 0.008;
      prism.rotation.x = reducedMotion ? 0 : Math.sin(now * 0.14) * 0.004;

      renderer.render(scene, camera);
      if (!reducedMotion) animationFrame = window.requestAnimationFrame(animate);
    };

    if (reducedMotion) {
      animate();
    } else {
      animationFrame = window.requestAnimationFrame(animate);
    }

    return () => {
      window.removeEventListener('pointermove', updatePointer);
      window.removeEventListener('pointerleave', clearPointer);
      resizeObserver.disconnect();
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of materials) material.dispose();
        }
      });
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={hostRef} className="hm-prism-animation" aria-hidden="true">
      <canvas ref={canvasRef} className="hm-prism-animation__canvas" />
    </div>
  );
}
