import * as THREE from 'three';
import {
  BASE_COLORS,
  CodonEntry,
  decodeCodon,
  MRNA_LEADER,
  MRNA_POLYA_TAIL,
  Nucleotide,
  RNANucleotide,
  StructureId,
} from '../data/biologyData';
import { MolecularMaterials } from './materials';

// Pre-allocated scratch math helpers (zero GC in animation loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scale = new THREE.Vector3();

function tagSelectable(
  root: THREE.Object3D,
  structureId: StructureId,
  choiceIndex?: number
) {
  root.userData.structureId = structureId;
  if (choiceIndex !== undefined) {
    root.userData.choiceIndex = choiceIndex;
  }
  root.traverse((child) => {
    child.layers.enable(1);
    if (!child.userData.structureId) {
      child.userData.structureId = structureId;
    }
    if (choiceIndex !== undefined) {
      child.userData.choiceIndex = choiceIndex;
    }
  });
}

function getComplementDNA(base: Nucleotide): Nucleotide {
  switch (base) {
    case 'A':
      return 'T';
    case 'U':
    case 'T':
      return 'A';
    case 'G':
      return 'C';
    case 'C':
      return 'G';
  }
}

export interface TRNAActor {
  group: THREE.Group;
  bodyMat: THREE.MeshPhysicalMaterial;
  prongMeshes: THREE.Mesh[];
  aminoSphere: THREE.Mesh;
  aminoMat: THREE.MeshStandardMaterial;
  prongMats: THREE.MeshStandardMaterial[];
}

function createTRNAActor(
  mats: MolecularMaterials,
  withAmino = true,
  ownBodyMat = false,
  choiceIndex?: number
): TRNAActor {
  const group = new THREE.Group();
  const bodyMat = ownBodyMat ? mats.trnaBody.clone() : mats.trnaBody;

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.58, 0),
    new THREE.Vector3(0, -0.15, 0.05),
    new THREE.Vector3(0.08, 0.35, 0),
    new THREE.Vector3(0.32, 0.68, -0.04),
    new THREE.Vector3(0.55, 0.78, 0),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 22, 0.14, 12, false);
  const stemMesh = new THREE.Mesh(stemGeo, bodyMat);

  const lobeGeo = new THREE.SphereGeometry(0.21, 18, 14);
  const dLobe = new THREE.Mesh(lobeGeo, bodyMat);
  dLobe.scale.set(1.15, 0.85, 0.75);
  dLobe.position.set(-0.22, 0.18, 0.08);

  const tLobe = new THREE.Mesh(lobeGeo, bodyMat);
  tLobe.scale.set(1.1, 0.9, 0.75);
  tLobe.position.set(0.24, 0.24, -0.08);

  const collarGeo = new THREE.TorusGeometry(0.18, 0.075, 10, 20);
  const collar = new THREE.Mesh(collarGeo, bodyMat);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.5, 0.85, 1);
  collar.position.set(0, -0.56, 0);

  group.add(stemMesh, dLobe, tLobe, collar);

  const prongGeo = new THREE.CapsuleGeometry(0.045, 0.18, 6, 10);
  const prongMeshes: THREE.Mesh[] = [];
  const prongMats: THREE.MeshStandardMaterial[] = [];
  const offsets = [-0.21, 0, 0.21];
  for (let i = 0; i < 3; i++) {
    const pMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.35,
      metalness: 0.05,
    });
    const prong = new THREE.Mesh(prongGeo, pMat);
    prong.position.set(offsets[i], -0.74, 0);
    group.add(prong);
    prongMeshes.push(prong);
    prongMats.push(pMat);
  }

  const aminoMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.26,
    metalness: 0.05,
  });
  const aminoSphere = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 16), aminoMat);
  aminoSphere.position.set(0.66, 0.82, 0);
  aminoSphere.visible = withAmino;
  group.add(aminoSphere);

  tagSelectable(group, 'trna', choiceIndex);

  return {
    group,
    bodyMat,
    prongMeshes,
    aminoSphere,
    aminoMat,
    prongMats,
  };
}

function setTRNACodonColors(actor: TRNAActor, anticodon: string, aminoHex?: string) {
  const letters = anticodon.split('') as Nucleotide[];
  for (let i = 0; i < 3; i++) {
    const b = letters[i] || 'A';
    actor.prongMats[i].color.setHex(BASE_COLORS[b]);
  }
  if (aminoHex) {
    actor.aminoMat.color.set(aminoHex);
  }
}

interface DNASegment {
  backboneA: THREE.Mesh;
  backboneB: THREE.Mesh;
  rungA: THREE.Mesh;
  rungB: THREE.Mesh;
  u: number;
  basePhase: number;
}

interface MRNABaseNode {
  stem: THREE.Mesh;
  tip: THREE.Mesh;
  codonBracket: THREE.Mesh | null;
  index: number;
}

export interface MatchSceneOptions {
  active: boolean;
  choices: CodonEntry[];
  rejectedChoiceIndex: number | null;
  rejectedTimer: number;
}

export interface MolecularSceneController {
  root: THREE.Group;
  selectableRoots: THREE.Object3D[];
  setSequence: (codons: string[], intronBases: RNANucleotide[]) => void;
  setHighlight: (
    hoveredId: StructureId | null,
    selectedId: StructureId | null,
    hoveredChoiceIndex?: number | null
  ) => void;
  update: (progress: number, elapsed: number, matchOptions?: MatchSceneOptions) => void;
  dispose: () => void;
}

export function buildMolecularScene(mats: MolecularMaterials): MolecularSceneController {
  const root = new THREE.Group();
  const selectableRoots: THREE.Object3D[] = [];
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };

  // Active sequence state (12 codons -> 3 leader + 36 coding + 5 poly-A = 44 bases)
  let decodedCodons: CodonEntry[] = [];
  let fullMRNASequence: RNANucleotide[] = [];
  let stopCodonIndex = 11;
  let activeIntronBases: RNANucleotide[] = ['G', 'U', 'A', 'G', 'A', 'U'];

  // ---------------------------------------------------------------------------
  // 1. Cytoplasmic Cell Membrane Arc & Floating Vesicles
  // ---------------------------------------------------------------------------
  const membraneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(10.5, -9.0, -3.5),
    new THREE.Vector3(14.5, -3.2, -3.2),
    new THREE.Vector3(15.2, 2.5, -3.0),
    new THREE.Vector3(11.8, 8.6, -3.5),
  ]);
  const membraneGroup = new THREE.Group();
  const outerMembrane = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(membraneCurve, 48, 0.22, 10, false)),
    mats.cellMembrane
  );
  const innerMembrane = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(membraneCurve, 48, 0.12, 8, false)),
    mats.cellMembrane
  );
  innerMembrane.position.set(-0.48, 0, 0.1);
  membraneGroup.add(outerMembrane, innerMembrane);
  tagSelectable(membraneGroup, 'cell_membrane');
  root.add(membraneGroup);
  selectableRoots.push(membraneGroup);

  const particleCount = 46;
  const particleGeo = trackGeo(new THREE.SphereGeometry(0.06, 8, 8));
  const particleMat = new THREE.MeshStandardMaterial({
    color: 0xb8d4dc,
    roughness: 0.7,
    transparent: true,
    opacity: 0.46,
  });
  disposableMaterials.push(particleMat);
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
  const particleSeeds: Array<{ x: number; y: number; z: number; s: number; phase: number }> = [];
  for (let i = 0; i < particleCount; i++) {
    const px = -10.5 + ((i * 37) % 25);
    const py = -5.5 + ((i * 29) % 12);
    const pz = -4.5 + ((i * 19) % 7);
    const s = 0.65 + ((i * 13) % 10) * 0.08;
    particleSeeds.push({ x: px, y: py, z: pz, s, phase: i * 0.7 });
  }
  particleMesh.frustumCulled = false;
  root.add(particleMesh);

  // ---------------------------------------------------------------------------
  // 2. Cell Nucleus & Nuclear Pore Complex
  // ---------------------------------------------------------------------------
  const nucleusCenter = new THREE.Vector3(-6.4, 2.7, -0.4);
  const nucleusGroup = new THREE.Group();
  nucleusGroup.position.copy(nucleusCenter);

  const outerShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(3.85, 44, 32, 0.7, Math.PI * 1.62, 0.15, Math.PI - 0.3)),
    mats.nucleusEnvelope
  );
  outerShell.rotation.y = Math.PI * 0.55;
  outerShell.renderOrder = 5;

  const innerCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(3.35, 32, 24)),
    mats.nucleusInnerGlow
  );
  innerCore.renderOrder = 2;

  const rimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.15, 2.8, 1.5),
    new THREE.Vector3(3.3, 1.1, 1.65),
    new THREE.Vector3(3.55, -0.8, 1.25),
    new THREE.Vector3(2.4, -2.55, 1.5),
    new THREE.Vector3(0.4, -3.3, 1.9),
  ]);
  const rimAccent = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(rimCurve, 28, 0.11, 10, false)),
    mats.nucleusEnvelope
  );

  nucleusGroup.add(innerCore, outerShell, rimAccent);
  tagSelectable(nucleusGroup, 'nucleus');
  root.add(nucleusGroup);
  selectableRoots.push(nucleusGroup);

  const porePos = new THREE.Vector3(-3.05, 1.15, 0.05);
  const poreGroup = new THREE.Group();
  poreGroup.position.copy(porePos);
  poreGroup.lookAt(new THREE.Vector3(-0.6, -0.4, 0.35));

  const poreRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.42, 0.11, 12, 24)),
    mats.nuclearPore
  );
  poreGroup.add(poreRing);
  const subunitGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const bead = new THREE.Mesh(subunitGeo, mats.nuclearPore);
    bead.position.set(Math.cos(angle) * 0.44, Math.sin(angle) * 0.44, 0.08);
    poreGroup.add(bead);
  }
  tagSelectable(poreGroup, 'nuclear_pore');
  root.add(poreGroup);
  selectableRoots.push(poreGroup);

  // ---------------------------------------------------------------------------
  // 3. DNA Double Helix & RNA Polymerase
  // ---------------------------------------------------------------------------
  const dnaGroup = new THREE.Group();
  const dnaStart = new THREE.Vector3(-9.2, 3.25, -0.45);
  const dnaEnd = new THREE.Vector3(-3.8, 2.55, -0.45);
  const dnaSegments: DNASegment[] = [];
  const segCount = 38;

  const bbSphereGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));
  const halfRungGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.42, 8));

  for (let i = 0; i < segCount; i++) {
    const u = i / (segCount - 1);
    const backboneA = new THREE.Mesh(bbSphereGeo, mats.dnaStrandA);
    const backboneB = new THREE.Mesh(bbSphereGeo, mats.dnaStrandB);
    const rungA = new THREE.Mesh(halfRungGeo, mats.baseMaterials.A);
    const rungB = new THREE.Mesh(halfRungGeo, mats.baseMaterials.T);

    dnaGroup.add(backboneA, backboneB, rungA, rungB);
    dnaSegments.push({
      backboneA,
      backboneB,
      rungA,
      rungB,
      u,
      basePhase: u * Math.PI * 7.0,
    });
  }
  tagSelectable(dnaGroup, 'dna');
  root.add(dnaGroup);
  selectableRoots.push(dnaGroup);

  const polyGroup = new THREE.Group();
  const polyMain = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.72, 24, 20)),
    mats.rnaPolymerase
  );
  polyMain.scale.set(1.25, 0.92, 0.95);
  const polyTopLobe = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.48, 20, 16)),
    mats.rnaPolymerase
  );
  polyTopLobe.position.set(0.28, 0.45, 0.15);
  const polyClamp = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.44, 18, 14)),
    mats.rnaPolymerase
  );
  polyClamp.position.set(-0.32, -0.38, 0.18);
  polyGroup.add(polyMain, polyTopLobe, polyClamp);
  polyGroup.renderOrder = 4;
  tagSelectable(polyGroup, 'rna_polymerase');
  root.add(polyGroup);
  selectableRoots.push(polyGroup);

  // ---------------------------------------------------------------------------
  // 4. Spliceosome & Excised Intron Lariat (Stage 2: RNA Processing)
  // ---------------------------------------------------------------------------
  const spliceGroup = new THREE.Group();
  const spliceRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.48, 0.15, 14, 26)),
    mats.spliceosome
  );
  spliceGroup.add(spliceRing);
  const spliceLobeGeo = trackGeo(new THREE.SphereGeometry(0.24, 14, 12));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const lobe = new THREE.Mesh(spliceLobeGeo, mats.spliceosome);
    lobe.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.08);
    spliceGroup.add(lobe);
  }
  spliceGroup.visible = false;
  spliceGroup.renderOrder = 4;
  tagSelectable(spliceGroup, 'spliceosome');
  root.add(spliceGroup);
  selectableRoots.push(spliceGroup);

  const intronGroup = new THREE.Group();
  const intronRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.36, 0.065, 10, 28)),
    mats.intronStrand
  );
  const intronTail = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.055, 0.34, 6, 10)),
    mats.intronStrand
  );
  intronTail.position.set(0.36, -0.18, 0);
  intronTail.rotation.z = -0.5;
  intronGroup.add(intronRing, intronTail);
  const intronBaseBeads: THREE.Mesh[] = [];
  const intronBeadGeo = trackGeo(new THREE.SphereGeometry(0.07, 10, 8));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = new THREE.Mesh(intronBeadGeo, mats.baseMaterials[activeIntronBases[i]]);
    b.position.set(Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0);
    intronGroup.add(b);
    intronBaseBeads.push(b);
  }
  intronGroup.visible = false;
  tagSelectable(intronGroup, 'intron');
  root.add(intronGroup);
  selectableRoots.push(intronGroup);

  // ---------------------------------------------------------------------------
  // 5. mRNA Strand (44 bases), 5' Cap, Poly-A Tail & Codon Brackets
  // ---------------------------------------------------------------------------
  const mrnaGroup = new THREE.Group();
  const mrnaBasePath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.2, 2.75, -0.35),
    new THREE.Vector3(-5.8, 2.25, -0.2),
    new THREE.Vector3(-3.05, 1.15, 0.05),
    new THREE.Vector3(-1.3, -0.65, 0.25),
    new THREE.Vector3(0.4, -1.35, 0.35),
    new THREE.Vector3(2.55, -1.35, 0.35), // P-site
    new THREE.Vector3(4.8, -1.35, 0.35),  // A-site+
    new THREE.Vector3(8.2, -1.25, 0.3),
    new THREE.Vector3(12.2, -1.0, 0.12),
    new THREE.Vector3(16.5, -0.7, -0.1),
  ]);

  const mrnaTotalSamples = 118;
  const mrnaBackboneGeo = trackGeo(new THREE.SphereGeometry(0.085, 10, 8));
  const mrnaBackboneInst = new THREE.InstancedMesh(
    mrnaBackboneGeo,
    mats.mrnaBackbone,
    mrnaTotalSamples
  );
  mrnaBackboneInst.frustumCulled = false;
  mrnaGroup.add(mrnaBackboneInst);

  // Golden 5' Methylguanosine Cap
  const capGroup = new THREE.Group();
  const capCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.2, 18, 14)),
    mats.capGolden
  );
  const capRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.24, 0.04, 8, 18)),
    mats.capGolden
  );
  capGroup.add(capCore, capRing);
  capGroup.visible = false;
  tagSelectable(capGroup, 'cap_tail');
  root.add(capGroup);
  selectableRoots.push(capGroup);

  const baseStemGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.33, 0.075));
  const baseTipGeo = trackGeo(new THREE.SphereGeometry(0.052, 10, 8));
  const bracketGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.045, 0.06));
  const bracketMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    transparent: true,
    opacity: 0.42,
  });
  disposableMaterials.push(bracketMat);

  const totalBases = 44; // 3 leader + 36 coding (12 codons) + 5 poly-A
  const mrnaNodes: MRNABaseNode[] = [];
  for (let i = 0; i < totalBases; i++) {
    const stem = new THREE.Mesh(baseStemGeo, mats.baseMaterials.A);
    const tip = new THREE.Mesh(baseTipGeo, mats.baseMaterials.A);
    mrnaGroup.add(stem, tip);

    let codonBracket: THREE.Mesh | null = null;
    if (i >= 3 && i < 39 && (i - 3) % 3 === 0) {
      codonBracket = new THREE.Mesh(bracketGeo, bracketMat);
      mrnaGroup.add(codonBracket);
    }
    mrnaNodes.push({ stem, tip, codonBracket, index: i });
  }

  tagSelectable(mrnaGroup, 'mrna');
  root.add(mrnaGroup);
  selectableRoots.push(mrnaGroup);

  // ---------------------------------------------------------------------------
  // 6. Ribosome (Small 40S + Large 60S Subunits)
  // ---------------------------------------------------------------------------
  const ribosomeCenter = new THREE.Vector3(2.55, -0.85, 0.35);

  const smallSubunit = new THREE.Group();
  smallSubunit.position.set(ribosomeCenter.x, -1.95, ribosomeCenter.z);
  const smallBody = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.45, 32, 24)),
    mats.ribosomeSmall
  );
  smallBody.scale.set(1.55, 0.62, 0.92);
  smallBody.renderOrder = 6;
  const smallHead = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.85, 24, 20)),
    mats.ribosomeSmall
  );
  smallHead.position.set(-0.95, 0.14, 0.05);
  smallHead.scale.set(1.0, 0.72, 0.88);
  smallHead.renderOrder = 6;
  const smallPlatform = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.82, 24, 20)),
    mats.ribosomeSmall
  );
  smallPlatform.position.set(0.95, 0.1, 0.02);
  smallPlatform.scale.set(1.05, 0.68, 0.88);
  smallPlatform.renderOrder = 6;
  smallSubunit.add(smallBody, smallHead, smallPlatform);
  tagSelectable(smallSubunit, 'ribosome_small');
  root.add(smallSubunit);
  selectableRoots.push(smallSubunit);

  const largeSubunit = new THREE.Group();
  largeSubunit.position.set(ribosomeCenter.x, 0.15, ribosomeCenter.z);
  const largeDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.95, 36, 26)),
    mats.ribosomeLarge
  );
  largeDome.scale.set(1.38, 1.05, 0.95);
  largeDome.renderOrder = 7;
  const largeLeftRidge = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.92, 24, 18)),
    mats.ribosomeLarge
  );
  largeLeftRidge.position.set(-1.35, -0.35, 0.12);
  largeLeftRidge.scale.set(0.95, 1.05, 0.85);
  largeLeftRidge.renderOrder = 7;
  const largeRightStalk = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.86, 24, 18)),
    mats.ribosomeLarge
  );
  largeRightStalk.position.set(1.42, -0.25, 0.1);
  largeRightStalk.scale.set(0.92, 1.0, 0.85);
  largeRightStalk.renderOrder = 7;

  const pocketGeo = trackGeo(new THREE.CapsuleGeometry(0.32, 0.65, 8, 14));
  const ePocket = new THREE.Mesh(pocketGeo, mats.ribosomePocket);
  ePocket.position.set(-1.0, -0.62, 0.02);
  const pPocket = new THREE.Mesh(pocketGeo, mats.ribosomePocket);
  pPocket.position.set(0.0, -0.62, 0.02);
  const aPocket = new THREE.Mesh(pocketGeo, mats.ribosomePocket);
  aPocket.position.set(1.0, -0.62, 0.02);

  largeSubunit.add(largeDome, largeLeftRidge, largeRightStalk, ePocket, pPocket, aPocket);
  tagSelectable(largeSubunit, 'ribosome_large');
  root.add(largeSubunit);
  selectableRoots.push(largeSubunit);

  // ---------------------------------------------------------------------------
  // 7. Hydrogen Bond Energy Bridges at A-site (3 base pairs)
  // ---------------------------------------------------------------------------
  const hBondGroup = new THREE.Group();
  const hBondMeshes: THREE.Mesh[] = [];
  const hBondGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 8));
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(hBondGeo, mats.hBondGlow);
    m.position.set(3.56 + (i - 1) * 0.21, -1.06, 0.36);
    hBondGroup.add(m);
    hBondMeshes.push(m);
  }
  hBondGroup.visible = false;
  tagSelectable(hBondGroup, 'trna');
  root.add(hBondGroup);
  selectableRoots.push(hBondGroup);

  // ---------------------------------------------------------------------------
  // 8. tRNA Trio (P, A, E) + Ambient tRNAs + 3 Interactive Match Candidate tRNAs
  // ---------------------------------------------------------------------------
  const tRNAPSite = createTRNAActor(mats, true, false);
  const tRNAASite = createTRNAActor(mats, true, false);
  const tRNAESite = createTRNAActor(mats, false, false);
  root.add(tRNAPSite.group, tRNAASite.group, tRNAESite.group);
  selectableRoots.push(tRNAPSite.group, tRNAASite.group, tRNAESite.group);

  const ambientTRNA1 = createTRNAActor(mats, true, false);
  ambientTRNA1.group.position.set(8.2, 2.5, -0.8);
  ambientTRNA1.group.rotation.z = -0.35;
  const ambientTRNA2 = createTRNAActor(mats, true, false);
  ambientTRNA2.group.position.set(10.6, 3.8, -1.6);
  ambientTRNA2.group.rotation.z = -0.5;
  root.add(ambientTRNA1.group, ambientTRNA2.group);
  selectableRoots.push(ambientTRNA1.group, ambientTRNA2.group);

  const matchChoiceActors: TRNAActor[] = [
    createTRNAActor(mats, true, true, 0),
    createTRNAActor(mats, true, true, 1),
    createTRNAActor(mats, true, true, 2),
  ];
  for (const ch of matchChoiceActors) {
    ch.group.visible = false;
    root.add(ch.group);
    selectableRoots.push(ch.group);
  }

  // ---------------------------------------------------------------------------
  // 9. Release Factor & 12-Residue Foldable Polypeptide Chain
  // ---------------------------------------------------------------------------
  const rfGroup = new THREE.Group();
  const rfLobe1 = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.36, 20, 16)),
    mats.releaseFactor
  );
  rfLobe1.scale.set(0.9, 1.35, 0.85);
  const rfLobe2 = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.26, 18, 14)),
    mats.releaseFactor
  );
  rfLobe2.position.set(0.24, 0.42, 0);
  rfGroup.add(rfLobe1, rfLobe2);
  rfGroup.visible = false;
  tagSelectable(rfGroup, 'release_factor');
  root.add(rfGroup);
  selectableRoots.push(rfGroup);

  const maxResidues = 12;
  const polyChainGroup = new THREE.Group();
  const chainBeads: THREE.Mesh[] = [];
  const chainBonds: THREE.Mesh[] = [];
  const chainGeo = trackGeo(new THREE.SphereGeometry(0.2, 20, 16));
  const bondGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 1.0, 10));

  for (let i = 0; i < maxResidues; i++) {
    const aaMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.05,
    });
    disposableMaterials.push(aaMat);
    const bead = new THREE.Mesh(chainGeo, aaMat);
    bead.visible = false;
    polyChainGroup.add(bead);
    chainBeads.push(bead);

    if (i > 0) {
      const bond = new THREE.Mesh(bondGeo, mats.peptideBond);
      bond.visible = false;
      polyChainGroup.add(bond);
      chainBonds.push(bond);
    }
  }
  tagSelectable(polyChainGroup, 'polypeptide');
  root.add(polyChainGroup);
  selectableRoots.push(polyChainGroup);

  // ---------------------------------------------------------------------------
  // Sequence Updater (supports gene switching & live point mutations)
  // ---------------------------------------------------------------------------
  function setSequence(codons: string[], intronBases: RNANucleotide[]) {
    decodedCodons = codons.map((c, idx) => decodeCodon(c, idx));
    stopCodonIndex = decodedCodons.findIndex((c) => c.isStop);
    if (stopCodonIndex === -1) stopCodonIndex = codons.length - 1;

    activeIntronBases = intronBases;
    fullMRNASequence = [
      ...MRNA_LEADER,
      ...codons.flatMap((c) => c.split('') as RNANucleotide[]),
      ...MRNA_POLYA_TAIL,
    ];

    for (let i = 0; i < dnaSegments.length; i++) {
      const base = fullMRNASequence[i % fullMRNASequence.length];
      dnaSegments[i].rungA.material = mats.baseMaterials[base];
      dnaSegments[i].rungB.material = mats.baseMaterials[getComplementDNA(base)];
    }

    for (let i = 0; i < mrnaNodes.length; i++) {
      const base = fullMRNASequence[i] || 'A';
      mrnaNodes[i].stem.material = mats.baseMaterials[base];
      mrnaNodes[i].tip.material = mats.baseMaterials[base];
    }

    for (let i = 0; i < intronBaseBeads.length; i++) {
      const b = activeIntronBases[i % activeIntronBases.length];
      intronBaseBeads[i].material = mats.baseMaterials[b];
    }

    for (let i = 0; i < chainBeads.length; i++) {
      const entry = decodedCodons[i];
      if (entry) {
        (chainBeads[i].material as THREE.MeshStandardMaterial).color.set(entry.color);
      }
    }

    if (decodedCodons[3]?.anticodon) {
      setTRNACodonColors(ambientTRNA1, decodedCodons[3].anticodon, decodedCodons[3].color);
    }
    if (decodedCodons[5]?.anticodon) {
      setTRNACodonColors(ambientTRNA2, decodedCodons[5].anticodon, decodedCodons[5].color);
    }
  }

  // Initialize default sequence
  setSequence(
    ['AUG', 'GUG', 'CAC', 'CUG', 'ACU', 'CCU', 'GAG', 'GAG', 'AAG', 'UCU', 'GCC', 'UAA'],
    ['G', 'U', 'A', 'G', 'A', 'U']
  );

  // Highlight state tracking
  let currentHovered: StructureId | null = null;
  let currentSelected: StructureId | null = null;
  let currentHoveredChoice: number | null = null;

  const setHighlight = (
    hoveredId: StructureId | null,
    selectedId: StructureId | null,
    hoveredChoiceIndex: number | null = null
  ) => {
    currentHovered = hoveredId;
    currentSelected = selectedId;
    currentHoveredChoice = hoveredChoiceIndex;
  };

  const baseSpacing = 0.0112; // curve u distance per base (44 bases fit smoothly)

  function update(progress: number, elapsed: number, matchOptions?: MatchSceneOptions) {
    const t = THREE.MathUtils.clamp(progress, 0, 1);

    // Subtle cytoplasmic particle drift
    for (let i = 0; i < particleCount; i++) {
      const p = particleSeeds[i];
      _vA.set(
        p.x + Math.sin(elapsed * 0.35 + p.phase) * 0.18,
        p.y + Math.cos(elapsed * 0.28 + p.phase) * 0.22,
        p.z
      );
      _scale.set(p.s, p.s, p.s);
      _quat.identity();
      _mat4.compose(_vA, _quat, _scale);
      particleMesh.setMatrixAt(i, _mat4);
    }
    particleMesh.instanceMatrix.needsUpdate = true;

    // Hover / Selection emissive pulse
    const pulse = 0.2 + Math.sin(elapsed * 3.4) * 0.06;
    const activeTarget = currentSelected || currentHovered;
    mats.cellMembrane.emissive.setHex(activeTarget === 'cell_membrane' ? 0x64748b : 0x000000);
    mats.cellMembrane.emissiveIntensity = activeTarget === 'cell_membrane' ? pulse : 0;
    mats.nucleusEnvelope.emissive.setHex(activeTarget === 'nucleus' ? 0x6d28d9 : 0x000000);
    mats.nucleusEnvelope.emissiveIntensity = activeTarget === 'nucleus' ? pulse : 0;
    mats.nuclearPore.emissive.setHex(activeTarget === 'nuclear_pore' ? 0x7c3aed : 0x000000);
    mats.nuclearPore.emissiveIntensity = activeTarget === 'nuclear_pore' ? pulse : 0;
    mats.rnaPolymerase.emissive.setHex(activeTarget === 'rna_polymerase' ? 0x2563eb : 0x000000);
    mats.rnaPolymerase.emissiveIntensity = activeTarget === 'rna_polymerase' ? pulse : 0;
    mats.spliceosome.emissive.setHex(activeTarget === 'spliceosome' ? 0xdb2777 : 0x000000);
    mats.spliceosome.emissiveIntensity = activeTarget === 'spliceosome' ? pulse : 0;
    mats.intronStrand.emissive.setHex(activeTarget === 'intron' ? 0x059669 : 0x000000);
    mats.intronStrand.emissiveIntensity = activeTarget === 'intron' ? pulse : 0;
    mats.capGolden.emissive.setHex(activeTarget === 'cap_tail' ? 0xd97706 : 0x000000);
    mats.capGolden.emissiveIntensity = activeTarget === 'cap_tail' ? pulse : 0;
    mats.dnaStrandA.emissive.setHex(activeTarget === 'dna' ? 0x1d4ed8 : 0x000000);
    mats.dnaStrandA.emissiveIntensity = activeTarget === 'dna' ? pulse : 0;
    mats.mrnaBackbone.emissive.setHex(activeTarget === 'mrna' ? 0x1d4ed8 : 0x000000);
    mats.mrnaBackbone.emissiveIntensity = activeTarget === 'mrna' ? pulse * 1.4 : 0;
    mats.ribosomeSmall.emissive.setHex(activeTarget === 'ribosome_small' ? 0x0891b2 : 0x000000);
    mats.ribosomeSmall.emissiveIntensity = activeTarget === 'ribosome_small' ? pulse : 0;
    mats.ribosomeLarge.emissive.setHex(activeTarget === 'ribosome_large' ? 0x0e7490 : 0x000000);
    mats.ribosomeLarge.emissiveIntensity = activeTarget === 'ribosome_large' ? pulse : 0;
    mats.trnaBody.emissive.setHex(
      activeTarget === 'trna' && currentHoveredChoice === null ? 0x0284c7 : 0x000000
    );
    mats.trnaBody.emissiveIntensity =
      activeTarget === 'trna' && currentHoveredChoice === null ? pulse : 0;
    mats.releaseFactor.emissive.setHex(activeTarget === 'release_factor' ? 0xdc2626 : 0x000000);
    mats.releaseFactor.emissiveIntensity = activeTarget === 'release_factor' ? pulse : 0;

    // -------------------------------------------------------------------------
    // Stage 1: Transcription (0.00 -> 0.16)
    // -------------------------------------------------------------------------
    const transProgress = THREE.MathUtils.clamp(t / 0.16, 0, 1);
    const polyU = THREE.MathUtils.lerp(0.14, 0.86, transProgress);
    const bubbleActive = t < 0.18 ? 1 - THREE.MathUtils.smoothstep(t, 0.15, 0.18) : 0;

    for (let i = 0; i < segCount; i++) {
      const seg = dnaSegments[i];
      _vA.lerpVectors(dnaStart, dnaEnd, seg.u);
      const distToPoly = Math.abs(seg.u - polyU);
      const bubble = bubbleActive * Math.max(0, 1 - distToPoly / 0.19);
      const radius = 0.34 + bubble * 0.42;
      const angle = seg.basePhase + elapsed * 0.12;

      const dy = Math.sin(angle) * radius;
      const dz = Math.cos(angle) * radius;
      seg.backboneA.position.set(_vA.x, _vA.y + dy, _vA.z + dz);
      seg.backboneB.position.set(_vA.x, _vA.y - dy, _vA.z - dz);

      const gap = bubble * 0.24;
      const dirY = Math.sin(angle);
      const dirZ = Math.cos(angle);
      seg.rungA.position.set(
        _vA.x,
        _vA.y + dirY * (radius * 0.48 + gap * 0.5),
        _vA.z + dirZ * (radius * 0.48 + gap * 0.5)
      );
      seg.rungB.position.set(
        _vA.x,
        _vA.y - dirY * (radius * 0.48 + gap * 0.5),
        _vA.z - dirZ * (radius * 0.48 + gap * 0.5)
      );
      _vB.set(0, dirY, dirZ).normalize();
      seg.rungA.quaternion.setFromUnitVectors(_vUp, _vB);
      seg.rungB.quaternion.setFromUnitVectors(_vUp, _vB);
      const rungScale = Math.max(0.45, 1 - bubble * 0.35);
      seg.rungA.scale.set(1, rungScale, 1);
      seg.rungB.scale.set(1, rungScale, 1);
    }

    _vA.lerpVectors(dnaStart, dnaEnd, polyU);
    polyGroup.position.set(_vA.x, _vA.y + Math.sin(elapsed * 1.4) * 0.04, _vA.z + 0.06);
    polyGroup.rotation.z = Math.sin(elapsed * 0.8) * 0.05;
    polyGroup.scale.setScalar(
      t > 0.2 ? THREE.MathUtils.lerp(1, 0.86, THREE.MathUtils.clamp((t - 0.2) / 0.1, 0, 1)) : 1
    );

    // -------------------------------------------------------------------------
    // Stage 2: RNA Processing / Splicing & 5' Cap (0.16 -> 0.28)
    // -------------------------------------------------------------------------
    const procU = THREE.MathUtils.clamp((t - 0.16) / 0.12, 0, 1);
    const inProcessing = t >= 0.14 && t <= 0.32;
    spliceGroup.visible = inProcessing;
    intronGroup.visible = t >= 0.16 && t <= 0.34;

    if (inProcessing) {
      const spliceDock = THREE.MathUtils.smoothstep(procU, 0.0, 0.25);
      const spliceExit = THREE.MathUtils.smoothstep(procU, 0.78, 1.0);
      spliceGroup.position.set(
        -5.8,
        THREE.MathUtils.lerp(4.0, 2.28, spliceDock) + spliceExit * 1.7,
        -0.15
      );
      spliceGroup.rotation.z = elapsed * 0.45;
      spliceGroup.scale.setScalar(1 - spliceExit * 0.4);
    }

    if (intronGroup.visible) {
      const lariatLift = THREE.MathUtils.smoothstep(t, 0.19, 0.33);
      intronGroup.position.set(
        -5.8 + lariatLift * 0.4,
        2.35 + lariatLift * 1.9,
        -0.1 + lariatLift * 0.3
      );
      intronGroup.rotation.z = lariatLift * 1.6 + Math.sin(elapsed) * 0.12;
      intronGroup.scale.setScalar(
        THREE.MathUtils.smoothstep(t, 0.16, 0.21) * (1 - THREE.MathUtils.smoothstep(t, 0.29, 0.34))
      );
    }

    // -------------------------------------------------------------------------
    // Stage 3-5: mRNA Path & Codon Shift
    // -------------------------------------------------------------------------
    const pSiteCurveU = 0.505;
    const codonCurveSpan = baseSpacing * 3;
    const totalElongCycles = Math.max(1, stopCodonIndex - 1); // e.g., 10 cycles (codons 1..10)

    let codonShiftCount = 0;
    if (t >= 0.46 && t < 0.88) {
      const elongU = (t - 0.46) / 0.42;
      const cycleFloat = elongU * totalElongCycles;
      const cycleIdx = Math.floor(cycleFloat);
      const localU = cycleFloat - cycleIdx;
      const stepTrans = THREE.MathUtils.smoothstep(localU, 0.62, 1.0);
      codonShiftCount = cycleIdx + stepTrans;
    } else if (t >= 0.88) {
      codonShiftCount = totalElongCycles;
    }

    const exportFrac = THREE.MathUtils.smoothstep(t, 0.28, 0.38);
    const transGrowth = THREE.MathUtils.smoothstep(t, 0.01, 0.16);

    // Base 0 leads from u=0.04 -> u=0.19 inside nucleus, then exports so codon 0 (base 4) hits P-site
    const startBase0U = THREE.MathUtils.lerp(0.04, 0.18, transGrowth);
    const dockedBase0U = pSiteCurveU - 4 * baseSpacing - codonShiftCount * codonCurveSpan;
    const base0U = THREE.MathUtils.lerp(startBase0U, dockedBase0U, exportFrac);

    // Poly-A tail grows during Stage 2 processing (indices 39..43)
    const polyAGrowth = t >= 0.16 ? THREE.MathUtils.smoothstep(t, 0.2, 0.27) : 0;
    const baseVisibleLimit =
      t < 0.16
        ? Math.max(3, Math.floor(39 * THREE.MathUtils.clamp(t / 0.15, 0.08, 1)))
        : 39 + Math.round(5 * polyAGrowth);

    const visibleTailU = base0U - 1.5 * baseSpacing;
    const maxVisibleU = base0U + (baseVisibleLimit + 0.5) * baseSpacing;

    for (let i = 0; i < mrnaTotalSamples; i++) {
      const f = i / (mrnaTotalSamples - 1);
      const u = THREE.MathUtils.lerp(
        Math.max(0.01, visibleTailU),
        Math.min(0.99, maxVisibleU),
        f
      );
      if (maxVisibleU <= visibleTailU + 0.004) {
        _scale.set(0, 0, 0);
      } else {
        mrnaBasePath.getPointAt(THREE.MathUtils.clamp(u, 0, 1), _vA);
        _scale.set(1, 1, 1);
      }
      _quat.identity();
      _mat4.compose(_vA, _quat, _scale);
      mrnaBackboneInst.setMatrixAt(i, _mat4);
    }
    mrnaBackboneInst.instanceMatrix.needsUpdate = true;

    // Golden 5' Cap sits on base 0 once Stage 2 begins
    const capU = THREE.MathUtils.clamp(base0U - baseSpacing * 0.8, 0.01, 0.98);
    capGroup.visible = t >= 0.16 && base0U > 0.015;
    if (capGroup.visible) {
      mrnaBasePath.getPointAt(capU, _vA);
      capGroup.position.copy(_vA);
      capGroup.rotation.y = elapsed * 0.8;
    }

    for (let i = 0; i < mrnaNodes.length; i++) {
      const node = mrnaNodes[i];
      const u = base0U + i * baseSpacing;
      const visible = i < baseVisibleLimit && u >= 0.02 && u <= 0.985;

      node.stem.visible = visible;
      node.tip.visible = visible;
      if (node.codonBracket) {
        node.codonBracket.visible = visible && u > 0.34;
      }

      if (visible) {
        mrnaBasePath.getPointAt(u, _vA);
        mrnaBasePath.getTangentAt(u, _vB);
        _vC.set(-_vB.y, _vB.x, 0).normalize();

        node.stem.position.copy(_vA).addScaledVector(_vC, 0.19);
        node.stem.quaternion.setFromUnitVectors(_vUp, _vC);
        node.tip.position.copy(_vA).addScaledVector(_vC, 0.36);

        if (node.codonBracket) {
          const midU = THREE.MathUtils.clamp(u + baseSpacing, 0.02, 0.98);
          mrnaBasePath.getPointAt(midU, _vA);
          mrnaBasePath.getTangentAt(midU, _vB);
          _vC.set(-_vB.y, _vB.x, 0).normalize();
          node.codonBracket.position.copy(_vA).addScaledVector(_vC, -0.16);
          node.codonBracket.quaternion.setFromUnitVectors(_vUp, _vC);
        }
      }
    }

    // -------------------------------------------------------------------------
    // Stage 4-6: Ribosome Subunits
    // -------------------------------------------------------------------------
    const smallClamp =
      t < 0.38
        ? 0
        : t < 0.88
          ? THREE.MathUtils.smoothstep(t, 0.38, 0.42)
          : 1 - THREE.MathUtils.smoothstep(t, 0.93, 1.0);
    const largeClamp =
      t < 0.42
        ? 0
        : t < 0.88
          ? THREE.MathUtils.smoothstep(t, 0.42, 0.46)
          : 1 - THREE.MathUtils.smoothstep(t, 0.92, 0.99);

    smallSubunit.position.set(
      ribosomeCenter.x,
      THREE.MathUtils.lerp(-2.85, -1.96, smallClamp) + Math.sin(elapsed * 1.1) * 0.02,
      ribosomeCenter.z
    );
    smallSubunit.rotation.z = THREE.MathUtils.lerp(-0.14, 0, smallClamp);

    largeSubunit.position.set(
      ribosomeCenter.x,
      THREE.MathUtils.lerp(1.35, 0.16, largeClamp) + Math.sin(elapsed * 1.1 + 1.0) * 0.02,
      ribosomeCenter.z
    );
    largeSubunit.rotation.z = THREE.MathUtils.lerp(0.16, 0, largeClamp);

    // -------------------------------------------------------------------------
    // tRNAs, Hydrogen Bonds & Polypeptide Chain
    // -------------------------------------------------------------------------
    const pSiteX = 2.55;
    const aSiteX = 3.56;
    const eSiteX = 1.54;
    const dockedY = -0.34;
    const siteZ = 0.36;

    const matchActive = Boolean(matchOptions?.active);
    ambientTRNA1.group.visible = !matchActive;
    ambientTRNA2.group.visible = !matchActive;
    ambientTRNA1.group.position.y = 2.5 + Math.sin(elapsed * 1.2) * 0.14;
    ambientTRNA1.group.rotation.z = -0.35 + Math.sin(elapsed * 0.8) * 0.06;
    ambientTRNA2.group.position.y = 3.8 + Math.cos(elapsed * 1.0) * 0.16;
    ambientTRNA2.group.rotation.z = -0.5 + Math.cos(elapsed * 0.7) * 0.06;

    tRNAPSite.group.visible = false;
    tRNAASite.group.visible = false;
    tRNAESite.group.visible = false;
    hBondGroup.visible = false;
    rfGroup.visible = false;

    for (const ch of matchChoiceActors) {
      ch.group.visible = false;
    }

    let completedResidues = 0;
    let chainAnchorWorld = _vA.set(pSiteX + 0.3, 0.45, siteZ);
    let foldBlend = 0;

    if (t >= 0.39 && t < 0.46) {
      const initU = THREE.MathUtils.smoothstep(t, 0.39, 0.45);
      tRNAPSite.group.visible = true;
      tRNAPSite.aminoSphere.visible = true;
      const c0 = decodedCodons[0];
      if (c0?.anticodon) setTRNACodonColors(tRNAPSite, c0.anticodon, c0.color);

      tRNAPSite.group.position.set(
        THREE.MathUtils.lerp(4.4, pSiteX, initU),
        THREE.MathUtils.lerp(1.4, dockedY, initU),
        siteZ
      );
      tRNAPSite.group.rotation.z = THREE.MathUtils.lerp(-0.4, 0, initU);
      completedResidues = initU > 0.8 ? 1 : 0;
      chainAnchorWorld.set(pSiteX + 0.56, dockedY + 0.82, siteZ);
    } else if (t >= 0.46 && t < 0.88) {
      const elongU = (t - 0.46) / 0.42;
      const cycleFloat = Math.min(totalElongCycles - 0.0001, elongU * totalElongCycles);
      const cycleIdx = Math.floor(cycleFloat);
      const localU = cycleFloat - cycleIdx;

      const pCodonIdx = cycleIdx;
      const aCodonIdx = cycleIdx + 1;
      const pCodon = decodedCodons[pCodonIdx];
      const aCodon = decodedCodons[aCodonIdx];

      const dockU = THREE.MathUtils.smoothstep(localU, 0.0, 0.38);
      const transferU = THREE.MathUtils.smoothstep(localU, 0.38, 0.62);
      const transU = THREE.MathUtils.smoothstep(localU, 0.62, 1.0);

      tRNAPSite.group.visible = true;
      tRNAPSite.aminoSphere.visible = false;
      if (pCodon?.anticodon) setTRNACodonColors(tRNAPSite, pCodon.anticodon);
      tRNAPSite.group.position.set(
        THREE.MathUtils.lerp(pSiteX, eSiteX, transU),
        dockedY,
        siteZ
      );
      tRNAPSite.group.rotation.z = THREE.MathUtils.lerp(0, 0.08, transU);

      // In Match Mode during decision pause (localU < 0.15), show 3 interactive choice tRNAs in cytoplasm!
      if (matchActive && localU < 0.15 && matchOptions && matchOptions.choices.length === 3) {
        const candidatePositions: [number, number, number][] = [
          [5.6, 2.35, 0.9],
          [7.4, 1.15, 0.65],
          [6.5, 3.55, 0.1],
        ];
        matchOptions.choices.forEach((choice, idx) => {
          const actor = matchChoiceActors[idx];
          actor.group.visible = true;
          if (choice.anticodon) {
            setTRNACodonColors(actor, choice.anticodon, choice.color);
          }
          const basePos = candidatePositions[idx];
          const bob = Math.sin(elapsed * 1.6 + idx * 2.1) * 0.12;
          let px = basePos[0];
          let py = basePos[1] + bob;
          let pz = basePos[2];
          let rotZ = -0.3 + Math.sin(elapsed + idx) * 0.05;

          // Proofreading bounce animation when rejected!
          if (matchOptions.rejectedChoiceIndex === idx && matchOptions.rejectedTimer > 0) {
            const rejPhase = Math.sin(matchOptions.rejectedTimer * Math.PI);
            px = THREE.MathUtils.lerp(basePos[0], aSiteX + 0.5, rejPhase);
            py = THREE.MathUtils.lerp(basePos[1], dockedY + 0.4, rejPhase);
            rotZ += Math.sin(matchOptions.rejectedTimer * Math.PI * 5) * 0.35;
          }

          actor.group.position.set(px, py, pz);
          actor.group.rotation.z = rotZ;

          const isChoiceHovered = currentHoveredChoice === idx;
          actor.bodyMat.emissive.setHex(isChoiceHovered ? 0x0284c7 : 0x000000);
          actor.bodyMat.emissiveIntensity = isChoiceHovered ? 0.32 : 0;
          actor.group.scale.setScalar(isChoiceHovered ? 1.09 : 1.0);
        });
      } else if (aCodon?.anticodon) {
        tRNAASite.group.visible = true;
        setTRNACodonColors(tRNAASite, aCodon.anticodon, aCodon.color);
        tRNAASite.aminoSphere.visible = transferU < 0.45;

        const ax =
          dockU < 1
            ? THREE.MathUtils.lerp(6.4, aSiteX, dockU)
            : THREE.MathUtils.lerp(aSiteX, pSiteX, transU);
        const ay = dockU < 1 ? THREE.MathUtils.lerp(1.9, dockedY, dockU) : dockedY;
        const az = dockU < 1 ? THREE.MathUtils.lerp(0.8, siteZ, dockU) : siteZ;
        tRNAASite.group.position.set(ax, ay, az);
        tRNAASite.group.rotation.z = dockU < 1 ? THREE.MathUtils.lerp(-0.48, 0, dockU) : 0;

        // Hydrogen Bond Bridges appear when A-site tRNA docks and before translocation!
        if (dockU > 0.85 && transU < 0.25) {
          hBondGroup.visible = true;
          const hIntensity = 0.6 + Math.sin(elapsed * 8) * 0.25;
          mats.hBondGlow.emissiveIntensity = hIntensity;
          for (let b = 0; b < 3; b++) {
            const baseCh = aCodon.codon[b] || 'A';
            const triple = baseCh === 'G' || baseCh === 'C';
            hBondMeshes[b].scale.set(triple ? 1.25 : 0.85, 1, triple ? 1.25 : 0.85);
          }
        }
      }

      if (cycleIdx > 0) {
        const exitU = THREE.MathUtils.smoothstep(localU, 0.0, 0.55);
        const eCodon = decodedCodons[cycleIdx - 1];
        if (exitU < 0.98 && eCodon?.anticodon) {
          tRNAESite.group.visible = true;
          tRNAESite.aminoSphere.visible = false;
          setTRNACodonColors(tRNAESite, eCodon.anticodon);
          tRNAESite.group.position.set(
            THREE.MathUtils.lerp(eSiteX, -1.8, exitU),
            THREE.MathUtils.lerp(dockedY, 2.2, exitU),
            THREE.MathUtils.lerp(siteZ, 0.7, exitU)
          );
          tRNAESite.group.rotation.z = THREE.MathUtils.lerp(0.08, 0.55, exitU);
        }
      }

      completedResidues = transferU > 0.3 ? aCodonIdx + 1 : pCodonIdx + 1;
      const pAnchorX = THREE.MathUtils.lerp(pSiteX, eSiteX, transU) + 0.56;
      const aAnchorX = tRNAASite.group.visible ? tRNAASite.group.position.x + 0.56 : pAnchorX;
      const chainX = THREE.MathUtils.lerp(pAnchorX, aAnchorX, transferU);
      chainAnchorWorld.set(chainX, dockedY + 0.82, siteZ);
    } else if (t >= 0.88) {
      // Termination & 3D Protein Folding
      const rfArrive = THREE.MathUtils.smoothstep(t, 0.88, 0.92);
      const releaseU = THREE.MathUtils.smoothstep(t, 0.92, 0.97);
      foldBlend = THREE.MathUtils.smoothstep(t, 0.93, 1.0);

      const lastCoding = decodedCodons[Math.max(0, stopCodonIndex - 1)];
      if (releaseU < 0.95 && lastCoding?.anticodon) {
        tRNAPSite.group.visible = true;
        tRNAPSite.aminoSphere.visible = false;
        setTRNACodonColors(tRNAPSite, lastCoding.anticodon);
        tRNAPSite.group.position.set(
          THREE.MathUtils.lerp(pSiteX, 0.8, releaseU),
          THREE.MathUtils.lerp(dockedY, 1.4, releaseU),
          siteZ
        );
        tRNAPSite.group.rotation.z = THREE.MathUtils.lerp(0, 0.45, releaseU);
      }

      rfGroup.visible = true;
      rfGroup.position.set(
        THREE.MathUtils.lerp(5.8, aSiteX, rfArrive),
        THREE.MathUtils.lerp(1.4, dockedY + 0.15, rfArrive) + releaseU * 0.65,
        siteZ
      );
      rfGroup.rotation.z = THREE.MathUtils.lerp(-0.35, 0, rfArrive);

      completedResidues = stopCodonIndex;
      chainAnchorWorld.set(pSiteX + 0.45, dockedY + 0.95 + releaseU * 1.9, siteZ);
    }

    // Update Polypeptide Chain & 3D Helical Folding at Termination
    for (let i = 0; i < maxResidues; i++) {
      const bead = chainBeads[i];
      if (i >= completedResidues) {
        bead.visible = false;
        continue;
      }
      bead.visible = true;
      const distFromTip = completedResidues - 1 - i;

      // Extended emerging path
      const extX =
        chainAnchorWorld.x +
        Math.sin(distFromTip * 0.85 + elapsed * 1.2) * 0.28 -
        distFromTip * 0.12;
      const extY = chainAnchorWorld.y + distFromTip * 0.34;
      const extZ = chainAnchorWorld.z + Math.cos(distFromTip * 0.7 + elapsed * 0.9) * 0.16;

      // Compact 3D Alpha-Helix / Tertiary Globular Fold
      const helixAngle = i * 1.75 + elapsed * 0.35;
      const foldRadius = 0.44 + Math.sin(i * 0.6) * 0.12;
      const foldX = chainAnchorWorld.x + Math.cos(helixAngle) * foldRadius;
      const foldY = chainAnchorWorld.y + 0.9 + (i - completedResidues * 0.5) * 0.18;
      const foldZ = chainAnchorWorld.z + Math.sin(helixAngle) * foldRadius;

      bead.position.set(
        THREE.MathUtils.lerp(extX, foldX, foldBlend),
        THREE.MathUtils.lerp(extY, foldY, foldBlend),
        THREE.MathUtils.lerp(extZ, foldZ, foldBlend)
      );

      if (activeTarget === 'polypeptide') {
        (bead.material as THREE.MeshStandardMaterial).emissive.setHex(0x64748b);
        (bead.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse;
      } else {
        (bead.material as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
        (bead.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
      }
    }

    for (let i = 0; i < maxResidues - 1; i++) {
      const bond = chainBonds[i];
      if (i + 1 >= completedResidues) {
        bond.visible = false;
        continue;
      }
      bond.visible = true;
      const b1 = chainBeads[i].position;
      const b2 = chainBeads[i + 1].position;
      bond.position.copy(b1).add(b2).multiplyScalar(0.5);
      _vB.subVectors(b2, b1);
      const len = _vB.length();
      bond.scale.set(1, Math.max(0.01, len), 1);
      if (len > 0.001) {
        _vB.divideScalar(len);
        bond.quaternion.setFromUnitVectors(_vUp, _vB);
      }
    }
  }

  function dispose() {
    for (const g of disposableGeometries) {
      g.dispose();
    }
    for (const m of disposableMaterials) {
      m.dispose();
    }
    const trnas = [
      tRNAPSite,
      tRNAASite,
      tRNAESite,
      ambientTRNA1,
      ambientTRNA2,
      ...matchChoiceActors,
    ];
    for (const actor of trnas) {
      if (actor.bodyMat !== mats.trnaBody) {
        actor.bodyMat.dispose();
      }
      actor.aminoMat.dispose();
      for (const pm of actor.prongMats) {
        pm.dispose();
      }
      actor.group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).geometry.dispose();
        }
      });
    }
  }

  return {
    root,
    selectableRoots,
    setSequence,
    setHighlight,
    update,
    dispose,
  };
}
