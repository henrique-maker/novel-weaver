---
description: Subir o app local (Vite) no Windows e manter sempre disponível
---

# Objetivo
Manter o Light Novel Studio rodando localmente (Vite) para que `http://localhost:5173/` sempre abra enquanto seu PC estiver ligado.

# Opção 1 — Rodar manualmente (recomendado para desenvolvimento)
1. Abra um terminal **CMD** (ou PowerShell) na pasta do projeto.
2. Execute:
   - `npm.cmd run dev -- --host --port 5173`
3. Abra no navegador:
   - `http://localhost:5173/`

# Opção 2 — Sempre ON (auto-start no Windows via Agendador de Tarefas)
> Isso inicia o servidor automaticamente quando você fizer login no Windows.

1. Abra o menu Iniciar e procure por **Agendador de Tarefas**.
2. Clique em **Criar Tarefa...** (não use “Criar Tarefa Básica”, pois queremos mais controle).
3. Aba **Geral**:
   - Nome: `LightNovelStudio - Dev Server`
   - Marque: `Executar somente quando o usuário estiver conectado`.
4. Aba **Disparadores**:
   - **Novo...**
   - Iniciar a tarefa: `Ao fazer logon`
   - Configuração: `Qualquer usuário` (ou seu usuário)
5. Aba **Ações**:
   - **Nova...**
   - Ação: `Iniciar um programa`
   - Programa/script: `C:\Windows\System32\cmd.exe`
   - Adicionar argumentos:
     - `/c "npm.cmd run dev -- --host --port 5173"`
   - Iniciar em (opcional, mas recomendado):
     - `C:\Users\Pichau\CascadeProjects\novel-weaver`
6. Aba **Condições**:
   - Desmarque: `Iniciar a tarefa somente se o computador estiver usando energia de rede` (se você usa notebook e quer que rode na bateria).
7. Aba **Configurações**:
   - Marque: `Reiniciar a tarefa se ela falhar` (ex.: 3 vezes, a cada 1 minuto).
8. Salve.

# Dica: modo mais estável para “uso” (preview)
Se você quer menos instabilidade (sem HMR):
- `npm.cmd run build`
- `npm.cmd run preview -- --host --port 5173`

# Observações
- O servidor só fica disponível enquanto o processo estiver rodando no PC.
- Se `localhost:5173` não abrir, verifique se a tarefa/processo está ativo.
