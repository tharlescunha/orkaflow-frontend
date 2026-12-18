Situação em 18/12/2026 · versão 2.0 · Padrão PPI 0.2.0

# ppi-documentacao · Documentação técnica

| | |
|---|---|
| O que faz | Escreve e atualiza `LEIAME.md`, `docs/solucao.md`, `docs/operacao.md`, `docs/estado.md` e os documentos do projeto pelos modelos da Norma |
| Quando entra | "Documenta o projeto", "atualiza o LEIAME", "escreve o operacao.md", "atualiza o estado.md", fim da construção, fim de sessão que mudou algo |
| Quando não entra | Manual do usuário (`ppi-manual`), docstring de código (`ppi-codigo`), Portão B (`ppi-entrega`) |
| Arquivos | `plugin/skills/ppi-documentacao/SKILL.md` e `references/documentacao.md` |

## Passo a passo

1. Ver a faixa e o que ela exige (11.2).
2. Atualizar cada documento pelo modelo, seção a seção, com o produto real (11.3).
3. Subir a versão da primeira linha dos documentos alterados.
4. No fim da sessão que mudou algo, linha no diário do `estado.md` (11.5), com commit.

## Exemplos de pedido

- "Atualiza o LEIAME com o que mudou nessa versão."
- "Escreve o operacao.md do robô para quem vai cuidar dele."
- "Atualiza o estado.md com o que fizemos hoje."

<a id="documentacao"></a>
## 11. Documentação do projeto

### 11.1 Regra: sem documentação, sem entrega

O projeto só é aceito e dado como finalizado com a documentação técnica e o manual de utilização prontos (Portão B). Antes do pedido de aceite da homologação, o Claude confere e, se faltar, gera o rascunho.

| Entregável | Arquivo | Quem precisa |
|---|---|---|
| Documentação técnica | `LEIAME.md`, `docs/solucao.md`, `docs/operacao.md` | Media e grande. Pequena nova: `LEIAME.md` e, se grava em produção, `docs/operacao.md`. Pequena: corrigir o que ficou falso |
| Manual do usuário | `docs/manual/manual-usuario.pdf` (fonte em `docs/manual/manual-usuario.md` e prints em `docs/manual/prints/`) | Media e grande dos tipos com tela (sistema, aplicativo, painel, planilha; salesforce e fluxo quando criam tela). Pequena nova com tela: sem PDF, o "Como usar" basta. Pequena: atualizar se mudou tela |
| Manual de quem cuida | `docs/operacao.md` | Todos que gravam em produção; media e grande sempre |
| Tutorial na tela | No próprio sistema | Sistema web, só depois que o componente do time existir; até lá, botão Ajuda. Salesforce: In-App Guidance |

### 11.2 O que cada faixa exige (Norma 5.1)

| Arquivo | pequena | pequena nova | media | grande |
|---|---|---|---|---|
| ppi.yaml, LEIAME.md, CLAUDE.md | Corrigir se ficou falso | Criar (lista da 5.7.1) | Criar ou atualizar | Criar ou atualizar |
| estado.md | Uma linha, se existir | Criar | Sim | Sim |
| solucao.md | Corrigir se ficou falso | Não | Sim | Sim |
| operacao.md | Corrigir se ficou falso | Se grava em produção | Sim | Sim |
| pedido.md, plano.md, homologacao.md | Não: `AJUSTE` | Não: `AJUSTE` | Sim | Sim |
| desenho.md | Não | Não | robo, integracao, aplicativo, fluxo, sistema e processo | Igual à media |
| termo.md | Não | Não | Não | Sim |
| manual/manual-usuario.pdf | Atualizar se mudou tela | Não: "Como usar" | Tipos com tela | Igual à media |

### 11.3 Regras dos documentos

- Copie o modelo de `norma/modelos/` (ou deixe o `ppi novo` copiar). Títulos exatos `## <nº> <título>`; não renomeie, junte nem reordene seções. Seção que não cabe: "não se aplica: <motivo>". Nenhuma seção vazia (C04).
- Primeira linha: `Situação em dd/mm/aaaa · versão X`. Nasce `1.0` na primeira entrega para revisão; soma 0.1 a cada alteração aprovada na main; documento vivo alterado por nova Feature vai à versão inteira seguinte (`2.0`).
- Markdown, até 2 páginas (o termo, 4). O Claude escreve o rascunho; o analista confere.
- Uma fonte por assunto: o que é, para quem, como usar e o histórico ficam só no `LEIAME.md`; o `solucao.md` só descreve a solução. Nomes de pessoas só no `ppi.yaml`.
- Nunca dado sensível nem senha; credencial só pelo nome.
- `[…]` é dado que só a área ou o DevOps fornecem; `<…>`, campo de modelo não preenchido. O conferidor reprova os dois na entrega (exceções: `"[a criar]"` e ficha do legado).
- Prazo de atendimento do `quem_cuida`: 4 horas úteis se grava em produção, 1 dia útil nos demais.

O que vai em cada documento:

| Documento | Conteúdo |
|---|---|
| `LEIAME.md` | O que é (2 linhas), para quem, como usar ou rodar, onde está cada coisa, histórico (uma linha por Feature ou PBI, com data, versão e o que mudou) |
| `docs/solucao.md` | Um subtítulo `###` por item "Solução" do complemento, na ordem e com as palavras dele (seção 16). Inclui a escolha de classe ou função |
| `docs/operacao.md` | Como saber se está funcionando, como saber que parou, como corrigir sem duplicar, quem avisar e em quanto tempo, credenciais (só nomes), erros conhecidos |
| `docs/estado.md` | Situação e pendências reescritas; decisões e diário só ganham linhas |
| `docs/projetos/F<nº>/` | Pedido, plano, homologação (casos, evidências, como voltar atrás, aceite, termo de entrega), desenho (tipos da 11.2), termo (grande) |

O que escrever no `operacao.md`, por tipo (comentário do modelo):

| Tipo | 1 Funcionando | 2 Parou | 3 Corrigir sem duplicar |
|---|---|---|---|
| robo, integracao, dados, sistema, fluxo | Última execução com sucesso e onde ver | Alerta, log, tabela de resultado | Reprocesso pela chave de idempotência |
| aplicativo, painel, salesforce | O que o usuário deve ver | Erro de atualização ou acesso | Reprocessar a atualização ou o fluxo |
| planilha | Data da última atualização em Resultado | Data desatualizada, `#REF!`, alerta | Reabrir o original e refazer a cópia |
| processo | Indicadores e onde medir | Sinais de que o processo não é seguido | Como tratar o desvio (e a seção 5 traz as permissões da biblioteca) |

Seção 4 do `operacao.md`: os `quem_cuida` do `ppi.yaml` (sem repetir nomes) e o prazo. Seção 5: só nomes, nunca senha.

### 11.4 Em que Task cada documento nasce

| Documento | Task |
|---|---|
| Repositório, ficha, LEIAME, CLAUDE, estado, .gitignore e pedido | `Levantamento` (pequena nova: `Fazer`) |
| desenho | `Desenho` |
| termo | `Termo de escopo` |
| planilha de valor (skill `ppi-valor-feature`) | `Planilha de valor` |
| plano | `Plano` |
| solucao, operacao e LEIAME final | `Atualizar documentação` |
| homologacao, itens 1 a 4 | `Homologação com a área` |
| homologacao, item 5 | `Publicação` |
| manual | `Manual do usuário` (fora do teto) |

### 11.5 Diário do `estado.md`

No fim de toda sessão que mudou algo, uma linha nova no topo do diário, com commit:

```text
- 17/12/2026 · <quem>: tela de fila pronta no ambiente local; falta a migração da saída (T5123).
```

Ainda não automatizado: conferir estrutura, seções e documentos da faixa (`ppi conferir`, fase 2 do PLANO, item 2.5). Até lá, à mão, itens C01 a C08 (seção 14.2).

## Perguntas frequentes

16. Onde anoto o que falta fazer?
Na tabela "Pendências" do `docs/estado.md`. O hook conta essas linhas e mostra ao abrir a sessão.

17. Quando escrevo no diário do `estado.md`?
No fim de toda sessão que mudou algo: uma linha nova no topo, `- dd/mm/aaaa · <quem>: <o que mudou>`, com commit.

18. Que versão ponho na primeira linha do documento?
`Situação em dd/mm/aaaa · versão 1.0` na primeira entrega para revisão; +0.1 a cada alteração aprovada na main; versão inteira seguinte quando uma Feature nova muda o documento.
