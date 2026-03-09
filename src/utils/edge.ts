import { supabase } from "@/integrations/supabase/client";

export function edgeFunctionUrl(functionName: string) {
  return `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${functionName}`;
}

export async function getSupabaseAccessToken(): Promise<string | undefined> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}

export async function getEdgeAuthHeaders(): Promise<Record<string, string>> {
  const accessToken = await getSupabaseAccessToken();

  return {
    apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    Authorization: accessToken
      ? `Bearer ${accessToken}`
      : `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
  };
}

export async function fetchEdgeFunction(functionName: string, init: {
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  signal?: AbortSignal;
}) {
  const authHeaders = await getEdgeAuthHeaders();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...authHeaders,
    ...(init.headers ?? {}),
  };

  return fetch(edgeFunctionUrl(functionName), {
    method: init.method ?? "POST",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: init.signal,
  });
}

export async function* sseDataStream(resp: Response): AsyncGenerator<string> {
  if (!resp.body) throw new Error("Sem corpo de resposta do servidor");

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, newlineIndex);
      buffer = buffer.slice(newlineIndex + 1);

      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":")) continue;
      if (line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;

      const payload = line.slice(6).trim();
      if (!payload) continue;
      if (payload === "[DONE]") return;

      yield payload;
    }
  }

  if (buffer.trim()) {
    for (let raw of buffer.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (raw.startsWith(":")) continue;
      if (raw.trim() === "") continue;
      if (!raw.startsWith("data: ")) continue;

      const payload = raw.slice(6).trim();
      if (!payload) continue;
      if (payload === "[DONE]") return;

      yield payload;
    }
  }
}

export async function* sseJsonStream<T = unknown>(resp: Response): AsyncGenerator<T> {
  for await (const payload of sseDataStream(resp)) {
    try {
      yield JSON.parse(payload) as T;
    } catch {
      continue;
    }
  }
}
