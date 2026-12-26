import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  FULL_DURATION_SECONDS,
  RNANucleotide,
  StructureId,
} from '../data/biologyData';
import { createMolecularMaterials, detectSoftwareWebGL } from '../scene/materials';
import {
  buildMolecularScene,
  MolecularSceneController,
} from '../scene/molecularModels';

export interface HoverState {
  structureId: StructureId;
  x: number;
  y: number;
}

interface MolecularViewportProps {
  progress: number;
  isPlaying: boolean;
  speed: number;
  cameraPreset: CameraPresetId;
  cameraTrigger: number;
  selectedStructure: StructureId | null;
  codons: string[];
  intronBases: RNANucleotide[];
  xrayMode: boolean;
  onProgressTick: (nextProgress: number, reachedEnd: boolean) => void;
  onHoverChange: (hover: HoverState | null) => void;
  onSelectStructure: (id: StructureId | null) => void;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();

function findStructureId(obj: THREE.Object3D | null): StructureId | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData && curr.userData.structureId) {
      return curr.userData.structureId as StructureId;
    }
    curr = curr.parent;
  }
  return null;
}

export default function MolecularViewport({
  progress,
  isPlaying,
  speed,
  cameraPreset,
  cameraTrigger,
  selectedStructure,
  codons,
  intronBases,
  xrayMode,
  onProgressTick,
  onHoverChange,
  onSelectStructure,
}: MolecularViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const progressRef = useRef(progress);
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const selectedRef = useRef<StructureId | null>(selectedStructure);
  const hoveredRef = useRef<StructureId | null>(null);

  const sceneCtrlRef = useRef<MolecularSceneController | null>(null);
  const matsRef = useRef<ReturnType<typeof createMolecularMaterials> | null>(null);

  const onProgressTickRef = useRef(onProgressTick);
  const onHoverChangeRef = useRef(onHoverChange);
  const onSelectStructureRef = useRef(onSelectStructure);

  const camTransitionRef = useRef<{
    active: boolean;
    position: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    position: new THREE.Vector3(...CAMERA_PRESETS.overview.position),
    target: new THREE.Vector3(...CAMERA_PRESETS.overview.target),
  });

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    selectedRef.current = selectedStructure;
  }, [selectedStructure]);

  useEffect(() => {
    sceneCtrlRef.current?.setSequence(codons, intronBases);
  }, [codons, intronBases]);

  useEffect(() => {
    matsRef.current?.setXrayMode(xrayMode);
  }, [xrayMode]);

  useEffect(() => {
    onProgressTickRef.current = onProgressTick;
  }, [onProgressTick]);

  useEffect(() => {
    onHoverChangeRef.current = onHoverChange;
  }, [onHoverChange]);

  useEffect(() => {
    onSelectStructureRef.current = onSelectStructure;
  }, [onSelectStructure]);

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    camTransitionRef.current.position.set(...preset.position);
    camTransitionRef.current.target.set(...preset.target);
    camTransitionRef.current.active = true;
  }, [cameraPreset, cameraTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef5f7);
    scene.fog = new THREE.FogExp2(0xeef5f7, 0.0115);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const aspect =
      (container.clientWidth || window.innerWidth) /
      (container.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(38, aspect, 0.1, 120);
    camera.position.set(...CAMERA_PRESETS.overview.position);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.5;
    controls.maxDistance = 36;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.update();

    const handleControlStart = () => {
      camTransitionRef.current.active = false;
    };
    controls.addEventListener('start', handleControlStart);

    const hemiLight = new THREE.HemisphereLight(0xf8fcff, 0xd9e6ec, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.35);
    keyLight.position.set(10, 14, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.75);
    rimLight.position.set(-12, 8, -10);
    scene.add(rimLight);

    const mats = createMolecularMaterials(isSoftwareGl);
    matsRef.current = mats;
    mats.setXrayMode(xrayMode);

    const molScene = buildMolecularScene(mats);
    sceneCtrlRef.current = molScene;
    molScene.setSequence(codons, intronBases);
    scene.add(molScene.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let lastRaycastTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointerCoords = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycastTime < 45) return;
      lastRaycastTime = now;

      updatePointerCoords(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(molScene.selectableRoots, true);

      if (hits.length > 0) {
        const hitId = findStructureId(hits[0].object);
        if (hitId) {
          hoveredRef.current = hitId;
          canvas.style.cursor = 'pointer';
          onHoverChangeRef.current({
            structureId: hitId,
            x: e.clientX,
            y: e.clientY,
          });
          return;
        }
      }
      if (hoveredRef.current !== null) {
        hoveredRef.current = null;
        canvas.style.cursor = 'grab';
        onHoverChangeRef.current(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (!hoveredRef.current) {
        canvas.style.cursor = 'grabbing';
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      canvas.style.cursor = hoveredRef.current ? 'pointer' : 'grab';
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return;

      updatePointerCoords(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(molScene.selectableRoots, true);

      if (hits.length > 0) {
        const hitId = findStructureId(hits[0].object);
        if (hitId) {
          onSelectStructureRef.current(hitId);
          return;
        }
      }
      onSelectStructureRef.current(null);
    };

    const handlePointerLeave = () => {
      hoveredRef.current = null;
      onHoverChangeRef.current(null);
    };

    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointerleave', handlePointerLeave);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let lastHudSync = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (isPlayingRef.current) {
        const next = progressRef.current + (delta * speedRef.current) / FULL_DURATION_SECONDS;
        if (next >= 1.0) {
          progressRef.current = 1.0;
          onProgressTickRef.current(1.0, true);
        } else {
          progressRef.current = next;
          if (elapsed - lastHudSync > 0.08) {
            lastHudSync = elapsed;
            onProgressTickRef.current(next, false);
          }
        }
      }

      if (camTransitionRef.current.active) {
        _camTargetPos.copy(camTransitionRef.current.position);
        _camTargetLook.copy(camTransitionRef.current.target);
        const lambda = 4.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, lambda, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, lambda, delta);

        if (
          camera.position.distanceToSquared(_camTargetPos) < 0.002 &&
          controls.target.distanceToSquared(_camTargetLook) < 0.002
        ) {
          camTransitionRef.current.active = false;
        }
      }

      controls.update();
      molScene.setHighlight(hoveredRef.current, selectedRef.current);
      molScene.update(progressRef.current, elapsed);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    molScene.update(progressRef.current, 0);
    renderer.render(scene, camera);
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlStart);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      molScene.dispose();
      mats.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#EEF5F7] p-8">
        <div className="max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            3D WebGL Viewport Unavailable
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Your browser graphics context was interrupted or disabled. Reference view shown below.
          </p>
          <svg
            viewBox="0 0 360 140"
            className="mt-4 w-full rounded-xl border border-slate-200 bg-[#EEF5F7] p-3"
            aria-label="RNA Transcription and Translation Schematic"
          >
            <circle cx="72" cy="70" r="46" fill="#C9B8E8" fillOpacity="0.45" stroke="#9F86D9" strokeWidth="2" />
            <path d="M 38 70 Q 72 52 106 70" fill="none" stroke="#2563EB" strokeWidth="3" />
            <path d="M 72 70 Q 130 98 220 98 L 325 98" fill="none" stroke="#1E3A8A" strokeWidth="3" />
            <ellipse cx="235" cy="108" rx="34" ry="14" fill="#7AD4DF" fillOpacity="0.8" />
            <ellipse cx="235" cy="80" rx="40" ry="24" fill="#5CC0CF" fillOpacity="0.8" />
            <circle cx="235" cy="48" r="6" fill="#F59E0B" />
            <circle cx="242" cy="34" r="6" fill="#10B981" />
            <circle cx="233" cy="21" r="6" fill="#EC4899" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 h-full w-full"
      aria-label="3D RNA Transcription and Translation Simulation"
    />
  );
}
