import type { ComponentType } from "react";
import {
  Activity,
  Bell,
  BookOpen,
  Bot,
  Boxes,
  Cloud,
  Container,
  Database,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  FileText,
  FolderGit2,
  History,
  KeyRound,
  LayoutDashboard,
  Lock,
  PlaySquare,
  Plug,
  Puzzle,
  PlusSquare,
  ScrollText,
  Server,
  RefreshCw,
  Settings2,
  Siren,
  Sparkles,
  SlidersHorizontal,
  UserCheck,
  UserCircle2,
  Users,
  Variable,
  Zap,
} from "lucide-react";

export type NavItem = {
  label: string;
  to: string;
  icon: ComponentType<{ className?: string }>;
  // Palavras extras para a busca global achar a tela (inclui os nomes em português).
  keywords?: string;
  badgeKey?: "errors";
  // Item que só aparece para quem ligou a função no próprio perfil.
  requires?: "sync";
  // Função lançada na atualização de dezembro/2026: ganha o selo "Novo" por NEW_BADGE_DAYS dias.
  isNew?: boolean;
};

export type NavGroup = { title: string; items: NavItem[] };

// Data do lançamento das funções novas e por quantos dias o selo "Novo" aparece (sem estado no servidor).
export const NEW_BADGE_SINCE = "2026-12-10";
export const NEW_BADGE_DAYS = 30;
const DAY_MS = 86_400_000;

// `dayBucket` = Math.floor(Date.now() / 86_400_000), calculado fora do render (veja a sidebar).
export function isNewBadgeActive(dayBucket: number) {
  const launchDay = Math.floor(Date.parse(`${NEW_BADGE_SINCE}T00:00:00Z`) / DAY_MS);
  return dayBucket < launchDay + NEW_BADGE_DAYS;
}

// Menu do painel (em inglês): usado pela sidebar, pelo caminho no topo e pela busca global (Ctrl+K).
export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Status",
    items: [
      { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, keywords: "painel indicadores métricas" },
      { label: "Health", to: "/automations/health", icon: Activity, keywords: "saúde automações atrasado" },
      { label: "Tasks", to: "/tasks", icon: ClipboardList, keywords: "execuções fila" },
      { label: "Sync", to: "/sync", icon: RefreshCw, requires: "sync", keywords: "painel pessoal sistemas externos ping" },
    ],
  },
  {
    title: "Azure",
    items: [
      { label: "Serviços", to: "/azure/servicos", icon: Cloud, isNew: true, keywords: "azure serviços recursos custo plano app service static web storage blob inventário assinatura gasto estimativa" },
      { label: "Database", to: "/status/database", icon: Database, keywords: "banco de dados sql azure dtu travamento consultas lentas capacidade" },
    ],
  },
  {
    title: "AI",
    items: [
      { label: "AI Usage", to: "/ai-usage", icon: Sparkles, isNew: true, keywords: "ia claude tokens consumo uso telemetria releitura projeto rateio plano" },
      { label: "Skills", to: "/ai/skills", icon: Puzzle, isNew: true, keywords: "skill skills ia claude ppi padrão norma plugin documentação guia" },
    ],
  },
  {
    title: "Operation",
    items: [
      { label: "New Task", to: "/tasks/new", icon: PlusSquare, keywords: "nova task executar rodar" },
      { label: "Logs", to: "/logs", icon: ScrollText, keywords: "máquina ao vivo registros" },
      { label: "Errors", to: "/errors", icon: Siren, badgeKey: "errors", keywords: "erros erro falhas" },
    ],
  },
  {
    title: "Runners",
    items: [
      { label: "Runners", to: "/runners", icon: Server, keywords: "máquinas máquina" },
      { label: "Runner Config", to: "/runner-configs", icon: Settings2, keywords: "configuração máquinas" },
      { label: "Containers", to: "/containers", icon: Container, isNew: true, keywords: "container docker podman linux servidor usuários pool credenciais sap liberar" },
      { label: "Bot Guide", to: "/worker-registration", icon: FileText, keywords: "guia do bot maestro robô main.py como fazer" },
    ],
  },
  {
    title: "Automation",
    items: [
      { label: "Bots", to: "/bots", icon: Bot, keywords: "robôs" },
      { label: "Bot Versions", to: "/bot-versions", icon: Boxes, keywords: "versões de bot git release" },
      {
        label: "Automations",
        to: "/automations",
        icon: PlaySquare,
        keywords: "automações fila itens csv gatilho gatilhos outlook sharepoint",
      },
      { label: "Events", to: "/events", icon: Zap, isNew: true, keywords: "eventos gatilho gatilhos quando então webhook teams fila itens csv outlook sharepoint" },
      { label: "Schedules", to: "/schedules", icon: CalendarClock, keywords: "agendamentos cron horário" },
      { label: "Exclusive Groups", to: "/exclusive-groups", icon: Lock, keywords: "grupos exclusivos concorrência não rodar junto mesma senha" },
      { label: "Repositories", to: "/repositories", icon: FolderGit2, keywords: "repositórios áreas" },
      { label: "Variables", to: "/env-variables", icon: Variable, keywords: "variáveis ambiente env" },
    ],
  },
  {
    title: "Security",
    items: [
      { label: "Credentials", to: "/credentials", icon: KeyRound, keywords: "credenciais senhas cofre" },
      {
        label: "Access Release",
        to: "/access-releases",
        icon: UserCheck,
        keywords: "liberar acesso desbloquear usuario bloqueado senha sap aprovador liberar",
      },
    ],
  },
  {
    title: "Integration",
    items: [
      { label: "MCP", to: "/integration/mcp", icon: Plug, keywords: "ia claude token" },
      { label: "API", to: "/integration/api", icon: BookOpen, keywords: "documentação rotas" },
      // A tela só faz uma coisa: abrir chamado no desk quando o agendamento falha N vezes seguidas.
      { label: "Error Tickets", to: "/notifications", icon: Bell, keywords: "chamado de erro notificações chamado desk webhook" },
    ],
  },
  {
    title: "Administration",
    items: [
      { label: "Calendars", to: "/calendars", icon: CalendarDays, keywords: "calendários feriados dias úteis janela" },
      {
        label: "Updates",
        to: "/releases",
        icon: History,
        keywords: "atualizações versão versões novidades changelog melhorias correções o que mudou",
      },
      { label: "Users", to: "/users", icon: Users, keywords: "usuários" },
      { label: "Audit", to: "/audit", icon: ScrollText, isNew: true, keywords: "auditoria log quem fez histórico alterações rastro mcp token" },
      { label: "Settings", to: "/settings", icon: SlidersHorizontal, keywords: "configurações ambientes git token devops github works worker versão atualizar" },
      { label: "Profile", to: "/profile", icon: UserCircle2, keywords: "perfil minha conta senha" },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

const ALL_PATHS = NAV_ITEMS.map((item) => item.to);

// Um item cujo caminho é prefixo de outro (/automations e /automations/health) só acende na rota exata.
export function isExactOnly(path: string) {
  return ALL_PATHS.some((other) => other !== path && other.startsWith(`${path}/`));
}

// Grupo e tela da rota atual, para o caminho no topo ("Operation / Tasks").
export function describeRoute(pathname: string): { group?: string; label?: string } {
  let best: { group: string; item: NavItem } | null = null;
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      const matches = pathname === item.to || pathname.startsWith(`${item.to}/`);
      if (matches && (!best || item.to.length > best.item.to.length)) best = { group: group.title, item };
    }
  }
  return best ? { group: best.group, label: best.item.label } : {};
}

// Geração do produto mostrada no selo ao lado do nome (sidebar e login): o Regente é o terceiro orquestrador, "v3".
// A versão completa (3.X.Y.Z) fica na tela Atualizações e vem do ATUALIZACOES.md do backend.
export const APP_VERSION = "3";

// VITE_ENV_LABEL no build (ex.: "Homologação"); sem ela, pelo modo do Vite.
export const ENVIRONMENT_LABEL: string =
  (import.meta.env.VITE_ENV_LABEL as string | undefined) || (import.meta.env.DEV ? "Desenvolvimento" : "Produção");
