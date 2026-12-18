Situação em 18/12/2026 · versão 2.0 · Padrão PPI 0.2.0

# ppi-task · Task, horas e tempo

| | |
|---|---|
| O que faz | Escreve a Task com os cinco blocos e a estimativa sem IA, reparte as horas, conclui com `Feito:` e `TEMPO` e fecha o PBI com `FECHAMENTO` e o ganho com IA |
| Quando entra | "Cria a task", "escreve a descrição da task", "quantas horas sem IA?", "finaliza", "registra o tempo", trabalho começado sem Task, abertura de sessão num produto |
| Quando não entra | Commit e branch (`ppi-commit`), código (`ppi-codigo`), faixa do projeto (`ppi-projeto`) |
| Arquivos | `plugin/skills/ppi-task/SKILL.md` e `references/task.md` |

## Passo a passo

1. Ao abrir a sessão num produto: dizer a Task atual e o que falta para o próximo portão.
2. Sem Task: achar o PBI certo, escrever os cinco blocos e a estimativa sem IA, mostrar a prévia e gravar com "aprovado".
3. Ao concluir: conferir o "Pronto quando", montar `Feito:` e `TEMPO` numa prévia única, gravar com "aprovado", linha no diário do `estado.md`.
4. No fim do PBI: `FECHAMENTO` com `ganho_ia`, com prévia.

## Exemplos de pedido

- "Cria a task para eu ajustar o filtro de data do relatório."
- "Finaliza a task 5010 e registra o tempo."
- "Quantas horas sem IA eu coloco nessa task?"

As horas por Task saem da faixa: veja também as seções 6.3 e 6.4 na página [ppi-projeto.md](ppi-projeto.md).

<a id="cards"></a>
## 7. Cards no DevOps

Organização `alzgraos`, projeto `PPI - ALZ Grãos`. Hierarquia: Área > Épico > Feature > PBI > Task. Estados da Task: A fazer, Em progresso, Paralisado, Impedimento, Concluído, Removido. Sprints de 15 dias; horas na Task da sprint corrente; gravação com prévia e "aprovado", em lote único.

Títulos exatos. O filho replica o nome do pai depois do `>`. `<Projeto>` é o nome da Feature depois do `>`; `<Projeto de sustentação>`, o da Feature de sustentação, que se chama `<Tema> > Sustentação`.

| Faixa | Feature | PBIs | Tasks |
|---|---|---|---|
| grande | `<Tema> > <Projeto>` (nova) | `<Projeto> > 1 Escopo` | `Captação da demanda – reunião` · `Levantamento` · `Desenho` (se exigido) · `Termo de escopo` · `Planilha de valor` · `Plano` |
| | | `<Projeto> > 2 Construção` | As do complemento · `Atualizar documentação` |
| | | `<Projeto> > 3 Entrega` | `Conferidor` · `Revisão` · `Manual do usuário` (tipos com tela) · `Homologação com a área` · `Publicação` |
| media | `<Tema> > <Projeto>` (nova) | Os mesmos 3 | As mesmas, sem `Termo de escopo` |
| pequena | A de sustentação do produto | `<Projeto de sustentação> > <CODIGO> · <resumo>` | `Fazer` · `Revisar` |
| pequena nova | A de sustentação do complemento | `<Projeto de sustentação> > <CODIGO> · Criação` (entrega nova em produto existente: `<CODIGO> · <resumo>`) | `Fazer` · `Revisar` |

`Desenho` é exigido nos tipos robo, integracao, aplicativo, fluxo, sistema e processo.

Tasks do PBI 2 por complemento:

| Complemento | Tasks |
|---|---|
| robo-integracao | `Desenvolver` · `Testar no ambiente de teste` · `Configurar no Regente` |
| dados | `Desenvolver carga` · `Testar no [DEV]` · `Agendar` |
| sistema | `Desenvolver` · `Testar em homologação` · `Implantar` |
| aplicativo-fluxo | `Desenvolver telas e fluxos` · `Testar no ambiente de teste` · `Configurar publicação` |
| painel | `Modelar dados` · `Construir painel` · `Testar no workspace de teste` |
| salesforce | `Configurar ou desenvolver` · `Testar no QA` |
| planilha | `Construir planilha` · `Testar com casos reais` |
| processo | `Desenhar processo futuro` · `Validar com a área` (o desenho atual é feito no PBI 1, Task `Desenho`) |

Exemplo do FlowPátio (grande):

```text
Feature: <Tema> > SIS_FLOWPATIO_LOG
  PBI: SIS_FLOWPATIO_LOG > 1 Escopo
    Captação da demanda – reunião · Levantamento · Desenho · Termo de escopo · Planilha de valor · Plano
  PBI: SIS_FLOWPATIO_LOG > 2 Construção
    Desenvolver · Testar em homologação · Implantar · Atualizar documentação
  PBI: SIS_FLOWPATIO_LOG > 3 Entrega
    Conferidor · Revisão · Manual do usuário · Homologação com a área · Publicação
```

Exemplo da pequena nova do InspectoAgri:

```text
Feature: <Tema> > Sustentação   (a do complemento robo-integracao)
  PBI: <Projeto de sustentação> > RPA_INSPECTOAGRI_CRED · Criação
    Fazer · Revisar
```

Regras dos cards:
- `Captação da demanda – reunião` é sempre a primeira.
- Tasks sem prefixo do PBI. Continuação na sprint seguinte leva ` (cont.)`.
- Mais de uma entrega: PBIs 2 e 3 se repetem (`2.1 Construção: <entrega>`).
- Produto de apoio: as Tasks dele entram no mesmo PBI 2 do principal, com ` · <CODIGO>` no fim do título.
- `Fazer` inclui construir, testar, rodar o conferidor e escrever o `AJUSTE`.
- `Publicação` inclui a primeira execução supervisionada e fecha com o item 5 do homologacao.md.
- A Task só aparece no quadro da sprint se o PBI pai estiver na mesma sprint: confira.
- A descrição da `Captação da demanda – reunião` e do PBI das pequenas leva o endereço da Norma.
- Incidente: Task `<CODIGO> · <resumo>` no PBI `<Projeto de sustentação> > Sprint <N>`, criado pelo primeiro incidente da sprint. Nunca Task direto na Feature.
- Correção urgente: PBI `<Projeto de sustentação> > <CODIGO> · Correção urgente SUP<nº>`, Tasks `Corrigir` e `Revisar`, antes do primeiro commit.
- Aposentadoria: PBI `<Projeto de sustentação> > <CODIGO> · Aposentadoria`, Tasks `Desligar` e `Revisar`.
- Defeito na garantia: a Feature volta para Em progresso e ganha o PBI `<Projeto> > Correção na garantia`.
- Legado: Task `Entrada na Norma`, uma vez por produto, fora do teto (até 4 h; 8 h se for preciso criar o repositório).

Responsável: da Task, quem a executa; `Revisão` e `Revisar`, o revisor; `Publicação`, quem publica; Feature e PBI, o `responsavel_ppi`.

Campos com valor padrão: Priority 2; Value Area Business; Iteration raiz até entrar numa sprint; Effort do PBI = soma do Original Estimate; Target Date ao ir para Em progresso.

### 7.1 Registros no card

Formato único: comentário de uma linha com o nome do registro e os campos `chave: valor`, separados por ` · `, nesta ordem e sem outros. Não se edita: corrige-se com novo comentário, e vale o mais novo. Valor desconhecido: `a confirmar`.

| Registro | Campos, na ordem | Quem escreve |
|---|---|---|
| `FAIXA` | faixa · horas · ref (linha da tabela ou `fora: <motivo>`) · estimativa (do analista, se difere; senão `igual`) · pergunta · codigo · origem_nome · produto (novo ou existente) · ajuste (sim ou não) · areas · grava (não, produção ou `outra área: <qual>`) · colisao (ok ou a confirmar) | Quem classifica: primeiro comentário da Feature (criada em Novo) ou do PBI |
| `CONFIRMA` | faixa · codigo (trocado: `<novo>; motivo: <…>`) · por · situacao (confirmada ou pendente) | Coordenador (media e grande) ou revisor (pequenas) |
| `AJUSTE` | codigo · versao · pedido (quem, chamado) · mudou · teste · aceite · voltar (se grava em produção) | Autor da pequena, antes do PR |
| `CONFERIDOR` | resultado (OK ou FALHOU) · falhas | Quem roda o conferidor |
| `REVISAO` | resultado (OK ou AJUSTAR) · ajustar | Revisor |
| `PUBLICACAO` | codigo · versao · por · acompanhada (nome ou ninguém) · origem (tag ou hash) · motivo (só na correção urgente) | Quem publicou |
| `ACEITE` | situacao (aguardando desde dd/mm/aaaa, ou aceito) · evidencia | Responsável PPI |
| `FECHAMENTO` | horas_faixa · horas_realizadas · estimado_sem_ia · executado · ganho_ia · sanidade | Quem fecha o PBI das pequenas ou o PBI 3 |
| `DIVIDA` | motivo · dono · prazo | Quem autoriza, com a tag `divida-padrao` |
| `TEMPO` | estimado_sem_ia · executado · medido · pausas | Quem conclui a Task |
| `VALIDACAO` | agentes · achados · corrigidos · nota_senior | A skill, antes da Revisão |

Exemplos:

```text
FAIXA · faixa: pequena nova · horas: 12 · ref: robo P · estimativa: igual · pergunta: 2 · codigo: RPA_INSPECTOAGRI_CRED · origem_nome: regra do tipo · produto: novo · ajuste: não · areas: 1 · grava: produção · colisao: ok
CONFIRMA · faixa: pequena nova · codigo: RPA_INSPECTOAGRI_CRED · por: <revisor> · situacao: confirmada
CONFERIDOR · resultado: OK · falhas: nenhuma
REVISAO · resultado: OK · ajustar: nada
PUBLICACAO · codigo: RPA_INSPECTOAGRI_CRED · versao: 1.0.0 · por: <quem publicou> · acompanhada: <key user> · origem: v1.0.0
VALIDACAO · agentes: 3 · achados: 7 · corrigidos: 6 · nota_senior: 8
```

Ainda não automatizado: gravar Task e registros pelo MCP com a regra exata (fase 2 do PLANO, item 2.4) e conferir títulos e registros (item C07 do `ppi conferir`, fase 2). Hoje o Claude monta o texto pela skill e grava com prévia e "aprovado", pelo MCP do DevOps do time (`devops-tharles` ou o `azure-devops` do onboarding).

<a id="task"></a>
## 8. Task

### 8.1 Quando criar

- Toda Task, criada pela Esteira, pela skill `ppi-task` ou à mão, nasce com a descrição em cinco blocos e a linha `Estimativa sem IA`. Task sem os cinco blocos não vai para Em progresso.
- Trabalho sem Task: o Claude acha o PBI certo (ou pergunta), escreve a Task, mostra a prévia e só grava com "aprovado", antes do primeiro commit. A branch e os commits usam o número dela.
- Títulos exatos da seção 7. Continuação na sprint seguinte: mesmo título com ` (cont.)`.
- A Task só aparece no quadro da sprint se o PBI pai estiver na mesma sprint.

### 8.2 Os cinco blocos

```text
Problema: <o que está errado ou falta hoje, e para quem>
O que será feito: <a ação, em passos curtos>
O que muda: <arquivos, telas, tabelas, regras ou campos ajustados>
Impacto: <sistemas, áreas e dados afetados; se grava em produção; o que pode quebrar>
Pronto quando: <como se testa e o que prova que acabou>
Estimativa sem IA: <h> h · <h> análise + <h> construção + <h> teste + <h> documentação + <h> implantação
```

Como escrever bem:
- Problema diz o efeito para a área, com número quando houver ("o lote para quando uma OV tem CNPJ inválido; 3 paradas por semana").
- O que será feito são passos que outra pessoa conseguiria seguir.
- O que muda nomeia arquivos e objetos reais, não "ajustes diversos".
- Impacto sempre diz se grava em produção e o que pode quebrar.
- Pronto quando é verificável: o teste, o caso e o resultado esperado.
- Use chave ou ID, nunca dado sensível.

Exemplo (pequena, robô):

```text
Título: Fazer
Problema: OV com CNPJ inválido trava a ZSDT0044 e para o lote do robô RPA_ZSDT0044_INS; a área de Insumos relança à mão.
O que será feito: 1) criar validar_cnpj em negocio/oportunidade.py; 2) chamar antes do lançamento; 3) mandar a oportunidade inválida para erro_negocio na _resultado; 4) testes.
O que muda: produto/rpa_zsdt0044_ins/negocio/oportunidade.py, tests/test_oportunidade.py, operacao.md (erro conhecido novo).
Impacto: robô RPA_ZSDT0044_INS; grava em produção (SAP); se a validação errar, OV boa deixa de ser lançada. Sem tabela nova.
Pronto quando: pytest passa; no teste do Regente, oportunidade com CNPJ inválido vai para erro_negocio e o lote segue; AJUSTE com os três casos.
Estimativa sem IA: 16,5 h · 3 análise + 7 construção + 4 teste + 1,5 documentação + 1 implantação
```

Exemplo (grande, FlowPátio, Task `Desenvolver`, 52,25 h com o Claude; telas fictícias):

```text
Título: Desenvolver
Problema: a Logística controla a fila de caminhões do pátio em planilha e rádio; não há registro de entrada e saída nem tempo de espera por caminhão.
O que será feito: 1) criar o projeto em produto/src com as rotas de fila, entrada e saída; 2) criar as migrações do banco; 3) telas de fila, registro de entrada e registro de saída; 4) perfis USUARIO e ADMINISTRADOR; 5) rota /saude com a versão; 6) testes de cada regra.
O que muda: produto/src/, produto/tests/, produto/migrations/, produto/.env.example, produto/README-dev.md, docs/solucao.md.
Impacto: sistema SIS_FLOWPATIO_LOG; grava no banco próprio; mostra placa (dado pessoal, só onde o sistema precisa); nada em produção até a Publicação.
Pronto quando: testes passam; no ambiente de homologação, um caminhão fictício entra na fila, é chamado e sai, com o tempo de espera certo.
Estimativa sem IA: 156,75 h · 20 análise + 90 construção + 30 teste + 10 documentação + 6,75 implantação
```

### 8.3 Texto padrão das Tasks de roteiro fixo

Nascem com este texto. O analista só confere o que é do caso (entre `<>`). Horas pela seção 6.3.

Captação da demanda – reunião

```text
Problema: a demanda ainda não tem o pedido, a faixa nem o código confirmados.
O que será feito: reunião com o solicitante e o key user; preencher pedido.md (como é hoje, o que incomoda, o ideal, sistemas e dados sensíveis); refazer o FAIXA pela tabela de horas ao fim da reunião (Norma 1.3).
O que muda: docs/projetos/F<nº>/pedido.md (rascunho); registro FAIXA no card.
Impacto: nenhum sistema; decide a faixa e os PBIs 2 e 3, que nascem depois do novo FAIXA.
Pronto quando: pedido.md com as seis seções e o FAIXA refeito no card.
```

Conferidor

```text
Problema: a entrega precisa passar pelos itens C01 a C08 da Norma 7.1 e pela validação por agentes antes da Revisão.
O que será feito: rodar ppi conferir (até existir, à mão, item a item); rodar a validação por agentes (skill ppi-entrega); corrigir ou registrar cada achado.
O que muda: correções nos arquivos apontados; registros CONFERIDOR e VALIDACAO no card.
Impacto: nenhum sistema de produção; trava o pedido de aceite até dar OK.
Pronto quando: CONFERIDOR com resultado OK e VALIDACAO gravado, com o relatório do sênior anexado.
```

Revisão (media e grande)

```text
Problema: a entrega precisa de um colega que não é o autor, com o roteiro completo da Norma 7.2.
O que será feito: <revisor> responde as seis perguntas do roteiro completo, começando pelo relatório do sênior da validação; aprova ou pede ajuste no PR.
O que muda: nada no produto; registro REVISAO no card.
Impacto: nenhum sistema; sem REVISAO OK não há aceite nem publicação.
Pronto quando: REVISAO com resultado OK, ou AJUSTAR com a lista do que mudar.
```

Revisar (pequenas)

```text
Problema: o ajuste precisa de um colega que não é o autor antes de publicar.
O que será feito: <revisor> confere o PR; se grava em produção, roteiro curto (perguntas 3, 5 e 6, o diff faz só o que o AJUSTE diz, o AJUSTE traz os três casos e o voltar atrás); aprova o PR e publica da tag.
O que muda: nada no produto; registros REVISAO e PUBLICACAO no card.
Impacto: <grava em produção: sim ou não>; a publicação segue a Norma 7.3.
Pronto quando: PR aprovado, REVISAO OK (quando há roteiro) e PUBLICACAO gravado.
```

Publicação

```text
Problema: a versão aceita precisa chegar à produção a partir da tag, por quem não é o autor.
O que será feito: <quem publica> publica a tag v<versão> com o agendamento ou gatilho desligado; primeira execução supervisionada com o key user e até 5 itens (Norma 8); liga o agendamento; fecha o item 5 do homologacao.md.
O que muda: <texto de publicacao.producao>; homologacao.md item 5; histórico do LEIAME.md.
Impacto: grava em produção a partir de agora; como voltar atrás: homologacao.md item 3.
Pronto quando: PUBLICACAO no card com a tag e o resultado da primeira execução.
```

### 8.4 Horas na Task

| Campo | O que vai | Onde |
|---|---|---|
| Original Estimate ("Horas originalmente estimada") | Horas com o Claude, repartidas pela seção 6.3 | Campo do DevOps |
| Remaining Work ("Horas faltantes") | Igual ao Original Estimate ao nascer; 0 ao concluir | Campo do DevOps |
| Tempo de Execução ("Horas empenhadas") | Lançado por dia, na Task da sprint corrente, pela jornada do Painel (até 8 h por dia, repartidas entre as Tasks do dia). Só com prévia e "aprovado" | Campo do DevOps |
| Estimativa sem IA | Seção 6.4 | Só na descrição e no `TEMPO` |

### 8.5 Ao concluir: `Feito:` e `TEMPO`

Um comentário na Task, numa prévia única com o `TEMPO`:

```text
Feito:
- O que foi feito: <o que mudou, em passos>
- Arquivos: <arquivos, telas, tabelas ou campos alterados>
- Commits e PR: <hashes curtos ou link do PR, branch feature/T<nº>-<assunto>>
- Testes: <o que foi testado e o resultado>
- Pendências: <o que ficou para depois, ou "nenhuma">
TEMPO · estimado_sem_ia: <h> h · executado: <h> h · medido: <cronometro | mensagens dd/mm hh:mm a dd/mm hh:mm | informado> · pausas: <min> min
```

- A descrição dos cinco blocos não é reescrita: ela diz o que se planejou; o `Feito:` diz o que aconteceu.
- Com o MCP do DevOps do time: estado Concluído, Remaining Work 0; horas empenhadas pela regra do time (não sobrescreva as já lançadas sem o analista pedir).
- Com o MCP do Painel: `finalizar_task` para o cronômetro, com a mesma estimativa sem IA.
- Linha no diário do `docs/estado.md`, com commit.

Exemplo (fictício):

```text
Feito:
- O que foi feito: tela de fila com chamada por ordem de chegada; migração da tabela de fila; testes da ordem.
- Arquivos: produto/src/fila/, produto/migrations/0002_fila.sql, produto/tests/test_fila.py, docs/solucao.md.
- Commits e PR: 3f2a9c1, 8b7d004; PR 812, branch feature/T5123-tela-de-fila.
- Testes: pytest 14 passaram; no ambiente local, três caminhões fictícios chamados na ordem certa.
- Pendências: nenhuma.
TEMPO · estimado_sem_ia: 24 h · executado: 6,25 h · medido: cronometro · pausas: 40 min
```

### 8.6 Registro `TEMPO`

```text
TEMPO · estimado_sem_ia: <h> h · executado: <h> h · medido: <fonte> · pausas: <min> min
```

- `estimado_sem_ia`: o total da linha `Estimativa sem IA` da descrição, sem mudar.
- `executado`: horas reais medidas, sem o teto de 8 h por dia.
- Gravado junto com o `Feito:`, numa prévia única.
- Task continuada: a original guarda o `TEMPO` somado da original e das cópias ` (cont.)`; a cópia não grava `TEMPO`.

Fonte do executado, nesta ordem:
1. Cronômetro do Painel: `medido: cronometro`, com as horas rateadas da Task (MCP do Painel).
2. Mensagens da sessão: `medido: mensagens dd/mm hh:mm a dd/mm hh:mm`. Só quando o script `medir_tempo.py` existir (fase 3 do PLANO). Até lá, não se estima por mensagens à mão.
3. Informado pelo analista: `medido: informado`.

Cronômetro e mensagens arredondam para cima a 0,25 h por Task.

Algoritmo das mensagens (fixo; ainda não automatizado, fase 3 do PLANO, item 3.4):
1. Mensagem da Task = mensagem do analista ou resposta do Claude na sessão que cita a Task, ou que está entre duas que a citam.
2. Intervalo entre duas mensagens seguidas acima de 30 minutos sai inteiro. Intervalo de 30 minutos ou menos fica.
3. Intervalo em que houve mensagens de outra Task é dividido igualmente entre as Tasks ativas.
4. Soma e arredonda para cima a 0,25 h.

Exemplo: mensagens da Task 4910 das 09:10 às 12:40 de 09/12, sem outra Task no meio. Um intervalo de 25 minutos (10:05 a 10:30) fica; um de 35 minutos (11:20 a 11:55) sai. Conta: 3 h 30 min − 35 min = 2 h 55 min = 2,92 h → 3 h.

```text
TEMPO · estimado_sem_ia: 12 h · executado: 3 h · medido: mensagens 09/12 09:10 a 09/12 12:40 · pausas: 35 min
```

O script vai ler só os carimbos de hora e o nº da Task citado nas mensagens; nunca guarda nem envia o texto.

### 8.7 `FECHAMENTO` e ganho com IA

```text
FECHAMENTO · horas_faixa: <h> · horas_realizadas: <h> · estimado_sem_ia: <h> · executado: <h> · ganho_ia: <x> · sanidade: <ok ou motivo>
```

- Soma das Tasks de todos os PBIs da Feature (1, 2 e 3); nas pequenas, do PBI.
- `horas_realizadas` = soma do Tempo de Execução do DevOps (jornada de 8 h).
- `executado` = soma real do `TEMPO`, sem teto.
- `ganho_ia` = soma de `estimado_sem_ia` ÷ soma de `executado`, só das Tasks medidas por cronômetro ou mensagens. Ficam fora `Revisar`, `Revisão` e `informado`. Uma Task de 12 h sem IA feita em 3 h dá 4,0.
- `sanidade: ok` se a soma sem IA das Tasks é igual às horas sem IA da linha (horas × fator); senão, as Tasks ajustadas e o motivo.
- Pequena acima de 24 h ou media acima de 120 h: avise o coordenador, sem mudar a faixa. Três estouros da mesma linha no trimestre: o dono da Norma recalibra.

Exemplo (pequena nova de 12 h; `Fazer` medido por cronômetro em 9 h; números ilustrativos):

```text
FECHAMENTO · horas_faixa: 12 · horas_realizadas: 10 · estimado_sem_ia: 36 · executado: 10 · ganho_ia: 3,7 · sanidade: ok
```

Aqui `ganho_ia` = 33 (sem IA do `Fazer`) ÷ 9 (executado do `Fazer`) = 3,7; o `Revisar` fica fora da conta.

Ainda não automatizado: o cálculo do `FECHAMENTO` com `ganho_ia` (fase 3 do PLANO, item 3.4). Hoje o Claude soma pela skill, com prévia.

## Perguntas frequentes

19. Como escrevo a Task?
Cinco blocos (Problema, O que será feito, O que muda, Impacto, Pronto quando) e a linha `Estimativa sem IA` com as cinco parcelas. Modelo e exemplos na 8.2. Peça ao Claude: ele escreve, mostra a prévia e grava com o seu "aprovado".

20. Comecei a trabalhar sem Task. E agora?
Peça ao Claude para criar a Task no PBI certo antes do primeiro commit. Ele usa o número dela na branch e nos commits.

21. Como calculo a estimativa sem IA?
Original Estimate da Task × 3. Reparta o total nas cinco parcelas (análise, construção, teste, documentação, implantação). Ajuste só com motivo escrito. Seção 6.4.

22. Onde ponho a estimativa sem IA no DevOps?
Só na descrição da Task (e depois no `TEMPO`). Nunca em campo do DevOps.

23. Terminei a Task. O que faço?
Peça "finaliza a Task". O Claude monta o `Feito:` e o `TEMPO` numa prévia única, grava com o seu "aprovado", põe a Task em Concluído com Remaining Work 0 e escreve no diário do `estado.md`. Seção 8.5.

24. Não usei o cronômetro do Painel. Como fica o `TEMPO`?
Informe as horas: `medido: informado`. Essa Task fica fora do `ganho_ia`. A medida por mensagens só vale quando o script existir (fase 3).

25. A Task não terminou na sprint.
Crie a continuação com o mesmo título e ` (cont.)`, com `Estimativa sem IA: ver #<id da original>`. O `TEMPO` somado fica na original.
