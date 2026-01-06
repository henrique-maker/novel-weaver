import { useState, useCallback, useRef } from "react";
import { toast } from "@/hooks/use-toast";
import { Message, StoryContext } from "@/hooks/useChat";
import { PipelineStage } from "@/components/GenerationPipeline";

const PIPELINE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-pipeline`;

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

  const addLog = useCallback((log: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${timestamp}] ${log}`]);
  }, []);

  const runPipelineRequest = useCallback(async (
    userMessage: string,
    options: UsePipelineOptions,
    approvedPlan?: string,
    skipPlanning?: boolean
  ) => {
    abortRef.current = new AbortController();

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
        throw new Error(data.error || "Erro no pipeline");
      }

      if (!resp.body) throw new Error("Sem resposta do servidor");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
          let localPlan = "";
          let localDraft = "";
          let localFinalText = "";
          let localCritique = "";
          let localRewritten = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            let idx;
            while ((idx = buffer.indexOf("\n\n")) !== -1) {
              const chunk = buffer.slice(0, idx);
              buffer = buffer.slice(idx + 2);

              if (!chunk.startsWith("data: ")) continue;
              const json = chunk.slice(6).trim();
              if (json === "[DONE]") break;

              try {
                const event = JSON.parse(json);

                if (event.stage === "planning") {
                  setCurrentStage("planning");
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
                } else if (event.stage === "writing") {
                  setCurrentStage("writing");
                  if (event.status === "started") addLog(event.message || "Escrevendo...");
                  if (event.status === "completed" && event.result) {
                    localDraft = event.result;
                    setDraft(event.result);
                    addLog("✓ Rascunho criativo (Gemini Pro)");
                    options.onStageChange?.("writing", event.result);
                  }
                } else if (event.stage === "critiquing") {
                  setCurrentStage("critiquing" as any);
                  if (event.status === "started") addLog(event.message || "Criticando...");
                  if (event.status === "completed" && event.result) {
                    localCritique = event.result;
                    addLog("✓ Crítica adversarial (GPT-5)");
                  }
                } else if (event.stage === "rewriting") {
                  setCurrentStage("rewriting" as any);
                  if (event.status === "started") addLog(event.message || "Reescrevendo...");
                  if (event.status === "completed" && event.result) {
                    localRewritten = event.result;
                    addLog("✓ Texto reescrito (Gemini Pro)");
                  }
                } else if (event.stage === "reviewing") {
                  setCurrentStage("reviewing");
                  if (event.status === "started") addLog(event.message || "Revisando...");
                  if (event.status === "completed" && event.result) {
                    localFinalText = event.result;
                    setFinalText(event.result);
                    addLog("✓ Polimento final (GPT-5-Mini)");
                    options.onStageChange?.("reviewing", event.result);
                  }
                } else if (event.stage === "finalizing") {
                  setCurrentStage("finalizing");
                  addLog(event.message || "Finalizando...");
                } else if (event.stage === "done") {
                  setCurrentStage("done");
                  addLog("✅ Pipeline multi-modelo completo!");
                  options.onComplete?.({
                    plan: event.plan || localPlan,
                    draft: event.draft || localDraft,
                    finalText: event.finalText || localFinalText,
                  });
                  setIsRunning(false);
                  setTimeout(() => setCurrentStage("idle"), 2000);
                } else if (event.stage === "error") {
                  throw new Error(event.message || "Erro no pipeline");
                }
              } catch (parseError) {
                // Ignore parse errors for incomplete chunks
              }
            }
          }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        console.error("Pipeline error:", e);
        toast({
          variant: "destructive",
          title: "Erro no pipeline",
          description: (e as Error).message,
        });
        addLog(`❌ Erro: ${(e as Error).message}`);
        setIsRunning(false);
        setAwaitingApproval(false);
        setTimeout(() => setCurrentStage("idle"), 2000);
      }
    }
  }, [addLog]);

  const runPipeline = useCallback(async (
    userMessage: string,
    options: UsePipelineOptions = {}
  ) => {
    if (isRunning) return;

    setIsRunning(true);
    setCurrentStage("planning");
    setLogs([]);
    setPlan("");
    setDraft("");
    setFinalText("");
    setAwaitingApproval(false);
    addLog("Iniciando pipeline de geração...");

    // Store for resuming after approval
    pendingRef.current = { userMessage, options };

    await runPipelineRequest(userMessage, options);
  }, [isRunning, addLog, runPipelineRequest]);

  const approvePlan = useCallback(async (approvedPlan: string) => {
    if (!pendingRef.current) return;

    setAwaitingApproval(false);
    setPlan(approvedPlan);
    addLog("Plano aprovado, continuando...");

    const { userMessage, options } = pendingRef.current;
    await runPipelineRequest(userMessage, options, approvedPlan, true);
  }, [addLog, runPipelineRequest]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setIsRunning(false);
    setCurrentStage("idle");
    setAwaitingApproval(false);
    pendingRef.current = null;
    addLog("Pipeline cancelado");
  }, [addLog]);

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
        throw new Error(data.error || "Erro na análise");
      }

      if (!resp.body) throw new Error("Sem resposta do servidor");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        let idx;
        while ((idx = buffer.indexOf("\n\n")) !== -1) {
          const chunk = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);

          if (!chunk.startsWith("data: ")) continue;
          const json = chunk.slice(6).trim();
          if (json === "[DONE]") break;

          try {
            const event = JSON.parse(json);
            if (event.stage === "analyzing" && event.status === "completed") {
              setAnalysisResult(event.result || "");
            } else if (event.stage === "done" && event.analysis) {
              setAnalysisResult(event.analysis);
            }
          } catch {
            // Ignore parse errors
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
    setCurrentStage("idle");
    setLogs([]);
    setPlan("");
    setDraft("");
    setFinalText("");
    setAwaitingApproval(false);
    setAnalysisResult("");
    setIsAnalyzing(false);
    pendingRef.current = null;
  }, []);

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
  };
}
