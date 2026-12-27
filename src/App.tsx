import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { molecularAudio } from './audio/molecularAudio';
import HUD from './components/HUD';
import MolecularViewport, { HoverState } from './components/MolecularViewport';
import {
  CameraPresetId,
  decodeCodon,
  GENE_PRESETS,
  GenePresetId,
  getStageForProgress,
  RNA_BASES,
  STAGES,
  StageDefinition,
  StageId,
  StructureId,
} from './data/biologyData';

export default function App() {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [progress, setProgress] = useState<number>(
    prefersReducedMotion ? 0.52 : 0.015
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(!prefersReducedMotion);
  const [speed, setSpeed] = useState<number>(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('overview');
  const [cameraTrigger, setCameraTrigger] = useState<number>(0);
  const [geneId, setGeneId] = useState<GenePresetId>('hemoglobin');
  const [codons, setCodons] = useState<string[]>(() => [...GENE_PRESETS.hemoglobin.codons]);
  const [xrayMode, setXrayMode] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [hovered, setHovered] = useState<HoverState | null>(null);
  const [historyStack, setHistoryStack] = useState<StructureId[]>([]);
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);

  const selectedStructure =
    historyStack.length > 0 ? historyStack[historyStack.length - 1] : null;

  const prevStageIdRef = useRef<string>('transcription');
  const activeStage = getStageForProgress(progress);
  const gene = GENE_PRESETS[geneId];

  const stopCodonIndex = useMemo(() => {
    const idx = codons.findIndex((c, i) => decodeCodon(c, i).isStop);
    return idx === -1 ? codons.length - 1 : idx;
  }, [codons]);

  const totalElongCycles = Math.max(1, stopCodonIndex - 1);

  useEffect(() => {
    if (activeStage.id !== prevStageIdRef.current) {
      if (activeStage.id === 'processing') {
        molecularAudio.playSpliceExcise();
      } else if (activeStage.id === 'termination') {
        molecularAudio.playProteinFolded();
      }
      prevStageIdRef.current = activeStage.id;
    }
  }, [activeStage.id]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && progress >= 0.995) {
        setProgress(0);
      }
      return !prev;
    });
  }, [progress]);

  const handleReset = useCallback(() => {
    setProgress(0);
    setIsPlaying(false);
    setCameraPreset('overview');
    setCameraTrigger((n) => n + 1);
  }, []);

  const handleStepCodon = useCallback(
    (delta: -1 | 1) => {
      setIsPlaying(false);
      if (progress < 0.46 || progress >= 0.88) {
        const idx = STAGES.findIndex((s) => s.id === activeStage.id);
        const nextIdx = Math.max(0, Math.min(STAGES.length - 1, idx + delta));
        const target = STAGES[nextIdx];
        setProgress(target.anchor);
        setCameraPreset(target.defaultCamera);
        setCameraTrigger((n) => n + 1);
        molecularAudio.playNucleotideSnap(nextIdx);
        return;
      }
      const elongU = (progress - 0.46) / 0.42;
      const curCycle = Math.floor(elongU * totalElongCycles);
      const nextCycle = curCycle + delta;
      if (nextCycle < 0) {
        setProgress(STAGES[3].anchor);
      } else if (nextCycle >= totalElongCycles) {
        setProgress(STAGES[5].anchor);
      } else {
        setProgress(0.46 + ((nextCycle + 0.45) / totalElongCycles) * 0.42);
      }
      molecularAudio.playNucleotideSnap(Math.max(0, nextCycle));
    },
    [activeStage.id, progress, totalElongCycles]
  );

  const handleSelectStage = useCallback((stage: StageDefinition) => {
    setProgress(stage.anchor);
    setCameraPreset(stage.defaultCamera);
    setCameraTrigger((n) => n + 1);
  }, []);

  const handleJumpToStageId = useCallback((stageId: StageId) => {
    const found = STAGES.find((s) => s.id === stageId);
    if (found) {
      setProgress(found.anchor);
    }
  }, []);

  const handleJumpToCodon = useCallback(
    (codonIdx: number) => {
      setIsPlaying(false);
      if (codonIdx === 0) {
        setProgress(STAGES[3].anchor);
      } else if (codonIdx >= stopCodonIndex) {
        setProgress(STAGES[5].anchor);
      } else {
        const cycle = codonIdx - 1;
        setProgress(0.46 + ((cycle + 0.45) / totalElongCycles) * 0.42);
      }
      setCameraPreset('ribosome');
      setCameraTrigger((n) => n + 1);
      molecularAudio.playNucleotideSnap(codonIdx);
    },
    [stopCodonIndex, totalElongCycles]
  );

  const handleSelectCamera = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  }, []);

  const handleChangeGene = useCallback((nextGene: GenePresetId) => {
    setGeneId(nextGene);
    setCodons([...GENE_PRESETS[nextGene].codons]);
    molecularAudio.playMutateClick();
  }, []);

  const handleMutateBase = useCallback((codonIdx: number, basePos: number) => {
    setCodons((prev) => {
      const next = [...prev];
      const chars = next[codonIdx].split('');
      const currentIdx = RNA_BASES.indexOf(chars[basePos] as (typeof RNA_BASES)[number]);
      chars[basePos] = RNA_BASES[(currentIdx + 1) % RNA_BASES.length];
      next[codonIdx] = chars.join('');
      return next;
    });
    molecularAudio.playMutateClick();
  }, []);

  const handleApplyFeaturedMutation = useCallback(() => {
    const feat = GENE_PRESETS[geneId].featuredMutation;
    if (!feat) return;
    const nextCodons = [...GENE_PRESETS[geneId].codons];
    nextCodons[feat.codonIndex] = feat.mutatedCodon;
    setCodons(nextCodons);
    molecularAudio.playMutateClick();

    const mutatedDecoded = decodeCodon(feat.mutatedCodon, feat.codonIndex);
    if (mutatedDecoded.isStop) {
      setProgress(0.92);
    } else {
      const nextStopIdx = nextCodons.findIndex((c, i) => decodeCodon(c, i).isStop);
      const cycles = Math.max(1, (nextStopIdx === -1 ? nextCodons.length - 1 : nextStopIdx) - 1);
      const targetProgress = 0.46 + (Math.max(0, feat.codonIndex - 1) / cycles) * 0.42 + 0.02;
      setProgress(Math.min(0.87, targetProgress));
    }
    setCameraPreset('ribosome');
    setCameraTrigger((n) => n + 1);
  }, [geneId]);

  const handleResetGeneSequence = useCallback(() => {
    setCodons([...GENE_PRESETS[geneId].codons]);
    molecularAudio.playMutateClick();
  }, [geneId]);

  const handleProgressTick = useCallback(
    (nextProgress: number, reachedEnd: boolean) => {
      setProgress(nextProgress);
      if (reachedEnd) {
        setIsPlaying(false);
      }
    },
    []
  );

  const handleSelectFromScene = useCallback((id: StructureId | null) => {
    if (!id) {
      setHistoryStack([]);
      return;
    }
    setHistoryStack([id]);
    molecularAudio.playNucleotideSnap(2);
  }, []);

  const handleInspectPacket = useCallback((id: StructureId) => {
    setHistoryStack((prev) => {
      if (prev[prev.length - 1] === id) return prev;
      return [...prev, id];
    });
    molecularAudio.playNucleotideSnap(3);
  }, []);

  const handleInspectorBack = useCallback(() => {
    setHistoryStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      molecularAudio.enabled = next;
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'h' || e.key === 'H') {
        setControlsCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        setHistoryStack([]);
      } else if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        if (STAGES[idx]) {
          handleSelectStage(STAGES[idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectStage, handleTogglePlay]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#EEF5F7]">
      <MolecularViewport
        progress={progress}
        isPlaying={isPlaying}
        speed={speed}
        cameraPreset={cameraPreset}
        cameraTrigger={cameraTrigger}
        selectedStructure={selectedStructure}
        codons={codons}
        intronBases={gene.intronBases}
        xrayMode={xrayMode}
        onProgressTick={handleProgressTick}
        onHoverChange={setHovered}
        onSelectStructure={handleSelectFromScene}
      />
      <HUD
        progress={progress}
        activeStage={activeStage}
        isPlaying={isPlaying}
        speed={speed}
        cameraPreset={cameraPreset}
        geneId={geneId}
        codons={codons}
        xrayMode={xrayMode}
        soundEnabled={soundEnabled}
        hovered={hovered}
        selectedId={selectedStructure}
        canGoBack={historyStack.length > 1}
        controlsCollapsed={controlsCollapsed}
        onTogglePlay={handleTogglePlay}
        onReset={handleReset}
        onStepCodon={handleStepCodon}
        onSelectStage={handleSelectStage}
        onJumpToStageId={handleJumpToStageId}
        onJumpToCodon={handleJumpToCodon}
        onMutateBase={handleMutateBase}
        onApplyFeaturedMutation={handleApplyFeaturedMutation}
        onResetGeneSequence={handleResetGeneSequence}
        onChangeSpeed={setSpeed}
        onSelectCamera={handleSelectCamera}
        onChangeGene={handleChangeGene}
        onToggleXray={() => setXrayMode((x) => !x)}
        onToggleSound={handleToggleSound}
        onInspectPacket={handleInspectPacket}
        onInspectorBack={handleInspectorBack}
        onCloseInspector={() => setHistoryStack([])}
        onToggleCollapse={() => setControlsCollapsed((prev) => !prev)}
      />
    </main>
  );
}
