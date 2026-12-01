import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Camera, Layers, RefreshCw, Upload } from 'lucide-react';
import { api } from '../lib/api';
import type { MediaAsset } from '../types';

type DemoProductId = 'flacon' | 'watch' | 'speaker';

interface Studio3DStageProps {
  primaryHex: string;
  accentHex: string;
  neutralDarkHex: string;
  uploadedModelUrl: string | null;
  uploadedModelLabel?: string | null;
  onModelUploaded: (asset: MediaAsset) => void;
  onHeroCaptured: (asset: MediaAsset) => void;
  onTurntablePackCaptured: (hero: MediaAsset, angles: MediaAsset[]) => void;
  onError: (msg: string) => void;
}

function buildDemoProduct(type: DemoProductId, primaryHex: string, accentHex: string): THREE.Group {
  const group = new THREE.Group();
  const primaryCol = new THREE.Color(primaryHex || '#C8A45D');
  const accentCol = new THREE.Color(accentHex || '#F59E0B');

  const metalAccent = new THREE.MeshStandardMaterial({
    color: primaryCol,
    metalness: 0.88,
    roughness: 0.18,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1a1c22'),
    metalness: 0.72,
    roughness: 0.26,
  });

  if (type === 'flacon') {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f5efe2'),
      metalness: 0.05,
      roughness: 0.06,
      transmission: 0.72,
      thickness: 1.2,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });
    const liquidMat = new THREE.MeshStandardMaterial({
      color: primaryCol.clone().lerp(new THREE.Color('#d97706'), 0.35),
      metalness: 0.15,
      roughness: 0.15,
      transparent: true,
      opacity: 0.88,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.85, 0.76), glassMat);
    body.position.y = 0.96;
    group.add(body);

    const liquid = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.46, 0.56), liquidMat);
    liquid.position.y = 0.92;
    group.add(liquid);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.24, 32), metalAccent);
    collar.position.y = 2.0;
    group.add(collar);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.56, 32), darkMetal);
    cap.position.y = 2.38;
    group.add(cap);

    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.025, 16, 48), metalAccent);
    capRing.rotation.x = Math.PI / 2;
    capRing.position.y = 2.64;
    group.add(capRing);

    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.92, 0.04),
      new THREE.MeshStandardMaterial({ color: new THREE.Color('#f7f4ee'), roughness: 0.45, metalness: 0.05 })
    );
    plaque.position.set(0, 1.0, 0.39);
    group.add(plaque);

    const plaqueBorder = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.96, 0.02), metalAccent);
    plaqueBorder.position.set(0, 1.0, 0.375);
    group.add(plaqueBorder);

    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.02), metalAccent);
    emblem.position.set(0, 1.15, 0.415);
    group.add(emblem);
    const subBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.02), darkMetal);
    subBar.position.set(0, 0.92, 0.415);
    group.add(subBar);
  } else if (type === 'watch') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.18, 48), darkMetal);
    stand.position.y = 0.09;
    group.add(stand);

    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 0.42, 36),
      new THREE.MeshStandardMaterial({ color: new THREE.Color('#13151a'), roughness: 0.85, metalness: 0.05 })
    );
    cushion.rotation.z = Math.PI / 2;
    cushion.position.set(0, 1.18, -0.15);
    group.add(cushion);

    const watchCase = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.76, 0.28, 48), darkMetal);
    watchCase.rotation.x = Math.PI / 2;
    watchCase.position.set(0, 1.25, 0.26);
    group.add(watchCase);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 20, 48), metalAccent);
    bezel.position.set(0, 1.25, 0.39);
    group.add(bezel);

    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.04, 48),
      new THREE.MeshStandardMaterial({ color: new THREE.Color('#0c0e14'), roughness: 0.25, metalness: 0.5 })
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0, 1.25, 0.38);
    group.add(dial);

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.03, i % 3 === 0 ? 0.14 : 0.08, 0.02), metalAccent);
      tick.position.set(Math.sin(ang) * 0.49, 1.25 + Math.cos(ang) * 0.49, 0.41);
      tick.rotation.z = -ang;
      group.add(tick);
    }

    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.02), metalAccent);
    hourHand.position.set(-0.12, 1.33, 0.42);
    hourHand.rotation.z = 0.92;
    group.add(hourHand);

    const minHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.46, 0.02),
      new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.8, roughness: 0.15 })
    );
    minHand.position.set(0.15, 1.38, 0.43);
    minHand.rotation.z = -0.95;
    group.add(minHand);

    const secHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, 0.5, 0.015),
      new THREE.MeshStandardMaterial({ color: accentCol, emissive: accentCol, emissiveIntensity: 0.3 })
    );
    secHand.position.set(0.02, 1.25, 0.44);
    secHand.rotation.z = 0.35;
    group.add(secHand);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 20), metalAccent);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(0.8, 1.25, 0.26);
    group.add(crown);
  } else {
    const ceramicMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e8e4dc'),
      roughness: 0.52,
      metalness: 0.08,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.24, 48), darkMetal);
    base.position.y = 0.12;
    group.add(base);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.8, 1.75, 48), ceramicMat);
    drum.position.y = 1.1;
    group.add(drum);

    for (let i = 0; i < 5; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.835, 0.016, 12, 64), metalAccent);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.55 + i * 0.28;
      group.add(band);
    }

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 0.16, 48), darkMetal);
    topCap.position.y = 2.04;
    group.add(topCap);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.024, 16, 64),
      new THREE.MeshStandardMaterial({ color: accentCol, emissive: accentCol, emissiveIntensity: 1.2 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.13;
    group.add(halo);
  }

  return group;
}

export const Studio3DStage: React.FC<Studio3DStageProps> = ({
  primaryHex,
  accentHex,
  neutralDarkHex,
  uploadedModelUrl,
  uploadedModelLabel,
  onModelUploaded,
  onHeroCaptured,
  onTurntablePackCaptured,
  onError,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const productRootRef = useRef<THREE.Group | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);

  const [demoType, setDemoType] = useState<DemoProductId>('flacon');
  const [activeModelSource, setActiveModelSource] = useState<'demo' | 'custom'>(uploadedModelUrl ? 'custom' : 'demo');
  const [lightAngle, setLightAngle] = useState(45);
  const [isCapturing, setIsCapturing] = useState(false);
  const [captureLabel, setCaptureLabel] = useState('');
  const [isUploadingGlb, setIsUploadingGlb] = useState(false);
  const [isLoadingGlb, setIsLoadingGlb] = useState(false);

  // Switch automatically onto newly selected branded or uploaded .GLB models
  useEffect(() => {
    if (uploadedModelUrl) {
      setActiveModelSource('custom');
    } else {
      setActiveModelSource('demo');
    }
  }, [uploadedModelUrl]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c0c0f');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 1.75, 5.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    rendererRef.current = renderer;

    // Self-contained procedural studio IBL environment so metallic & glass .glb models look photorealistic offline
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    container.replaceChildren(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 1.15, 0);
    controls.minDistance = 2.4;
    controls.maxDistance = 9.0;
    controls.maxPolarAngle = Math.PI * 0.52;
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight('#f4f4f5', '#18181b', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffaf0', 2.3);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#d4d4d8', 1.0);
    fillLight.position.set(-5, 3, 2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(primaryHex || '#C8A45D', 2.0);
    rimLight.position.set(-2, 4, -5);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    const podium = new THREE.Mesh(
      new THREE.CylinderGeometry(1.72, 1.84, 0.24, 64),
      new THREE.MeshStandardMaterial({ color: '#18181c', roughness: 0.55, metalness: 0.2 })
    );
    podium.position.y = -0.12;
    scene.add(podium);

    const productRoot = new THREE.Group();
    scene.add(productRoot);
    productRootRef.current = productRoot;

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 640;
      const nh = container.clientHeight || 340;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(neutralDarkHex || '#0c0c0f');
    }
    if (rimLightRef.current) {
      rimLightRef.current.color = new THREE.Color(primaryHex || '#C8A45D');
      const rad = (lightAngle * Math.PI) / 180;
      rimLightRef.current.position.set(Math.sin(rad) * 5.5, 4.2, Math.cos(rad) * 5.5);
    }
  }, [primaryHex, neutralDarkHex, lightAngle]);

  useEffect(() => {
    const root = productRootRef.current;
    if (!root) return;
    let cancelled = false;

    while (root.children.length > 0) {
      root.remove(root.children[0]);
    }

    if (activeModelSource === 'custom' && uploadedModelUrl) {
      setIsLoadingGlb(true);
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('/draco/');
      dracoLoader.setDecoderConfig({ type: 'js' });
      const loader = new GLTFLoader();
      loader.setDRACOLoader(dracoLoader);

      loader.load(
        uploadedModelUrl,
        (gltf) => {
          dracoLoader.dispose();
          if (cancelled) return;
          while (root.children.length > 0) {
            root.remove(root.children[0]);
          }
          const obj = gltf.scene;
          const box = new THREE.Box3().setFromObject(obj);
          const size = new THREE.Vector3();
          box.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          obj.scale.setScalar(2.35 / maxDim);
          const scaledBox = new THREE.Box3().setFromObject(obj);
          const center = new THREE.Vector3();
          scaledBox.getCenter(center);
          obj.position.set(-center.x, -scaledBox.min.y + 0.02, -center.z);
          root.add(obj);
          setIsLoadingGlb(false);
        },
        undefined,
        () => {
          dracoLoader.dispose();
          if (cancelled) return;
          setIsLoadingGlb(false);
          onError('Unable to load 3D model into stage. Check that the .glb/.gltf file is valid.');
        }
      );

      return () => {
        cancelled = true;
        dracoLoader.dispose();
      };
    }

    setIsLoadingGlb(false);
    root.add(buildDemoProduct(demoType, primaryHex, accentHex));
    return () => {
      cancelled = true;
    };
  }, [activeModelSource, uploadedModelUrl, demoType, primaryHex, accentHex, onError]);

  const handleUploadGlb = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingGlb(true);
    try {
      const asset = await api.uploadMedia(file, 'model3d');
      onModelUploaded(asset);
      setActiveModelSource('custom');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to upload 3D model.');
    } finally {
      setIsUploadingGlb(false);
      e.target.value = '';
    }
  };

  const captureCurrentCanvasPng = (): string => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) throw new Error('3D renderer is not ready.');
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  };

  const handleCaptureHero = async () => {
    setIsCapturing(true);
    setCaptureLabel('Capturing hero view...');
    try {
      const dataUrl = captureCurrentCanvasPng();
      const asset = await api.uploadSnapshot(dataUrl, '3d_hero_canonical.png', 'hero');
      onHeroCaptured(asset);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to capture 3D hero frame.');
    } finally {
      setIsCapturing(false);
      setCaptureLabel('');
    }
  };

  const handleAutoTurntablePack = async () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    setIsCapturing(true);
    const savedPos = camera.position.clone();
    const savedTarget = controls.target.clone();
    const radius = 5.1;

    const views = [
      { label: 'Front (0°)', azim: 0, y: 1.55, isHero: true, file: 'turntable_00_front_hero.png' },
      { label: '3/4 R (45°)', azim: 45, y: 1.65, isHero: false, file: 'turntable_01_three_quarter_right.png' },
      { label: 'Side (90°)', azim: 90, y: 1.5, isHero: false, file: 'turntable_02_side_right.png' },
      { label: 'Rear (180°)', azim: 180, y: 1.55, isHero: false, file: 'turntable_03_rear.png' },
      { label: '3/4 L (315°)', azim: 315, y: 1.65, isHero: false, file: 'turntable_04_three_quarter_left.png' },
      { label: 'Top (35°)', azim: 25, y: 3.15, isHero: false, file: 'turntable_05_elevated_top.png' },
    ];

    try {
      let heroAsset: MediaAsset | null = null;
      const angleAssets: MediaAsset[] = [];

      for (let i = 0; i < views.length; i++) {
        const v = views[i];
        setCaptureLabel(`Capturing ${v.label} (${i + 1}/6)`);
        const rad = (v.azim * Math.PI) / 180;
        camera.position.set(Math.sin(rad) * radius, v.y, Math.cos(rad) * radius);
        controls.target.set(0, 1.15, 0);
        controls.update();
        await new Promise((r) => requestAnimationFrame(() => r(undefined)));

        const dataUrl = captureCurrentCanvasPng();
        const uploaded = await api.uploadSnapshot(dataUrl, v.file, v.isHero ? 'hero' : 'angle');
        uploaded.angleLabel = v.label;
        if (v.isHero) heroAsset = uploaded;
        else angleAssets.push(uploaded);
      }
      if (heroAsset) onTurntablePackCaptured(heroAsset, angleAssets);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to capture 6-angle 3D turntable pack.');
    } finally {
      camera.position.copy(savedPos);
      controls.target.copy(savedTarget);
      controls.update();
      setIsCapturing(false);
      setCaptureLabel('');
    }
  };

  return (
    <div className="space-y-4">
      {/* Frameless Interactive Viewport with Quiet Floating Controls */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0c0c0f]">
        <div ref={mountRef} className="h-[340px] w-full cursor-grab active:cursor-grabbing" />

        {/* Top-left Model Switcher */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#09090B]/80 p-1 backdrop-blur-md">
          {(
            [
              { id: 'flacon', label: 'Flacon' },
              { id: 'watch', label: 'Watch' },
              { id: 'speaker', label: 'Speaker' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setDemoType(item.id);
                setActiveModelSource('demo');
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                activeModelSource === 'demo' && demoType === item.id
                  ? 'bg-white text-[#09090B]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {item.label}
            </button>
          ))}
          {uploadedModelUrl && (
            <button
              type="button"
              onClick={() => setActiveModelSource('custom')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors max-w-[160px] truncate ${
                activeModelSource === 'custom'
                  ? 'bg-white text-[#09090B]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
              title={uploadedModelLabel || 'Custom .GLB'}
            >
              {uploadedModelLabel || 'Custom .GLB'}
            </button>
          )}
        </div>

        {/* Top-right .GLB Upload */}
        <label className="absolute top-3 right-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#09090B]/80 px-3 py-1.5 text-[11px] font-medium text-zinc-200 backdrop-blur-md hover:bg-white/10 transition-colors">
          {isUploadingGlb ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3 text-zinc-400" />}
          <span>Upload .GLB</span>
          <input type="file" accept=".glb,.gltf" className="hidden" onChange={handleUploadGlb} />
        </label>

        {/* Bottom-left Light Angle Control */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#09090B]/80 px-3 py-1.5 backdrop-blur-md">
          <span className="text-[11px] text-zinc-400">Key Light</span>
          <input
            type="range"
            min={0}
            max={360}
            value={lightAngle}
            onChange={(e) => setLightAngle(Number(e.target.value))}
            className="w-20 accent-white"
          />
          <span className="font-mono-tech text-[10px] text-zinc-400 w-7">{lightAngle}°</span>
        </div>

        {/* Bottom-right Hint */}
        <span className="pointer-events-none absolute bottom-3 right-3 hidden sm:inline text-[11px] text-zinc-500">
          Drag to orbit · Scroll to zoom
        </span>

        {(isCapturing || isLoadingGlb) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm gap-2">
            <RefreshCw className="h-5 w-5 animate-spin text-white" />
            <span className="font-mono-tech text-xs text-zinc-200">
              {isCapturing ? captureLabel : 'Loading 3D .GLB model...'}
            </span>
          </div>
        )}
      </div>

      {/* Clean Dual Capture Row */}
      <div className="flex flex-col sm:flex-row items-center gap-2.5">
        <button
          type="button"
          onClick={handleAutoTurntablePack}
          disabled={isCapturing}
          className="btn-primary flex-1 w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs"
        >
          <Layers className="h-3.5 w-3.5" />
          <span>Capture 6-Angle Turntable Pack</span>
        </button>

        <button
          type="button"
          onClick={handleCaptureHero}
          disabled={isCapturing}
          className="btn-secondary w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs"
        >
          <Camera className="h-3.5 w-3.5 text-zinc-400" />
          <span>Snapshot Current View</span>
        </button>
      </div>
    </div>
  );
};
