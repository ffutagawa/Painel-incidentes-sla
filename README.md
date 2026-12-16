# Incidentes e SLA de ERP

**Fabrício Futagawa · Governança de TI e gestão de serviços**

Este projeto analisa o desempenho da sustentação de um ERP fictício. A pergunta é quais módulos concentram os atrasos e quais etapas merecem investigação. O caso complementa o [fluxo BPMN de gestão de incidentes](https://ffutagawa.github.io/Portfolio-Governanca-TI/gestao-de-incidentes/).

![Resumo do SLA e dos atrasos por módulo](imagens/resumo-indicadores.png)

## Resultados da simulação

| Indicador | Resultado |
| --- | ---: |
| Incidentes resolvidos | 90 |
| Incidentes resolvidos no prazo | 78 de 90 (86,7%) |
| Restauração média | 294,1 minutos (cerca de 4 h 54 min) |
| Reabertura em até sete dias | 7 de 90 (7,8%) |
| Atrasos no módulo Fiscal | 8 dos 12 atrasos (66,7%) |

O SLA passou de **83,3% em agosto** para **90,0% em outubro**, com 30 chamados resolvidos em cada mês. Isso descreve a série simulada de três meses. Uma série mais longa ajudaria a avaliar se a melhora se sustenta.

Entre os chamados fiscais, a mediana de triagem foi de **124,5 min nos 8 atrasados** e de **21 min nos 28 resolvidos no prazo**. Eu começaria pela triagem e pelas transições para N2/N3, comparando categorias e prioridades semelhantes. A diferença é descritiva e pede revisão dos tickets antes de atribuir a causa dos atrasos.

## Como explorar

- **Painel no navegador.** Abra `index.html` da pasta do projeto ou use o endereço exibido em **Settings → Pages** após a publicação. Os filtros de mês, módulo e prioridade atualizam indicadores, gráficos e tabela. A opção **Apenas atrasados** filtra a tabela.
- **Projeto editável do Power BI.** Extraia todo o pacote. No Windows, abra `power-bi/IncidentesERP.pbip` em uma versão recente do Power BI Desktop. Mantenha as duas pastas irmãs junto ao arquivo. Na primeira abertura, use **Página Inicial → Atualizar** para carregar a tabela incorporada. O projeto usa PBIR e um modelo semântico local em TMSL, sem dependência de servidor ou caminho de CSV externo.
- **Base e medidas.** Consulte [incidentes.csv](dados/incidentes.csv) e [medidas DAX](pbi-medidas.dax). Cada linha representa um incidente resolvido. A base foi criada para este estudo e contém dados fictícios.

## Regras dos indicadores

| Indicador | Definição |
| --- | --- |
| Cumprimento do SLA | Incidentes resolvidos no prazo ÷ incidentes resolvidos com SLA aplicável. Tempo em minutos corridos, sem pausas. |
| Prazo do SLA | Meta fictícia por prioridade. P1 120 min, P2 240 min, P3 480 min, P4 960 min. Uma restauração no limite conta como dentro do prazo. |
| Restauração | Do registro à restauração. Na simulação, a restauração coincide com a resolução. |
| Reabertura | Incidentes reabertos em até sete dias ÷ incidentes com janela de observação completa. Todos os tickets dessa base são elegíveis. |
| Mês de referência | Mês da resolução. |

O painel web calcula os indicadores em JavaScript. O projeto Power BI usa as medidas DAX sobre os mesmos registros. A página web foi testada em navegador e a estrutura do relatório PBIR foi verificada com a ferramenta da Microsoft. A abertura e a atualização no Power BI Desktop ainda estão pendentes.

[Documentação dos projetos Power BI Desktop](https://learn.microsoft.com/pt-br/power-bi/developer/projects/projects-overview)
