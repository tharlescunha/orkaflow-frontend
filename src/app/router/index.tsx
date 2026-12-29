/* eslint-disable react-refresh/only-export-components */
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppLayout } from "../../layouts/app-layout";
import { AuthLayout } from "../../layouts/auth-layout";
import { LoginPage } from "../../pages/auth/login-page";
import { MicrosoftCallbackPage } from "../../pages/auth/microsoft-callback-page";
import { DashboardPage } from "../../pages/dashboard/dashboard-page";
import { AiUsagePage } from "../../pages/ai-usage/ai-usage-page";
import { SkillDetailPage } from "../../pages/ai/skill-detail-page";
import { SkillsPage } from "../../pages/ai/skills-page";
import { TasksPage } from "../../pages/tasks/tasks-page";
import { TaskDetailPage } from "../../pages/tasks/task-detail-page";
import { TaskCreatePage } from "../../pages/tasks/task-create-page";
import { TaskErrorsPage } from "../../pages/errors/task-errors-page";
import { TaskErrorDetailPage } from "../../pages/errors/task-error-detail-page";
import { RunnersPage } from "../../pages/runners/runners-page";
import { RunnerDetailPage } from "../../pages/runners/runner-detail-page";
import { RunnerConfigsPage } from "../../pages/runner-config/runner-configs-page";
import { RunnerConfigDetailPage } from "../../pages/runner-config/runner-config-detail-page";
import { RunnerConfigEditPage } from "../../pages/runner-config/runner-config-edit-page";
import { BotGuidePage } from "../../pages/guide/bot-guide-page";
import { RunnerLogsPage } from "../../pages/runner-logs/runner-logs-page";
import { ProfilePage } from "../../pages/profile/profile-page";
import { useAuthStore } from "../../store/auth-store";

import { BotDetailPage } from "../../pages/bots/bot-detail-page";
import { BotsPage } from "../../pages/bots/bots-page";
import { BotEditPage } from "../../pages/bots/bot-edit-page";
import { BotCreatePage } from "../../pages/bots/bot-create-page";

import { BotVersionsPage } from "../../pages/bot-versions/bot-versions-page";
import { BotVersionCreatePage } from "../../pages/bot-versions/bot-version-create-page";
import { BotVersionDetailPage } from "../../pages/bot-versions/bot-version-detail-page";

import { RepositoriesPage } from "../../pages/repositories/repositories-page";
import { RepositoryDetailPage } from "../../pages/repositories/repository-detail-page";
import { RepositoryFormPage } from "../../pages/repositories/repository-form-page";

import { AutomationsPage } from "../../pages/automations/automations-page";
import { AutomationDetailPage } from "../../pages/automations/automation-detail-page";
import { AutomationFormPage } from "../../pages/automations/automation-form-page";
import { AutomationQueuePage } from "../../pages/automations/automation-queue-page";
import { AutomationTriggersPage } from "../../pages/automations/automation-triggers-page";
import { AutomationHealthPage } from "../../pages/health/automation-health-page";

import { SchedulesPage } from "../../pages/schedules/schedules-page";
import { ScheduleDetailPage } from "../../pages/schedules/schedule-detail-page";
import { ScheduleFormPage } from "../../pages/schedules/schedule-form-page";

import { CalendarsPage } from "../../pages/calendars/calendars-page";
import { CalendarFormPage } from "../../pages/calendars/calendar-form-page";

import { ExclusiveGroupsPage } from "../../pages/exclusive-groups/exclusive-groups-page";
import { ExclusiveGroupFormPage } from "../../pages/exclusive-groups/exclusive-group-form-page";

import { EnvVariablesPage } from "../../pages/env-variables/env-variables-page";
import { AccessReleasesPage } from "../../pages/access-releases/access-releases-page";
import { ReleasesPage } from "../../pages/releases/releases-page";
import { ContainersPage } from "../../pages/containers/containers-page";
import { ContainerDetailPage } from "../../pages/containers/container-detail-page";
import { CredentialsPage } from "../../pages/credentials/credentials-page";
import { CredentialCreatePage } from "../../pages/credentials/credential-create-page";
import { CredentialDetailPage } from "../../pages/credentials/credential-detail-page";
import { CredentialEditPage } from "../../pages/credentials/credential-edit-page";

import { UsersPage } from "../../pages/users/users-page";
import { NotificationsPage } from "../../pages/notifications/notifications-page";
import { AuditPage } from "../../pages/audit/audit-page";
import { EventsPage } from "../../pages/events/events-page";
import { EventFormPage } from "../../pages/events/event-form-page";
import { UserCreatePage } from "../../pages/users/user-create-page";
import { UserDetailPage } from "../../pages/users/user-detail-page";
import { UserEditPage } from "../../pages/users/user-edit-page";
import { AppErrorPage, NotFoundPage } from "../../pages/app-error-page";
import { IntegrationMcpPage } from "../../pages/integration/integration-mcp-page";
import { IntegrationApiPage } from "../../pages/integration/integration-api-page";
import { SettingsPage } from "../../pages/settings/settings-page";
import { SyncPage } from "../../pages/sync/sync-page";
import { DatabaseStatusPage } from "../../pages/dbstatus/database-status-page";
import { AzureServicesPage } from "../../pages/azure/azure-services-page";

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((state) => state.accessToken);
  return token ? children : <Navigate to="/login" replace />;
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <AuthLayout />,
    errorElement: <AppErrorPage />,
    children: [{ index: true, element: <LoginPage /> }],
  },
  {
    // Volta do login com a conta Microsoft (endereço cadastrado no aplicativo da Microsoft).
    path: "/auth/callback",
    element: <AuthLayout />,
    errorElement: <AppErrorPage />,
    children: [{ index: true, element: <MicrosoftCallbackPage /> }],
  },
  {
    path: "/",
    element: (
      <PrivateRoute>
        <AppLayout />
      </PrivateRoute>
    ),
    // Erro de render em qualquer tela cai aqui (dentro do layout, com menu), em vez da tela crua do react-router.
    errorElement: (
      <PrivateRoute>
        <AppLayout />
      </PrivateRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/automations/health" replace /> },

      { path: "dashboard", element: <DashboardPage /> },
      { path: "ai-usage", element: <AiUsagePage /> },
      { path: "ai/skills", element: <SkillsPage /> },
      { path: "ai/skills/:slug", element: <SkillDetailPage /> },
      { path: "ai/skills/:slug/:docId", element: <SkillDetailPage /> },

      { path: "tasks", element: <TasksPage /> },
      { path: "tasks/new", element: <TaskCreatePage /> },
      { path: "tasks/:taskId", element: <TaskDetailPage /> },

      { path: "runners", element: <RunnersPage /> },
      { path: "runners/:runnerId", element: <RunnerDetailPage /> },

      { path: "runner-configs", element: <RunnerConfigsPage /> },
      { path: "runner-configs/:runnerId", element: <RunnerConfigDetailPage /> },
      { path: "runner-configs/:runnerId/edit", element: <RunnerConfigEditPage /> },

      { path: "logs", element: <RunnerLogsPage /> },
      { path: "errors", element: <TaskErrorsPage /> },
      { path: "errors/:errorId", element: <TaskErrorDetailPage /> },

      { path: "bots", element: <BotsPage /> },
      { path: "bots/new", element: <BotCreatePage /> },
      { path: "bots/:botId", element: <BotDetailPage /> },
      { path: "bots/:botId/edit", element: <BotEditPage /> },

      { path: "bot-versions", element: <BotVersionsPage /> },
      { path: "bot-versions/new", element: <BotVersionCreatePage /> },
      { path: "bot-versions/:botVersionId", element: <BotVersionDetailPage /> },

      { path: "repositories", element: <RepositoriesPage /> },
      { path: "repositories/new", element: <RepositoryFormPage /> },
      { path: "repositories/:repositoryId", element: <RepositoryDetailPage /> },
      { path: "repositories/:repositoryId/edit", element: <RepositoryFormPage /> },

      { path: "automations", element: <AutomationsPage /> },
      { path: "automations/health", element: <AutomationHealthPage /> },
      { path: "automations/new", element: <AutomationFormPage /> },
      { path: "automations/:automationId", element: <AutomationDetailPage /> },
      { path: "automations/:automationId/edit", element: <AutomationFormPage /> },
      { path: "automations/:automationId/queue", element: <AutomationQueuePage /> },
      { path: "automations/:automationId/triggers", element: <AutomationTriggersPage /> },

      { path: "schedules", element: <SchedulesPage /> },
      { path: "schedules/new", element: <ScheduleFormPage /> },
      { path: "schedules/:scheduleId", element: <ScheduleDetailPage /> },
      { path: "schedules/:scheduleId/edit", element: <ScheduleFormPage /> },

      { path: "calendars", element: <CalendarsPage /> },
      { path: "calendars/new", element: <CalendarFormPage /> },
      { path: "calendars/:calendarId/edit", element: <CalendarFormPage /> },

      { path: "exclusive-groups", element: <ExclusiveGroupsPage /> },
      { path: "exclusive-groups/new", element: <ExclusiveGroupFormPage /> },
      { path: "exclusive-groups/:groupId/edit", element: <ExclusiveGroupFormPage /> },

      { path: "env-variables", element: <EnvVariablesPage /> },
      { path: "access-releases", element: <AccessReleasesPage /> },
      { path: "releases", element: <ReleasesPage /> },
      { path: "containers", element: <ContainersPage /> },
      { path: "containers/:containerId", element: <ContainerDetailPage /> },
      { path: "credentials", element: <CredentialsPage /> },
      { path: "credentials/new", element: <CredentialCreatePage /> },
      { path: "credentials/:credentialId", element: <CredentialDetailPage /> },
      { path: "credentials/:credentialId/edit", element: <CredentialEditPage /> },

      { path: "audit", element: <AuditPage /> },
      { path: "users", element: <UsersPage /> },
      { path: "notifications", element: <NotificationsPage /> },
      { path: "events", element: <EventsPage /> },
      { path: "events/new", element: <EventFormPage /> },
      { path: "events/:id/edit", element: <EventFormPage /> },
      { path: "users/new", element: <UserCreatePage /> },
      { path: "users/:userId", element: <UserDetailPage /> },
      { path: "users/:userId/edit", element: <UserEditPage /> },

      { path: "integration", element: <Navigate to="/integration/mcp" replace /> },
      { path: "integration/mcp", element: <IntegrationMcpPage /> },
      { path: "integration/api", element: <IntegrationApiPage /> },

      { path: "worker-registration", element: <BotGuidePage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "sync", element: <SyncPage /> },
      { path: "status/database", element: <DatabaseStatusPage /> },
      { path: "azure/servicos", element: <AzureServicesPage /> },
      { path: "profile", element: <ProfilePage /> },

      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
