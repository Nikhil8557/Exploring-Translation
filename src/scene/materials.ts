import * as THREE from 'three';
import { BASE_COLORS, Nucleotide } from '../data/biologyData';

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface MolecularMaterials {
  isSoftwareGl: boolean;
  nucleusEnvelope: THREE.MeshPhysicalMaterial;
  nucleusInnerGlow: THREE.MeshStandardMaterial;
  nuclearPore: THREE.MeshStandardMaterial;
  dnaStrandA: THREE.MeshStandardMaterial;
  dnaStrandB: THREE.MeshStandardMaterial;
  rnaPolymerase: THREE.MeshPhysicalMaterial;
  spliceosome: THREE.MeshPhysicalMaterial;
  intronStrand: THREE.MeshStandardMaterial;
  capGolden: THREE.MeshStandardMaterial;
  mrnaBackbone: THREE.MeshStandardMaterial;
  ribosomeSmall: THREE.MeshPhysicalMaterial;
  ribosomeLarge: THREE.MeshPhysicalMaterial;
  ribosomePocket: THREE.MeshStandardMaterial;
  trnaBody: THREE.MeshPhysicalMaterial;
  hBondGlow: THREE.MeshStandardMaterial;
  releaseFactor: THREE.MeshPhysicalMaterial;
  cellMembrane: THREE.MeshStandardMaterial;
  peptideBond: THREE.MeshStandardMaterial;
  baseMaterials: Record<Nucleotide, THREE.MeshStandardMaterial>;
  setXrayMode: (enabled: boolean) => void;
  dispose: () => void;
}

export function createMolecularMaterials(isSoftwareGl: boolean): MolecularMaterials {
  const nucleusEnvelope = new THREE.MeshPhysicalMaterial({
    color: 0xcab8ed,
    roughness: 0.28,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.68,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.86,
    ior: 1.38,
    thickness: 0.8,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const nucleusInnerGlow = new THREE.MeshStandardMaterial({
    color: 0xb9a2e6,
    roughness: 0.65,
    metalness: 0.0,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });

  const nuclearPore = new THREE.MeshStandardMaterial({
    color: 0x7e68b8,
    roughness: 0.38,
    metalness: 0.08,
  });

  const dnaStrandA = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.32,
    metalness: 0.06,
  });

  const dnaStrandB = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    roughness: 0.35,
    metalness: 0.05,
  });

  const rnaPolymerase = new THREE.MeshPhysicalMaterial({
    color: 0x5c82d6,
    roughness: 0.25,
    metalness: 0.02,
    transmission: isSoftwareGl ? 0 : 0.42,
    transparent: true,
    opacity: isSoftwareGl ? 0.68 : 0.88,
    clearcoat: 0.5,
    clearcoatRoughness: 0.2,
    depthWrite: false,
  });

  const spliceosome = new THREE.MeshPhysicalMaterial({
    color: 0xe15fa2,
    roughness: 0.26,
    metalness: 0.02,
    transmission: isSoftwareGl ? 0 : 0.35,
    transparent: true,
    opacity: isSoftwareGl ? 0.72 : 0.9,
    clearcoat: 0.45,
    depthWrite: false,
  });

  const intronStrand = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.34,
    metalness: 0.04,
  });

  const capGolden = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
    metalness: 0.18,
  });

  const mrnaBackbone = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.32,
    metalness: 0.08,
  });

  const ribosomeSmall = new THREE.MeshPhysicalMaterial({
    color: 0x7ad4df,
    roughness: 0.26,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.55,
    transparent: true,
    opacity: isSoftwareGl ? 0.56 : 0.86,
    ior: 1.36,
    thickness: 1.2,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    depthWrite: false,
  });

  const ribosomeLarge = new THREE.MeshPhysicalMaterial({
    color: 0x5cc0cf,
    roughness: 0.28,
    metalness: 0.0,
    transmission: isSoftwareGl ? 0 : 0.58,
    transparent: true,
    opacity: isSoftwareGl ? 0.52 : 0.84,
    ior: 1.36,
    thickness: 1.5,
    clearcoat: 0.55,
    clearcoatRoughness: 0.24,
    depthWrite: false,
  });

  const ribosomePocket = new THREE.MeshStandardMaterial({
    color: 0x2c8a99,
    roughness: 0.5,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  const trnaBody = new THREE.MeshPhysicalMaterial({
    color: 0x5cb8ea,
    roughness: 0.26,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
    transparent: true,
    opacity: 0.92,
  });

  const hBondGlow = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    transparent: true,
    opacity: 0.88,
  });

  const releaseFactor = new THREE.MeshPhysicalMaterial({
    color: 0xef4444,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.45,
    transparent: true,
    opacity: 0.92,
  });

  const cellMembrane = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.65,
    metalness: 0.0,
    transparent: true,
    opacity: 0.45,
  });

  const peptideBond = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.4,
    metalness: 0.1,
  });

  const baseMaterials: Record<Nucleotide, THREE.MeshStandardMaterial> = {
    A: new THREE.MeshStandardMaterial({ color: BASE_COLORS.A, roughness: 0.34, metalness: 0.04 }),
    U: new THREE.MeshStandardMaterial({ color: BASE_COLORS.U, roughness: 0.34, metalness: 0.04 }),
    T: new THREE.MeshStandardMaterial({ color: BASE_COLORS.T, roughness: 0.34, metalness: 0.04 }),
    G: new THREE.MeshStandardMaterial({ color: BASE_COLORS.G, roughness: 0.34, metalness: 0.04 }),
    C: new THREE.MeshStandardMaterial({ color: BASE_COLORS.C, roughness: 0.34, metalness: 0.04 }),
  };

  const setXrayMode = (enabled: boolean) => {
    if (enabled) {
      nucleusEnvelope.opacity = 0.18;
      nucleusEnvelope.transmission = isSoftwareGl ? 0 : 0.88;
      ribosomeSmall.opacity = 0.24;
      ribosomeSmall.transmission = isSoftwareGl ? 0 : 0.85;
      ribosomeLarge.opacity = 0.2;
      ribosomeLarge.transmission = isSoftwareGl ? 0 : 0.88;
      ribosomePocket.opacity = 0.35;
    } else {
      nucleusEnvelope.opacity = isSoftwareGl ? 0.34 : 0.86;
      nucleusEnvelope.transmission = isSoftwareGl ? 0 : 0.68;
      ribosomeSmall.opacity = isSoftwareGl ? 0.56 : 0.86;
      ribosomeSmall.transmission = isSoftwareGl ? 0 : 0.55;
      ribosomeLarge.opacity = isSoftwareGl ? 0.52 : 0.84;
      ribosomeLarge.transmission = isSoftwareGl ? 0 : 0.58;
      ribosomePocket.opacity = 0.22;
    }
  };

  const allMaterials: THREE.Material[] = [
    nucleusEnvelope,
    nucleusInnerGlow,
    nuclearPore,
    dnaStrandA,
    dnaStrandB,
    rnaPolymerase,
    spliceosome,
    intronStrand,
    capGolden,
    mrnaBackbone,
    ribosomeSmall,
    ribosomeLarge,
    ribosomePocket,
    trnaBody,
    hBondGlow,
    releaseFactor,
    cellMembrane,
    peptideBond,
    ...Object.values(baseMaterials),
  ];

  return {
    isSoftwareGl,
    nucleusEnvelope,
    nucleusInnerGlow,
    nuclearPore,
    dnaStrandA,
    dnaStrandB,
    rnaPolymerase,
    spliceosome,
    intronStrand,
    capGolden,
    mrnaBackbone,
    ribosomeSmall,
    ribosomeLarge,
    ribosomePocket,
    trnaBody,
    hBondGlow,
    releaseFactor,
    cellMembrane,
    peptideBond,
    baseMaterials,
    setXrayMode,
    dispose: () => {
      for (const m of allMaterials) {
        m.dispose();
      }
    },
  };
}
