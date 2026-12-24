import { StageId, StructureId } from './biologyData';

export interface PacketItem {
  id: string;
  label: string;
  detail: string;
  color?: string;
  targetStructure?: StructureId;
  targetStage?: StageId;
  toggleXray?: boolean;
}

export const PACKET_ITEMS: Record<StructureId, PacketItem[]> = {
  cell_membrane: [
    {
      id: 'cell-nucleus',
      label: 'Cell Nucleus',
      detail: 'DNA storage, transcription & RNA splicing',
      color: '#9F86D9',
      targetStructure: 'nucleus',
    },
    {
      id: 'cell-pore',
      label: 'Nuclear Pore Complex',
      detail: 'mRNA export channel to cytoplasm',
      color: '#7C65B8',
      targetStructure: 'nuclear_pore',
    },
    {
      id: 'cell-mrna',
      label: 'Messenger RNA (mRNA)',
      detail: 'Mature genetic transcript in cytoplasm',
      color: '#1E3A8A',
      targetStructure: 'mrna',
    },
    {
      id: 'cell-ribo',
      label: 'Ribosome (40S + 60S)',
      detail: 'Translates mRNA codons into protein',
      color: '#2E98A8',
      targetStructure: 'ribosome_large',
    },
    {
      id: 'cell-trna',
      label: 'Cytoplasmic tRNA Pool',
      detail: 'Amino-acid carriers awaiting codons',
      color: '#3B9ED8',
      targetStructure: 'trna',
    },
    {
      id: 'cell-poly',
      label: 'Synthesized Polypeptide',
      detail: 'Folding protein product',
      color: '#EC4899',
      targetStructure: 'polypeptide',
    },
  ],

  nucleus: [
    {
      id: 'nuc-dna',
      label: 'DNA Double Helix',
      detail: 'Template & coding gene strands',
      color: '#3B82F6',
      targetStructure: 'dna',
    },
    {
      id: 'nuc-pol',
      label: 'RNA Polymerase',
      detail: 'Unzips DNA and builds pre-mRNA',
      color: '#4F74C9',
      targetStructure: 'rna_polymerase',
      targetStage: 'transcription',
    },
    {
      id: 'nuc-splice',
      label: 'Spliceosome Complex',
      detail: 'Removes introns and joins exons',
      color: '#DB2777',
      targetStructure: 'spliceosome',
      targetStage: 'processing',
    },
    {
      id: 'nuc-intron',
      label: 'Excised Intron Lariat',
      detail: 'Non-coding RNA loop snipped out',
      color: '#10B981',
      targetStructure: 'intron',
      targetStage: 'processing',
    },
    {
      id: 'nuc-cap',
      label: "5' Cap & Poly-A Tail",
      detail: 'Protective mRNA end caps',
      color: '#F59E0B',
      targetStructure: 'cap_tail',
      targetStage: 'processing',
    },
    {
      id: 'nuc-pore',
      label: 'Nuclear Pore Complex',
      detail: 'Gateway into the cytoplasm',
      color: '#7C65B8',
      targetStructure: 'nuclear_pore',
      targetStage: 'export',
    },
  ],

  nuclear_pore: [
    {
      id: 'pore-ring',
      label: '8-Subunit Protein Ring',
      detail: 'Octameric nuclear envelope scaffold',
      color: '#7C65B8',
      targetStage: 'export',
    },
    {
      id: 'pore-cargo',
      label: 'Exported mRNA Cargo',
      detail: 'Mature capped mRNA passing outward',
      color: '#1E3A8A',
      targetStructure: 'mrna',
      targetStage: 'export',
    },
    {
      id: 'pore-nuc',
      label: 'Cell Nucleus',
      detail: 'Back to nuclear compartment',
      color: '#9F86D9',
      targetStructure: 'nucleus',
    },
  ],

  dna: [
    {
      id: 'dna-bubble',
      label: 'Transcription Bubble',
      detail: 'Locally unzipped region read by polymerase',
      color: '#4F74C9',
      targetStructure: 'rna_polymerase',
      targetStage: 'transcription',
    },
    {
      id: 'dna-template',
      label: "Template Strand (3' → 5')",
      detail: 'Copied into complementary mRNA bases',
      color: '#2563EB',
      targetStage: 'transcription',
    },
    {
      id: 'dna-coding',
      label: "Coding Strand (5' → 3')",
      detail: 'Matches mRNA sequence (T instead of U)',
      color: '#60A5FA',
      targetStage: 'transcription',
    },
    {
      id: 'dna-mrna',
      label: 'Nascent Pre-mRNA',
      detail: 'Newly synthesized RNA transcript',
      color: '#1E3A8A',
      targetStructure: 'mrna',
    },
  ],

  rna_polymerase: [
    {
      id: 'pol-cleft',
      label: 'Active Catalytic Cleft',
      detail: 'Adds complementary RNA nucleotides (A/U/G/C)',
      color: '#4F74C9',
      targetStage: 'transcription',
    },
    {
      id: 'pol-dna',
      label: 'Unwound DNA Helix',
      detail: 'Double-stranded template inside enzyme',
      color: '#3B82F6',
      targetStructure: 'dna',
    },
    {
      id: 'pol-rna',
      label: 'Emerging RNA Transcript',
      detail: 'Exits toward spliceosome processing',
      color: '#1E3A8A',
      targetStructure: 'mrna',
    },
  ],

  spliceosome: [
    {
      id: 'sp-ring',
      label: 'snRNP Enzyme Ring',
      detail: 'Pinches GU–AG intron boundaries',
      color: '#DB2777',
      targetStage: 'processing',
    },
    {
      id: 'sp-intron',
      label: 'Excised Intron Lariat',
      detail: 'Loop removed from pre-mRNA',
      color: '#10B981',
      targetStructure: 'intron',
      targetStage: 'processing',
    },
    {
      id: 'sp-exons',
      label: 'Joined Coding Exons',
      detail: 'Continuous mature mRNA sequence',
      color: '#1E3A8A',
      targetStructure: 'mrna',
      targetStage: 'export',
    },
  ],

  intron: [
    {
      id: 'int-splice',
      label: 'Spliceosome Complex',
      detail: 'Machine that snipped this intron free',
      color: '#DB2777',
      targetStructure: 'spliceosome',
      targetStage: 'processing',
    },
    {
      id: 'int-mrna',
      label: 'Mature Spliced mRNA',
      detail: 'Remaining coding transcript exported',
      color: '#1E3A8A',
      targetStructure: 'mrna',
    },
  ],

  mrna: [
    {
      id: 'mrna-cap',
      label: "5' Cap & Poly-A Tail",
      detail: 'Protective terminal caps',
      color: '#F59E0B',
      targetStructure: 'cap_tail',
    },
    {
      id: 'mrna-ribo',
      label: 'Ribosome Decoding Center',
      detail: 'Reads codons 3 bases at a time',
      color: '#2E98A8',
      targetStructure: 'ribosome_small',
      targetStage: 'elongation',
    },
  ],

  cap_tail: [
    {
      id: 'ct-cap',
      label: "5' Methylguanosine Cap",
      detail: 'Golden cap guiding 40S ribosome binding',
      color: '#F59E0B',
      targetStage: 'processing',
    },
    {
      id: 'ct-polya',
      label: "3' Poly-A Tail (AAAAA)",
      detail: 'Stabilizes mRNA lifespan in cytoplasm',
      color: '#22C55E',
      targetStage: 'export',
    },
    {
      id: 'ct-mrna',
      label: 'Attached mRNA Codons',
      detail: 'Inspect all 12 codons in this transcript',
      color: '#1E3A8A',
      targetStructure: 'mrna',
    },
  ],

  ribosome_small: [
    {
      id: 'r40-mrna',
      label: 'mRNA Decoding Groove',
      detail: 'Holds active triplet codons in frame',
      color: '#1E3A8A',
      targetStructure: 'mrna',
    },
    {
      id: 'r40-trna',
      label: 'Anticodon Verification',
      detail: 'Checks A=U & G≡C base-pair geometry',
      color: '#3B9ED8',
      targetStructure: 'trna',
      targetStage: 'elongation',
    },
    {
      id: 'r40-large',
      label: 'Large Subunit (60S)',
      detail: 'Catalytic dome clamped above',
      color: '#2E98A8',
      targetStructure: 'ribosome_large',
    },
    {
      id: 'r40-xray',
      label: 'Toggle X-Ray Cutaway',
      detail: 'See inside A, P, and E pockets clearly',
      color: '#0891B2',
      toggleXray: true,
    },
  ],

  ribosome_large: [
    {
      id: 'r60-a',
      label: 'A-Site (Aminoacyl Entry)',
      detail: 'Incoming charged tRNA binds codon here',
      color: '#3B9ED8',
      targetStructure: 'trna',
      targetStage: 'elongation',
    },
    {
      id: 'r60-p',
      label: 'P-Site (Peptidyl Center)',
      detail: 'Transfers peptide bond onto next tRNA',
      color: '#EC4899',
      targetStructure: 'polypeptide',
      targetStage: 'elongation',
    },
    {
      id: 'r60-e',
      label: 'E-Site (Exit Pocket)',
      detail: 'Releases uncharged tRNA to cytoplasm',
      color: '#64748B',
      targetStructure: 'trna',
      targetStage: 'elongation',
    },
    {
      id: 'r60-small',
      label: 'Small Subunit (40S)',
      detail: 'Decoding platform below mRNA',
      color: '#4EB4C4',
      targetStructure: 'ribosome_small',
    },
    {
      id: 'r60-rf',
      label: 'Release Factor Docking',
      detail: 'Binds stop codon to end translation',
      color: '#EF4444',
      targetStructure: 'release_factor',
      targetStage: 'termination',
    },
    {
      id: 'r60-xray',
      label: 'Toggle X-Ray Cutaway',
      detail: 'Make ribosome shell transparent',
      color: '#0891B2',
      toggleXray: true,
    },
  ],

  trna: [
    {
      id: 'trna-anti',
      label: '3-Base Anticodon Loop',
      detail: 'Pairs via hydrogen bonds to mRNA codon',
      color: '#38BDF8',
      targetStructure: 'mrna',
      targetStage: 'elongation',
    },
    {
      id: 'trna-aa',
      label: "3' Amino Acid Cargo",
      detail: 'Delivered into the growing protein chain',
      color: '#F59E0B',
      targetStructure: 'polypeptide',
      targetStage: 'elongation',
    },
    {
      id: 'trna-ribo',
      label: 'Ribosome A / P / E Sites',
      detail: 'Binding pockets inside 60S subunit',
      color: '#2E98A8',
      targetStructure: 'ribosome_large',
    },
  ],

  polypeptide: [
    {
      id: 'poly-fold',
      label: '3D Alpha-Helix Fold',
      detail: 'Jump to Release & Folding stage',
      color: '#EC4899',
      targetStage: 'termination',
    },
    {
      id: 'poly-ribo',
      label: 'Ribosome Exit Tunnel',
      detail: 'Channel inside 60S subunit',
      color: '#2E98A8',
      targetStructure: 'ribosome_large',
    },
  ],

  release_factor: [
    {
      id: 'rf-stop',
      label: 'Stop Codon Recognition',
      detail: 'Reads UAA, UAG, or UGA in A-site',
      color: '#EF4444',
      targetStructure: 'mrna',
      targetStage: 'termination',
    },
    {
      id: 'rf-poly',
      label: 'Released Polypeptide',
      detail: 'Frees completed chain to fold in 3D',
      color: '#EC4899',
      targetStructure: 'polypeptide',
      targetStage: 'termination',
    },
    {
      id: 'rf-ribo',
      label: 'Ribosome Disassembly',
      detail: '40S & 60S subunits separate',
      color: '#2E98A8',
      targetStructure: 'ribosome_large',
      targetStage: 'termination',
    },
  ],
};
