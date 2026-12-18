Situação em 18/12/2026 · versão 2.0 · Padrão PPI 0.2.0

# Como alterar o Padrão PPI

Para quem vai mudar uma skill, um hook ou o pacote, e publicar a versão nova.

## Mudar uma skill sem mexer nas outras

Cada skill mora na própria pasta: `plugin/skills/<skill>/SKILL.md` e, no máximo, um `plugin/skills/<skill>/references/<assunto>.md`. Mudar a regra de commit é mexer só em `plugin/skills/ppi-commit/`.

1. Abra a página da skill nesta pasta (`docs/guia/<skill>.md`) e a pasta da skill no plugin.
2. Mude o texto da skill. Regras do formato:
   - SKILL.md e referência somam até 300 linhas;
   - `description` em português, até cerca de 400 caracteres, no formato "Faz X. Use quando ... Não use para ... (use ppi-Y)", com as palavras que o analista fala, entre aspas simples no YAML;
   - `name` igual ao nome da pasta;
   - `${CLAUDE_PLUGIN_ROOT}` só dentro do SKILL.md (o Claude Code não troca a variável nas referências);
   - explicação longa e exemplo extra vão para a página do guia, não para a skill.
3. Mudou a `description`? Rode o teste de escolha (`tests/escolha/rodar_escolha.py`) para conferir que a skill certa entra, e só ela.
4. Atualize a página do guia da skill e gere o guia completo: `python docs/montar_guia.py`. Nunca edite o `GUIA-COMPLETO.md` à mão.
5. Rode `python -m pytest -q` (o `tests/test_skills.py` confere nome, description, linhas e referências).
6. Siga o passo a passo de versão e PR abaixo (19.3).

<a id="alterar"></a>
## 19. Como alterar o Padrão PPI

### 19.1 Princípio

A Norma PPI é a fonte das regras. Se a regra muda, mude primeiro a Norma (PR aprovado por outra pessoa do time) e depois o plugin, no mesmo PR ou no seguinte. O plugin só executa o que a Norma diz.

### 19.2 Onde está cada coisa

Repositório `ppi-padrao` (Azure DevOps, projeto `PPI - ALZ Grãos`):

```
ppi-padrao/
├── .claude-plugin/marketplace.json     o repositório é o marketplace "ppi"
├── plugin/
│   ├── .claude-plugin/plugin.json      nome, versão, descrição do plugin
│   ├── skills/<skill>/SKILL.md         8 skills: ppi-padrao, ppi-projeto, ppi-task, ppi-commit,
│   │                                   ppi-codigo, ppi-documentacao, ppi-manual, ppi-entrega
│   ├── skills/<skill>/references/      no máximo uma referência por skill
│   ├── hooks/hooks.json                SessionStart, UserPromptSubmit, PreToolUse (Bash|PowerShell), Stop
│   ├── scripts/                        hooks em Python, só biblioteca padrão
│   ├── ppi.py                          lançador do pacote sem pip (a skill ppi-projeto usa)
│   └── ppi_regras/                     pacote Python, comando ppi (fase 1: ppi novo)
│       └── modelos/                    cópia dos modelos da Norma, com o manual-usuario.md
├── tests/                              pytest
├── docs/                               DESENHO, PLANOs, COMO-ATUALIZAR, INSTALAR
│   ├── guia/                           páginas do guia: comece-aqui, uma por skill, como-alterar
│   ├── montar_guia.py                  junta as páginas no GUIA-COMPLETO.md
│   └── GUIA-COMPLETO.md                gerado (não se edita à mão)
├── CHANGELOG.md                        histórico de versões
├── README.md
└── pyproject.toml                      pacote ppi-regras (setuptools aponta para plugin/)
```

| O que muda | Arquivo | Precisa de código e teste? |
|---|---|---|
| Regra de texto de uma atividade (Task, commit, documentação, código...) | `plugin/skills/<skill>/references/<assunto>.md` da skill da atividade | Não; `tests/test_skills.py` confere o tamanho |
| Roteiro curto de uma atividade | `plugin/skills/<skill>/SKILL.md` (SKILL.md e referência até 300 linhas) | Não |
| Quando a skill carrega | Campo `description` no topo do `SKILL.md` da skill | Não; rode o teste de escolha (`tests/escolha/`) |
| Skill nova | Pasta `plugin/skills/<nome>/` e o nome em `SKILLS` de `tests/test_skills.py`, `SKILLS_POR_ATIVIDADE` de `plugin/scripts/_comum.py` e a tabela da `ppi-padrao` | Sim, com teste |
| Página do guia de uma skill | `docs/guia/<skill>.md`; depois `python docs/montar_guia.py` | Não |
| Tipos, prefixos, complementos, siglas de área, textos de ambiente, faixas, tipos com desenho e com tela | Listas no topo de `plugin/ppi_regras/projeto.py` (`TIPOS`, `SIGLAS_AREA`, `AMBIENTES`, `FAIXAS`, `TIPOS_COM_DESENHO`, `TIPOS_COM_TELA`, `PADRAO_CODIGO`) | Sim, com teste (fase 2: `plugin/ppi_regras/dados/*.yaml`, sem código) |
| Versão da Norma de onde vieram as listas | `VERSAO_NORMA` em `plugin/ppi_regras/__init__.py` | Não |
| Modelo de arquivo (LEIAME, CLAUDE.md, ppi.yaml, estado...) | `plugin/ppi_regras/modelos/` (cópia de `norma/modelos/`; fase 2: `ppi norma sincronizar`) | Não; os testes dizem se algo quebrou |
| O que o `ppi novo` cria por faixa | `Projeto.arquivos()` em `plugin/ppi_regras/projeto.py` | Sim, com teste |
| Parâmetros do comando | `plugin/ppi_regras/cli.py` | Sim, com teste |
| Padrão de segredo da trava | `PADROES_SEGREDO`, `PADRAO_SENHA_ASPAS`, `PADRAO_SENHA_CONFIG`, `EXTENSOES_CONFIG`, `PADRAO_MARCADOR`, `PADRAO_CPF` em `plugin/scripts/pre_commit_gate.py` | Sim, com teste |
| Regras da mensagem do commit | `BLOCOS_MENSAGEM`, `PADRAO_PRIMEIRA_LINHA`, `LIMITE_PRIMEIRA_LINHA`, `conferir_mensagem` em `pre_commit_gate.py` | Sim, com teste |
| Branches protegidas e regras de push | `BRANCHES_PROTEGIDAS`, `avaliar_push` em `pre_commit_gate.py` | Sim, com teste |
| Texto de contexto ao abrir a sessão | `REGRAS_DO_DIA` e `montar_contexto_produto` em `plugin/scripts/session_start.py` | Sim, com teste |
| Linha de cada mensagem | `montar_linha` em `plugin/scripts/user_prompt.py` | Sim, com teste |
| Aviso de commit pendente | `plugin/scripts/stop_check.py` | Sim, com teste |
| Funções comuns (achar ficha, ler YAML, branch, estado) | `plugin/scripts/_comum.py` | Sim, com teste |
| Quais hooks rodam, quando e com que tempo-limite | `plugin/hooks/hooks.json` | Sim, com teste |
| Nome, versão e descrição do plugin | `plugin/.claude-plugin/plugin.json` | Não |
| Nome do marketplace e lista de plugins | `.claude-plugin/marketplace.json` | Não |
| Versão do pacote | `plugin/ppi_regras/__init__.py` (`__version__`) e `pyproject.toml` | Não |
| Tecnologia nova | Fase 3: referência por tecnologia na `ppi-codigo` e uma linha em `dados/tipos.yaml`; hoje, as listas de `projeto.py` | Hoje sim; fase 3 não |

### 19.3 Passo a passo de uma mudança

1. Se a regra é da Norma, mude a Norma primeiro (PR no repositório da Norma, aprovado por outra pessoa).
2. Crie a Task no DevOps (cinco blocos e estimativa sem IA).
3. Clone ou atualize o repositório e crie a branch:

```powershell
git clone "https://alzgraos@dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao"
cd ppi-padrao
git switch main
git pull
git switch -c feature/T<nº>-<assunto>
```

4. Faça a mudança. Skill: siga "Mudar uma skill sem mexer nas outras", acima. Código segue a seção 10 (página [ppi-codigo.md](ppi-codigo.md)): docstring e comentário em português, só biblioteca padrão nos scripts dos hooks.
5. Rode os testes (Python 3.11 ou mais novo, com pytest):

```powershell
python -m pip install pytest
python -m pytest -q
```

Mudança de comportamento ganha teste novo em `tests/`. Em teste, monte valores de segredo por concatenação, para o próprio arquivo não ter segredo literal.

6. Teste no Claude Code sem instalar e sem mexer nas configurações da máquina, numa pasta de produto de teste:

```powershell
claude --plugin-dir C:\caminho\do\clone\ppi-padrao\plugin
```

Confira:
- ao abrir, o Claude cita o produto do `ppi.yaml`;
- `/hooks` lista os quatro hooks do plugin;
- as 8 skills aparecem em `/skills`;
- um `git commit -m "teste"` na branch é barrado com a explicação;
- um arquivo com `senha = "<valor qualquer de 4 ou mais caracteres>"` em stage barra o commit.

Depois de editar, `/reload-plugins` na sessão recarrega o plugin.

7. Valide os manifestos:

```powershell
claude plugin validate C:\caminho\do\clone\ppi-padrao
claude plugin validate C:\caminho\do\clone\ppi-padrao\plugin
```

8. Teste o `ppi novo` sem instalar o pacote, se mexeu nele:

```powershell
python plugin/ppi.py novo --codigo RPA_EXEMPLO_INS --nome "Exemplo" --tipo robo --area INS --faixa "pequena nova" --destino C:\temp\rpa-exemplo-ins
```

9. Suba a versão nos três lugares, iguais, pela regra da 19.4:
- `plugin/.claude-plugin/plugin.json` (campo `version`);
- `plugin/ppi_regras/__init__.py` (`__version__`);
- `pyproject.toml` (`version`).

Atualize também o número no título do `SKILL.md` da `ppi-padrao` e no `README.md`, se citarem a versão.

10. Escreva a linha no topo da tabela do `CHANGELOG.md`: versão, data e o que mudou.
11. Commit com a mensagem de quatro blocos e push da branch.
12. PR para a main, com a descrição nos quatro blocos. Outra pessoa do time aprova (a main é protegida: 1 aprovador que não é o autor). Merge por squash.
13. Crie a tag da versão na main e envie (a instalação por pip usa a tag):

```powershell
git switch main
git pull
git tag v<versão>
git push origin v<versão>
```

### 19.4 Versão (SemVer)

| Muda | Quando | Exemplo |
|---|---|---|
| PATCH | Corrige texto ou defeito sem mudar o que o plugin pede ao analista | 0.1.0 → 0.1.1 |
| MINOR | Acrescenta roteiro, referência, hook ou comando | 0.1.1 → 0.2.0 |
| MAJOR | Muda uma trava ou regra que o analista já segue (ex.: o hook passa a barrar algo que antes deixava) | 0.x → 1.0.0 |

O Claude Code só atualiza a cópia instalada quando a `version` do `plugin.json` muda. Sem subir a versão, ninguém recebe a mudança.

### 19.5 Como a mudança chega a todos

| Instalação | Como recebe |
|---|---|
| Pelo Owner, com `autoUpdate: true` | Sozinha, na próxima sessão, quando a `version` sobe na main |
| Individual (`--scope user`) | `claude plugin marketplace update ppi` e reabrir as sessões |
| Pacote por pip (Esteira, scripts) | Reinstalar apontando para a tag nova: `pip install "git+https://dev.azure.com/alzgraos/PPI%20-%20ALZ%20Gr%C3%A3os/_git/ppi-padrao@v<versão>"` |

Avise o time da versão nova (o que mudou, em uma linha, do CHANGELOG).

### 19.6 Como voltar atrás

1. Reverta o PR na main (por PR, com aprovação).
2. Suba a versão (nunca desça): se a 0.2.0 deu problema, a volta é a 0.2.1 com o conteúdo anterior.
3. Escreva no CHANGELOG o que foi revertido e por quê.
4. Crie a tag da versão nova.

Para uma regra que trava o time, sem esperar o PR: o dono da Norma pode suspendê-la por uma linha em `provisorias.md`. Para o commit automático de um produto: apague o parágrafo do `CLAUDE.md` daquele produto.

### 19.7 Relação com a Norma

- A Norma é a fonte única das regras (hoje em `C:\Projetos\PadronizaPPI\norma\`; depois, `norma/` do ppi-claude).
- O `ppi-padrao` guarda uma cópia das listas (em `plugin/ppi_regras/projeto.py`) e dos modelos (em `plugin/ppi_regras/modelos/`), presa à versão da Norma em `VERSAO_NORMA` (`0.1 revisão 9`).
- Mudou um modelo da Norma: copie o arquivo para `plugin/ppi_regras/modelos/` no PR do plugin e rode os testes. Ainda não automatizado: `ppi norma sincronizar` (fase 2 do PLANO, item 2.1).
- Mudou um número ou lista da Norma: atualize a lista em `projeto.py` com teste. Na fase 2, as tabelas vão para `plugin/ppi_regras/dados/*.yaml`.
- O que nas skills está marcado [proposta] é inferência da skill: se a Norma passar a dizer outra coisa, a Norma vale e a referência muda.

<a id="versoes"></a>
## 20. Versões, histórico e próximas fases

### 20.1 Histórico (do CHANGELOG)

| Versão | Data | O que mudou |
|---|---|---|
| 0.2.0 | 18/12/2026 | A skill única vira 8 skills pequenas, uma por atividade (`ppi-padrao` índice, `ppi-projeto`, `ppi-task`, `ppi-commit`, `ppi-codigo`, `ppi-documentacao`, `ppi-manual`, `ppi-entrega`), cada uma com até 300 linhas e `description` com "Não use para". Hooks de sessão e de mensagem citam as skills por atividade. Guia dividido em páginas por skill em `docs/guia/`, com o GUIA-COMPLETO gerado por `docs/montar_guia.py` |
| 0.1.2 | 17/12/2026 | Pacote `ppi_regras` dentro do plugin (`plugin/ppi_regras`) com o lançador `plugin/ppi.py`: a skill roda `python "${CLAUDE_PLUGIN_ROOT}/ppi.py" novo ...` sem pip; o pip continua dando `ppi`. `ppi novo --com-tela` para salesforce e fluxo; `docs/manual/` nasce só com `.gitkeep` e o modelo do manual fica no plugin. Trava: `segredos: [nomes]` do ppi.yaml passa; `ppi:permitir` na mensagem vale só para a linha; `--amend` sem mensagem explica a saída. Documentação: Python 3.11 chamado `python`, varredura em qualquer repositório git, Stop que continua uma vez para commitar, defeito do hook vira aviso |
| 0.1.1 | 17/12/2026 | Trava de commit também para a ferramenta PowerShell, que o Claude Code usa no Windows (here-string e `if ($?) { }`); o hook PreToolUse passa a valer para `Bash|PowerShell`. A ficha gerada pelo `ppi novo` sai sem as linhas de instrução do modelo. Achado no teste real de 17/12 |
| 0.1.0 | 17/12/2026 | Primeira versão (fase 1 do PLANO). Marketplace `ppi` e plugin `ppi-padrao`. Skill com roteiros e referências de projeto, Task, commit, código, documentação, tempo e validação (Norma 0.1 revisão 9). Hooks: SessionStart, UserPromptSubmit, PreToolUse (segredo, CPF e mensagem do commit; commit na main; push na main e forçado), Stop (aviso único de mudança sem commit). Pacote `ppi_regras` com `ppi novo` (pequena nova, media, grande). Testes com pytest |

Situação em 18/12/2026: versão 0.2.0 (8 skills), depois da 0.1.2 (tag `v0.1.2`); instalação individual testada no Windows com os comandos da 3.2; instalação para todos pelo Owner ainda não aplicada.

### 20.2 O que vem nas próximas fases (do PLANO)

Fase 0, prova de distribuição: o repositório no Azure DevOps como marketplace, a instalação numa máquina e a atualização. Na prática, cumprida com a 0.1.1 (repositório criado, main protegida, instalação testada).

Fase 1, uso diário (entregue na 0.1.0, 0.1.1 e 0.1.2): `SKILL.md` e referências; `ppi novo`; hooks de sessão e de mensagem; trava de commit; aviso de commit pendente; testes; COMO-ATUALIZAR e CHANGELOG.

Fase 2, regras exatas e DevOps (2 semanas, 32 h; a versão 0.2.0 foi usada pela divisão em 8 skills, então a fase 2 sai numa versão seguinte):

| # | Entrega | Horas |
|---|---|---|
| 2.1 | `dados/*.yaml` com as tabelas da Norma (tipos, prefixos, siglas, horas, pesos, fator sem IA) e `ppi norma sincronizar` | 5 |
| 2.2 | `ppi classificar`: tipo, faixa, código, nomes derivados | 8 |
| 2.3 | `ppi horas`: repartição por Task e estimativa sem IA | 4 |
| 2.4 | Task no DevOps pelo MCP: cinco blocos, `Feito:`, `TEMPO` (cronômetro do Painel ou informado) | 6 |
| 2.5 | `ppi conferir` mínimo: estrutura, segredo, `ppi.yaml`, documentos da faixa | 6 |
| 2.6 | Testes e versão nova | 3 |

Também previsto para a fase 2 (citado na skill `ppi-commit`): hook de pré-commit do git para commit feito à mão.

Fase 3, entrega completa (2 semanas, 28 h, versão 1.0.0):

| # | Entrega | Horas |
|---|---|---|
| 3.1 | Roteiro do manual do usuário (feito na 0.2.0 como skill `ppi-manual`) e PDF no padrão ALZ | 6 |
| 3.2 | Validação por agentes independentes (2 validadores e 1 sênior) e registro `VALIDACAO` | 6 |
| 3.3 | Referências por tecnologia (robo, painel, aplicativo, dados, salesforce, sistema, planilha, processo) | 8 |
| 3.4 | `FECHAMENTO` com `ganho_ia`; script de tempo por mensagens | 5 |
| 3.5 | Versão 1.0.0 e instalação forçada para todos pelo Owner | 3 |

Riscos do plano:
- O Owner da organização no claude.ai precisa aplicar a configuração gerenciada (quem é: [definir]).
- A fase 1 aplica regras que o time ainda vai votar (itens 4.7 e 4.8 de `DECISOES-PARA-VOTAR.md`); o voto pode pedir ajuste.
- O MCP do DevOps que cria Tasks é o `devops-tharles`; os outros analistas precisam do mesmo MCP (ou do `azure-devops` do onboarding).

### 20.3 Resumo do que ainda não é automático

| Item | Hoje | Fase |
|---|---|---|
| Classificar faixa, código e nomes | Claude pela skill, com `CONFIRMA` | 2 (`ppi classificar`) |
| Horas por Task e estimativa sem IA | Claude pela skill | 2 (`ppi horas`) |
| Palavra vazia e colisão do código | Claude e quem confirma | 2 |
| Task e registros no DevOps com a regra exata | Claude pela skill, com prévia, pelo MCP | 2 (item 2.4) |
| Conferidor C01 a C08 | À mão | 2 (`ppi conferir`) |
| Trava para commit feito à mão no terminal | Não há | 2 (hook de pré-commit do git) |
| Sincronizar modelos e tabelas com a Norma | Cópia à mão | 2 (`ppi norma sincronizar`) |
| Repositório remoto e política de branch | Analista; depois, a Esteira | Esteira |
| Manual do usuário em PDF no padrão ALZ | Claude pela skill `ppi-manual` e o modelo da Norma | 3 (item 3.1) |
| Validação por agentes como passo pronto | Claude pela skill | 3 (item 3.2) |
| Referências por tecnologia nas skills | Complementos da Norma | 3 (item 3.3) |
| `TEMPO` por mensagens e `FECHAMENTO` | Cronômetro do Painel ou informado | 3 (item 3.4) |
| `settings.json` de permissões do produto | Proposta | Após o voto (DECISOES 4.10) |
