import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

type WatchFinish = 'champagne' | 'rose' | 'obsidian';

const FINISH_PRESETS: Record<
  WatchFinish,
  {
    label: string;
    swatch: string;
    caseColor: number;
    bezelColor: number;
    dialBg: string;
    dialAccent: string;
    strapColor: number;
  }
> = {
  champagne: {
    label: 'Champagne Gold',
    swatch: '#C6A66B',
    caseColor: 0xd9dce0,
    bezelColor: 0xd1af6e,
    dialBg: '#111216',
    dialAccent: '#D8B774',
    strapColor: 0xcbcdd2,
  },
  rose: {
    label: '18K Rose Gold',
    swatch: '#C88D74',
    caseColor: 0xd99b82,
    bezelColor: 0xd69478,
    dialBg: '#F6F1E6',
    dialAccent: '#9A654A',
    strapColor: 0x5c3624,
  },
  obsidian: {
    label: 'Obsidian Steel',
    swatch: '#1F2126',
    caseColor: 0x22252b,
    bezelColor: 0x181a1f,
    dialBg: '#0B0C0F',
    dialAccent: '#D4B26A',
    strapColor: 0x1b1d22,
  },
};

function createDialTexture(
  dialBg: string,
  dialAccent: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.48;

    // Sunray radial gradient
    const grad = ctx.createRadialGradient(cx * 0.85, cy * 0.8, 30, cx, cy, r);
    grad.addColorStop(0, dialBg);
    grad.addColorStop(0.7, dialBg);
    grad.addColorStop(1, '#050507');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle concentric guilloche rings
    ctx.strokeStyle = dialAccent;
    ctx.globalAlpha = 0.16;
    for (let ring = r * 0.35; ring < r * 0.92; ring += 18) {
      ctx.beginPath();
      ctx.arc(cx, cy, ring, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Outer minute track
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const inner = isHour ? r * 0.83 : r * 0.88;
      const outer = r * 0.93;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
      ctx.strokeStyle = dialAccent;
      ctx.lineWidth = isHour ? 4 : 1.5;
      ctx.stroke();
    }

    // Sub-dials at 9, 6, 3 (or 12, 9, 6)
    const subDials = [
      { x: cx - r * 0.38, y: cy },
      { x: cx, y: cy + r * 0.38 },
      { x: cx + r * 0.38, y: cy },
    ];
    subDials.forEach((sd) => {
      ctx.beginPath();
      ctx.arc(sd.x, sd.y, r * 0.21, 0, Math.PI * 2);
      ctx.strokeStyle = dialAccent;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      for (let t = 0; t < 12; t++) {
        const a = (t / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(
          sd.x + Math.cos(a) * r * 0.15,
          sd.y + Math.sin(a) * r * 0.15,
        );
        ctx.lineTo(
          sd.x + Math.cos(a) * r * 0.19,
          sd.y + Math.sin(a) * r * 0.19,
        );
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });

    // Brand typography on dial
    ctx.fillStyle = dialAccent;
    ctx.textAlign = 'center';
    ctx.font = '600 38px Georgia, serif';
    ctx.fillText('MY WATCH', cx, cy - r * 0.34);

    ctx.font = '500 18px sans-serif';
    ctx.globalAlpha = 0.82;
    ctx.fillText('CHRONOGRAPH · GENÈVE', cx, cy - r * 0.24);
    ctx.font = '500 15px sans-serif';
    ctx.fillText('AUTOMATIC', cx, cy + r * 0.72);
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function HeroWatch3D({ fallbackImage }: { fallbackImage: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [finish, setFinish] = useState<WatchFinish>('champagne');
  const [contextLost, setContextLost] = useState(false);
  const finishRef = useRef<WatchFinish>('champagne');
  const resetCameraFnRef = useRef<(() => void) | null>(null);
  const applyFinishFnRef = useRef<((f: WatchFinish) => void) | null>(null);

  useEffect(() => {
    finishRef.current = finish;
    applyFinishFnRef.current?.(finish);
  }, [finish]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    // Detect Software WebGL cleanly via GPU renderer string
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 520;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();

    // Studio environment reflection for realistic gold & brushed steel
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    const defaultCamPos = new THREE.Vector3(0.4, 0.55, 5.4);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI * 0.25;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.target.set(0, 0, 0);

    // Balanced 3-point studio lighting
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xe8dfd1, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.1);
    keyLight.position.set(4, 6, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe2c385, 1.35);
    rimLight.position.set(-4.5, 2.5, -3.5);
    scene.add(rimLight);

    // Track disposable resources cleanly
    const disposables: { dispose: () => void }[] = [envTex];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    // Composite Luxury Watch Group (12+ mechanical parts)
    const watchGroup = new THREE.Group();
    watchGroup.rotation.set(0.2, -0.35, 0.05);
    scene.add(watchGroup);

    const preset = FINISH_PRESETS[finishRef.current];
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const caseMaterial = track(
      new THREE.MeshPhysicalMaterial({
        color: preset.caseColor,
        metalness: 0.94,
        roughness: 0.18,
        anisotropy: 0.85,
        clearcoat: 0.3,
      }),
    );

    const bezelMaterial = track(
      new THREE.MeshPhysicalMaterial({
        color: preset.bezelColor,
        metalness: 0.96,
        roughness: 0.14,
        anisotropy: 0.8,
        clearcoat: 0.5,
      }),
    );

    const strapMaterial = track(
      new THREE.MeshPhysicalMaterial({
        color: preset.strapColor,
        metalness: finishRef.current === 'rose' ? 0.12 : 0.86,
        roughness: finishRef.current === 'rose' ? 0.58 : 0.24,
      }),
    );

    const goldAccentMaterial = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xd6b46f,
        metalness: 0.96,
        roughness: 0.14,
        clearcoat: 0.4,
      }),
    );

    let dialTex = track(
      createDialTexture(preset.dialBg, preset.dialAccent, maxAniso),
    );
    const dialMaterial = track(
      new THREE.MeshStandardMaterial({
        map: dialTex,
        roughness: 0.35,
        metalness: 0.25,
      }),
    );

    // 1. Sculpted Case Body (LatheGeometry rotated to face +Z)
    const caseProfile = [
      new THREE.Vector2(0, -0.22),
      new THREE.Vector2(1.02, -0.22),
      new THREE.Vector2(1.18, -0.14),
      new THREE.Vector2(1.22, 0.0),
      new THREE.Vector2(1.2, 0.14),
      new THREE.Vector2(1.12, 0.19),
      new THREE.Vector2(1.02, 0.19),
      new THREE.Vector2(1.02, 0.08),
    ];
    const caseGeo = track(new THREE.LatheGeometry(caseProfile, 64));
    caseGeo.rotateX(Math.PI / 2);
    const caseMesh = new THREE.Mesh(caseGeo, caseMaterial);
    caseMesh.castShadow = !isSoftwareGl;
    watchGroup.add(caseMesh);

    // 2. Chamfered Bezel Ring
    const bezelProfile = [
      new THREE.Vector2(0.96, 0.14),
      new THREE.Vector2(1.16, 0.14),
      new THREE.Vector2(1.13, 0.24),
      new THREE.Vector2(1.0, 0.27),
      new THREE.Vector2(0.96, 0.22),
    ];
    const bezelGeo = track(new THREE.LatheGeometry(bezelProfile, 64));
    bezelGeo.rotateX(Math.PI / 2);
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMaterial);
    bezelMesh.castShadow = !isSoftwareGl;
    watchGroup.add(bezelMesh);

    // 3. Sunray Dial Face
    const dialGeo = track(new THREE.CylinderGeometry(0.98, 0.98, 0.03, 64));
    dialGeo.rotateX(Math.PI / 2);
    const dialMesh = new THREE.Mesh(dialGeo, dialMaterial);
    dialMesh.position.z = 0.09;
    watchGroup.add(dialMesh);

    // 4. Instanced Metallic Hour Markers (12 indices)
    const markerGeo = track(new THREE.BoxGeometry(0.038, 0.13, 0.025));
    const markers = new THREE.InstancedMesh(markerGeo, goldAccentMaterial, 12);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const radius = 0.81;
      dummy.position.set(Math.sin(a) * radius, Math.cos(a) * radius, 0.12);
      dummy.rotation.set(0, 0, -a);
      dummy.scale.set(i % 3 === 0 ? 1.35 : 1, i % 3 === 0 ? 1.15 : 1, 1);
      dummy.updateMatrix();
      markers.setMatrixAt(i, dummy.matrix);
    }
    markers.instanceMatrix.needsUpdate = true;
    markers.computeBoundingSphere();
    watchGroup.add(markers);

    // 5. Hour, Minute, Second Hands & Center Cap
    const hourPivot = new THREE.Group();
    hourPivot.position.z = 0.145;
    const hourGeo = track(new THREE.BoxGeometry(0.045, 0.48, 0.015));
    hourGeo.translate(0, 0.19, 0);
    hourPivot.add(new THREE.Mesh(hourGeo, goldAccentMaterial));
    watchGroup.add(hourPivot);

    const minutePivot = new THREE.Group();
    minutePivot.position.z = 0.165;
    const minGeo = track(new THREE.BoxGeometry(0.032, 0.72, 0.014));
    minGeo.translate(0, 0.3, 0);
    minutePivot.add(new THREE.Mesh(minGeo, goldAccentMaterial));
    watchGroup.add(minutePivot);

    const secondPivot = new THREE.Group();
    secondPivot.position.z = 0.185;
    const secGeo = track(new THREE.BoxGeometry(0.014, 0.82, 0.01));
    secGeo.translate(0, 0.29, 0);
    secondPivot.add(new THREE.Mesh(secGeo, goldAccentMaterial));
    watchGroup.add(secondPivot);

    const capGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.055, 24));
    capGeo.rotateX(Math.PI / 2);
    const capMesh = new THREE.Mesh(capGeo, goldAccentMaterial);
    capMesh.position.z = 0.17;
    watchGroup.add(capMesh);

    // 6. Optical Sapphire Crystal Dome
    const crystalGeo = track(new THREE.CylinderGeometry(0.97, 0.97, 0.04, 64));
    crystalGeo.rotateX(Math.PI / 2);
    const crystalMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0,
        roughness: 0.04,
        transmission: isSoftwareGl ? 0 : 0.92,
        transparent: true,
        opacity: isSoftwareGl ? 0.18 : 1,
        ior: 1.77,
        thickness: 0.25,
        clearcoat: 1,
        depthWrite: false,
      }),
    );
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    crystalMesh.position.z = 0.235;
    crystalMesh.renderOrder = 5;
    watchGroup.add(crystalMesh);

    // 7. Four Sculpted Lugs (ExtrudeGeometry)
    const lugShape = new THREE.Shape();
    lugShape.moveTo(0, 0);
    lugShape.lineTo(0.24, 0);
    lugShape.lineTo(0.18, 0.56);
    lugShape.lineTo(0.04, 0.56);
    lugShape.closePath();
    const lugGeo = track(
      new THREE.ExtrudeGeometry(lugShape, {
        depth: 0.22,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.025,
        bevelThickness: 0.025,
      }),
    );
    lugGeo.center();

    const lugPositions: [number, number, number, number][] = [
      [-0.64, 1.24, -0.03, 0.06],
      [0.64, 1.24, -0.03, -0.06],
      [-0.64, -1.24, -0.03, Math.PI - 0.06],
      [0.64, -1.24, -0.03, Math.PI + 0.06],
    ];
    lugPositions.forEach(([x, y, z, rz]) => {
      const lug = new THREE.Mesh(lugGeo, caseMaterial);
      lug.position.set(x, y, z);
      lug.rotation.z = rz;
      lug.castShadow = !isSoftwareGl;
      watchGroup.add(lug);
    });

    // 8. Winding Crown & Chronograph Pushers
    const crownGeo = track(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 24));
    crownGeo.rotateZ(Math.PI / 2);
    const crownMesh = new THREE.Mesh(crownGeo, bezelMaterial);
    crownMesh.position.set(1.27, 0, -0.02);
    watchGroup.add(crownMesh);

    const pusherGeo = track(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 20));
    pusherGeo.rotateZ(Math.PI / 2);
    [0.45, -0.45].forEach((py) => {
      const p = new THREE.Mesh(pusherGeo, bezelMaterial);
      const angle = Math.atan2(py, 1.2);
      p.position.set(Math.cos(angle) * 1.24, Math.sin(angle) * 1.24, -0.02);
      p.rotation.z = angle;
      watchGroup.add(p);
    });

    // 9. Articulated Bracelet / Strap Links wrapping top & bottom
    const linkGeo = track(new THREE.BoxGeometry(0.92, 0.24, 0.12));
    const centerLinkGeo = track(new THREE.BoxGeometry(0.36, 0.245, 0.13));
    for (const dir of [1, -1]) {
      for (let i = 0; i < 6; i++) {
        const angle = (i * 0.22 + 0.16) * dir;
        const radius = 1.26;
        const y = Math.sin(angle + (dir > 0 ? Math.PI / 2 - 0.18 : -Math.PI / 2 + 0.18));
        const z = -Math.pow(i * 0.22, 1.35) * 0.65 - 0.05;
        const yOffset = dir * (1.28 + i * 0.22);

        const outerLink = new THREE.Mesh(linkGeo, strapMaterial);
        outerLink.position.set(0, yOffset - y * 0.02, z);
        outerLink.rotation.x = dir * i * 0.22;
        outerLink.castShadow = !isSoftwareGl;
        watchGroup.add(outerLink);

        const midLink = new THREE.Mesh(centerLinkGeo, bezelMaterial);
        midLink.position.copy(outerLink.position);
        midLink.rotation.copy(outerLink.rotation);
        watchGroup.add(midLink);
        void radius;
      }
    }

    // 10. Soft Studio Contact Shadow Plane beneath Watch
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 120);
      sGrad.addColorStop(0, 'rgba(17, 17, 17, 0.26)');
      sGrad.addColorStop(0.6, 'rgba(17, 17, 17, 0.08)');
      sGrad.addColorStop(1, 'rgba(17, 17, 17, 0)');
      sCtx.fillStyle = sGrad;
      sCtx.fillRect(0, 0, 256, 256);
    }
    const shadowTex = track(new THREE.CanvasTexture(shadowCanvas));
    const shadowPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(3.8, 3.8)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -2.15, 0);
    scene.add(shadowPlane);

    // Finish switcher callback (updates materials cleanly without rebuilding WebGL context)
    applyFinishFnRef.current = (nextFinish: WatchFinish) => {
      const p = FINISH_PRESETS[nextFinish];
      caseMaterial.color.setHex(p.caseColor);
      bezelMaterial.color.setHex(p.bezelColor);
      strapMaterial.color.setHex(p.strapColor);
      strapMaterial.metalness = nextFinish === 'rose' ? 0.12 : 0.86;
      strapMaterial.roughness = nextFinish === 'rose' ? 0.58 : 0.24;

      const nextTex = createDialTexture(p.dialBg, p.dialAccent, maxAniso);
      dialTex.dispose();
      dialTex = nextTex;
      disposables.push(nextTex);
      dialMaterial.map = nextTex;
      dialMaterial.needsUpdate = true;
    };

    let resettingCamera = false;
    resetCameraFnRef.current = () => {
      resettingCamera = true;
    };

    const onControlStart = () => {
      resettingCamera = false;
    };
    controls.addEventListener('start', onControlStart);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateScene() {
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Real-time horological hands
      const now = new Date();
      const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
      const minutes = now.getMinutes() + seconds / 60;
      const hours = (now.getHours() % 12) + minutes / 60;

      secondPivot.rotation.z = -(seconds / 60) * Math.PI * 2;
      minutePivot.rotation.z = -(minutes / 60) * Math.PI * 2;
      hourPivot.rotation.z = -(hours / 12) * Math.PI * 2;

      if (!prefersReducedMotion) {
        // Gentle vertical-axis luxury rotation + floating presentation
        watchGroup.rotation.y += delta * 0.28;
        watchGroup.position.y = Math.sin(elapsed * 1.4) * 0.08;
      }

      if (resettingCamera) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          defaultCamPos.x,
          6,
          delta,
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          defaultCamPos.y,
          6,
          delta,
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          defaultCamPos.z,
          6,
          delta,
        );
        if (camera.position.distanceTo(defaultCamPos) < 0.015) {
          camera.position.copy(defaultCamPos);
          resettingCamera = false;
        }
      }

      controls.update();
    }

    function tick() {
      if (disposed) return;
      updateScene();
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // Ignore disposal errors
        }
      });
      renderer.dispose();
    };
  }, []);

  if (contextLost) {
    return (
      <div className="relative w-full h-full min-h-[420px] rounded-3xl overflow-hidden bg-[#F8F7F3] border border-[#111111]/8">
        <img
          src={fallbackImage}
          alt="MY WATCH Flagship Timepiece"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-[430px] sm:h-[500px] lg:h-[560px] rounded-3xl bg-gradient-to-b from-[#FAF9F5] to-[#F2EFE8] border border-[#111111]/8 overflow-hidden select-none">
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        aria-label="Interactive 3D rotating luxury wristwatch"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Unified Bottom Finish & Camera Dock (zero side-panel occlusion) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-white/95 border border-[#111111]/10 rounded-full px-3 py-1.5 shadow-sm max-w-[92%]">
        {(Object.keys(FINISH_PRESETS) as WatchFinish[]).map((key) => {
          const item = FINISH_PRESETS[key];
          const active = finish === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFinish(key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#111111] text-white'
                  : 'text-[#5C5C5C] hover:text-[#111111]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                style={{ backgroundColor: item.swatch }}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}

        <span className="w-px h-4 bg-[#111111]/12 mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={() => resetCameraFnRef.current?.()}
          aria-label="Reset 3D camera view"
          title="Reset camera"
          className="p-1.5 rounded-full text-[#5C5C5C] hover:text-[#111111] hover:bg-[#F8F7F3] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
