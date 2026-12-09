import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useKanban, KanbanColumnId } from '../../hooks/useKanban';
import { CheckCircle2, Clock, AlertCircle, Plus, Filter, UserCheck, Calendar, ArrowRight, Check } from 'lucide-react';

export const DesktopTasks: React.FC = () => {
  const { setMobileScreen, setActiveQuickModal } = useApp();
  const {
    columns,
    tasksCount,
    completedCount,
    pendingCount,
    filterUrgency,
    setFilterUrgency,
    filterAssignee,
    setFilterAssignee,
    assignees,
    moveTask,
    toggleTaskStatus,
  } = useKanban();

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');

  const progressPercent = tasksCount > 0 ? Math.round((completedCount / tasksCount) * 100) : 0;

  return (
    <div className="w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6 select-none">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#121b2e] dark:text-white tracking-tight">
              Tarefas &amp; Operações do Turno
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#246bfd]/10 text-[#246bfd] dark:bg-white/10 dark:text-blue-300">
              Quadro Operacional
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5 font-medium">
            Acompanhamento em tempo real das rotinas de cozinha, bar e armazém
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-white dark:bg-[#121f35] p-1 rounded-2xl border border-slate-200 dark:border-white/10 shadow-xs">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[#246bfd] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Kanban
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#246bfd] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Lista
            </button>
          </div>

          <button
            onClick={() => setActiveQuickModal('nova_tarefa')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#246bfd] hover:bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Tarefa</span>
          </button>
        </div>
      </div>

      {/* Progress & KPI summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#101b2f] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase">Cumprimento do Turno</span>
            <div className="text-2xl font-extrabold text-[#121b2e] dark:text-white mt-0.5">
              {progressPercent}%
            </div>
            <div className="w-32 bg-slate-100 dark:bg-white/10 rounded-full h-1.5 mt-2 overflow-hidden">
              <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#101b2f] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase">Pendentes</span>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
              {pendingCount}
            </div>
            <span className="text-[11px] text-slate-400">Tarefas em aberto</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#101b2f] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase">Concluídas Hoje</span>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {completedCount}
            </div>
            <span className="text-[11px] text-slate-400">Finalizadas com sucesso</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Check className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#101b2f] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase">Turno Ativo</span>
            <div className="text-lg font-bold text-[#121b2e] dark:text-white mt-1">
              Almoço • 11h - 16h
            </div>
            <span className="text-[11px] text-blue-500 font-medium">Equipa: 4 membros</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-[#246bfd] flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#101b2f] p-3 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Filtros:</span>

          <div className="flex items-center gap-1.5 ml-2">
            {(['Todas', 'Alta', 'Média', 'Baixa'] as const).map((urg) => (
              <button
                key={urg}
                onClick={() => setFilterUrgency(urg)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  filterUrgency === urg
                    ? 'bg-[#246bfd] text-white'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {urg}
              </button>
            ))}
          </div>
        </div>

        {/* Filter by Assignee */}
        {assignees.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Responsável:</span>
            <select
              value={filterAssignee}
              onChange={(e) => setFilterAssignee(e.target.value)}
              className="text-xs bg-slate-100 dark:bg-white/10 rounded-xl px-2.5 py-1 text-slate-700 dark:text-slate-200 border-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="Todos">Todos os Colaboradores</option>
              {assignees.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Kanban Columns View */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {columns.map((col) => (
            <div
              key={col.id}
              className="flex flex-col bg-slate-100/70 dark:bg-[#121c2e] rounded-3xl p-4 border border-slate-200/60 dark:border-white/5"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold text-[#121b2e] dark:text-white">{col.title}</h3>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${col.badgeColor}`}>
                    {col.tasks.length}
                  </span>
                </div>
              </div>

              {/* Task Cards */}
              <div className="flex flex-col gap-3 min-h-[300px]">
                {col.tasks.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-2xl">
                    <p className="text-xs">Nenhuma tarefa nesta coluna</p>
                  </div>
                ) : (
                  col.tasks.map((task) => (
                    <div
                      key={task.id}
                      className="bg-white dark:bg-[#101b2f] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs hover:shadow-md transition-all flex flex-col gap-2.5 group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              task.urgency === 'Alta'
                                ? 'bg-rose-500'
                                : task.urgency === 'Média'
                                ? 'bg-amber-500'
                                : 'bg-blue-500'
                            }`}
                          />
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            {task.timeSlot}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            task.urgency === 'Alta'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                              : task.urgency === 'Média'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                          }`}
                        >
                          {task.urgency}
                        </span>
                      </div>

                      <h4 className="text-xs sm:text-sm font-bold text-[#121b2e] dark:text-white leading-snug">
                        {task.title}
                      </h4>

                      {task.description && (
                        <p className="text-xs text-[#555e68] dark:text-slate-400 line-clamp-2">
                          {task.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/5 mt-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <UserCheck className="w-3.5 h-3.5 text-[#246bfd]" />
                          <span className="font-medium text-[11px] truncate max-w-[120px]">{task.assignee || 'Carlos'}</span>
                        </div>

                        {/* Move / Transition buttons */}
                        <div className="flex items-center gap-1">
                          {col.id !== 'concluida' ? (
                            <button
                              onClick={() => toggleTaskStatus(task.id)}
                              className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                              title="Marcar como concluída"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Concluir</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => toggleTaskStatus(task.id)}
                              className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                              title="Reabrir tarefa"
                            >
                              Reabrir
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* List View */
        <div className="bg-white dark:bg-[#101b2f] rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 text-slate-500 font-bold uppercase text-[11px]">
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Tarefa</th>
                  <th className="py-3 px-4">Horário</th>
                  <th className="py-3 px-4">Urgência</th>
                  <th className="py-3 px-4">Responsável</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {columns.flatMap((c) => c.tasks).map((task) => (
                  <tr key={task.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          task.status === 'concluida'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                            : task.status === 'em_curso'
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                        }`}
                      >
                        {task.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800 dark:text-white">
                      {task.title}
                    </td>
                    <td className="py-3 px-4 text-slate-500">{task.timeSlot}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          task.urgency === 'Alta'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                            : task.urgency === 'Média'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                        }`}
                      >
                        {task.urgency}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{task.assignee || 'Carlos'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => toggleTaskStatus(task.id)}
                        className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-[#246bfd] hover:text-white text-slate-700 dark:text-slate-300 text-xs font-bold transition-all cursor-pointer"
                      >
                        {task.status === 'concluida' ? 'Reabrir' : 'Concluir'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
