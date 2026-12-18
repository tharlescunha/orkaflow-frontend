Situação em 18/12/2026 · versão 2.0 · Padrão PPI 0.2.0

# ppi-commit · Branch, commit, push e PR

| | |
|---|---|
| O que faz | Cria a branch da Task, faz o commit com a mensagem de quatro blocos, o push e o PR, e explica o que fazer quando a trava barra |
| Quando entra | "Commita", "salva no repositório", "sobe para o DevOps", "abre o PR", "que nome dou à branch?", commit barrado |
| Quando não entra | Task (`ppi-task`), documentação (`ppi-documentacao`), publicação em produção (`ppi-entrega`) |
| Arquivos | `plugin/skills/ppi-commit/SKILL.md` e `references/commit.md` |

## Passo a passo

1. Conferir a branch `feature/T<nº>-<assunto>`; na main, criar a branch antes.
2. Conferir `git status` e `git diff --cached`: nada de segredo, `.env` nem arquivo acima de 20 MB.
3. Commit de quatro blocos e push; sem pedir só se as três condições do commit automático valem.
4. Se a trava barrar, corrigir a causa (9.7).
5. PR com prévia; outra pessoa aprova; merge por squash.

## Exemplos de pedido

- "Commita o que fizemos."
- "O commit foi barrado dizendo mensagem fora do padrão. O que faço?"
- "Salva no repositório a solução do Power Apps que exportei."

O que a trava considera segredo, em detalhe: seção 4.2.4, na página [ppi-padrao.md](ppi-padrao.md).

<a id="git-e-commit"></a>
## 9. Git e commit

### 9.1 Quando o commit é automático

O Claude faz o commit sem pedir quando as três coisas valem:
1. o `CLAUDE.md` do produto tem o parágrafo "Commit automático: autorizado";
2. existe a trava de segredo antes do commit (o hook `PreToolUse` deste plugin faz a varredura nos commits do Claude; vale como o "equivalente" ao gitleaks da Norma 10.5 para commits do Claude [proposta]);
3. a main tem política de branch no DevOps (só por PR, 1 aprovador que não é o autor).

Falta alguma: o Claude pergunta antes de cada commit e diz o que falta.

### 9.2 Branch

- `feature/T<nº da Task>-<assunto>`, a partir da main atualizada. `<assunto>`: a palavra do pedido, minúscula, sem acento, com hífen. Ex.: `feature/T4910-valida-cnpj`.
- Correção urgente: `fix/SUP<nº do chamado>-<assunto>`.
- Nunca commit nem push na main. A trava barra (exceto o primeiro commit do repositório, que cria a main).

O hook tira o número da Task do nome da branch. Branch fora desse padrão funciona, mas o Claude recebe "sem Task na branch".

### 9.3 Quando commitar

- Toda alteração que funciona e chega ao repositório vira commit. Não a cada arquivo salvo: quando a alteração funciona (testada).
- Push a cada commit, não só no fim da sessão.
- Low-code: commit logo depois de exportar (9.6).
- Antes do commit: `git status` e `git diff --cached`. Nada de `.env*`, `*.pem`, `*.pfx`, `*.key`, `*.p12`, dado sensível nem arquivo acima de 20 MB (vai para o SharePoint, com link em `produto/LINKS.md`).

### 9.4 Mensagem

Modelo:

```text
T<nº> <o que mudou, até 72 caracteres>

O que mudou: <arquivos e o que cada um ganhou ou perdeu>
Por quê: <o problema da Task que isto resolve>
Impacto: <produto, tabelas, sistemas; se muda produção agora ou só na publicação>
Como testar: <comando e caso, com o resultado esperado>
```

- A primeira linha começa com `T`, o número da Task, espaço e o resumo no presente ("Valida", "Corrige", "Acrescenta"). Até 72 caracteres.
- `T000` (sem Task) só no repositório de contexto, nunca em produto.
- Use chave ou ID, nunca o dado ("caso com CNPJ fictício", não o CNPJ de um cliente).
- O Claude Code escreve a mensagem com heredoc (Bash) ou here-string (PowerShell); a trava lê `-m`, vários `-m`, `-F` e as duas formas.

Exemplo (robô):

```text
T4910 Valida CNPJ antes de lançar a OV

O que mudou: função validar_cnpj em produto/rpa_zsdt0044_ins/negocio/oportunidade.py, chamada antes do lançamento.
Por quê: OV com CNPJ inválido travava a ZSDT0044 e parava o lote (problema da Task 4910).
Impacto: robô RPA_ZSDT0044_INS; nenhuma tabela nova; não muda produção até a publicação.
Como testar: pytest produto/tests; caso com CNPJ 00.000.000/0000-00 deve ir para erro_negocio na ppi.rpa_zsdt0044_ins_resultado.
```

Exemplo (FlowPátio, nº fictício):

```text
T5123 Acrescenta a tela de fila do pátio

O que mudou: produto/src com a rota /fila e a tela de fila; migração 0002 com a tabela de fila; testes da ordem de chamada.
Por quê: a Logística não tem registro da ordem de chegada dos caminhões (Task 5123).
Impacto: SIS_FLOWPATIO_LOG; tabela nova no banco próprio; não muda produção até a publicação.
Como testar: pytest produto/tests; no ambiente local, três caminhões fictícios entram e são chamados na ordem de chegada.
```

Como o Claude manda no PowerShell (Windows):

```powershell
git add produto/src; if ($?) { git commit -m @'
T5123 Acrescenta a tela de fila do pátio

O que mudou: ...
Por quê: ...
Impacto: ...
Como testar: ...
'@ }
```

Primeiro commit de um produto novo (na main, permitido só porque o repositório ainda não tem commit; nº fictício da Task `Levantamento`):

```text
T5101 Cria a estrutura do produto no padrão PPI

O que mudou: ppi.yaml, LEIAME.md, CLAUDE.md, .gitignore, docs/ e pastas produto/ e anexos/ criados pelo ppi novo (grande).
Por quê: o produto SIS_FLOWPATIO_LOG nasce no padrão da Norma (Task 5101, Levantamento).
Impacto: só documentação e estrutura; nenhum sistema.
Como testar: conferir a árvore contra a seção 3 da Norma.
```

### 9.5 Push, PR e merge

- Push da branch: `git push -u origin feature/T<nº>-<assunto>`.
- PR da branch para a main, com prévia ao analista. Título = primeira linha `T<nº> <resumo>`; descrição = resumo dos commits nos mesmos quatro blocos. Essa descrição vira a mensagem do squash, e a regra sobrevive ao merge.
- Outra pessoa do time aprova. Merge por squash.
- `fix/` da urgência: merge sem squash, para o hash publicado ficar na main.
- Publicação só a partir de tag da main (`v<versão>`; plataforma: `<CODIGO>-v<versão>`), por quem não é o autor (seção 14).

### 9.6 Low-code

| Tecnologia | O que exportar antes do commit |
|---|---|
| Power Apps e Power Automate | Solução não gerenciada exportada e desempacotada com `pac solution unpack --processCanvasApps` em `produto/solucao/`; no mínimo no fim de cada dia de trabalho e antes do conferidor |
| Fluxo do Desk | `fluxo-desk.json` exportado |
| Power BI | `.pbip` (modelo TMDL, relatório PBIR), logo depois de cada alteração que funciona |
| Planilha | `.xlsx` e `fonte/` com as fórmulas e consultas em texto, no mesmo commit |
| Salesforce | Mudança no Setup: retrieve e commit logo em seguida |
| Fabric | Commit no workspace de "Branch out" ligado à branch da Task |

### 9.7 O que a trava barra e como corrigir

| Situação | O que a trava diz (início) | O que fazer |
|---|---|---|
| Segredo ou CPF no que vai entrar | `Possível segredo ou dado sensível no commit` + arquivo e linha, sem o valor | Tire o valor (use o nome da credencial do cofre ou do Key Vault, ou variável de ambiente) e tire o arquivo do stage (`git restore --staged <arquivo>`). Se o segredo já saiu da sua máquina, troque-o (seção 15) |
| Segredo na mensagem | `A mensagem do commit tem segredo ou dado sensível` | Reescreva com chave ou ID |
| Mensagem sem `T<nº>` ou sem os quatro blocos | `Mensagem fora do padrão (Norma 10.5)` + o que falta + modelo | Reescreva a mensagem |
| `T000` em produto | `T000 (commit sem Task)...` | Crie a Task e use o número dela |
| Primeira linha longa | `a primeira linha tem <n> caracteres; o limite é 72` | Encurte o resumo |
| Commit na main | `Commit na main não é permitido` | `git switch -c feature/T<nº>-<assunto>` e repita o commit lá (as mudanças vão junto) |
| Commit sem `-m` | `Commit sem mensagem no comando` | Use `-m` com a mensagem completa |
| `git commit --amend` sem mensagem | `git commit --amend sem mensagem abriria o editor` | Use `--amend --no-edit` para manter a mensagem, ou `--amend -m`/`-F` com a mensagem no padrão |
| Push para a main, `--all`, `--mirror` | `Push direto na main não é permitido` | `git push -u origin feature/T<nº>-<assunto>` e abra o PR |
| Push forçado | `Push forçado não é permitido em produto` | Pergunte ao analista; se ele quiser, `--force-with-lease` só na branch da Task |

Nunca contorne a trava. `--no-verify` não adianta: a trava é do Claude Code, não do git. Se a trava tiver defeito interno, ela vira aviso e o commit passa; confira o commit à mão e avise o dono do plugin.

### 9.8 `ppi:permitir`

Marca uma linha que você conferiu e que não é segredo (exemplo: teste do próprio hook, documentação que mostra um formato). A linha `segredos: [nomes]` da ficha não precisa mais dela desde a 0.1.2.

```python
EXEMPLO = "senha = 'abc12345'"  # ppi:permitir (texto de exemplo da documentação, não é senha)
```

```yaml
url_teste: "postgres://leitor:exemplo123@servidor-teste/banco"   # ppi:permitir (credencial fictícia do teste)
```

Regras:
- Vale só para a linha onde está.
- Desliga a varredura de segredo e de CPF daquela linha.
- Na mensagem do commit, também vale só para a linha em que está; as outras linhas da mensagem continuam varridas. Evite usar na mensagem.
- Nunca use para esconder segredo de verdade. O revisor confere toda linha com `ppi:permitir`.
- Os testes do plugin montam os valores por concatenação, para o próprio arquivo de teste não ter segredo literal. Em teste, prefira esse jeito.

## Perguntas frequentes

26. Posso commitar na main?
Não, num produto. A única exceção é o primeiro commit do repositório, que cria a main. Depois, só na branch `feature/T<nº>-<assunto>`.

27. O commit foi barrado. O que faço?
Leia o motivo que a trava deu (o Claude também lê). Segredo: tire o valor e o arquivo do stage. Mensagem: reescreva no modelo de quatro blocos. Main: crie a branch da Task. Tabela completa na 9.7.

28. O commit foi barrado por segredo, mas não é segredo.
Confira com atenção. Se não for mesmo, ponha `ppi:permitir` num comentário na mesma linha. Seção 9.8.

29. O commit do `ppi.yaml` foi barrado na linha `segredos:`.
Era um falso positivo até a 0.1.1. Desde a 0.1.2, `segredos: [nome_1, nome_2]` passa. Atualize o plugin (`claude plugin marketplace update ppi`). Se ainda barrar, a linha não está no formato de lista entre colchetes.

30. Esqueci de commitar.
O hook de fim de resposta faz o Claude continuar para commitar, uma vez para cada conjunto de mudanças; não entra em laço. Se a alteração já funciona, peça o commit; o Claude faz na branch da Task, com a mensagem de quatro blocos, e o push.

31. O Claude parou para dizer que há arquivos sem commit, mas eu ainda não terminei.
Diga que ainda não funciona ou para esperar. O aviso não se repete para as mesmas mudanças.

32. Como escrevo a mensagem do commit?
`T<nº> <resumo até 72 caracteres>`, linha em branco, e os blocos `O que mudou:`, `Por quê:`, `Impacto:`, `Como testar:`. Exemplos na 9.4.

33. Posso usar `T000`?
Só no repositório de contexto (ppi-claude). Em produto, a trava barra.

34. Posso fazer push forçado?
Não em produto. Se precisar mesmo, com o "sim" do analista, `--force-with-lease` só na branch da Task.

35. Fiz um commit pelo terminal e não foi barrado. Está certo?
A trava só confere os comandos que o Claude roda. Commit feito à mão não passa por ela na versão atual. Siga as mesmas regras; o hook de pré-commit do git entra na fase 2.

36. `--no-verify` pula a trava?
Não. A trava é do Claude Code, não do git. E nunca se contorna a trava: corrija a causa.

37. A trava barra commit em repositório que não é do PPI?
Só a varredura de segredo e CPF, que vale em qualquer repositório git, mesmo sem `ppi.yaml`: é proteção, de propósito. As regras de mensagem, main e push valem só em produto (com `ppi.yaml`).

38. Quem aprova o meu PR?
Outra pessoa do time; o revisor da tabela 14.3. O autor nunca aprova o próprio PR (a política de branch impede).

39. Trabalho com Power Apps (ou Power BI, ou planilha). Como faço commit?
Exporte primeiro (solução desempacotada, `.pbip`, `.xlsx` com `fonte/`) e commite logo em seguida. Seção 9.6.
