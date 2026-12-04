import { memo } from 'react';
import type { Cartao } from '../../contracts/painel';
import { AcoesBcgCartao } from './AcoesBcgCartao';
import { AndamentoMes } from './AndamentoMes';
import { ArvoreMensal } from './ArvoreMensal';
import { BarraPartes } from './BarraPartes';
import { BarrasHorizontais } from './BarrasHorizontais';
import { BcgCartao } from './BcgCartao';
import { CicloCaixa } from './CicloCaixa';
import { ContraMeta } from './ContraMeta';
import { CurvaAbc } from './CurvaAbc';
import { DestaquesCartao } from './DestaquesCartao';
import { Desvios } from './Desvios';
import { DoisLados } from './DoisLados';
import { DreCartao } from './DreCartao';
import { EtapasCartao } from './EtapasCartao';
import { Faixas } from './Faixas';
import { Fatores } from './Fatores';
import { GraficosCartao } from './GraficosCartao';
import { Janelas } from './Janelas';
import { ListaCartao } from './ListaCartao';
import { ListaDetalhe } from './ListaDetalhe';
import { Matriz } from './Matriz';
import { NumeroGrafico } from './NumeroGrafico';
import { OcupacaoCartao } from './OcupacaoCartao';
import { OrigemProjecao } from './OrigemProjecao';
import { ParetoCartao } from './ParetoCartao';
import { Provisoes } from './Provisoes';
import { RealIdealCartao } from './RealIdealCartao';
import { RfvCartao } from './RfvCartao';
import { SaudeEstoqueCartao } from './SaudeEstoqueCartao';
import { TabelaCartao } from './TabelaCartao';

/**
 * Desenha o cartão pelo `tipo` que veio da API. Com `memo`: o cartão só redesenha quando ele mesmo muda
 * (o TanStack Query mantém o mesmo objeto para o que não mudou) ou quando muda um contexto que ele lê,
 * e não a cada render da tela (o segmento escolhido numa RFV, cada passo de uma consulta).
 */
export const CartaoPainel = memo(function CartaoPainel({ cartao }: { cartao: Cartao }) {
  switch (cartao.tipo) {
    case 'rfv':
      return <RfvCartao cartao={cartao} />;
    case 'lista':
      return <ListaCartao cartao={cartao} />;
    case 'pareto':
      return <ParetoCartao cartao={cartao} />;
    case 'etapas':
      return <EtapasCartao cartao={cartao} />;
    case 'ocupacao':
      return <OcupacaoCartao cartao={cartao} />;
    case 'andamento-mes':
      return <AndamentoMes cartao={cartao} />;
    case 'fatores':
      return <Fatores cartao={cartao} />;
    case 'contra-meta':
      return <ContraMeta cartao={cartao} />;
    case 'tabela':
      return <TabelaCartao cartao={cartao} />;
    case 'destaques':
      return <DestaquesCartao cartao={cartao} />;
    case 'graficos':
      return <GraficosCartao cartao={cartao} />;
    case 'faixas':
      return <Faixas cartao={cartao} />;
    case 'curva-abc':
      return <CurvaAbc cartao={cartao} />;
    case 'matriz':
      return <Matriz cartao={cartao} />;
    case 'dre':
      return <DreCartao cartao={cartao} />;
    case 'arvore-mensal':
      return <ArvoreMensal cartao={cartao} />;
    case 'barra-partes':
      return <BarraPartes cartao={cartao} />;
    case 'desvios':
      return <Desvios cartao={cartao} />;
    case 'janelas':
      return <Janelas cartao={cartao} />;
    case 'dois-lados':
      return <DoisLados cartao={cartao} />;
    case 'barras-horizontais':
      return <BarrasHorizontais cartao={cartao} />;
    case 'numero-grafico':
      return <NumeroGrafico cartao={cartao} />;
    case 'lista-detalhe':
      return <ListaDetalhe cartao={cartao} />;
    case 'ciclo-caixa':
      return <CicloCaixa cartao={cartao} />;
    case 'origem-projecao':
      return <OrigemProjecao cartao={cartao} />;
    case 'provisoes':
      return <Provisoes cartao={cartao} />;
    case 'bcg':
      return <BcgCartao cartao={cartao} />;
    case 'acoes-bcg':
      return <AcoesBcgCartao cartao={cartao} />;
    case 'real-ideal':
      return <RealIdealCartao cartao={cartao} />;
    case 'saude-estoque':
      return <SaudeEstoqueCartao cartao={cartao} />;
  }
});
