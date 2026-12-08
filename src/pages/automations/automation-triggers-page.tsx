import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { Plug, Plus, Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { QueryError } from "@/components/common/query-error";
import { TableSkeleton } from "@/components/common/skeleton";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format";
import { badge, btn, card, cardBody, cardHeader, cardTitle, hint, input, label, select, table, tone } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { getAutomation } from "@/services/api/automations";
import {
  createInputTrigger,
  deleteInputTrigger,
  getInputTriggerStatus,
  listInputTriggers,
  testInputTrigger,
  updateInputTrigger,
  type InputTrigger,
  type InputTriggerKind,
} from "@/services/api/input-triggers";
import { toast } from "@/store/toast-store";

const KIND_LABEL: Record<InputTriggerKind, string> = { mail: "E-mail (Outlook)", sharepoint: "Arquivo (SharePoint)" };

function emptyForm() {
  return { kind: "mail" as InputTriggerKind, name: "", mailbox: "", sender: "", subject: "", site: "", folder: "" };
}

export function AutomationTriggersPage() {
  const params = useParams<{ automationId: string }>();
  const automationId = Number(params.automationId);
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<InputTrigger | null>(null);
  const valid = Number.isFinite(automationId) && automationId > 0;

  const automationQuery = useQuery({
    queryKey: ["automation", automationId],
    queryFn: () => getAutomation(automationId),
    enabled: valid,
  });
  const statusQuery = useQuery({ queryKey: ["input-trigger-status"], queryFn: getInputTriggerStatus, enabled: valid });
  const triggersQuery = useQuery({
    queryKey: ["input-triggers", automationId],
    queryFn: () => listInputTriggers(automationId),
    enabled: valid,
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  });

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["input-triggers", automationId] });
  }

  const createMutation = useMutation({
    mutationFn: () =>
      createInputTrigger({
        automation_id: automationId,
        kind: form.kind,
        name: form.name.trim(),
        mailbox: form.kind === "mail" ? form.mailbox.trim() || null : null,
        site_id: form.kind === "sharepoint" ? form.site.trim() || null : null,
        folder_path: form.kind === "sharepoint" ? form.folder.trim() || null : null,
        sender_contains: form.kind === "mail" ? form.sender.trim() || null : null,
        subject_contains: form.subject.trim() || null,
      }),
    onSuccess: () => {
      toast.success("Gatilho criado. Ele só olha o que chegar a partir de agora.");
      setForm(emptyForm());
      setFormError(null);
      refresh();
    },
    onError: (error) => setFormError(getApiErrorMessage(error)),
  });

  const toggleMutation = useMutation({
    mutationFn: (trigger: InputTrigger) => updateInputTrigger(trigger.id, { active: !trigger.active }),
    onSuccess: refresh,
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (trigger: InputTrigger) => deleteInputTrigger(trigger.id),
    onSuccess: () => {
      setDeleting(null);
      refresh();
    },
    onError: (error) => {
      setDeleting(null);
      toast.error(getApiErrorMessage(error));
    },
  });

  const testMutation = useMutation({
    mutationFn: (trigger: InputTrigger) => testInputTrigger(trigger.id),
    onSuccess: (result) => (result.ok ? toast.success(result.message) : toast.error(result.message)),
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  function handleCreate() {
    if (!form.name.trim()) return setFormError("Dê um nome ao gatilho.");
    if (form.kind === "mail" && !form.mailbox.trim()) return setFormError("Informe a caixa de e-mail.");
    if (form.kind === "sharepoint" && !form.site.trim()) return setFormError("Informe o site do SharePoint.");
    setFormError(null);
    createMutation.mutate();
  }

  const automationName = automationQuery.data?.name ?? `#${automationId}`;
  const configured = statusQuery.data?.graph_configured;
  const triggers = triggersQuery.data ?? [];

  return (
    <div className="space-y-6">
      <section className={card}>
        <PageHeader
          title={`Gatilhos de entrada · ${automationName}`}
          description="E-mail novo numa caixa do Outlook ou arquivo novo numa pasta do SharePoint vira item da fila desta automação e dispara uma execução."
          backTo={`/automations/${automationId}`}
          backLabel="Voltar para a automação"
        />
        {configured === false ? (
          <div className={cardBody}>
            <p className="text-sm font-medium text-amber-700">
              O acesso ao Microsoft Graph ainda não foi configurado no servidor (variáveis GRAPH_TENANT_ID, GRAPH_CLIENT_ID e
              GRAPH_CLIENT_SECRET). Você já pode cadastrar os gatilhos; eles começam a funcionar quando a TI liberar o acesso.
            </p>
          </div>
        ) : null}
      </section>

      <section className={card}>
        <div className={cardHeader}>
          <h2 className={cardTitle}>Novo gatilho</h2>
        </div>
        <div className={cn(cardBody, "grid gap-3 md:grid-cols-2")}>
          <div>
            <label className={label}>Tipo</label>
            <select className={select} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as InputTriggerKind })}>
              <option value="mail">{KIND_LABEL.mail}</option>
              <option value="sharepoint">{KIND_LABEL.sharepoint}</option>
            </select>
          </div>
          <div>
            <label className={label}>Nome</label>
            <input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Caixa fiscal" />
          </div>
          {form.kind === "mail" ? (
            <>
              <div>
                <label className={label}>Caixa de e-mail</label>
                <input className={input} value={form.mailbox} onChange={(e) => setForm({ ...form, mailbox: e.target.value })} placeholder="fiscal@empresa.com.br" />
              </div>
              <div>
                <label className={label}>Remetente contém (opcional)</label>
                <input className={input} value={form.sender} onChange={(e) => setForm({ ...form, sender: e.target.value })} placeholder="@cliente.com" />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className={label}>Site</label>
                <input className={input} value={form.site} onChange={(e) => setForm({ ...form, site: e.target.value })} placeholder="empresa.sharepoint.com:/sites/Fiscal:" />
              </div>
              <div>
                <label className={label}>Pasta (opcional)</label>
                <input className={input} value={form.folder} onChange={(e) => setForm({ ...form, folder: e.target.value })} placeholder="Entrada" />
              </div>
            </>
          )}
          <div className="md:col-span-2">
            <label className={label}>{form.kind === "mail" ? "Assunto contém (opcional)" : "Nome do arquivo contém (opcional)"}</label>
            <input className={input} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder={form.kind === "mail" ? "pedido" : ".xlsx"} />
          </div>
          <div className="md:col-span-2 space-y-2">
            <p className={hint}>
              O gatilho só olha o que chegar depois de criado. Cada item vai para a fila com os dados da mensagem ou do arquivo, e o robô
              lê com <code>maestro.queue</code>.
            </p>
            {formError ? <p className="text-xs font-medium text-red-600">{formError}</p> : null}
            <button type="button" className={btn.primary} disabled={createMutation.isPending} onClick={handleCreate}>
              <Plus className="h-4 w-4" />
              {createMutation.isPending ? "Criando..." : "Criar gatilho"}
            </button>
          </div>
        </div>
      </section>

      <section className={card}>
        <div className={cardHeader}>
          <h2 className={cardTitle}>Gatilhos desta automação</h2>
        </div>
        {triggersQuery.isLoading ? (
          <div className={cardBody}>
            <TableSkeleton rows={3} columns={5} />
          </div>
        ) : triggersQuery.isError ? (
          <div className={cardBody}>
            <QueryError error={triggersQuery.error} what="os gatilhos" onRetry={refresh} retrying={triggersQuery.isFetching} />
          </div>
        ) : triggers.length === 0 ? (
          <div className={cardBody}>
            <EmptyState title="Nenhum gatilho" description="Sem gatilhos, a automação roda como sempre." />
          </div>
        ) : (
          <div className={table.wrap}>
            <table className={table.table}>
              <thead className={table.thead}>
                <tr>
                  <th className={table.th}>Situação</th>
                  <th className={table.th}>Nome</th>
                  <th className={table.th}>Vigia</th>
                  <th className={table.th}>Última leitura</th>
                  <th className={table.th}>Último erro</th>
                  <th className={table.thRight}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {triggers.map((trigger) => (
                  <tr key={trigger.id} className={table.tr}>
                    <td className={table.td}>
                      <span className={cn(badge, trigger.active ? tone.success : tone.neutral)}>{trigger.active ? "Ativo" : "Desativado"}</span>
                    </td>
                    <td className={table.tdStrong}>
                      {trigger.name}
                      <div className="text-xs font-normal text-slate-500">{KIND_LABEL[trigger.kind]}</div>
                    </td>
                    <td className={table.tdMuted}>
                      <span className={table.truncate}>
                        {trigger.kind === "mail" ? trigger.mailbox : `${trigger.site_id}${trigger.folder_path ? ` / ${trigger.folder_path}` : ""}`}
                      </span>
                    </td>
                    <td className={table.tdMuted}>{trigger.last_checked_at ? formatDateTime(trigger.last_checked_at) : "---"}</td>
                    <td className={cn(table.tdMuted, trigger.last_error ? "text-red-600" : "")}>
                      <span className={table.truncate} title={trigger.last_error ?? undefined}>
                        {trigger.last_error || "---"}
                      </span>
                    </td>
                    <td className={table.tdRight}>
                      <div className="flex justify-end gap-2">
                        <button type="button" className={btn.secondary} disabled={testMutation.isPending} onClick={() => testMutation.mutate(trigger)} title="Lê as últimas 24 h sem enfileirar nada">
                          <Plug className="h-4 w-4" />
                          Testar acesso
                        </button>
                        <button type="button" className={btn.secondary} disabled={toggleMutation.isPending} onClick={() => toggleMutation.mutate(trigger)}>
                          {trigger.active ? "Desativar" : "Ativar"}
                        </button>
                        <button type="button" className={btn.secondary} onClick={() => setDeleting(trigger)} aria-label="Apagar gatilho">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={deleting !== null}
        tone="danger"
        title="Apagar gatilho?"
        description={deleting ? `O gatilho "${deleting.name}" será apagado. Os itens que ele já colocou na fila continuam lá.` : undefined}
        confirmLabel="Apagar"
        isPending={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting)}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
