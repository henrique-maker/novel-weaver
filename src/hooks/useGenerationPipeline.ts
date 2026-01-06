import * as React from "react";
import { useState, useCallback, useRef } from "react";
import { toast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { Message, StoryContext } from "@/hooks/useChat";
import { PipelineStage } from "@/components/GenerationPipeline";

const PIPELINE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-pipeline`;
const STAGE_TIMEOUT_MS = 60_000;

interface UsePipelineOptions {
  storyContext?: StoryContext;
  previousMessages?: Message[];
  maxTokens?: number;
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
};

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

  // Timeout / model errors / server errors
  return `Falha na etapa: ${etapa}.\n\nDetalhes: ${failure.message}\n\nAções: tente novamente; se persistir, reduza o tamanho do pedido ou divida em partes.`;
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

  const abortRef = useRef<AbortController | null>(null);
  const pendingRef = useRef<PendingPipeline | null>(null);
  const stageTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFailureRef = useRef<PipelineFailure | null>(null);

  const clearStageTimeout = useCallback(() => {
    if (stageTimeoutRef.current) clearTimeout(stageTimeoutRef.current);
    stageTimeoutRef.current = null;
  }, []);

  const addLog = useCallback((log: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${timestamp}] ${log}`]);
  }, []);

  const scheduleStageTimeout = useCallback(
    (stage: PipelineStage) => {
      clearStageTimeout();
      stageTimeoutRef.current = setTimeout(() => {
        // Abort the streaming request so the UI unlocks.
        abortRef.current?.abort();

        const failure: PipelineFailure = {
          stage,
          message: `A etapa ficou sem progresso por mais de ${Math.round(STAGE_TIMEOUT_MS / 1000)}s.`,
          canRetry: true,
        };
        lastFailureRef.current = failure;

        addLog(`⏱️ Timeout na etapa: ${stageLabel[stage] ?? stage}`);

        toast({
          variant: "destructive",
          title: "Pipeline demorou demais",
          description: formatFailureDescription(failure),
          action: React.createElement(
            ToastAction,
            { altText: "Tentar novamente", onClick: () => retryLast() },
            "Tentar novamente",
          ) as any,
        });

        setIsRunning(false);
        setAwaitingApproval(false);
        setTimeout(() => setCurrentStage("idle"), 2000);
      }, STAGE_TIMEOUT_MS);
    },
    [addLog, clearStageTimeout],
  );

  const setStage = useCallback(
    (stage: PipelineStage) => {
      setCurrentStage(stage);
      if (stage !== "idle" && stage !== "done") scheduleStageTimeout(stage);
    },
    [scheduleStageTimeout],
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
              { altText: "Tentar novamente", onClick: () => retryLast() },
              "Tentar novamente",
            ) as any)
          : undefined,
      });

      setIsRunning(false);
      setAwaitingApproval(false);
      setTimeout(() => setCurrentStage("idle"), 2000);
    },
    [addLog],
  );

  const retryLast = useCallback(async () => {
    const pending = pendingRef.current;
    if (!pending) {
      toast({ title: "Nada para repetir", description: "Inicie uma geração antes de usar retry." });
      return;
    }

    // Reset minimal state
    setIsRunning(true);
    setAwaitingApproval(false);
    lastFailureRef.current = null;
    addLog("🔁 Tentando novamente...");

    await runPipelineRequest(pending.userMessage, pending.options, pending.approvedPlan, pending.skipPlanning);
  }, [addLog]);

  const runPipelineRequest = useCallback(
    async (userMessage: string, options: UsePipelineOptions, approvedPlan?: string, skipPlanning?: boolean) => {
      abortRef.current = new AbortController();

      // Store last request for retry.
      pendingRef.current = { userMessage, options, approvedPlan, skipPlanning };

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
            approvedPlan,
            skipPlanning,
            autoApprove: options.autoApprove || false,
          }),
          signal: abortRef.current.signal,
        });

        if (!resp.ok) {
          const data = await resp.json().catch(() => ({}));
          handleFailure({
            stage: currentStage === "idle" ? "unknown" : currentStage,
            message: data.error || `Erro do servidor (HTTP ${resp.status})`,
            canRetry: resp.status !== 401 && resp.status !== 403,
          });
          return;
        }

        if (!resp.body) {
          handleFailure({ stage: "network", message: "Sem corpo de resposta do servidor.", canRetry: true });
          return;
        }

        // Timeout starts immediately for the first stage.
        scheduleStageTimeout(currentStage === "idle" ? "planning" : currentStage);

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

          // Process line-by-line (SSE)
          let newlineIndex: number;
          while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
            let line = textBuffer.slice(0, newlineIndex);
            textBuffer = textBuffer.slice(newlineIndex + 1);

            if (line.endsWith("\r")) line = line.slice(0, -1);
            if (line.startsWith(":")) continue; // keepalive/comments
            if (line.trim() === "") continue;
            if (!line.startsWith("data: ")) continue;

            const payload = line.slice(6).trim();
            if (payload === "[DONE]") {
              streamDone = true;
              break;
            }

            // Any received event counts as progress.
            scheduleStageTimeout(currentStage === "idle" ? "planning" : currentStage);

            let event: any;
            try {
              event = JSON.parse(payload);
            } catch {
              // Incomplete JSON split across chunks: put it back and wait for more
              textBuffer = line + "\n" + textBuffer;
              break;
            }

            const stage = event.stage as PipelineStage | "error" | "done" | undefined;

            if (stage === "planning") {
              setStage("planning");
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
              if (event.status === "started") addLog(event.message || "Escrevendo...");
              if (event.status === "completed" && event.result) {
                localDraft = event.result;
                setDraft(event.result);
                addLog("✓ Rascunho criativo (Gemini Pro)");
                options.onStageChange?.("writing", event.result);
              }
            } else if (stage === "critiquing") {
              setStage("critiquing" as any);
              if (event.status === "started") addLog(event.message || "Criticando...");
              if (event.status === "completed" && event.result) {
                localCritique = event.result;
                addLog("✓ Crítica adversarial (GPT-5)");
              }
            } else if (stage === "rewriting") {
              setStage("rewriting" as any);
              if (event.status === "started") addLog(event.message || "Reescrevendo...");
              if (event.status === "completed" && event.result) {
                localRewritten = event.result;
                addLog("✓ Texto reescrito (Gemini Pro)");
              }
            } else if (stage === "reviewing") {
              setStage("reviewing");
              if (event.status === "started") addLog(event.message || "Revisando...");
              if (event.status === "completed" && event.result) {
                localFinalText = event.result;
                setFinalText(event.result);
                addLog("✓ Polimento final (GPT-5-Mini)");
                options.onStageChange?.("reviewing", event.result);
              }
            } else if (stage === "finalizing") {
              setStage("finalizing");
              addLog(event.message || "Finalizando...");
            } else if (stage === "done") {
              clearStageTimeout();
              setStage("done");
              addLog("✅ Pipeline multi-modelo completo!");
              options.onComplete?.({
                plan: event.plan || localPlan,
                draft: event.draft || localDraft,
                finalText: event.finalText || localFinalText,
              });
              setIsRunning(false);
              setTimeout(() => setCurrentStage("idle"), 2000);
            } else if (stage === "error") {
              clearStageTimeout();
              handleFailure({
                stage: (event.failedStage as PipelineStage) || (currentStage === "idle" ? "unknown" : currentStage),
                message: event.message || "Erro no pipeline",
                canRetry: true,
              });
              streamDone = true;
              break;
            }
          }
        }

        // Final flush (if something came without trailing newline)
        if (textBuffer.trim()) {
          // If the last buffered line is parseable and has data, it will be handled by the loop above on next read.
          // Here we just count it as activity to avoid false timeouts right at the end.
          clearStageTimeout();
        }
      } catch (e) {
        clearStageTimeout();

        // Abort is usually user cancel or timeout-abort (already handled).
        if ((e as Error).name === "AbortError") return;

        console.error("Pipeline error:", e);
        handleFailure({ stage: "network", message: (e as Error).message, canRetry: true });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [addLog, clearStageTimeout, currentStage, handleFailure, scheduleStageTimeout, setStage],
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
    abortRef.current?.abort();
    setIsRunning(false);
    setCurrentStage("idle");
    setAwaitingApproval(false);
    pendingRef.current = null;
    addLog("Pipeline cancelado");
  }, [addLog, clearStageTimeout]);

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
    runPipeline,
    approvePlan,
    runAnalysis,
    cancel,
    reset,
    retryLast,
    lastFailure: lastFailureRef.current,
  };
}
