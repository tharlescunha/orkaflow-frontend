Situação em 18/12/2026 · versão 2.0 · Padrão PPI 0.2.0

# ppi-entrega · Validação, Portão B e publicação

| | |
|---|---|
| O que faz | Roda a validação por agentes independentes, confere o conferidor e o Portão B, conduz revisão, aceite e publicação a partir da tag |
| Quando entra | "Está pronto para entregar?", "o que falta para o aceite?", "roda a validação", "como publico em produção?", antes da Revisão |
| Quando não entra | Desenvolver ou corrigir código (`ppi-codigo`), escrever documentação (`ppi-documentacao`), commit (`ppi-commit`) |
| Arquivos | `plugin/skills/ppi-entrega/SKILL.md` e `references/entrega.md` |

## Passo a passo

1. Antes da Revisão: dois validadores em paralelo e um sênior separado; registro `VALIDACAO` (13).
2. Antes do pedido de aceite: documentação e manual, `CONFERIDOR`, `VALIDACAO` e `REVISAO`, nesta ordem (14.1).
3. Aceite com evidência (14.7).
4. Publicação a partir da tag, por quem não é o autor, com a primeira execução supervisionada; registro `PUBLICACAO` (14.4 a 14.6).

## Exemplos de pedido

- "Está pronto para entregar? Confere o que falta."
- "Roda a validação com os agentes independentes antes da revisão."
- "Como publico em produção a partir da tag?"

<a id="validacao"></a>
## 13. Validação por agentes independentes

### 13.1 Quando

- Media e grande: na Task `Conferidor`, antes da `Revisão` (sem horas novas).
- Pequena e pequena nova: um agente, no `Fazer`.
- A revisão humana continua obrigatória e começa com o relatório do sênior na mão.
- No modo etapa 1, fora do piloto, é sugestão (seção 4.3, em [ppi-padrao.md](ppi-padrao.md)).

### 13.2 Quem e o que recebe

| Agente | Recebe | Faz | Devolve |
|---|---|---|---|
| Validador 1 e Validador 2, em paralelo | O pedido (media) ou o termo (grande), o critério de aceite, o produto no ambiente de teste, `LEIAME.md`, `docs/solucao.md`, `docs/operacao.md` e o manual. Não recebe a conversa da construção nem o relatório do outro | Testa o produto pelos casos caminho feliz, erro de dado, erro de sistema (ou de uso) e confere documentação e manual contra o pedido ou o termo | Lista de achados: o que falhou, onde, como reproduzir, gravidade |
| Sênior, separado | O mesmo material e os dois relatórios | Junta os achados, descarta os repetidos ou sem prova, critica o conjunto e dá nota de 0 a 10 | Relatório único com a nota |

### 13.3 Como roda no Claude Code

1. Monta o pacote de material: caminhos dos arquivos, o pedido ou termo, o critério de aceite, como acessar o ambiente de teste. Nada de dado real de produção; o que for sensível vai mascarado.
2. Dispara os dois validadores com a ferramenta de agentes (Agent), na mesma mensagem, para rodarem em paralelo. Cada um começa sem o histórico da construção: o prompt traz só o pacote e a instrução abaixo.
3. Com os dois relatórios, dispara o sênior com o pacote e os dois relatórios.
4. Leva cada achado para correção na Task certa, ou deixa no card com o motivo de não corrigir.
5. Grava o registro, com prévia.

Instrução do validador [proposta]:

```text
Você é um analista sênior independente do time PPI. Valide a entrega abaixo sem supor nada que o material não diga.
1. Teste o produto no ambiente de teste pelos casos: caminho feliz, erro de dado, erro de sistema (ou de uso).
2. Confira LEIAME.md, solucao.md, operacao.md e o manual contra o pedido ou termo: o que está prometido e não existe, o que existe e não está documentado, o que está errado.
3. Confira se há senha, segredo ou dado pessoal à vista.
Devolva uma tabela: achado · onde · como reproduzir · gravidade (alta, média, baixa). Só achado com prova.
Material: <pacote>
```

Instrução do sênior [proposta]:

```text
Você é o revisor sênior. Recebeu o material e dois relatórios independentes.
Junte os achados, descarte os repetidos e os sem prova, aponte o que os dois deixaram passar,
critique o conjunto e dê uma nota de 0 a 10 para a entrega, com o porquê em três linhas.
Devolva: tabela única de achados (achado · onde · gravidade · origem: V1, V2 ou sênior) e a nota.
```

### 13.4 Registro

Na Task `Conferidor` (pequenas: no `Fazer`):

```text
VALIDACAO · agentes: 3 · achados: 7 · corrigidos: 6 · nota_senior: 8
```

O revisor recebe o relatório do sênior junto com o pedido de revisão. Falta do `VALIDACAO` vira pendência no card, sem travar o Portão B.

Ainda não automatizado: a validação como passo pronto do plugin, com o registro `VALIDACAO` gravado sozinho (fase 3 do PLANO, item 3.2). Hoje o Claude roda pela skill `ppi-entrega`, com prévia.

<a id="portoes"></a>
## 14. Portões, revisão e publicação

### 14.1 Etapas, estados da Feature e portões

| Etapa | Estado | Para sair |
|---|---|---|
| 1 Pedido | Ainda não existe | Nada |
| 2 Triagem | Novo | `CONFIRMA` e demanda aceita pelo coordenador → Em Refinamento |
| 3 Refino | Em Refinamento → Avaliado → Aprovado | Portão A: planilha de valor gravada e voto do termo (grande) ou aceite do pedido (media) → Avaliado. Diretoria autoriza → Aprovado (media: o coordenador, se ele e o CFO decidirem; até lá, a diretoria) |
| 4 Construção e homologação | Em progresso | Portão B, nesta ordem (sem documentação, sem entrega): antes de pedir o aceite, documentação técnica (LEIAME.md, solucao.md, operacao.md) e manual do usuário prontos, `CONFERIDOR` OK, `VALIDACAO` e `REVISAO` OK; depois, aceite, PR aprovado, `PUBLICACAO` da tag e PBIs concluídos → Entregue. Falta de `VALIDACAO` ou de `TEMPO` de uma Task vira pendência no card, sem travar |
| 5 Garantia | Entregue | Portão C: 30 dias sem defeito aberto e a documentação ainda verdadeira (correção da garantia atualizada nela) → Concluído |
| 6 Operação | Concluído | Mudança nova é novo projeto |

- Defeito na garantia: a Feature volta para Em progresso e ganha o PBI `<Projeto> > Correção na garantia`.
- Pequenas: pulam as etapas 2 e 3. Fecham com `AJUSTE` com aceite, documentação e manual corrigidos no que mudou, PR aprovado, `PUBLICACAO` e `FECHAMENTO`.

O que a skill `ppi-entrega` confere antes do pedido de aceite, nesta ordem: documentação técnica e manual prontos; `CONFERIDOR` OK; `VALIDACAO` e `REVISAO` OK. Depois: aceite, PR aprovado, `PUBLICACAO` da tag, PBIs concluídos.

### 14.2 Conferidor (C01 a C08)

Script `ppi conferir`, na máquina e no pipeline do PR. Ainda não automatizado (fase 2 do PLANO, item 2.5, versão mínima). Até existir, à mão. Resultado: registro `CONFERIDOR`.

| Item | O que confere (todas as faixas) |
|---|---|
| C01 | `ppi.yaml` com todos os campos, valores das listas fechadas e nenhum `[…]` ou `<…>` (legado: exceção) |
| C02 | `codigo` segue a regra do código; `repositorio` = nome do repositório |
| C03 | Os arquivos da faixa existem; na pequena nova, só os da lista |
| C04 | Os documentos têm as seções do modelo, com os títulos exatos, e nenhuma vazia |
| C05 | Nenhum segredo em texto (senha, token, connection string), inclusive em `.xlsx` e `.json` |
| C06 | `.gitignore` tem as linhas do modelo para os tipos |
| C07 | Títulos dos cards seguem a seção 7 e os registros, a 7.1 |
| C08 | Os itens do complemento de `publicacao` (seção 16) |

### 14.3 Revisão por colega

Revisor: na linha do complemento de `publicacao`, o primeiro nome que não é o autor e tem acesso de publicação confirmado; se nenhum pode, o coordenador indica.

| Complemento | 1º | 2º | 3º |
|---|---|---|---|
| robo-integracao | Tharles | Augusto | Fernando |
| sistema | Augusto | Tharles | Fernando |
| salesforce | Fernando | Tharles | Augusto |
| dados | Fernando | Augusto | Danilo |
| painel | Fernando | Augusto | Danilo |
| aplicativo-fluxo | Danilo | Tharles | Fernando |
| planilha | Daniel | Fernando | Danilo |
| processo | Daniel | Augusto | Fernando |
| Qualquer um, feito por consultoria | Responsável PPI do produto | Coordenador | |

A tabela ainda será confirmada na reunião do time (cada um, suas linhas e seu acesso de publicação).

- Estagiário revisa; se o produto grava em produção, a publicação feita por ele é acompanhada pelo nome seguinte da linha ou pelo coordenador.
- Revisão acima de 6 h por pessoa na sprint: o coordenador redistribui.
- Prazo: 2 dias úteis; resultado no registro `REVISAO`.
- Roteiro completo na media e na grande; curto nas pequenas que gravam em produção; na outra pequena, o revisor só aprova o PR e publica.

Roteiro completo (responda sim ou não; só passa com "sim" em todas):
1. Pelo LEIAME.md, entendo o que é e para quem é?
2. Dois pontos que o solucao.md descreve batem com produto/? (Legado sem solucao.md: compare com LEIAME.md e operacao.md.)
3. Com o operacao.md, eu saberia corrigir uma falha sem duplicar nada?
4. A homologação tem o erro de dado e o de sistema?
5. Não há dado sensível nem segredo à vista?
6. Eu assumiria este produto amanhã?

Roteiro curto (pequenas que gravam em produção, inclusive em legado): perguntas 3, 5 e 6, mais "O diff faz só o que o `AJUSTE` diz?" e "O `AJUSTE` traz os três casos e o voltar atrás?". Sem operacao.md, a 3 se responde pelo `AJUSTE`.

### 14.4 Publicação: o que é trava e o que é regra

Trava (o sistema impede): a main de todo repositório tem política de branch no DevOps; só entra por PR com 1 aprovador que não é o autor.

Regra (o sistema não impede; quem publica cumpre e o revisor confere):
- Só se publica em produção a partir de uma tag da main; nada sai de branch, de commit sem tag nem da máquina do analista.
- Publica o revisor; sem acesso à plataforma, o autor publica com ele acompanhando (tela compartilhada). Como publicar: complemento (seção 16).
- Só com PR aprovado, `CONFERIDOR` OK, `REVISAO` OK (quando há roteiro) e aceite.
- Regente: versão do bot só a partir da tag, por quem não é o autor; o `criar_versao_bot` do MCP só depois de o Claude mostrar a tag e os dois OK e receber "aprovado" de quem publica.
- Quem publicou escreve o registro `PUBLICACAO`.

Regra de transição, Regente e Salesforce: até o voto do item de quem publica (item 9.1 de `DECISOES-PARA-VOTAR.md`), a versão de bot no Regente e o pacote da PRD do Salesforce saem com a aprovação do Fernando, como hoje em `sistemas-e-ambientes.md` e `ambientes-salesforce.md`; o revisor confere e escreve o `REVISAO`. As opções em votação: (a) o revisor publica e os dois arquivos mudam; (b) o Fernando publica nessas plataformas e a Norma ganha a exceção.

Publicação fora do git: no fechamento de sprint, o 1º revisor de cada complemento compara a versão no ar com a última tag dos produtos publicados na sprint e de mais 2 por amostra. Diferença sem `PUBLICACAO` vira `DIVIDA` do autor, e o repositório é posto em dia.

### 14.5 Ambientes e volta atrás

| Complemento | `teste` | `producao` | Como voltar atrás |
|---|---|---|---|
| robo-integracao | `Task de teste no Regente` | `Agendamento no Regente` | Desativar o agendamento, liberar a versão anterior e listar o gravado (`_resultado`) para a área estornar |
| dados | `[DEV] do workspace do Fabric` | `[PRD] do workspace do Fabric` | Reverter na main e reimplantar pelo deployment pipeline; carga já gravada: `RESTORE TABLE` à versão do item 5 do homologacao.md |
| sistema | `Ambiente de homologação` | `Produção` | Implantar a tag anterior |
| aplicativo-fluxo | `Ambiente Power Platform PPI Teste` | `Ambiente Power Platform ALZ Produção` | Gerar da tag anterior um pacote com versão maior e importá-lo como atualização (nunca importar versão menor) |
| painel | `Workspace PPI <AREA> Teste` | `Workspace PPI <AREA>` | Republicar a tag anterior do `.pbip` |
| salesforce | `DEV e QA` | `PRD` | Como já é hoje (`ambientes-salesforce.md`) |
| planilha | `Cópia de teste em produto/` | `Biblioteca Modelos oficiais no SharePoint da área` | Repor a versão anterior (histórico do SharePoint ou tag) |
| processo | `Simulação com a área` | `PDF na biblioteca Processos do SharePoint da área` | Repor o PDF anterior |

Ambiente de teste que não existe ou não foi confirmado: use a alternativa, com o texto exato em `teste`, registre no plano.md e abra pendência em estado.md.
- robo-integracao sem QA: `Credencial de leitura em produção` se a `_ro_` existe; senão, `Modo simulação em produção`.
- aplicativo-fluxo: `Ambiente de desenvolvimento do analista`, com listas de teste; o fluxo de teste nunca aponta para lista ou sistema de produção.
- painel: `<CODIGO> (TESTE) no workspace PPI <AREA>`; dados: `Lakehouse de teste no workspace do projeto`; sistema: `Ambiente local`.

Teste em produção sem QA: só com credencial de leitura `<prefixo>_ro_<codigo>` ou em modo simulação, que lê, valida e monta o item e para antes de gravar. Sem nenhum dos dois, a Task de teste fica em Impedimento.

### 14.6 Controles de risco e primeira execução supervisionada

Todo projeto ou ajuste em produto que grava em produção tem, em qualquer faixa:
1. revisão por colega com o roteiro;
2. "Como voltar atrás" no homologacao.md (pequenas: no `AJUSTE`);
3. primeira execução supervisionada em produção.

Primeira execução supervisionada, na Task `Publicação`: publica-se com o agendamento ou o gatilho desligado; a primeira execução é disparada à mão, com o key user (pequena PATCH: o revisor) e até 5 itens; o resultado vai ao item 5 do homologacao.md (pequenas: ao `AJUSTE`); só então o agendamento é ligado.

Pequena PATCH: primeira execução acompanhada pelo revisor, sem key user, e o aceite é a resposta do solicitante no chamado depois da publicação, em até 2 dias úteis. Pequena MINOR e pequena nova: com key user e aceite antes de publicar.

### 14.7 Aceite

- Evidência: e-mail de quem aceitou, em PDF anexado ao card, resposta dele no chamado do Desk (com o número) ou comentário dele no card. Texto digitado sem evidência não vale; silêncio não é aceite.
- Prazo: pedido de aceite por e-mail ao key user, com cópia ao gestor, em 5 dias úteis (pequenas: 2); sem resposta, reenvio ao gestor, com mais 2. Sem resposta de novo, Paralisado com o registro `ACEITE`, e o prazo é replanejado.
- Não se publica sem aceite, salvo a pequena PATCH.
- Homologação: no mínimo caminho feliz, erro de dado e erro de sistema (ou de uso), como o complemento define.

### 14.8 Correção urgente e exceção

Correção urgente (produto em produção parado ou gravando errado, e a área depende dele agora):
0. Antes do primeiro commit, o PBI `<Projeto de sustentação> > <CODIGO> · Correção urgente SUP<nº>`, Tasks `Corrigir` e `Revisar`.
1. Se grava errado, primeiro pare o produto e liste para a área o que foi gravado.
2. Branch `fix/SUP<nº do chamado>-<assunto>`, a partir da main.
3. Correção mínima, sem melhoria junto.
4. Registro `CONFERIDOR` no PBI. Em legado, só o C05.
5. PR aprovado e publicação da tag por quem não é o autor. Ninguém em 1 hora: o coordenador aprova o PR, e o autor publica da tag (`acompanhada: ninguém`, com motivo). Nem o coordenador em 1 hora: o autor libera o commit do `fix/`, põe o hash no `PUBLICACAO` e faz merge e tag no primeiro dia útil.
6. Em até 2 dias úteis: linha em "Erros conhecidos" do operacao.md e no histórico do LEIAME.md, `AJUSTE` e revisão com o roteiro completo.

Exceção de negócio (publicar fora dos portões por decisão de negócio): autoriza o coordenador (se ele for o interessado, a diretoria). Registro `DIVIDA` (prazo até 10 dias úteis) e linha em estado.md.

## Perguntas frequentes

42. Posso pedir o aceite da área já?
Só com a documentação técnica e o manual prontos, `CONFERIDOR` OK e `VALIDACAO` e `REVISAO` OK. Seção 14.1.

43. Quem publica em produção?
Quem não é o autor, a partir de uma tag da main, com PR aprovado, conferidor e revisão OK e aceite. No Regente e no Salesforce, até o voto, vale a regra de transição (aprovação do Fernando). Seção 14.4.

44. O produto parou em produção. Sigo todo o processo?
Não: correção urgente (14.8). PBI de correção urgente, branch `fix/SUP<nº>-<assunto>`, correção mínima, PR e publicação da tag; o resto em até 2 dias úteis.

45. Posso pôr um print com dados reais no manual?
Não. Só dados fictícios, em ambiente local ou de teste.

46. Posso escrever o CPF de um cliente na Task para explicar o caso?
Não. Use chave ou ID ("caso com CPF fictício", "oportunidade 12345"). Dado sensível nunca vai para Task, card, commit, documento, print ou log.
