export type Nucleotide = 'A' | 'U' | 'G' | 'C' | 'T';
export type RNANucleotide = 'A' | 'U' | 'G' | 'C';

export type StageId =
  | 'transcription'
  | 'processing'
  | 'export'
  | 'initiation'
  | 'elongation'
  | 'termination';

export type CameraPresetId = 'overview' | 'nucleus' | 'ribosome';
export type GenePresetId = 'hemoglobin' | 'insulin' | 'gfp';

export type StructureId =
  | 'cell_membrane'
  | 'nucleus'
  | 'nuclear_pore'
  | 'dna'
  | 'rna_polymerase'
  | 'spliceosome'
  | 'intron'
  | 'mrna'
  | 'cap_tail'
  | 'ribosome_small'
  | 'ribosome_large'
  | 'trna'
  | 'polypeptide'
  | 'release_factor';

export interface StageDefinition {
  id: StageId;
  index: number;
  label: string;
  start: number;
  end: number;
  anchor: number;
  defaultCamera: CameraPresetId;
}

export interface AminoAcidMeta {
  aminoAcid: string;
  shortName: string;
  color: string;
  hydrophobic?: boolean;
  isStop?: boolean;
}

export interface CodonEntry extends AminoAcidMeta {
  index: number;
  codon: string;
  anticodon: string | null;
  isStart?: boolean;
}

export interface GenePreset {
  id: GenePresetId;
  label: string;
  subtitle: string;
  codons: string[]; // 12 codons (index 0..10 coding, index 11 stop or customizable)
  intronBases: RNANucleotide[]; // 6 bases excised during RNA processing
  featuredMutation?: {
    codonIndex: number;
    mutatedCodon: string;
    label: string;
  };
}

export interface StructureInfo {
  id: StructureId;
  name: string;
  category: string;
  summary: string;
  accentColor: string;
  focusCamera: CameraPresetId;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

// 5 full minutes (300 seconds) at 1x speed
export const FULL_DURATION_SECONDS = 300;

export const BASE_COLORS: Record<Nucleotide, number> = {
  A: 0x22c55e,
  U: 0xf97316,
  T: 0xea580c,
  G: 0xa855f7,
  C: 0x38bdf8,
};

export const BASE_HEX_CSS: Record<Nucleotide, string> = {
  A: '#22C55E',
  U: '#F97316',
  T: '#EA580C',
  G: '#A855F7',
  C: '#38BDF8',
};

export const RNA_BASES: RNANucleotide[] = ['A', 'U', 'G', 'C'];

export function getRNAComplement(codon: string): string {
  const map: Record<string, string> = { A: 'U', U: 'A', G: 'C', C: 'G' };
  return codon
    .split('')
    .map((b) => map[b] || 'A')
    .join('');
}

export function getHydrogenBondCount(base: string): number {
  return base === 'G' || base === 'C' ? 3 : 2;
}

// Complete standard 64-codon genetic code lookup
const AA_STYLES: Record<string, AminoAcidMeta> = {
  Phe: { aminoAcid: 'Phenylalanine', shortName: 'Phe', color: '#6366F1', hydrophobic: true },
  Leu: { aminoAcid: 'Leucine', shortName: 'Leu', color: '#14B8A6', hydrophobic: true },
  Ile: { aminoAcid: 'Isoleucine', shortName: 'Ile', color: '#0D9488', hydrophobic: true },
  Met: { aminoAcid: 'Methionine', shortName: 'Met', color: '#F59E0B', hydrophobic: true },
  Val: { aminoAcid: 'Valine', shortName: 'Val', color: '#10B981', hydrophobic: true },
  Ser: { aminoAcid: 'Serine', shortName: 'Ser', color: '#EC4899' },
  Pro: { aminoAcid: 'Proline', shortName: 'Pro', color: '#F43F5E' },
  Thr: { aminoAcid: 'Threonine', shortName: 'Thr', color: '#FB7185' },
  Ala: { aminoAcid: 'Alanine', shortName: 'Ala', color: '#34D399', hydrophobic: true },
  Tyr: { aminoAcid: 'Tyrosine', shortName: 'Tyr', color: '#D946EF' },
  His: { aminoAcid: 'Histidine', shortName: 'His', color: '#3B82F6' },
  Gln: { aminoAcid: 'Glutamine', shortName: 'Gln', color: '#0EA5E9' },
  Asn: { aminoAcid: 'Asparagine', shortName: 'Asn', color: '#38BDF8' },
  Lys: { aminoAcid: 'Lysine', shortName: 'Lys', color: '#2563EB' },
  Asp: { aminoAcid: 'Aspartic Acid', shortName: 'Asp', color: '#E11D48' },
  Glu: { aminoAcid: 'Glutamic Acid', shortName: 'Glu', color: '#F97316' },
  Cys: { aminoAcid: 'Cysteine', shortName: 'Cys', color: '#EAB308' },
  Trp: { aminoAcid: 'Tryptophan', shortName: 'Trp', color: '#7C3AED', hydrophobic: true },
  Arg: { aminoAcid: 'Arginine', shortName: 'Arg', color: '#06B6D4' },
  Gly: { aminoAcid: 'Glycine', shortName: 'Gly', color: '#8B5CF6' },
  STOP: { aminoAcid: 'Stop Signal', shortName: 'STOP', color: '#EF4444', isStop: true },
};

const CODON_TABLE: Record<string, string> = {
  UUU: 'Phe', UUC: 'Phe', UUA: 'Leu', UUG: 'Leu',
  CUU: 'Leu', CUC: 'Leu', CUA: 'Leu', CUG: 'Leu',
  AUU: 'Ile', AUC: 'Ile', AUA: 'Ile', AUG: 'Met',
  GUU: 'Val', GUC: 'Val', GUA: 'Val', GUG: 'Val',
  UCU: 'Ser', UCC: 'Ser', UCA: 'Ser', UCG: 'Ser',
  CCU: 'Pro', CCC: 'Pro', CCA: 'Pro', CCG: 'Pro',
  ACU: 'Thr', ACC: 'Thr', ACA: 'Thr', ACG: 'Thr',
  GCU: 'Ala', GCC: 'Ala', GCA: 'Ala', GCG: 'Ala',
  UAU: 'Tyr', UAC: 'Tyr', UAA: 'STOP', UAG: 'STOP',
  CAU: 'His', CAC: 'His', CAA: 'Gln', CAG: 'Gln',
  AAU: 'Asn', AAC: 'Asn', AAA: 'Lys', AAG: 'Lys',
  GAU: 'Asp', GAC: 'Asp', GAA: 'Glu', GAG: 'Glu',
  UGU: 'Cys', UGC: 'Cys', UGA: 'STOP', UGG: 'Trp',
  CGU: 'Arg', CGC: 'Arg', CGA: 'Arg', CGG: 'Arg',
  AGU: 'Ser', AGC: 'Ser', AGA: 'Arg', AGG: 'Arg',
  GGU: 'Gly', GGC: 'Gly', GGA: 'Gly', GGG: 'Gly',
};

export function decodeCodon(codon: string, index: number): CodonEntry {
  const short = CODON_TABLE[codon] || 'Gly';
  const meta = AA_STYLES[short] || AA_STYLES.Gly;
  return {
    index,
    codon,
    anticodon: meta.isStop ? null : getRNAComplement(codon),
    isStart: index === 0 && codon === 'AUG',
    ...meta,
  };
}

export const GENE_PRESETS: Record<GenePresetId, GenePreset> = {
  hemoglobin: {
    id: 'hemoglobin',
    label: 'Hemoglobin β',
    subtitle: 'Oxygen-binding beta-globin N-terminus',
    codons: ['AUG', 'GUG', 'CAC', 'CUG', 'ACU', 'CCU', 'GAG', 'GAG', 'AAG', 'UCU', 'GCC', 'UAA'],
    intronBases: ['G', 'U', 'A', 'G', 'A', 'U'],
    featuredMutation: {
      codonIndex: 6,
      mutatedCodon: 'GUG',
      label: 'Sickle-Cell Variant (Glu → Val)',
    },
  },
  insulin: {
    id: 'insulin',
    label: 'Insulin B-Chain',
    subtitle: 'Metabolic hormone peptide segment',
    codons: ['AUG', 'UUU', 'GUG', 'AAC', 'CAA', 'CAC', 'UUG', 'UGC', 'GGU', 'UCA', 'CAC', 'UAG'],
    intronBases: ['G', 'U', 'C', 'A', 'G', 'U'],
    featuredMutation: {
      codonIndex: 7,
      mutatedCodon: 'UGA',
      label: 'Premature Stop (Cys → STOP)',
    },
  },
  gfp: {
    id: 'gfp',
    label: 'GFP Chromophore',
    subtitle: 'Bioluminescent Ser-Tyr-Gly triad motif',
    codons: ['AUG', 'AGU', 'AAA', 'GGA', 'GAA', 'GAG', 'CUG', 'UUC', 'UCA', 'UAC', 'GGU', 'UGA'],
    intronBases: ['G', 'U', 'G', 'C', 'A', 'G'],
    featuredMutation: {
      codonIndex: 9,
      mutatedCodon: 'CAC',
      label: 'Chromophore Loss (Tyr → His)',
    },
  },
};

export const MRNA_LEADER: RNANucleotide[] = ['G', 'U', 'C'];
export const MRNA_POLYA_TAIL: RNANucleotide[] = ['A', 'A', 'A', 'A', 'A'];

export const STAGES: StageDefinition[] = [
  {
    id: 'transcription',
    index: 1,
    label: 'Transcription',
    start: 0.0,
    end: 0.16,
    anchor: 0.08,
    defaultCamera: 'nucleus',
  },
  {
    id: 'processing',
    index: 2,
    label: 'RNA Splicing',
    start: 0.16,
    end: 0.28,
    anchor: 0.22,
    defaultCamera: 'nucleus',
  },
  {
    id: 'export',
    index: 3,
    label: 'Nuclear Export',
    start: 0.28,
    end: 0.38,
    anchor: 0.33,
    defaultCamera: 'overview',
  },
  {
    id: 'initiation',
    index: 4,
    label: 'Initiation',
    start: 0.38,
    end: 0.46,
    anchor: 0.42,
    defaultCamera: 'ribosome',
  },
  {
    id: 'elongation',
    index: 5,
    label: 'Elongation',
    start: 0.46,
    end: 0.88,
    anchor: 0.46,
    defaultCamera: 'ribosome',
  },
  {
    id: 'termination',
    index: 6,
    label: 'Fold & Release',
    start: 0.88,
    end: 1.0,
    anchor: 0.93,
    defaultCamera: 'ribosome',
  },
];

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  overview: {
    id: 'overview',
    label: 'Full Cell',
    position: [0.6, 4.2, 23.0],
    target: [0.2, 0.2, 0.0],
  },
  nucleus: {
    id: 'nucleus',
    label: 'Nucleus',
    position: [-5.6, 3.6, 9.8],
    target: [-6.3, 2.5, -0.4],
  },
  ribosome: {
    id: 'ribosome',
    label: 'Ribosome',
    position: [3.2, 2.0, 10.4],
    target: [2.9, -0.5, 0.35],
  },
};

export const STRUCTURES: Record<StructureId, StructureInfo> = {
  cell_membrane: {
    id: 'cell_membrane',
    name: 'Cell & Cytoplasm',
    category: 'Cellular Environment',
    summary: 'Phospholipid plasma membrane enclosing the cytoplasm, organelles, mRNA transcripts, ribosomes, and tRNA pool.',
    accentColor: '#64748B',
    focusCamera: 'overview',
  },
  nucleus: {
    id: 'nucleus',
    name: 'Cell Nucleus',
    category: 'Pre-Process · Transcription & Splicing',
    summary: 'Protective double-membrane compartment housing chromosomal DNA where pre-mRNA is transcribed and spliced.',
    accentColor: '#9F86D9',
    focusCamera: 'nucleus',
  },
  nuclear_pore: {
    id: 'nuclear_pore',
    name: 'Nuclear Pore Complex',
    category: 'Transport Gateway',
    summary: 'Eight-fold protein channel embedded in the nuclear envelope that exports mature capped mRNA to the cytoplasm.',
    accentColor: '#7C65B8',
    focusCamera: 'overview',
  },
  dna: {
    id: 'dna',
    name: 'DNA Double Helix',
    category: 'Genetic Template',
    summary: 'Double-stranded genetic blueprint that locally unzips inside RNA Polymerase to expose template nucleotides.',
    accentColor: '#3B82F6',
    focusCamera: 'nucleus',
  },
  rna_polymerase: {
    id: 'rna_polymerase',
    name: 'RNA Polymerase',
    category: 'Transcription Enzyme',
    summary: 'Enzyme complex that separates DNA strands and catalyzes complementary base pairing into a pre-mRNA strand.',
    accentColor: '#4F74C9',
    focusCamera: 'nucleus',
  },
  spliceosome: {
    id: 'spliceosome',
    name: 'Spliceosome Complex',
    category: 'RNA Processing',
    summary: 'Ribonucleoprotein machine that recognizes intron boundaries, loops out non-coding introns, and joins exons.',
    accentColor: '#DB2777',
    focusCamera: 'nucleus',
  },
  intron: {
    id: 'intron',
    name: 'Excised Intron Lariat',
    category: 'Non-Coding Segment',
    summary: 'Non-coding RNA loop snipped away during splicing before the mature mRNA leaves the nucleus.',
    accentColor: '#10B981',
    focusCamera: 'nucleus',
  },
  mrna: {
    id: 'mrna',
    name: 'Messenger RNA (mRNA)',
    category: 'Genetic Carrier',
    summary: 'Mature RNA transcript carrying triplet codons from the nucleus through the ribosomal decoding groove.',
    accentColor: '#1E3A8A',
    focusCamera: 'overview',
  },
  cap_tail: {
    id: 'cap_tail',
    name: "5' Cap & Poly-A Tail",
    category: 'mRNA Protection',
    summary: "Protective 5' methylguanosine cap and 3' poly-A tail that stabilize mRNA and recruit the ribosome.",
    accentColor: '#F59E0B',
    focusCamera: 'overview',
  },
  ribosome_small: {
    id: 'ribosome_small',
    name: 'Ribosome — Small Subunit (40S)',
    category: 'Decoding Center',
    summary: 'Binds mRNA and verifies codon–anticodon hydrogen bond geometry before peptide bond formation.',
    accentColor: '#4EB4C4',
    focusCamera: 'ribosome',
  },
  ribosome_large: {
    id: 'ribosome_large',
    name: 'Ribosome — Large Subunit (60S)',
    category: 'Catalytic Core',
    summary: 'Houses the A, P, and E binding pockets and catalyzes peptide bond transfer to the growing polypeptide.',
    accentColor: '#2E98A8',
    focusCamera: 'ribosome',
  },
  trna: {
    id: 'trna',
    name: 'Transfer RNA (tRNA)',
    category: 'Molecular Adaptor',
    summary: 'L-shaped RNA adaptor pairing a 3-base anticodon with an mRNA codon while delivering a specific amino acid.',
    accentColor: '#3B9ED8',
    focusCamera: 'ribosome',
  },
  polypeptide: {
    id: 'polypeptide',
    name: 'Polypeptide / Folded Protein',
    category: 'Protein Product',
    summary: 'Chain of amino acids linked by peptide bonds that folds into a 3D functional structure after release.',
    accentColor: '#EC4899',
    focusCamera: 'ribosome',
  },
  release_factor: {
    id: 'release_factor',
    name: 'Release Factor',
    category: 'Termination Complex',
    summary: 'Protein complex recognizing a stop codon (UAA, UAG, or UGA) to cleave the finished polypeptide.',
    accentColor: '#EF4444',
    focusCamera: 'ribosome',
  },
};

export function getStageForProgress(t: number): StageDefinition {
  const clamped = Math.max(0, Math.min(1, t));
  for (const stage of STAGES) {
    if (clamped >= stage.start && clamped <= stage.end) {
      return stage;
    }
  }
  return STAGES[STAGES.length - 1];
}
