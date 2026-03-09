# Session History (Local)

Este arquivo resume decisões técnicas e mudanças relevantes feitas no projeto, para que você não dependa do histórico da ferramenta/conta.

## Objetivo
- Refinar o **Diretor de Mundo** (World Director), especialmente o modo **Steps/Wizard**, para renderizar UI estruturada (cards/campos) e manter robustez quando o modelo foge do formato.
- Melhorar confiabilidade do ambiente local no Windows (preview sempre ligado) e reduzir problemas de cache/refresh.

## Contratos de dados (World Director)
- **```wizard```**: bloco com JSON estruturado por etapa.
  - Campos esperados (alto nível):
    - `step`: etapa atual (ex.: `reference`, `naming`, `world_bible`, ...)
    - `title`: título opcional
    - `fields`: dados da etapa (inclui perguntas e/ou caminhos)
    - `options`: opções/sugestões (ex.: `suggestions` por pergunta)
- **```wizard_patch```**: bloco com JSON de patch para sincronizar alterações do modo conversa com o `wizardState`.

## Robustez do parsing (frontend)
- O parsing do wizard foi endurecido para aceitar:
  - fences ` ```wizard` e ` ```json`
  - JSON cru no corpo
  - variações de schema (ex.: `current_step`, `step_data`)
  - “dump” estilo objeto inválido (JS-like) ao final — nesses casos o trecho é removido da mensagem exibida para evitar mostrar texto cru.
- O modo Steps faz **1 retry automático** quando não há wizard útil, pedindo ao modelo para responder **somente** com um bloco ` ```wizard` válido.

## UI (Steps/Wizard)
- Steps deixa de depender de digitar no chat:
  - botões por etapa (gerar/regenerar)
  - auto-gerar ao avançar
  - cards de 3 caminhos na etapa de referência (com escolha canônica)
  - perguntas com sugestões clicáveis (quando fornecidas)

## Cache/refresh no localhost
- Para reduzir necessidade de hard refresh:
  - Preview configurado com headers `Cache-Control: no-store` (Vite `preview.headers`).
  - Service Worker/PWA no localhost:
    - evita comportamento agressivo de update
    - auto-unregister de SW em `localhost/127.0.0.1`

## Arquivos-chave alterados
- `src/hooks/useWorldDirector.ts`
- `src/components/WorldDirectorDialog.tsx`
- `supabase/functions/world-director/index.ts`
- `src/hooks/usePWAUpdate.ts`
- `src/pages/Install.tsx`
- `vite.config.ts`
- Scripts/workflows Windows (preview always-on)

## Observação de segurança
- `.env` NÃO deve ser versionado.
- Use `.env.example` como referência.
