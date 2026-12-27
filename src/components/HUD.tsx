import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Focus,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BASE_HEX_CSS,
  CAMERA_PRESETS,
  CameraPresetId,
  decodeCodon,
  GENE_PRESETS,
  GenePresetId,
  Nucleotide,
  STAGES,
  StageDefinition,
  StageId,
  STRUCTURES,
  StructureId,
} from '../data/biologyData';
import { PACKET_ITEMS, PacketItem } from '../data/packetContents';
import { HoverState } from './MolecularViewport';

interface HUDProps {
  progress: number;
  activeStage: StageDefinition;
  isPlaying: boolean;
  speed: number;
  cameraPreset: CameraPresetId;
  geneId: GenePresetId;
  codons: string[];
  xrayMode: boolean;
  soundEnabled: boolean;
  hovered: HoverState | null;
  selectedId: StructureId | null;
  canGoBack: boolean;
  controlsCollapsed: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  onStepCodon: (delta: -1 | 1) => void;
  onSelectStage: (stage: StageDefinition) => void;
  onJumpToStageId: (stageId: StageId) => void;
  onJumpToCodon: (codonIndex: number) => void;
  onMutateBase: (codonIndex: number, basePos: number) => void;
  onApplyFeaturedMutation: () => void;
  onResetGeneSequence: () => void;
  onChangeSpeed: (nextSpeed: number) => void;
  onSelectCamera: (preset: CameraPresetId) => void;
  onChangeGene: (nextGene: GenePresetId) => void;
  onToggleXray: () => void;
  onToggleSound: () => void;
  onInspectPacket: (id: StructureId) => void;
  onInspectorBack: () => void;
  onCloseInspector: () => void;
  onToggleCollapse: () => void;
}

function getActiveTranslationContext(progress: number, codons: string[]) {
  const decoded = codons.map((c, i) => decodeCodon(c, i));
  let stopIdx = decoded.findIndex((c) => c.isStop);
  if (stopIdx === -1) stopIdx = decoded.length - 1;

  if (progress < 0.38) return null;
  if (progress < 0.46) {
    return { codon: decoded[0], residueCount: progress > 0.44 ? 1 : 0 };
  }
  if (progress < 0.88) {
    const totalCycles = Math.max(1, stopIdx - 1);
    const elongU = (progress - 0.46) / 0.42;
    const cycleIdx = Math.min(totalCycles - 1, Math.floor(elongU * totalCycles));
    const localU = elongU * totalCycles - cycleIdx;
    const activeIdx = localU > 0.62 ? Math.min(stopIdx, cycleIdx + 1) : cycleIdx + 1;
    return {
      codon: decoded[Math.min(stopIdx, activeIdx)],
      residueCount: Math.min(stopIdx, cycleIdx + (localU > 0.45 ? 2 : 1)),
    };
  }
  return { codon: decoded[stopIdx], residueCount: stopIdx };
}

export default function HUD({
  progress,
  activeStage,
  isPlaying,
  speed,
  cameraPreset,
  geneId,
  codons,
  xrayMode,
  soundEnabled,
  hovered,
  selectedId,
  canGoBack,
  controlsCollapsed,
  onTogglePlay,
  onReset,
  onStepCodon,
  onSelectStage,
  onJumpToStageId,
  onJumpToCodon,
  onMutateBase,
  onApplyFeaturedMutation,
  onResetGeneSequence,
  onChangeSpeed,
  onSelectCamera,
  onChangeGene,
  onToggleXray,
  onToggleSound,
  onInspectPacket,
  onInspectorBack,
  onCloseInspector,
  onToggleCollapse,
}: HUDProps) {
  const gene = GENE_PRESETS[geneId];
  const selectedInfo = selectedId ? STRUCTURES[selectedId] : null;
  const hoveredInfo = hovered ? STRUCTURES[hovered.structureId] : null;
  const packetItems: PacketItem[] = selectedId ? PACKET_ITEMS[selectedId] || [] : [];
  const translationCtx = getActiveTranslationContext(progress, codons);

  const decodedCodons = codons.map((c, idx) => decodeCodon(c, idx));
  let stopCodonIndex = decodedCodons.findIndex((c) => c.isStop);
  if (stopCodonIndex === -1) stopCodonIndex = decodedCodons.length - 1;

  const hasMutations = codons.some((c, idx) => c !== gene.codons[idx]);

  const tooltipLeft = hovered
    ? Math.min(Math.max(hovered.x + 14, 16), window.innerWidth - 260)
    : 0;
  const tooltipTop = hovered
    ? Math.min(Math.max(hovered.y - 36, 16), window.innerHeight - 56)
    : 0;

  const handlePacketItemClick = (item: PacketItem) => {
    if (item.toggleXray) {
      onToggleXray();
      return;
    }
    if (item.targetStage) {
      onJumpToStageId(item.targetStage);
    }
    if (item.targetStructure) {
      onInspectPacket(item.targetStructure);
      onSelectCamera(STRUCTURES[item.targetStructure].focusCamera);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      {/* Minimal Top-Left Header */}
      <header className="pointer-events-none fixed top-5 left-6 flex items-baseline gap-2.5">
        <h1 className="text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap">
          RNA Translation
        </h1>
        <span className="text-slate-300" aria-hidden="true">
          ·
        </span>
        <span className="text-sm font-medium text-slate-600 whitespace-nowrap">
          {activeStage.index}. {activeStage.label}
        </span>
        <span className="hidden sm:inline text-slate-300" aria-hidden="true">
          ·
        </span>
        <span className="hidden sm:inline text-sm text-slate-500 whitespace-nowrap">
          {gene.label}
        </span>
      </header>

      {/* Hover-Only Single-Line Structure Tooltip */}
      {hovered && hoveredInfo && (
        <div
          className="pointer-events-none fixed z-30 flex items-center gap-2 rounded-lg border border-[#DCE5EA] bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-900 shadow-sm"
          style={{
            transform: `translate3d(${tooltipLeft}px, ${tooltipTop}px, 0)`,
          }}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: hoveredInfo.accentColor }}
            aria-hidden="true"
          />
          <span className="whitespace-nowrap">{hoveredInfo.name}</span>
        </div>
      )}

      {/* Click-to-Inspect Interactive Packet Contents Card */}
      {selectedInfo && (
        <aside
          aria-label="Selected structure packet contents"
          className="pointer-events-auto fixed top-5 right-5 z-20 flex max-h-[calc(100vh-170px)] w-84 max-w-[calc(100vw-2.5rem)] flex-col rounded-xl border border-[#DCE5EA] bg-white/95 p-4 shadow-sm"
        >
          {/* Card Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                {canGoBack && (
                  <button
                    type="button"
                    onClick={onInspectorBack}
                    title="Back to previous packet"
                    className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                )}
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: selectedInfo.accentColor }}
                  aria-hidden="true"
                />
                <span className="truncate">{selectedInfo.category}</span>
              </div>
              <h2 className="mt-1 text-sm font-semibold text-slate-900">
                {selectedInfo.name}
              </h2>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onSelectCamera(selectedInfo.focusCamera)}
                title="Focus camera here"
                aria-label="Focus camera on structure"
                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              >
                <Focus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onCloseInspector}
                aria-label="Close inspector"
                className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            {selectedInfo.summary}
          </p>

          {/* Scrollable Interactive Contents Inside Packet */}
          <div className="mt-3 flex-1 overflow-y-auto border-t border-slate-100 pt-2.5 pr-0.5 space-y-2">
            {/* Standard Sub-Parts List */}
            {packetItems.length > 0 && (
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-slate-400">
                  Inside this packet
                </div>
                {packetItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePacketItemClick(item)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-transparent bg-slate-50/80 px-2.5 py-1.5 text-left transition-colors hover:border-slate-200 hover:bg-slate-100/80"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color || '#64748B' }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-800 truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {item.detail}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            )}

            {/* mRNA Packet: All 12 Codons (Click to Jump or Click Base to Mutate) */}
            {selectedInfo.id === 'mrna' && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-400">
                    Codons inside mRNA (click base to edit)
                  </span>
                  {hasMutations && (
                    <button
                      type="button"
                      onClick={onResetGeneSequence}
                      className="text-[11px] font-medium text-blue-700 hover:underline"
                    >
                      Restore
                    </button>
                  )}
                </div>

                {gene.featuredMutation && (
                  <button
                    type="button"
                    onClick={onApplyFeaturedMutation}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100"
                  >
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span className="truncate">{gene.featuredMutation.label}</span>
                  </button>
                )}

                <div className="space-y-1">
                  {decodedCodons.map((entry, cIdx) => {
                    const isMutated = entry.codon !== gene.codons[cIdx];
                    const isActiveCodon =
                      translationCtx?.codon.index === cIdx;
                    return (
                      <div
                        key={cIdx}
                        className={`flex items-center justify-between rounded-lg border px-2 py-1 text-xs ${
                          isActiveCodon
                            ? 'border-blue-300 bg-blue-50/70'
                            : isMutated
                              ? 'border-amber-300 bg-amber-50/60'
                              : 'border-slate-100 bg-slate-50/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onJumpToCodon(cIdx)}
                          className="font-mono-tabular text-[11px] text-slate-400 hover:text-blue-700"
                          title="Jump ribosome to this codon"
                        >
                          {String(cIdx + 1).padStart(2, '0')}
                        </button>
                        <div className="flex items-center gap-0.5">
                          {entry.codon.split('').map((base, bIdx) => (
                            <button
                              key={bIdx}
                              type="button"
                              onClick={() => onMutateBase(cIdx, bIdx)}
                              title="Click to cycle nucleotide (A/U/G/C)"
                              className="font-mono-tabular h-5 w-4 rounded text-xs font-semibold hover:bg-white"
                              style={{ color: BASE_HEX_CSS[base as Nucleotide] }}
                            >
                              {base}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => onJumpToCodon(cIdx)}
                          className="flex items-center gap-1.5 text-right hover:text-blue-700"
                        >
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: entry.color }}
                          />
                          <span className="font-mono-tabular w-10 text-[11px] font-medium text-slate-700">
                            {entry.shortName}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Polypeptide Packet: Every Amino Acid Residue in the Chain */}
            {selectedInfo.id === 'polypeptide' && (
              <div className="space-y-1 pt-1">
                <div className="text-[11px] font-medium text-slate-400">
                  Amino acids in chain (click to inspect step)
                </div>
                {decodedCodons.slice(0, stopCodonIndex).map((entry, idx) => {
                  const isBuilt = translationCtx
                    ? idx < translationCtx.residueCount
                    : false;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onJumpToCodon(idx)}
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                        isBuilt
                          ? 'border-slate-200 bg-white hover:bg-slate-50'
                          : 'border-slate-100 bg-slate-50/60 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: entry.color }}
                        />
                        <span className="font-medium text-slate-800">
                          {idx + 1}. {entry.aminoAcid}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-[11px] text-slate-500">
                        {entry.codon} · {entry.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Intron Packet: Non-Coding Bases Inside Lariat */}
            {selectedInfo.id === 'intron' && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-medium text-slate-400">
                  Excised nucleotides ({gene.intronBases.length} bases)
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                  {gene.intronBases.map((b, i) => (
                    <span
                      key={i}
                      className="font-mono-tabular text-xs font-semibold"
                      style={{ color: BASE_HEX_CSS[b] }}
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* tRNA Packet: Live Anticodon & Amino Acid Cargo */}
            {selectedInfo.id === 'trna' && translationCtx && !translationCtx.codon.isStop && (
              <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Active Anticodon</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {translationCtx.codon.anticodon}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-slate-500">Carrying</span>
                  <span className="font-medium text-slate-900">
                    {translationCtx.codon.aminoAcid} ({translationCtx.codon.shortName})
                  </span>
                </div>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Simple Collapsible Bottom Dock (Zero Sliders) */}
      <div
        className={`pointer-events-none fixed bottom-4 left-1/2 z-20 flex w-[min(920px,95vw)] -translate-x-1/2 flex-col items-center transition-transform duration-200 ease-out ${
          controlsCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!controlsCollapsed}
          title="Toggle controls (H)"
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5EA] bg-white/95 px-3 py-1 text-xs font-medium text-slate-600 shadow-xs transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
        >
          {controlsCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Show Controls
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Hide Controls
            </>
          )}
        </button>

        <div className="pointer-events-auto w-full rounded-2xl border border-[#DCE5EA] bg-white/95 p-3 shadow-sm">
          {/* 6 Clickable Biological Stages */}
          <div
            role="tablist"
            aria-label="Process stages"
            className="grid grid-cols-3 sm:grid-cols-6 gap-1 rounded-xl bg-slate-100/90 p-1"
          >
            {STAGES.map((stage) => {
              const isActive = stage.id === activeStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectStage(stage)}
                  className={`rounded-lg px-2 py-1.5 text-center text-xs font-medium transition-colors whitespace-nowrap truncate ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {stage.index}. {stage.label}
                </button>
              );
            })}
          </div>

          {/* Transport, Gene Presets, Utilities & Camera Views */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-0.5">
            {/* Left: Play/Pause, Step, Reset, Speed */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    {progress >= 0.995 ? 'Replay' : 'Play'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onStepCodon(-1)}
                title="Previous step"
                aria-label="Previous step"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 shrink-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onStepCodon(1)}
                title="Next step"
                aria-label="Next step"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 shrink-0"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onReset}
                title="Reset"
                aria-label="Reset simulation"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <div
                className="ml-0.5 flex items-center rounded-lg bg-slate-100 p-0.5"
                role="group"
                aria-label="Playback speed"
              >
                {[1, 2, 4, 8].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onChangeSpeed(s)}
                    className={`font-mono-tabular rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      speed === s
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s}×
                  </button>
                ))}
              </div>
            </div>

            {/* Center: Gene Presets */}
            <div
              role="group"
              aria-label="Gene template"
              className="hidden md:flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
            >
              {(Object.keys(GENE_PRESETS) as GenePresetId[]).map((gid) => (
                <button
                  key={gid}
                  type="button"
                  onClick={() => onChangeGene(gid)}
                  className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    geneId === gid
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {GENE_PRESETS[gid].label}
                </button>
              ))}
            </div>

            {/* Right: X-Ray, Sound & Camera Presets */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleXray}
                aria-pressed={xrayMode}
                title="Toggle X-Ray Cutaway"
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  xrayMode
                    ? 'border-blue-200 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                X-Ray
              </button>
              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={soundEnabled}
                title={soundEnabled ? 'Mute sound' : 'Enable sound'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:text-slate-900 shrink-0"
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>

              <div
                className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
                role="group"
                aria-label="Camera views"
              >
                {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((pid) => {
                  const preset = CAMERA_PRESETS[pid];
                  const isCamActive = cameraPreset === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => onSelectCamera(pid)}
                      className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isCamActive
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
