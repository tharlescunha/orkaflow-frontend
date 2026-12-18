Situação em 18/12/2026 · versão 2.0 · Padrão PPI 0.2.0

# ppi-manual · Manual do usuário e tutorial na tela

| | |
|---|---|
| O que faz | Escreve o manual do usuário em PDF pelo modelo da Norma, com prints de dados fictícios, e diz qual tutorial na tela cada tipo pede |
| Quando entra | "Faz o manual", "manual de utilização", "prints do sistema", "precisa de tutorial na tela?", produto com tela, media ou grande, chegando à entrega |
| Quando não entra | LEIAME, solucao ou operacao (`ppi-documentacao`), conferência do Portão B (`ppi-entrega`) |
| Arquivos | `plugin/skills/ppi-manual/SKILL.md` e `references/manual.md`; modelo em `plugin/ppi_regras/modelos/manual-usuario.md` |

## Passo a passo

1. Conferir se o tipo e a faixa pedem PDF ou só o "Como usar" (12.1).
2. Ler o modelo do manual que vem no plugin.
3. Subir o produto em ambiente local ou de teste, com dados fictícios.
4. Passar por todas as telas do usuário: print com números em laranja, explicação de cada parte, passo a passo de cada tarefa (12.3 e 12.4).
5. Gerar o PDF em `docs/manual/`, com a versão e a data da tag; link no `LEIAME.md`.

## Exemplos de pedido

- "Faz o manual do usuário do sistema de portaria."
- "Precisa de tutorial na tela nesse sistema web?"

<a id="manual"></a>
## 12. Manual do usuário e tutorial na tela

### 12.1 Quem precisa

| Tipo | Manual do usuário (PDF) | Tutorial na tela |
|---|---|---|
| sistema | Sim | Sim, em toda tela do usuário, depois que o componente do time existir; até lá, botão Ajuda |
| aplicativo | Sim | Tela "Como usar" (`scrComoUsar`) e botão Ajuda em toda tela |
| painel | Sim | Página "Como usar" no relatório e dica nos visuais principais |
| planilha | Sim, curto | Aba `LEIA-ME` |
| salesforce | Só quando cria tela, formulário ou botão para o usuário | In-App Guidance nativo: um prompt por tela nova |
| fluxo | Só quando cria tela, formulário ou botão para o usuário | Não |
| robo, integracao, dados | Não: quem usa é o `quem_cuida`, pelo `operacao.md` | Não |
| processo | Não: o PDF do processo é a entrega | Não |

No `ppi novo`, salesforce e fluxo que criam tela pedem `--com-tela` para nascer `docs/manual/` (seção 5.6).

Pequena nova com tela: sem PDF. A aba `LEIA-ME` (planilha), a página "Como usar" (painel, aplicativo) ou o "Como usar" do `LEIAME.md` (sistema) bastam. O PDF nasce na primeira media ou grande do produto. Ajuste que muda tela, campo ou botão atualiza o manual e o tutorial da tela mudada.

### 12.2 Onde fica

- Fonte: `docs/manual/manual-usuario.md` (ou o HTML que gera o PDF); prints em `docs/manual/prints/`. A pasta nasce só com `.gitkeep`; o Claude escreve a fonte pelo modelo que vem no plugin, `ppi_regras/modelos/manual-usuario.md` (cópia do modelo da Norma).
- Entrega: `docs/manual/manual-usuario.pdf`, com versão e data iguais às da tag; link no item "Como usar" do `LEIAME.md`.
- O PDF também vai para a área no termo de entrega do `homologacao.md` e fica no botão Ajuda do produto quando ele tem tela.

### 12.3 Estrutura do PDF (seções fixas)

1. Capa ALZ: logo, `<ÁREA> · MANUAL DE UTILIZAÇÃO`, "Manual do Usuário", nome do produto, uma frase do que ele faz, `ALZ Grãos · <área>`, `Versão X · <mês> de <ano>`.
2. Sumário numerado.
3. Apresentação: o que o sistema faz (lista do que o usuário consegue), o que fica fora do manual (telas de gestão ou administração), como acessar (endereço, login com a conta Microsoft), as cores e os ícones e o que significam.
4. Uma seção por tela do usuário, na ordem do menu:
   - uma frase do que a tela é;
   - print da tela inteira com números em laranja (1, 2, 3...) sobre cada parte;
   - lista numerada: nome da parte e o que ela faz, com os botões escritos como aparecem na tela;
   - passo a passo de cada tarefa da tela ("Como reservar uma sala"), um print por passo que muda a tela;
   - caixa DICA ou ATENÇÃO quando houver regra que pega o usuário de surpresa.
5. Avisos e notificações: tabela aviso × quando chega.
6. Perguntas frequentes: tabela pergunta × resposta, com o caminho de cliques.
7. Situações (status): tabela status × o que significa.

Rodapé de toda página: logo pequeno, `Manual do Usuário · <produto>`, `Página N de M`. Cores e fonte da ELO (azul `#003865`, dourado). Português simples, para quem nunca usou o sistema. Referência visual: o manual do Gestão de Salas (Facilities, dezembro de 2026).

### 12.4 Regras dos prints

- Dados fictícios (pessoas e registros inventados), nunca dado real; aviso disso no sumário.
- Ambiente local ou de teste com banco de exemplo, nunca produção.
- Só telas do usuário; gestão e administração ficam fora, salvo pedido da área.
- O print mostra a versão que vai ser publicada; tela mudou, print novo.
- Painel: com o modelo lendo a view de exemplo `ppi.vw_<codigo>_exemplo` ou, sem ela, com filtro numa área ou período sem cliente ou produtor identificado, ou com nomes e valores tapados por caixa sólida (borrão não vale).

### 12.5 Tutorial na tela (sistema web)

- Obrigatório só depois que o componente do time existir (biblioteca de front da ELO, que ainda não existe); o primeiro projeto do produto depois dele o acrescenta. Até lá, botão Ajuda com os tópicos do manual, e ninguém escreve tutorial à mão.
- Abre sozinho na primeira vez que o usuário entra em cada tela principal.
- Balão ligado à parte da tela, com `N DE M`, título, uma ou duas frases e os botões `Voltar`, `Próximo`, `Pular`, mais a caixa "Não mostrar de novo".
- Botão `Tutorial` no topo de cada tela, para rever a qualquer hora; botão `Ajuda` com as regras em tópicos.
- Os textos dos balões e os do manual dizem a mesma coisa; a fonte dos dois é a mesma lista de partes da tela.

### 12.6 Task, horas e conferência

- Task `Manual do usuário` no PBI 3, antes de `Homologação com a área`, nos tipos com tela, fora do teto de documentação. Original Estimate pelo peso de 5% (seção 6.3). Manual com mais de 15 telas é motivo para ajustar as horas, com o motivo na Task. Ajuste pequeno que muda tela: dentro do `Fazer`.
- Tutorial na tela é parte do `Desenvolver` do sistema.
- O revisor confere: o PDF existe, versão e data batem com a tag, todas as telas do menu do usuário aparecem e nenhum print tem dado real.
- Teste de uso (recomendado na grande): uma pessoa da área faz duas tarefas só com o manual, sem ajuda; o que travou vira correção no manual ou na tela.

### 12.7 Pedido ao Claude (modelo da Norma)

```text
Faça o manual de utilização do <produto> para <área>. Suba o sistema local no seu navegador interno, com banco local e dados fictícios. Passe por todas as telas do usuário (<lista de telas>), sem as de gestão. Em cada tela, execute cada função, tire print e explique cada item (posição, campo, botão, o que acontece ao clicar), com números em laranja no print e a explicação logo abaixo. Ensine todas as tarefas passo a passo, inclusive as menos óbvias (<exemplo>), para um leigo entender sem ajuda. Siga a estrutura de norma/modelos/manual-usuario.md: capa ALZ com logo, sumário, apresentação, uma seção por tela, avisos, perguntas frequentes e status. Gere o PDF em docs/manual/. Durante o teste, anote à parte em docs/estado.md tudo o que precisa ajustar no sistema.
```

Desde a 0.2.0 o roteiro do manual é a skill `ppi-manual` (`references/manual.md`). Ainda não automatizado: a geração do PDF no padrão ALZ (fase 3 do PLANO, item 3.1). Hoje o Claude segue a skill e o modelo da Norma, com o pedido acima.

## Perguntas frequentes

14. Onde fica o manual do usuário?
Em `docs/manual/manual-usuario.pdf`, com a fonte em `docs/manual/manual-usuario.md` e os prints em `docs/manual/prints/`. Link no "Como usar" do `LEIAME.md`. Seção 12.

15. Meu produto precisa de manual?
Media e grande de sistema, aplicativo, painel e planilha, sim; salesforce e fluxo só se criam tela, formulário ou botão; robô, integração, dados e processo não. Pequena nova com tela usa o "Como usar". Seção 12.1.
