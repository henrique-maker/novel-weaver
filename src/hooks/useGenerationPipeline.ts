import * as React from "react";
import { useState, useCallback, useRef, useEffect } from "react";
import { toast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { Message, StoryContext } from "@/hooks/useChat";
import { PipelineStage } from "@/components/GenerationPipeline";

const PIPELINE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-pipeline`;
const STAGE_TIMEOUT_MS = 60_000;
const STALL_DETECT_MS = 60_000; // detect stall after 60s without progress
const HARD_TIMEOUT_MS = 8 * 60_000; // safety net: never let a run hang forever

interface UsePipelineOptions {
  storyContext?: StoryContext;
  previousMessages?: Message[];
  maxTokens?: number;
  tokensPerBlock?: number;
  autoApprove?: boolean;
  onStageChange?: (stage: PipelineStage, log: string) => void;
  onComplete?: (result: { plan: string; draft: string; finalText: string }) => void;
  onPlanReady?: (plan: string) => void;
}

interface PendingPipeline {
  userMessage: string;
  options: UsePipelineOptions;
  approvedPlan?: string;
  skipPlanning?: boolean;
}

type PipelineFailure = {
  stage: PipelineStage | "network" | "unknown";
  message: string;
  canRetry: boolean;
  failedBlock?: number;
  totalBlocks?: number;
};

export interface BlockProgress {
  currentBlock: number;
  totalBlocks: number;
  blockElapsedSeconds?: number;
  status: "pending" | "running" | "completed" | "failed" | "stalled";
  error?: string;
  stallReason?: string;
}

const stageLabel: Record<string, string> = {
  idle: "Inativo",
  planning: "Planejamento",
  writing: "Escrita",
  critiquing: "Crítica",
  rewriting: "Reescrita",
  reviewing: "Revisão",
  finalizing: "Finalização",
  done: "Concluído",
  network: "Conexão",
  unknown: "Desconhecida",
};

function formatFailureDescription(failure: PipelineFailure) {
  const etapa = stageLabel[failure.stage] ?? "Etapa";

  if (failure.stage === "network") {
    return `${failure.message}\n\nAções: verifique sua conexão e tente novamente.`;
  }

  if (failure.failedBlock && failure.totalBlocks) {
    return `Falha no bloco ${failure.failedBlock}/${failure.totalBlocks} da etapa: ${etapa}.\n\nDetalhes: ${failure.message}\n\nAções: tente repetir o bloco ou reinicie o pipeline.`;
  }

  return `Falha na etapa: ${etapa}.\n\nDetalhes: ${failure.message}\n\nAções: tente novamente; se persistir, reduza o tamanho do pedido.`;
}

export function useGenerationPipeline() {
  const [isRunning, setIsRunning] = useState(false);
  const [currentStage, setCurrentStage] = useState<PipelineStage>("idle");
  const [logs, setLogs] = useState<string[]>([]);
  const [plan, setPlan] = useState<string>("");
  const [draft, setDraft] = useState<string>("");
  const [finalText, setFinalText] = useState<string>("");
  const [awaitingApproval, setAwaitingApproval] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Block progress state
  const [blockProgress, setBlockProgress] = useState<BlockProgress | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const pendingRef = useRef<PendingPipeline | null>(null);
  const stageTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hardTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stallTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFailureRef = useRef<PipelineFailure | null>(null);
  const handleFailureRef = useRef<((failure: PipelineFailure) => void) | null>(null);
  const retryLastRef = useRef<(() => void) | null>(null);
  const lastProgressRef = useRef<number>(Date.now());
  
  // Ref to track current stage without causing re-renders in callbacks
  const currentStageRef = useRef<PipelineStage>("idle");
  useEffect(() => {
    currentStageRef.current = currentStage;
  }, [currentStage]);

  const clearStageTimeout = useCallback(() => {
    if (stageTimeoutRef.current) clearTimeout(stageTimeoutRef.current);
    stageTimeoutRef.current = null;
  }, []);

  const clearHardTimeout = useCallback(() => {
    if (hardTimeoutRef.current) clearTimeout(hardTimeoutRef.current);
    hardTimeoutRef.current = null;
  }, []);

  const clearStallTimeout = useCallback(() => {
    if (stallTimeoutRef.current) clearTimeout(stallTimeoutRef.current);
    stallTimeoutRef.current = null;
  }, []);

  const markProgress = useCallback(() => {
    lastProgressRef.current = Date.now();
  }, []);

  const addLog = useCallback((log: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${timestamp}] ${log}`]);
  }, []);

  const scheduleStageTimeout = useCallback(
    (stage: PipelineStage) => {
      clearStageTimeout();
      stageTimeoutRef.current = setTimeout(() => {
        abortRef.current?.abort();

        const failure: PipelineFailure = {
          stage,
          message: `A etapa ficou sem progresso por mais de ${Math.round(STAGE_TIMEOUT_MS / 1000)}s.`,
          canRetry: true,
          failedBlock: blockProgress?.currentBlock,
          totalBlocks: blockProgress?.totalBlocks,
        };
        lastFailureRef.current = failure;

        addLog(`⏱️ Timeout na etapa: ${stageLabel[stage] ?? stage}`);

        toast({
          variant: "destructive",
          title: "Pipeline demorou demais",
          description: formatFailureDescription(failure),
          action: React.createElement(
            ToastAction,
            { altText: "Tentar novamente", onClick: () => retryLastRef.current?.() },
            "Tentar novamente",
          ) as any,
        });

        setIsRunning(false);
        setAwaitingApproval(false);
        setBlockProgress(null);
        setTimeout(() => setCurrentStage("idle"), 2000);
      }, STAGE_TIMEOUT_MS);
    },
    [addLog, clearStageTimeout, blockProgress],
  );

  const handleFailure = useCallback(
    (failure: PipelineFailure) => {
      lastFailureRef.current = failure;
      addLog(`❌ Erro (${stageLabel[failure.stage] ?? failure.stage}): ${failure.message}`);

      toast({
        variant: "destructive",
        title: "Falha no pipeline",
        description: formatFailureDescription(failure),
        action: failure.canRetry
          ? (React.createElement(
              ToastAction,
              { altText: "Tentar novamente", onClick: () => retryLastRef.current?.() },
              "Tentar novamente",
            ) as any)
          : undefined,
      });

      setIsRunning(false);
      setAwaitingApproval(false);
      setBlockProgress(null);
      setTimeout(() => setCurrentStage("idle"), 2000);
    },
    [addLog],
  );

  // Keep latest handleFailure available to timeouts without dependency ordering issues
  useEffect(() => {
    handleFailureRef.current = handleFailure;
  }, [handleFailure]);

  const scheduleHardTimeout = useCallback(
    (stage: PipelineStage) => {
      clearHardTimeout();
      hardTimeoutRef.current = setTimeout(() => {
        abortRef.current?.abort();
        handleFailureRef.current?.({
          stage,
          message: "Tempo máximo excedido. A execução foi interrompida para evitar travamento infinito.",
          canRetry: true,
          failedBlock: blockProgress?.currentBlock,
          totalBlocks: blockProgress?.totalBlocks,
        });
      }, HARD_TIMEOUT_MS);
    },
    [blockProgress, clearHardTimeout],
  );

  const scheduleStallDetector = useCallback(
    (stage: PipelineStage) => {
      clearStallTimeout();
      stallTimeoutRef.current = setTimeout(() => {
        const reason = `Sem progresso por ${Math.round(STALL_DETECT_MS / 1000)}s (${stageLabel[stage] ?? stage})`;
        addLog(`⚠️ Travamento detectado: ${reason}`);
        
        setBlockProgress((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            status: "stalled",
            stallReason: reason,
          };
        });
        
        toast({
          variant: "destructive",
          title: "Pipeline travado",
          description: `${reason}. Use 'Repetir bloco' para continuar.`,
          action: React.createElement(
            ToastAction,
            { altText: "Repetir bloco", onClick: () => retryLastRef.current?.() },
            "Repetir bloco",
          ) as any,
        });
      }, STALL_DETECT_MS);
    },
    [addLog, clearStallTimeout],
  );

  const setStage = useCallback(
    (stage: PipelineStage) => {
      setCurrentStage(stage);
      markProgress();
      if (stage !== "idle" && stage !== "done") {
        scheduleStageTimeout(stage);
        scheduleHardTimeout(stage);
        scheduleStallDetector(stage);
      } else {
        clearStallTimeout();
      }
    },
    [clearStallTimeout, markProgress, scheduleHardTimeout, scheduleStageTimeout, scheduleStallDetector],
  );

  const retryLast = useCallback(async () => {
    const pending = pendingRef.current;
    if (!pending) {
      toast({ title: "Nada para repetir", description: "Inicie uma geração antes de usar retry." });
      return;
    }

    setIsRunning(true);
    setAwaitingApproval(false);
    setBlockProgress(null);
    lastFailureRef.current = null;
    addLog("🔁 Tentando novamente...");

    await runPipelineRequest(pending.userMessage, pending.options, pending.approvedPlan, pending.skipPlanning);
  }, [addLog]);

  // Keep latest retryLast available to timeouts without dependency ordering issues
  useEffect(() => {
    retryLastRef.current = retryLast;
  }, [retryLast]);

  const runPipelineRequest = useCallback(
    async (userMessage: string, options: UsePipelineOptions, approvedPlan?: string, skipPlanning?: boolean) => {
      abortRef.current = new AbortController();
      pendingRef.current = { userMessage, options, approvedPlan, skipPlanning };
      
      // Use ref to get current stage at call time
      const getStage = () => currentStageRef.current === "idle" ? "planning" : currentStageRef.current;
      scheduleHardTimeout(getStage());

      try {
        const resp = await fetch(PIPELINE_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            userMessage,
            storyContext: options.storyContext,
            previousMessages: options.previousMessages,
            maxTokens: options.maxTokens || 4000,
            tokensPerBlock: options.tokensPerBlock || 3000,
            approvedPlan,
            skipPlanning,
            autoApprove: options.autoApprove || false,
          }),
          signal: abortRef.current.signal,
        });

        if (!resp.ok) {
          const data = await resp.json().catch(() => ({}));
          handleFailureRef.current?.({
            stage: getStage(),
            message: data.error || `Erro do servidor (HTTP ${resp.status})`,
            canRetry: resp.status !== 401 && resp.status !== 403,
          });
          return;
        }

        if (!resp.body) {
          handleFailureRef.current?.({ stage: "network", message: "Sem corpo de resposta do servidor.", canRetry: true });
          return;
        }

        scheduleStageTimeout(getStage());
        scheduleHardTimeout(getStage());

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let textBuffer = "";
        let localPlan = "";
        let localDraft = "";
        let localFinalText = "";
        let localCritique = "";
        let localRewritten = "";

        let streamDone = false;
        while (!streamDone) {
          const { done, value } = await reader.read();
          if (done) break;

          textBuffer += decoder.decode(value, { stream: true });

          let newlineIndex: number;
          while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
            let line = textBuffer.slice(0, newlineIndex);
            textBuffer = textBuffer.slice(newlineIndex + 1);

            if (line.endsWith("\r")) line = line.slice(0, -1);
            if (line.startsWith(":")) continue;
            if (line.trim() === "") continue;
            if (!line.startsWith("data: ")) continue;

            const payload = line.slice(6).trim();
            if (payload === "[DONE]") {
              streamDone = true;
              break;
            }

            markProgress();
            const currentStageNow = currentStageRef.current === "idle" ? "planning" : currentStageRef.current;
            scheduleStageTimeout(currentStageNow);
            scheduleHardTimeout(currentStageNow);
            scheduleStallDetector(currentStageNow);

            let event: any;
            try {
              event = JSON.parse(payload);
            } catch {
              textBuffer = line + "\n" + textBuffer;
              break;
            }

            const stage = event.stage as PipelineStage | "error" | "done" | undefined;

            // Handle block progress events
            if (event.status === "block_started" || event.status === "block_completed" || event.status === "block_failed") {
              setBlockProgress({
                currentBlock: event.currentBlock,
                totalBlocks: event.totalBlocks,
                blockElapsedSeconds: event.blockElapsedSeconds,
                status: event.status === "block_started" ? "running" : 
                        event.status === "block_completed" ? "completed" : "failed",
                error: event.error,
              });
              
              if (event.message) addLog(event.message);
              
              if (event.status === "block_failed") {
                handleFailureRef.current?.({
                  stage: stage as PipelineStage || currentStageRef.current,
                  message: event.error || "Falha no bloco",
                  canRetry: event.canRetry ?? true,
                  failedBlock: event.currentBlock,
                  totalBlocks: event.totalBlocks,
                });
                streamDone = true;
                break;
              }
              continue;
            }

            if (stage === "planning") {
              setStage("planning");
              setBlockProgress(null);
              if (event.status === "started") addLog(event.message || "Planejando...");
              if (event.status === "awaiting_approval" && event.result) {
                localPlan = event.result;
                setPlan(event.result);
                setAwaitingApproval(true);
                addLog("✓ Plano criado - aguardando aprovação");
                options.onPlanReady?.(event.result);
              }
              if (event.status === "completed" && event.result) {
                localPlan = event.result;
                setPlan(event.result);
                addLog("✓ Plano aprovado (GPT-5)");
                options.onStageChange?.("planning", event.result);
              }
            } else if (stage === "writing") {
              setStage("writing");
              if (event.status === "started") {
                addLog(event.message || "Escrevendo...");
                if (event.totalBlocks) {
                  setBlockProgress({
                    currentBlock: 0,
                    totalBlocks: event.totalBlocks,
                    status: "pending",
                  });
                }
              }
              if (event.status === "completed" && event.result) {
                localDraft = event.result;
                setDraft(event.result);
                setBlockProgress(null);
                addLog(event.message || "✓ Rascunho criativo (Gemini Pro)");
                options.onStageChange?.("writing", event.result);
              }
            } else if (stage === "critiquing") {
              setStage("critiquing" as any);
              setBlockProgress(null);
              if (event.status === "started") addLog(event.message || "Criticando...");
              if (event.status === "completed" && event.result) {
                localCritique = event.result;
                addLog("✓ Crítica adversarial (GPT-5)");
              }
            } else if (stage === "rewriting") {
              setStage("rewriting" as any);
              if (event.status === "started") {
                addLog(event.message || "Reescrevendo...");
                if (event.totalBlocks) {
                  setBlockProgress({
                    currentBlock: 0,
                    totalBlocks: event.totalBlocks,
                    status: "pending",
                  });
                }
              }
              if (event.status === "completed" && event.result) {
                localRewritten = event.result;
                setBlockProgress(null);
                addLog(event.message || "✓ Texto reescrito (Gemini Pro)");
              }
            } else if (stage === "reviewing") {
              setStage("reviewing");
              setBlockProgress(null);
              if (event.status === "started") addLog(event.message || "Revisando...");
              if (event.status === "completed" && event.result) {
                localFinalText = event.result;
                setFinalText(event.result);
                addLog("✓ Polimento final (GPT-5-Mini)");
                options.onStageChange?.("reviewing", event.result);
              }
            } else if (stage === "finalizing") {
              setStage("finalizing");
              setBlockProgress(null);
              addLog(event.message || "Finalizando...");
            } else if (stage === "done") {
              clearStageTimeout();
              clearHardTimeout();
              setStage("done");
              setBlockProgress(null);
              addLog(event.message || "✅ Pipeline multi-modelo completo!");
              options.onComplete?.({
                plan: event.plan || localPlan,
                draft: event.draft || localDraft,
                finalText: event.finalText || localFinalText,
              });
              setIsRunning(false);
              setTimeout(() => setCurrentStage("idle"), 2000);
            } else if (stage === "error") {
              clearStageTimeout();
              clearHardTimeout();
              handleFailureRef.current?.({
                stage: (event.failedStage as PipelineStage) || (currentStageRef.current === "idle" ? "unknown" : currentStageRef.current),
                message: event.message || "Erro no pipeline",
                canRetry: true,
              });
              streamDone = true;
              break;
            }
          }
        }

        if (textBuffer.trim()) {
          clearStageTimeout();
        }
      } catch (e) {
        clearStageTimeout();
        clearHardTimeout();

        if ((e as Error).name === "AbortError") return;

        console.error("Pipeline error:", e);
        handleFailureRef.current?.({ stage: "network", message: (e as Error).message, canRetry: true });
      }
    },
    [addLog, clearHardTimeout, clearStageTimeout, clearStallTimeout, markProgress, scheduleHardTimeout, scheduleStageTimeout, scheduleStallDetector, setStage],
  );

  const runPipeline = useCallback(
    async (userMessage: string, options: UsePipelineOptions = {}) => {
      if (isRunning) return;

      setIsRunning(true);
      setStage("planning");
      setLogs([]);
      setPlan("");
      setDraft("");
      setFinalText("");
      setAwaitingApproval(false);
      setBlockProgress(null);
      addLog("Iniciando pipeline de geração...");

      await runPipelineRequest(userMessage, options);
    },
    [addLog, isRunning, runPipelineRequest, setStage],
  );

  const approvePlan = useCallback(
    async (approvedPlan: string) => {
      if (!pendingRef.current) return;

      setAwaitingApproval(false);
      setPlan(approvedPlan);
      addLog("Plano aprovado, continuando...");

      const { userMessage, options } = pendingRef.current;
      await runPipelineRequest(userMessage, options, approvedPlan, true);
    },
    [addLog, runPipelineRequest],
  );

  const cancel = useCallback(() => {
    clearStageTimeout();
    clearHardTimeout();
    clearStallTimeout();
    abortRef.current?.abort();
    setIsRunning(false);
    setCurrentStage("idle");
    setAwaitingApproval(false);
    setBlockProgress(null);
    pendingRef.current = null;
    addLog("Pipeline cancelado");
  }, [addLog, clearHardTimeout, clearStageTimeout, clearStallTimeout]);

  const runAnalysis = useCallback(async (textToAnalyze: string) => {
    if (!textToAnalyze) return;

    setIsAnalyzing(true);
    setAnalysisResult("");

    try {
      const resp = await fetch(PIPELINE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          analysisOnly: true,
          textToAnalyze,
        }),
      });

      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        throw new Error(data.error || `Erro na análise (HTTP ${resp.status})`);
      }

      if (!resp.body) throw new Error("Sem resposta do servidor");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;

        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":")) continue;
          if (line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const payload = line.slice(6).trim();
          if (payload === "[DONE]") {
            streamDone = true;
            break;
          }

          let event: any;
          try {
            event = JSON.parse(payload);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }

          if (event.stage === "analyzing" && event.status === "completed") {
            setAnalysisResult(event.result || "");
          } else if (event.stage === "done" && event.analysis) {
            setAnalysisResult(event.analysis);
          } else if (event.stage === "error") {
            throw new Error(event.message || "Erro na análise");
          }
        }
      }
    } catch (e) {
      console.error("Analysis error:", e);
      toast({
        variant: "destructive",
        title: "Erro na análise",
        description: (e as Error).message,
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const reset = useCallback(() => {
    clearStageTimeout();
    setCurrentStage("idle");
    setLogs([]);
    setPlan("");
    setDraft("");
    setFinalText("");
    setAwaitingApproval(false);
    setAnalysisResult("");
    setIsAnalyzing(false);
    setBlockProgress(null);
    pendingRef.current = null;
    lastFailureRef.current = null;
  }, [clearStageTimeout]);

  return {
    isRunning,
    currentStage,
    logs,
    plan,
    draft,
    finalText,
    awaitingApproval,
    analysisResult,
    isAnalyzing,
    blockProgress,
    runPipeline,
    approvePlan,
    runAnalysis,
    cancel,
    reset,
    retryLast,
  };
}
