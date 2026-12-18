Situação em 18/12/2026 · versão 2.0 · Padrão PPI 0.2.0

# ppi-codigo · Código documentado

| | |
|---|---|
| O que faz | Escreve e revisa código com cabeçalho, docstring em português, comentário do porquê, tipos, classe ou função conforme o caso, nomes do complemento e testes |
| Quando entra | Escrever, alterar, corrigir, documentar ou revisar código, função, fórmula, consulta ou medida (Python, Power Fx, SQL, DAX, M, TypeScript, Apex) |
| Quando não entra | Commit (`ppi-commit`), documentação do projeto como LEIAME ou solucao (`ppi-documentacao`) |
| Arquivos | `plugin/skills/ppi-codigo/SKILL.md` e `references/codigo.md` |

## Passo a passo

1. Ler o complemento da tecnologia e o estilo do arquivo que já existe.
2. Escrever com cabeçalho, docstring e comentário do porquê (10.1 a 10.3).
3. Um teste por regra de negócio, com dados fictícios.
4. Rodar o código e os testes antes de dizer que funciona (10.4).
5. Corrigir o `solucao.md` no mesmo commit, se ficou falso.

## Exemplos de pedido

- "Escreve uma função em Python que valida CNPJ."
- "Faz sentido usar classe aqui ou deixo em funções?"
- "Revisa esse código Power Fx da tela de reserva."

Esta página também traz o resumo de cada complemento da Norma por tecnologia (seção 16).

<a id="codigo"></a>
## 10. Código documentado

Vale para todo código que o Claude escreve ou altera num produto do PPI. Fonte: `references/codigo.md` da skill `ppi-codigo` (pedido do time em 17/12/2026) e os complementos da Norma para nomes e pastas. As regras de estilo desta seção são [proposta] até o time votar; os nomes que vêm de complemento citam o complemento.

### 10.1 Regras para toda linguagem

- Todo arquivo novo começa com um cabeçalho curto: o que é, a que produto e Task pertence.
- Comentário explica o porquê (regra de negócio, decisão, armadilha), não o quê. Código claro não precisa de comentário linha a linha.
- Nomes em português, sem acento, pela convenção da linguagem e do complemento.
- Configuração fora do código: parâmetros em `config`, segredos só pelo nome (cofre do Regente ou Key Vault).
- Log com identificador, etapa e motivo, nunca dado sensível.
- Um teste por regra de negócio, com o caminho feliz, o erro de dado e o erro de sistema.
- Alteração em arquivo que existe: siga o estilo dele; não reformate o que não mudou.

### 10.2 Python

- PEP 8. `snake_case` em funções, variáveis e arquivos; `PascalCase` em classes; `MAIUSCULAS` em constantes (complemento robo-integracao).
- Type hints em toda função pública.
- Docstring em português em todo módulo, classe e função pública: o que faz, parâmetros (`Args:`), retorno (`Retorna:`) e erros (`Erros:`).
- `logging`, nunca `print`, em código de produção. Exceção: robô do Regente escreve no `stdout` em UTF-8, como manda o complemento.
- `pytest`, um teste por regra de negócio.

Classe ou função?
- Classe quando há entidade com estado e regra: pedido, oportunidade, reserva, sessão do SAP, conexão. Uma classe por responsabilidade; acesso a dados separado da regra (ex.: `sistemas/sap.py` embrulha o SAP; `negocio/oportunidade.py` tem a regra).
- Função pura para script curto e transformação de dados (recebe dados, devolve dados, sem efeito colateral).
- A escolha e o porquê vão em uma linha do `docs/solucao.md`.

Exemplo de classe:

```python
"""Regras da oportunidade antes do lançamento da OV.

Produto: RPA_ZSDT0044_INS. Task: T4910.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass

log = logging.getLogger(__name__)


class OportunidadeInvalida(ValueError):
    """Oportunidade que não pode virar OV; vai para erro_negocio na _resultado."""


@dataclass
class Oportunidade:
    """Oportunidade aprovada no Salesforce, pronta para virar OV no SAP.

    Atributos:
        id_oportunidade: chave da oportunidade (vai para o log, nunca o CNPJ).
        cnpj: CNPJ do cliente, só com números.
        valor_total: valor da oportunidade em reais.
    """

    id_oportunidade: str
    cnpj: str
    valor_total: float

    def validar(self) -> None:
        """Confere a oportunidade antes de abrir a ZSDT0044.

        Erros:
            OportunidadeInvalida: CNPJ com dígito errado ou valor zerado.
        """
        if not cnpj_valido(self.cnpj):
            # O SAP aceita o CNPJ errado e trava o lote depois; barrar aqui é mais barato.
            log.warning("oportunidade %s: CNPJ inválido", self.id_oportunidade)
            raise OportunidadeInvalida("CNPJ inválido")
        if self.valor_total <= 0:
            raise OportunidadeInvalida("valor zerado")
```

Exemplo de função:

```python
def cnpj_valido(cnpj: str) -> bool:
    """Diz se o CNPJ tem os dois dígitos verificadores certos.

    Args:
        cnpj: CNPJ com ou sem pontuação.

    Retorna:
        True se os dígitos conferem; False se não, ou se não tem 14 números.
    """
    numeros = [int(c) for c in cnpj if c.isdigit()]
    if len(numeros) != 14 or len(set(numeros)) == 1:
        return False
    for tamanho in (12, 13):
        pesos = list(range(tamanho - 7, 1, -1)) + list(range(9, 1, -1))
        soma = sum(n * p for n, p in zip(numeros[:tamanho], pesos))
        digito = 0 if soma % 11 < 2 else 11 - soma % 11
        if numeros[tamanho] != digito:
            return False
    return True
```

O que observar nos exemplos: o cabeçalho com produto e Task; a docstring com `Args:`, `Retorna:` e `Erros:`; o comentário que diz por que barrar antes do SAP; o log com a chave da oportunidade, nunca o CNPJ.

### 10.3 Outras tecnologias

| Tecnologia | Nomes | Comentário e documentação |
|---|---|---|
| Power Fx (Power Apps) | Telas `scr<Nome>`, variáveis de ambiente `env<Nome>`, listas `LST_<ENTIDADE>_<AREA>`, fluxos `<CODIGO>_<ACAO>` (complemento aplicativo-fluxo) | `//` antes de fórmula com regra de negócio; variável global `gbl<Nome>`, de contexto `loc<Nome>`, coleção `col<Nome>` [proposta]; a regra de cada tela em uma linha do `solucao.md` |
| SQL | Tabelas `ppi.<codigo>_<fila, resultado ou stg>`; DDL em `sql/NN_<tabela>.sql` com `{schema}`; leitura em `consulta_<item>.sql` (complemento robo-integracao) | Cabeçalho `-- <o que faz> · produto · Task`; palavra-chave em maiúsculas; `-- porquê` em filtro e junção que não são óbvios; nunca `SELECT *` em produção [proposta] |
| DAX (Power BI) | Tabelas `f_<fato>` e `d_<dimensao>`; medidas em português, com espaço; views `ppi.vw_<codigo>_<assunto>` (complemento painel) | Descrição em toda medida (campo Description do TMDL); `VAR` com nome que diz o que guarda; `//` no porquê do filtro [proposta] |
| M (Power Query) | Consultas `qry_<nome>` (planilha); parâmetros `pServidor`, `pBanco`, `pPastaEntrada` (painel) | `//` no topo de cada consulta com a fonte e o porquê; passos renomeados com o que fazem, nunca `Personalização Adicionada1` [proposta] |
| TypeScript | Os da stack, documentados no `solucao.md` (complemento sistema); `camelCase` em funções e variáveis, `PascalCase` em tipos e componentes [proposta] | TSDoc (`/** */`) em português em toda função e componente exportados; tipos explícitos nas fronteiras (API, banco); `.env.example` só com nomes |
| Apex (Salesforce) | `metodologia/ambientes-salesforce.md` (complemento salesforce) | ApexDoc em português em classe e método público; classe de teste para cada classe, com os três casos; nada de ID fixo no código [proposta] |

Planilha: fórmulas de cada aba em `fonte/<aba>.txt` (complemento planilha), para o diff ser lido. Processo: o nome de cada raia é o papel do `solucao.md` (complemento processo).

Exemplos curtos nos mesmos princípios (ilustrativos):

```sql
-- Lê as oportunidades aprovadas ainda sem OV · RPA_ZSDT0044_INS · T4910
SELECT o.id_oportunidade, o.valor_total
FROM origem.oportunidade AS o
LEFT JOIN {schema}.rpa_zsdt0044_ins_resultado AS r
       ON r.chave_origem = o.id_oportunidade
-- Só as que ainda não têm linha na _resultado: a idempotência começa aqui.
WHERE o.situacao = 'Aprovada' AND r.chave_origem IS NULL;
```

```typescript
/**
 * Calcula o tempo de espera do caminhão na fila, em minutos.
 * Produto: SIS_FLOWPATIO_LOG. Task: T5123.
 *
 * @param entrada Hora de entrada na fila.
 * @param chamada Hora em que o caminhão foi chamado.
 * @returns Minutos inteiros de espera; nunca negativo.
 */
export function tempoDeEspera(entrada: Date, chamada: Date): number {
  // Relógio do tablet da portaria pode estar adiantado: nunca devolver espera negativa.
  return Math.max(0, Math.round((chamada.getTime() - entrada.getTime()) / 60000));
}
```

### 10.4 Antes de dizer que terminou

- O código roda e os testes passam.
- Todo arquivo novo tem cabeçalho; toda função e classe pública, docstring.
- Nenhum segredo, nenhum dado real nos testes (dados fictícios).
- O `solucao.md` ainda é verdadeiro; se não é, corrija no mesmo commit.

Ainda não automatizado: conferir cabeçalho, docstring e estilo por ferramenta. Hoje quem garante é o Claude pela skill e o revisor. O C08 do conferidor (fase 2) confere os itens do complemento, como "não há `except: pass`".

<a id="tecnologias"></a>
## 16. Por tecnologia: resumo de cada complemento

Cada complemento só acrescenta ao núcleo o que é da tecnologia. Vale o complemento de `publicacao` da ficha. Ainda não automatizado: referências por tecnologia dentro das skills (fase 3 do PLANO, item 3.3). Hoje o Claude lê o complemento da Norma em `norma/complementos/`.

### 16.1 robo-integracao (robô e integração em Python no Regente)

| Assunto | Regra |
|---|---|
| A quem vale | Robô e integração em Python no Regente. Transacional (lança ou altera item a item): tudo. Extração SAP para bronze/silver: subseção própria |
| produto/ (transacional) | `PACOTES/` (submódulo, só quem usa SAP), `<codigo_minusculo>/` com `__init__.py` (`__version__`), `main.py`, `config.py`, `erros.py` (`ErroNegocio`, `ErroSistema`), `sistemas/<sistema>.py`, `negocio/<item>.py`; `tests/` com `test_<modulo>.py` e `test_simulacao.py`; `sql/NN_<tabela>.sql` e `consulta_<item>.sql`; `regente.json`; `requirements.in` e `requirements.txt` (travado com `==`) |
| produto/ (extração SAP) | `PACOTES/`, `bot_<escopo>.py`, `parametros.json`, `requirements.txt`, `prj_<TRANSACAO>/` (ignorado), `resources/`, `regente.json` |
| Nomes no Regente | Bot `BOT_<NUCLEO>_<AREA>[_<CAMADA>][_<ESCOPO>]`; automação `AUTO_<NUCLEO>_<AREA>_<FREQ>`; agendamento `AGEND_<NUCLEO>_<AREA>_<FREQ>`. FREQ: `DIARIO`, `SEMANAL`, `MENSAL`, `<N>DIAS`, `<N>H`, `<N>MIN`. CAMADA: `BRZ` ou `SLV` |
| Tabelas | `ppi.<codigo>_resultado` obrigatória (`chave_origem`, `estado`, `mensagem`, `id_destino`, `inicio`, `fim`, `tentativas`); `_fila` e `_stg` só quando preciso; sem tabela `_log`. Estados: `pendente`, `processando`, `sucesso`, `erro_negocio`, `erro_sistema`. Teste grava no schema `ppi_teste` |
| `regente.json` padrão | `timeout_s` 2400; `foreground` true com SAP GUI; `python` obrigatório; `label` `<sistema ou transação> – <o que faz>`; `politica` `ignore_if_running`; `grupo_exclusivo` com SAP; cron `2H` `0 7-19/2 * * 1-5`, `DIARIO` `0 6 * * *`; produção `simulacao: false`, `max_itens: 200`; teste `simulacao: true`, `max_itens: 5` |
| Credenciais | Uma por sistema: `sap_<codigo>`, `db_<codigo>`, `portal_<codigo>`; QA `sap_qa_`; leitura `sap_ro_`; usuário SAP de serviço nunca pessoal |
| Regras de código | Item a item (uma falha não derruba as outras); idempotência pela chave da origem gravada no destino e consultada antes; retry de 3 em leitura e login; timeout de 30 s; sem `sleep` fixo no SAP; aviso no log a cada 60 s de espera; saída `0` sucesso, `1` falha |
| Tasks | `Desenvolver` · `Testar no ambiente de teste` · `Configurar no Regente` |
| Versão | PATCH corrige sem mudar entrada e saída; MINOR trata item, campo ou caso novo; MAJOR muda origem, destino ou o que a área prepara |
| Publicação | A versão da tag é liberada no Regente; até o voto, com a aprovação da regra de transição (14.4). Primeira execução com agendamento desativado e `max_itens: 5` |
| Volta atrás | Desativar o agendamento, liberar a versão anterior e listar o gravado para a área estornar |
| solucao.md | Entrada e saída; sistemas e transações; item de trabalho; erros de negócio × de sistema; idempotência; agenda; origem dos dados que chegam por outro sistema |
| Homologação | Erro de dado: item que o destino recusa; erro de sistema: credencial inválida ou banco inacessível no QA (sem QA: fixture e dublê em `tests/`) |
| C08 | `regente.json` com nomes e `label`; `tests/test_simulacao.py` e uma só função de gravação com recusa em simulação; `requirements.in` e `.txt` com `==`; `python` no `regente.json`; sem `except: pass`; existe `tests/` |
| Manual | Não tem manual do usuário: quem usa é o `quem_cuida`, pelo `operacao.md` |

### 16.2 sistema (aplicação web ou API própria)

| Assunto | Regra |
|---|---|
| produto/ | `src/`, `tests/`, `README-dev.md` (como rodar local), `deploy.md` (como publicar), `migrations/` quando há banco (uma por mudança, numerada, só para frente), `.env.example` só com nomes (valores no Key Vault) |
| Migração | Só acrescenta; remover ou renomear vai numa versão seguinte, quando nada mais usa |
| Nomes | Os da stack, documentados em `solucao.md`. Perfis `USUARIO` e `ADMINISTRADOR` |
| Tasks | `Desenvolver` · `Testar em homologação` · `Implantar` (leva a tag ao `Ambiente de homologação` e prepara o `deploy.md`; produção só na `Publicação`) |
| Publicação | O revisor implanta a tag pelo `deploy.md`, aplica as migrações e chama `/saude`, que devolve a versão; falhou, volta à tag anterior |
| Primeira execução | Primeiro uso real em produção com o key user, até 5 registros; só depois o acesso é liberado aos demais |
| Volta atrás | Implantar a tag anterior |
| Versão | PATCH corrige; MINOR acrescenta tela, rota ou campo; MAJOR muda rota, contrato de API ou o jeito de usar |
| solucao.md | Arquitetura; telas ou rotas; banco; integrações; perfis |
| Homologação | Erro de dado: entrada inválida recusada com mensagem; erro de sistema: banco ou integração fora, com aviso e sem gravação pela metade |
| C08 | Existem `tests/`, `deploy.md`, `.env.example` sem valor e `migrations/` se há banco |
| Manual | `docs/manual/manual-usuario.pdf` (pequena nova: o "Como usar" do LEIAME.md); botão `Ajuda` no topo; tutorial quando o componente existir |

### 16.3 aplicativo-fluxo (Power Apps, Power Automate, fluxo do Desk)

| Assunto | Regra |
|---|---|
| produto/ | `solucao/` (não gerenciada, desempacotada com `pac solution unpack --processCanvasApps`; fluxo do Desk: `fluxo-desk.json`); `deploy/settings-teste.json` e `settings-prd.json` (sem segredo); `listas.md` (esquema das listas); `LINKS.md`; pacote gerenciado em `produto/pacote/<CODIGO>_<versão de 4 números>_managed.zip` |
| Nomes | Listas `LST_<ENTIDADE>_<AREA>`; fluxos da solução `<CODIGO>_<ACAO>`; telas `scr<Nome>`; variáveis de ambiente `env<Nome>`; connection references `cr<Sistema>`; app com o `nome` da ficha. Solução `<CODIGO>`, publisher `PPI` (prefixo `ppi`), versão `MAJOR.MINOR.PATCH.0`; tag com os 3 primeiros números |
| Conexões | App com a identidade do usuário; fluxos com conta de serviço (segredo `m365_<codigo>`); sem credencial `_qa_` |
| Permissões | Tudo por grupo (`GRP_<CODIGO>_USUARIO`, `GRP_<CODIGO>_ADMINISTRADOR`), nunca individual |
| Fluxo de aprovação | Idempotente pelo ID do item (só age se o status é `Pendente`); escopo de captura de erro com e-mail ao `quem_cuida` |
| Tasks | `Desenvolver telas e fluxos` · `Testar no ambiente de teste` · `Configurar publicação` |
| Publicação | Export e unpack; PR e tag; da tag, `pac solution pack --packagetype Managed`; import no teste com `settings-teste.json`; o mesmo zip vai à produção com `settings-prd.json`, pela conta de serviço |
| Volta atrás | Nunca importar versão menor: da tag anterior, pacote com versão maior (voltar da 1.3.0 ao conteúdo da 1.2.0 = `1.3.1.0`) |
| Commit | A "alteração que funciona" é a exportação: exporte, desempacote e faça o commit; no mínimo no fim de cada dia e antes do conferidor |
| Versão | PATCH corrige; MINOR acrescenta campo, tela ou passo; MAJOR muda o jeito de usar ou uma lista lida fora do app |
| solucao.md | Telas; fluxos e gatilhos; listas; permissões por perfil; licenças |
| Homologação | Erro de dado: registro com campo obrigatório vazio ou fora da regra; erro de sistema: revogar a conexão do fluxo e deixar a lista de teste indisponível |
| C08 | Existem `produto/solucao/`, `listas.md` e os dois `settings-*.json`; nomes na regra; versão do `solution.xml` igual à tag |
| Manual | Aplicativo: tela `scrComoUsar` e botão Ajuda em toda tela; PDF na media e grande. Fluxo: só quando cria formulário |

### 16.4 painel (Power BI)

| Assunto | Regra |
|---|---|
| produto/ | `<CODIGO>.pbip` com modelo em TMDL e relatório em PBIR; `consultas/` com o SQL das views; `modelo_entrada.xlsx` quando a fonte é planilha de terceiros |
| Nomes | Tabelas `f_<fato>` e `d_<dimensao>`; medidas em português, com espaço; views `ppi.vw_<codigo>_<assunto>`; papéis de RLS com o nome do perfil (diretoria que só visualiza: `LEITOR`); grupos `GRP_<CODIGO>_<PERFIL>`; relatório e modelo `<CODIGO>`; app com o `nome` da ficha; parâmetros `pServidor`, `pBanco`, `pPastaEntrada` |
| Atualização | Agendada no workspace de produção, com conta de serviço; manual no de teste |
| Acesso | Membros do workspace: só o PPI; usuários pelo app do workspace, por grupo |
| Tasks | `Modelar dados` · `Construir painel` · `Testar no workspace de teste` |
| Publicação | Workspace de teste ligado ao git e deployment pipeline teste → produção; sem pipeline, pelo Power BI Desktop a partir da tag; modelo com atualização incremental só por XMLA |
| Volta atrás | Republicar a tag anterior do `.pbip`, com o DDL das views da tag anterior |
| Versão | PATCH corrige medida ou rótulo; MINOR acrescenta página, medida ou filtro; MAJOR muda a definição de um indicador ou tira página |
| solucao.md | Fontes e atualização; medidas principais; filtros; perfis e RLS |
| Homologação | Erro de dado: registro inválido fica fora e aparece em `Qualidade dos dados`; erro de sistema: fonte fora ou credencial revogada, com aviso e a data da última atualização boa |
| C08 | Existe `.pbip`; não existe `.pbix`; com mais de um perfil, há papéis de RLS |
| Manual | Página "Como usar" no relatório e dica nos visuais; PDF na media e grande, sem dado real |

### 16.5 dados (Fabric)

| Assunto | Regra |
|---|---|
| A quem vale | Carga e transformação no Fabric, inclusive integração em pipeline ou notebook |
| produto/ | No repositório `DW-ALZ-Fabric`, `produtos/<CODIGO>/` com `ppi.yaml` e a estrutura; `produto/` espelha a pasta do workspace, um item por pasta (`X.Notebook/`, `X.DataPipeline/`), mais `sql/` e `catalogo.md` |
| Ambientes | DL-ALZ, DW-ALZ e MOD-ALZ, cada um com `[DEV]` e `[PRD]`; PRD só muda pelo deployment pipeline |
| Git | Workspace de "Branch out" do `[DEV]`, ligado à `feature/T<nº>-<assunto>`; o Fabric nunca grava na main |
| Tasks | `Desenvolver carga` · `Testar no [DEV]` · `Agendar` |
| Publicação | O revisor cria a tag `<CODIGO>-v<versão>` e roda o pipeline `[DEV] → [PRD]` só com os itens do produto |
| Volta atrás | Reverter na main e implantar de novo; carga já gravada: `RESTORE TABLE <tabela> TO VERSION AS OF <n>` |
| Versão | PATCH corrige a carga; MINOR acrescenta coluna ou tabela; MAJOR muda ou remove o que alguém lê |
| solucao.md | Fontes; camadas e tabelas; frequência; validações |
| Homologação | Erro de dado: linha fora da regra, separada pela validação; erro de sistema: fonte fora, e a carga falha sem apagar a última boa |
| C08 | Existe `catalogo.md` |
| Manual | Não tem |

### 16.6 salesforce

| Assunto | Regra |
|---|---|
| produto/ | No repositório `Desenvolvimento Salesforce`, `produtos/<CODIGO>/` com `ppi.yaml` e a estrutura; fronteira em `manifest/package.xml` com todo componente do produto |
| Setup | Mudança no Setup: retrieve e commit logo em seguida |
| Nomes | `metodologia/ambientes-salesforce.md` |
| A quem vale | Mudança no Salesforce e integração que roda nele (Apex, Flow), mesmo com `tipos: [integracao]` |
| Tasks | `Configurar ou desenvolver` · `Testar no QA` |
| Publicação | Regra de transição (14.4). PRD recebe o pacote do QA com a tag `prd/AAAAMMDD-HHMM-<pacote>`; a `<CODIGO>-v<versão>` vai no mesmo commit; o `PUBLICACAO` cita as duas |
| Volta atrás | Como já é hoje (`ambientes-salesforce.md`) |
| Versão | PATCH corrige; MINOR acrescenta campo, regra ou automação; MAJOR muda processo, validação que bloqueia ou perfil |
| solucao.md | Objetos e campos; automações; perfis alterados |
| Homologação | Erro de dado: registro fora da regra recusado pela validação; erro de sistema: integração fora do ar, com o erro registrado sem perder o registro |
| C08 | Existe `package.xml`, e todo componente do PR que está em algum `package.xml` está no do produto |
| Manual | Só quando a entrega cria tela ou botão, com print no QA; In-App Guidance, um prompt por tela nova |

### 16.7 planilha (Excel)

| Assunto | Regra |
|---|---|
| produto/ | `<CODIGO>.xlsx` (nunca `.xlsm`); `casos_de_teste.xlsx` (mínimo 5 casos reais sem dado sensível, com o resultado esperado calculado por outra pessoa da área); `fonte/` com as fórmulas de cada aba (`<aba>.txt`) e as consultas `qry_<nome>.pq` em texto |
| Abas fixas | `LEIA-ME`, `Entradas`, `Cotacoes`, `Parametros`, `Calculo`, `Resultado`, `Controle`. `Cotacoes` desprotegida; as outras protegidas sem senha, menos as células de digitação de `Entradas` |
| Nomes | Tabelas `tbl_<nome>`; consultas `qry_<nome>` |
| Uso diário | Original publicado só leitura; o operador salva cópia em `Trabalho/` como `<CODIGO>_AAAAMMDD_<operador>.xlsx`; a cópia preenchida nunca volta ao git |
| Atualização | Automática ao abrir; `Resultado` mostra data e hora e alerta acima de 1 dia útil; fonte com login exige uma `integracao` de apoio |
| Grupos | `GRP_<CODIGO>_EDITOR` e `GRP_<CODIGO>_LEITOR` |
| Commit | Logo depois de cada alteração que funciona, com o `.xlsx` e a `fonte/` no mesmo commit |
| Tasks | `Construir planilha` · `Testar com casos reais` |
| Volta atrás | Repor a versão anterior (histórico do SharePoint ou tag) |
| Versão | MAJOR muda `Entradas` ou um resultado; MINOR traz função nova; PATCH é parâmetro ou correção que não muda o resultado |
| solucao.md | Abas; fórmulas principais; fontes e atualização; quem edita o quê |
| Homologação | Erro de dado: entrada inválida, `Resultado` mostra o alerta e não calcula; erro de sistema: fonte de cotação fora, a planilha usa os campos manuais e mostra "COTAÇÃO MANUAL" |
| C08 | Existem `.xlsx` e `casos_de_teste.xlsx`; as 7 abas; sem macro; `fonte/` gerada do mesmo `.xlsx` do commit |
| Manual | Pequena nova: a aba `LEIA-ME`; PDF curto na primeira media ou grande |

### 16.8 processo (BPMN)

| Assunto | Regra |
|---|---|
| produto/ | `<CODIGO>_ATUAL.vsdx`, `<CODIGO>_FUTURO.vsdx` e os PDFs com os mesmos nomes; o SharePoint recebe só o PDF publicado |
| Desenho | BPMN com o estêncil padrão do Visio; uma raia por papel (mesmo nome do `solucao.md`); tarefas com verbo no infinitivo; toda saída de decisão rotulada; uma página por nível; rodapé `<CODIGO>_FUTURO · v<versão> · dd/mm/aaaa`. Níveis: `1 Visão geral` e `2.<n> <subprocesso>` |
| `sistemas` | Sempre `[]`; os sistemas das etapas vão em "Sistemas tocados" do `solucao.md` |
| Desenho atual | Retrato congelado em `v1.0.0`; só o futuro ganha versões |
| Grupo | `GRP_<CODIGO>_LEITOR` |
| Tasks | Desenho atual no PBI 1 (`Desenho`); no PBI 2: `Desenhar processo futuro` · `Validar com a área` |
| Publicação | Só o `<CODIGO>_FUTURO.pdf`, pelo revisor |
| Volta atrás | Repor o PDF anterior; na primeira versão, despublicar o `_FUTURO.pdf` |
| Versão | MAJOR muda papel, raia ou decisão; MINOR acrescenta etapa ou indicador; PATCH é texto ou ajuste visual |
| solucao.md | Papéis; regras de decisão; indicadores (nome, fórmula, meta); sistemas tocados |
| Homologação | Erro de dado: caso com informação faltante, o desenho tem o caminho de correção; erro de uso: o executor foge do fluxo, o `operacao.md` diz como tratar |
| C08 | Existem os 2 `.vsdx` e os 2 `.pdf` |
| Manual | Não tem: o PDF do processo é a entrega |

## Perguntas frequentes

40. O Claude precisa comentar todo o código?
Não linha a linha. Todo arquivo novo tem cabeçalho; toda função e classe pública, docstring em português; comentário explica o porquê. Seção 10.

41. Classe ou função?
Classe quando há entidade com estado e regra (pedido, oportunidade, sessão do SAP); função pura para transformação de dados e script curto. A escolha vai numa linha do `solucao.md`.
