Situação em 18/12/2026 · versão 2.0 · Padrão PPI 0.2.0

# Padrão PPI · Comece aqui

O Padrão PPI é o plugin `ppi-padrao` do Claude Code. Ele faz o Claude seguir a Norma PPI sozinho em todo projeto do time PPI da ALZ Grãos. Esta página traz a instalação, o mapa das 8 skills e onde pedir ajuda. Cada skill tem a sua página: abra só a da sua dúvida.

Tudo o que está no guia foi conferido nos arquivos do repositório `ppi-padrao` e na Norma PPI 0.1, revisão 9. Onde o plugin ainda não faz algo que a Norma pede, o texto diz "ainda não automatizado" e a fase do plano em que isso entra.

## Mapa das 8 skills

Desde a versão 0.2.0 o plugin tem 8 skills pequenas, uma por atividade. O Claude lê só a descrição de cada uma e carrega a skill que casa com o pedido. Assim, para dar nome a um projeto, ele não lê o roteiro de commit.

| Skill | O que faz | Quando entra | Página |
|---|---|---|---|
| `ppi-padrao` | Índice: o que é o padrão e qual skill usar. Não executa passos | "Como funciona o padrão PPI?", "qual skill uso?" | [ppi-padrao.md](ppi-padrao.md) |
| `ppi-projeto` | Tipo, faixa, código, nomes derivados, `FAIXA`, `CONFIRMA` e o `ppi novo` | Projeto ou produto novo, "que nome dou?", "é pequena ou média?", pasta sem `ppi.yaml` | [ppi-projeto.md](ppi-projeto.md) |
| `ppi-task` | Task com cinco blocos, horas, estimativa sem IA, `Feito:`, `TEMPO`, `FECHAMENTO` | "Cria a task", "finaliza", "quantas horas sem IA?" | [ppi-task.md](ppi-task.md) |
| `ppi-commit` | Branch, mensagem de quatro blocos, push, PR, squash, commit barrado | "Commita", "salva no repositório", "abre o PR" | [ppi-commit.md](ppi-commit.md) |
| `ppi-codigo` | Código documentado por linguagem, classe ou função, testes | Escrever, alterar, corrigir ou revisar código | [ppi-codigo.md](ppi-codigo.md) |
| `ppi-documentacao` | LEIAME, solucao, operacao, estado e documentos do projeto | "Documenta", "atualiza o LEIAME", fim da construção | [ppi-documentacao.md](ppi-documentacao.md) |
| `ppi-manual` | Manual do usuário em PDF e tutorial na tela | "Faz o manual", produto com tela chegando à entrega | [ppi-manual.md](ppi-manual.md) |
| `ppi-entrega` | Validação por agentes, conferidor, revisão, Portão B, aceite, publicação | "Está pronto para entregar?", "publica" | [ppi-entrega.md](ppi-entrega.md) |

Além das skills, os hooks do plugin agem sempre, sem depender de skill: contexto do produto ao abrir a sessão, uma linha a cada mensagem com as skills por atividade, trava de commit e push e o lembrete de commit pendente (página [ppi-padrao.md](ppi-padrao.md), seção 4).

Para mudar uma skill: [como-alterar.md](como-alterar.md).

## Como pedir ajuda

1. A página da skill da sua dúvida (perguntas frequentes no fim de cada uma).
2. Os problemas comuns da instalação (seção 3.7, abaixo).
3. O Claude, na sessão do produto: "o que o Padrão PPI pede para <situação>?".
4. O dono do Padrão PPI (seção 21, abaixo).

## Nome de exibição

| Uso | Nome |
|---|---|
| Nome na tela Skills do Regente e da Esteira (recomendado) | Padrão PPI |
| Alternativa 1 | Norma PPI no Claude |
| Alternativa 2 | PPI Padroniza |
| Nome técnico (o que se instala, não muda) | `ppi-padrao` |
| Nome do marketplace (catálogo de onde se instala) | `ppi` |
| Identificador completo para instalar | `ppi-padrao@ppi` |
| Nomes das skills dentro do Claude Code | `ppi-padrao`, `ppi-projeto`, `ppi-task`, `ppi-commit`, `ppi-codigo`, `ppi-documentacao`, `ppi-manual`, `ppi-entrega` (podem aparecer como `ppi-padrao:<skill>`) |

No resto deste guia, "Padrão PPI" é o produto inteiro (skills, hooks e pacote) e `ppi-padrao` é o nome técnico.

<a id="ficha"></a>
## 0. Ficha rápida

| Campo | Valor |
|---|---|
| Nome de exibição | Padrão PPI |
| Nome técnico | `ppi-padrao` (plugin), marketplace `ppi`, pacote Python `ppi-regras` (módulo `ppi_regras`, comando `ppi`) |
| Versão atual | 0.2.0 (18/12/2026): 8 skills, uma por atividade |
| Regras que aplica | Norma PPI 0.1, revisão 9 |
| Onde está | Azure DevOps, organização `alzgraos`, projeto `PPI - ALZ Grãos`, repositório `ppi-padrao`: https://dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao |
| Branch principal | `main`, protegida: só entra por PR com 1 aprovador que não é o autor |
| Dono | [definir] (suplente: [definir]); veja a seção 21 |
| O que faz, em uma frase | Faz o Claude Code seguir a Norma PPI sozinho em todo projeto do time: sabe em que produto está, escreve Task e commit no padrão, documenta o código, barra segredo e commit fora do padrão, e lembra o que falta antes da entrega. |
| Instalar (dois comandos, no PowerShell, testados) | `claude plugin marketplace add "https://alzgraos@dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao"` e `claude plugin install ppi-padrao@ppi --scope user` |
| Atualizar | `claude plugin marketplace update ppi` |
| Conferir | `claude plugin list` (deve mostrar `ppi-padrao@ppi`, versão 0.2.0, `enabled`) |
| Norma | `C:\Projetos\PadronizaPPI\norma\NORMA-PPI-0.1.md` até a reunião de vigência; depois, `norma/` do repositório ppi-claude |
| Requisitos | Claude Code (terminal ou app desktop, aba Code), Python 3.11 ou mais novo chamado `python` no PATH (`python --version`), Git com acesso ao Azure DevOps |
| Custo em tempo | Medido no Windows: cerca de 0,5 s por mensagem e 0,9 s no fim de cada resposta |
| Custo em contexto | As descrições das 8 skills ficam sempre na lista do Claude (cerca de 400 caracteres cada); ao carregar, só a skill da atividade (até 300 linhas com a referência). Medida antes e depois: teste da fase 4 do `PLANO-DIVISAO-SKILLS.md` |

<a id="skill-e-plugin"></a>
## 1. O que é uma skill e um plugin no Claude Code

### 1.1 Skill

Uma skill é uma pasta com um arquivo `SKILL.md` e, se precisar, arquivos de apoio. O `SKILL.md` tem no topo um nome e uma descrição. O Claude lê só a descrição em toda sessão. Quando o assunto da conversa bate com a descrição, ele carrega o resto do arquivo e segue o roteiro.

Pense numa skill como um procedimento escrito que o Claude abre quando precisa. Ela não roda sozinha: depende de o Claude achar que o assunto pede.

O Padrão PPI tem 8 skills, uma por atividade (mapa no início desta página). A descrição de cada uma diz o que ela faz, quando usar, com as palavras que o analista fala ("que nome dou?", "commita", "finaliza"), e quando não usar, apontando a skill certa. Assim só uma skill entra em cada tarefa.

### 1.2 Hook

Um hook é um comando que o próprio Claude Code roda em momentos fixos, sem depender do Claude lembrar. Exemplos de momento: ao abrir a sessão, a cada mensagem sua, antes de cada comando que o Claude vai rodar, no fim de cada resposta. O hook pode só dar informação ao Claude ou pode barrar uma ação.

### 1.3 Plugin

Um plugin é um pacote que junta skills, hooks e outros itens e se instala de uma vez. Plugins ficam num marketplace, que é um repositório git com a lista dos plugins. O Claude Code baixa o marketplace, instala o plugin e o atualiza quando a versão sobe.

### 1.4 Por que o Padrão PPI é um plugin, e não só uma skill

| Queremos | Só skill resolve? | O que resolve |
|---|---|---|
| Valer em toda mensagem, em todo projeto | Não. A skill só carrega quando o Claude acha que o assunto pede | Hooks de início de sessão e de cada mensagem lembram o Claude |
| Barrar segredo e commit fora do padrão sempre, igual para todos | Não. O Claude pode esquecer | Hook antes do comando git, que barra |
| Lembrar o commit que ficou para trás | Não | Hook no fim da resposta |
| Procedimento (como escrever Task, commit, documentação) | Sim | Uma skill por atividade, cada uma com no máximo uma referência |
| Conta exata (estrutura por faixa, validação do código) | Não deve: o Claude não calcula de cabeça | Pacote Python `ppi_regras`, comando `ppi` |
| Instalar uma vez para todos e atualizar | Não | Plugin num marketplace git |

Por isso o Padrão PPI tem quatro camadas (seção 4): a regra curta que vale sempre (CLAUDE.md), os hooks, as skills e o pacote Python.

<a id="o-que-faz"></a>
## 2. O que o Padrão PPI faz por você no dia a dia

Feito sozinho, sem você pedir:

1. Ao abrir o Claude Code numa pasta de produto (com `ppi.yaml`), o Claude já sabe o código, o nome, o tipo, a área, a faixa, a Feature, a branch, a Task atual (tirada do nome da branch) e o resumo do `docs/estado.md`.
2. A cada mensagem sua numa pasta de produto, o Claude recebe uma linha com o produto, a Task e as skills por atividade.
3. Antes de cada `git commit` que o Claude roda, o plugin procura senha, chave, token, connection string e CPF no que vai entrar no commit e na própria mensagem. Isso vale em qualquer repositório git, mesmo sem `ppi.yaml`: é proteção. Achou: barra e diz o arquivo e a linha, sem mostrar o valor.
4. Num produto, barra commit cuja mensagem não começa com `T<nº>` ou não tem os quatro blocos (O que mudou, Por quê, Impacto, Como testar).
5. Num produto, barra commit na main (menos o primeiro commit do repositório) e push na main, `--all`, `--mirror` e push forçado.
6. No fim de cada resposta, se ficou arquivo alterado sem commit no produto, o hook faz o Claude continuar para commitar. Uma vez por conjunto de mudanças; não entra em laço.
7. Abriu o Claude numa pasta com código mas sem `ppi.yaml`: o Claude oferece criar o padrão, e só cria com o seu "sim".

Feito pelo Claude, seguindo a skill da atividade, quando o assunto pede:

8. Classifica demanda nova: tipo, faixa, código e o registro `FAIXA`, e pede o `CONFIRMA`.
9. Cria a estrutura do produto pela faixa com o comando `ppi novo` (o Claude roda `python "${CLAUDE_PLUGIN_ROOT}/ppi.py" novo ...`, que vem no plugin), com prévia e "aprovado".
10. Escreve a Task com os cinco blocos e a linha `Estimativa sem IA`, mostra a prévia e só grava no DevOps com o seu "aprovado".
11. Cria a branch `feature/T<nº>-<assunto>`.
12. Escreve código documentado: cabeçalho em todo arquivo novo, docstring em português, comentário que explica o porquê, classe ou função conforme o caso.
13. Faz commit a cada alteração que funciona, com a mensagem de quatro blocos, e push (quando o `CLAUDE.md` do produto autoriza).
14. Ao concluir a Task, monta o comentário `Feito:` e o registro `TEMPO` numa prévia única.
15. Atualiza `LEIAME.md`, `docs/solucao.md`, `docs/operacao.md` e `docs/estado.md`.
16. Faz o rascunho do manual do usuário em PDF, nos tipos com tela.
17. Roda a validação por agentes independentes antes da Revisão.
18. Confere o Portão B antes do pedido de aceite.

O que o Padrão PPI nunca faz sozinho:

- Gravar fora da sessão (Task, comentário, card, horas, PR) sem prévia e sem o seu "aprovado".
- Contornar a própria trava.
- Pôr dado sensível em commit, Task, card, documento, print ou log.
- Criar estrutura numa pasta que não é de produto do PPI.
- Publicar em produção.

<a id="instalacao"></a>
## 3. Instalação

### 3.1 Pré-requisitos em cada máquina

| Item | Como conferir | Observação |
|---|---|---|
| Claude Code | `claude --version` no PowerShell | Terminal ou app desktop (aba Code) |
| Python 3.11 ou mais novo, chamado `python` | `python --version` responde 3.11 ou mais novo | Os hooks e o `ppi novo` da skill `ppi-projeto` chamam exatamente `python` (não tentam `py`). Máquina que só tem o lançador `py` precisa pôr o Python no PATH |
| Git | `git --version` | O Claude Code usa o git da máquina para baixar o marketplace |
| Acesso ao Azure DevOps já autenticado no git | Clonar qualquer repositório do projeto `PPI - ALZ Grãos` sem pedir senha | O git usa as credenciais do Azure DevOps já guardadas na máquina (Gerenciador de Credenciais do Windows) |

Os scripts dos hooks e o pacote `ppi_regras` usam só a biblioteca padrão do Python, e o pacote vem dentro do plugin. Não há `pip install` para o plugin funcionar.

### 3.2 Instalar só para você (passo a passo no PowerShell)

1. Feche as sessões do Claude Code que estão abertas (ou anote que vai reabri-las no passo 6).

2. Abra o PowerShell e confira o Python:

```powershell
python --version
```

```text
Python 3.12.x
```

3. Acrescente o marketplace do time:

```powershell
claude plugin marketplace add "https://alzgraos@dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao"
```

O Claude Code clona o repositório com as credenciais do git e responde com a confirmação de que o marketplace `ppi` foi acrescentado.

4. Instale o plugin para o seu usuário:

```powershell
claude plugin install ppi-padrao@ppi --scope user
```

5. Confira:

```powershell
claude plugin list
```

Trecho do que aparece:

```text
Installed plugins:

  ❯ ppi-padrao@ppi
    Version: 0.2.0
    Scope: user
    Status: ✔ enabled
```

E o marketplace:

```powershell
claude plugin marketplace list
```

```text
  ❯ ppi
    Source: Git (https://dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao)
```

6. Reabra as sessões do Claude Code. Sessão aberta antes da instalação não carrega o plugin.

7. Teste numa pasta de produto (com `ppi.yaml`): abra o Claude Code lá e pergunte "em que produto estamos?". Ele responde com o código, a faixa e a Task da branch, sem você ter dito.

Para ver o inventário do plugin:

```powershell
claude plugin details ppi-padrao@ppi
```

```text
ppi-padrao 0.2.0
  Description: Padrão PPI em todo projeto: estrutura, Task detalhada, commit no padrão, código documentado, documentação e manual antes da entrega.
  Source: ppi-padrao@ppi

Component inventory
  Skills (8)  ppi-padrao, ppi-projeto, ppi-task, ppi-commit, ppi-codigo, ppi-documentacao, ppi-manual, ppi-entrega
  Agents (0)
  Hooks (4)  SessionStart, UserPromptSubmit, PreToolUse, Stop  (harness-only — no model context cost)
  MCP servers (0)
  LSP servers (0)
```

Onde a cópia instalada fica na máquina: `%USERPROFILE%\.claude\plugins\cache\ppi\ppi-padrao\0.2.0\`, com as pastas `hooks\`, `scripts\`, `skills\` e `ppi_regras\` e o lançador `ppi.py`. Não edite ali: a próxima atualização apaga a mudança. Para mudar, siga a página [como-alterar.md](como-alterar.md) (seção 19).

### 3.3 Instalar para o time todo (Owner da organização)

Quem tem o papel Owner da organização no claude.ai aplica uma vez, em Organization settings > Claude Code > Managed settings, este JSON:

```json
{
  "extraKnownMarketplaces": {
    "ppi": {
      "source": {
        "source": "git",
        "url": "https://dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao"
      },
      "autoUpdate": true
    }
  },
  "enabledPlugins": {
    "ppi-padrao@ppi": true
  }
}
```

O que acontece depois:

- Na próxima sessão de cada pessoa, o plugin é instalado e ligado.
- A pessoa não consegue desligá-lo no próprio escopo.
- Com `autoUpdate: true`, a versão nova chega sozinha quando a `version` do `plugin.json` sobe na main.
- Cada máquina ainda precisa dos pré-requisitos da 3.1 (Python e git com acesso ao Azure DevOps).

Quem é o Owner: [definir]. Esse passo está previsto na fase 3 do plano (item 3.5, versão 1.0.0 e instalação forçada para todos).

### 3.4 Como saber se está funcionando

| Teste | Como fazer | Resultado certo |
|---|---|---|
| Plugin instalado | `claude plugin list` | `ppi-padrao@ppi`, `Status: ✔ enabled` |
| Hooks carregados | Dentro do Claude Code, comando `/hooks` | Os quatro hooks do plugin: SessionStart, UserPromptSubmit, PreToolUse, Stop |
| Skills disponíveis | Comando `/skills` | As 8 skills na lista: `ppi-padrao`, `ppi-projeto`, `ppi-task`, `ppi-commit`, `ppi-codigo`, `ppi-documentacao`, `ppi-manual`, `ppi-entrega` |
| Contexto do produto | Abrir sessão numa pasta com `ppi.yaml` e perguntar "qual é o produto e a Task?" | O Claude diz o código e a Task sem você contar |
| Trava de mensagem | Numa branch de Task de um produto, pedir ao Claude: rode `git commit -m "teste"` | Barrado com "Mensagem fora do padrão" |
| Trava de segredo | Num repositório de teste, pôr em stage um arquivo com `senha = "valor1234"` e pedir o commit | Barrado com "Possível segredo ou dado sensível", arquivo e linha | <!-- ppi:permitir: exemplo fictício -->
| Trava da main | Na main de um produto que já tem commit, pedir um commit | Barrado com "Commit na main não é permitido" |

### 3.5 Atualizar

```powershell
claude plugin marketplace update ppi
```

Depois, reabra as sessões. Para atualizar só o plugin, também existe `claude plugin update ppi-padrao@ppi`; ele pede reinício para valer. Com a instalação pelo Owner e `autoUpdate`, não precisa fazer nada.

O Claude Code só troca a cópia instalada quando o número da `version` do `plugin.json` muda. Mudança sem subir versão não chega a ninguém.

### 3.6 Desligar ou desinstalar

| Quero | Comando |
|---|---|
| Desligar sem desinstalar | `claude plugin disable ppi-padrao@ppi` |
| Ligar de novo | `claude plugin enable ppi-padrao@ppi` |
| Desinstalar | `claude plugin uninstall ppi-padrao@ppi` |
| Tirar o marketplace | `claude plugin marketplace remove ppi` |

Com a instalação forçada pelo Owner, a pessoa não consegue desligar no próprio escopo.

Para desligar só o commit automático num produto, sem tirar o plugin: apague o parágrafo "Commit automático: autorizado..." do `CLAUDE.md` do produto. A partir daí o Claude pergunta antes de cada commit. A trava continua valendo.

### 3.7 Problemas comuns e solução

| Sintoma | Causa provável | Solução |
|---|---|---|
| Nada acontece ao abrir a sessão; a trava não barra nada | `python` não existe no PATH, ou abre o atalho da Microsoft Store. Os hooks chamam `python` e falham ao iniciar | Instale o Python 3.11 ou mais novo marcando "Add to PATH"; desligue o atalho "python.exe" em Configurações > Aplicativos > Aliases de execução de aplicativo; confira com `python --version` num PowerShell novo |
| `claude plugin marketplace add` pede senha ou dá erro de autenticação | O git da máquina não tem a credencial do Azure DevOps | Clone qualquer repositório do projeto `PPI - ALZ Grãos` uma vez pelo git, autentique e repita. Use a URL com `alzgraos@` da 3.2 |
| Instalou, mas a sessão não mostra o produto | A sessão foi aberta antes da instalação | Feche e reabra a sessão |
| Instalou, mas a pasta não é reconhecida | Não há `ppi.yaml` na pasta nem nas pastas acima | Abra o Claude Code na pasta do produto. Produto sem ficha: peça ao Claude para criar o padrão (seção 5) |
| Toda mensagem ficou lenta | Hook lento (o normal é 0,5 s por mensagem e 0,9 s no fim da resposta) | Antivírus varrendo o Python é a causa mais comum. Os hooks só leem arquivos locais; o `UserPromptSubmit` não abre processo nem rede. Se passar de 5 s, o Claude Code corta o hook (tempo-limite) e segue. Avise o dono do plugin com o tempo medido |
| Commit barrado por segredo que não é segredo (falso positivo) | Linha que parece senha, token ou CPF | Confira que não é segredo. Se não for, ponha o comentário `ppi:permitir` na mesma linha (ex.: `# ppi:permitir` em Python e YAML, `// ppi:permitir` em TypeScript). Nunca use para segredo de verdade |
| Commit da ficha barrado com "senha ou token com valor em arquivo de configuração" na linha `segredos:` | Versão 0.1.1 ou anterior: a trava lia a lista de nomes como senha | Atualize para a 0.1.2 (`claude plugin marketplace update ppi`). Desde a 0.1.2, `segredos: [nome_1, nome_2]` (lista entre colchetes, só nomes) passa sem `ppi:permitir` |
| Aparece "ppi-padrao: a trava de commit não rodou (...). Confira o commit à mão." | Defeito interno no próprio hook: ele vira aviso e o commit passa sem conferência (a trava nunca trava o trabalho por defeito próprio) | Confira o commit à mão (`git show`), corrija se precisar e avise o dono do plugin com a mensagem |
| `ppi` não é reconhecido como comando no terminal | O comando `ppi` só existe com o pacote instalado por pip; a skill não precisa dele | Peça ao Claude: ele roda `python "${CLAUDE_PLUGIN_ROOT}/ppi.py" novo ...`, que vem no plugin. No terminal: instale por pip (seção 5.6) ou rode `python plugin/ppi.py` numa cópia do repositório |
| `git commit --amend` barrado: "git commit --amend sem mensagem abriria o editor" | O editor não abre dentro do Claude Code | Use `--amend --no-edit` para manter a mensagem, ou `--amend -m`/`-F` com a mensagem no padrão |
| Commit feito por você no terminal não foi barrado | A trava é do Claude Code: só confere os comandos que o Claude roda | Esperado na versão atual. O hook de pré-commit do git, que cobre commit feito à mão, é da fase 2 |

<a id="contato"></a>
## 21. Contato e onde pedir ajuda

| Papel | Quem |
|---|---|
| Dono do Padrão PPI (aprova PR no `ppi-padrao`, responde dúvidas) | [definir] |
| Suplente | [definir] |
| Dono da Norma (aprova mudança de regra) | [definir na reunião do time] |
| Owner da organização no claude.ai (instalação para todos) | [definir] |
| Coordenador (faixa, código e exceções) | [definir] |

Onde pedir ajuda, nesta ordem:
1. Este guia: a página da skill da dúvida (perguntas frequentes no fim) e a seção 3.7.
2. A Norma: `NORMA-PPI-0.1.md`, a tabela de horas, o complemento da tecnologia e `provisorias.md`.
3. O Claude, na sessão do produto: "o que o Padrão PPI pede para <situação>?".
4. O dono do Padrão PPI ou o suplente, com: o que você fez, a mensagem exata (sem segredo), a versão (`claude plugin list`) e o sistema operacional.
5. Defeito no plugin: Task na Feature de gestão do time e PR no `ppi-padrao` (página [como-alterar.md](como-alterar.md)).

Repositório: https://dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao

## Perguntas frequentes

47. Como sei se o plugin está instalado?
`claude plugin list` mostra `ppi-padrao@ppi`, versão 0.2.0, `enabled`. Seção 3.4.

48. Instalei e nada mudou.
Reabra a sessão. Confira o `python --version`. Confira se a pasta tem `ppi.yaml`. Seção 3.7.

49. O comando `ppi` não existe na minha máquina.
Não precisa: o pacote vem dentro do plugin, e o Claude roda `python "${CLAUDE_PLUGIN_ROOT}/ppi.py" novo ...`. Para ter o `ppi` no terminal, instale com `pip install "git+https://alzgraos@dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao@v0.2.0"`.
