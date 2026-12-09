import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Task } from '../types';

export type KanbanColumnId = 'pendente' | 'em_curso' | 'concluida';

export interface KanbanColumn {
  id: KanbanColumnId;
  title: string;
  badgeColor: string;
  tasks: Task[];
}

export function useKanban() {
  const { tasks, toggleTaskStatus, createTask } = useApp();
  const [filterUrgency, setFilterUrgency] = useState<'Todas' | 'Alta' | 'Média' | 'Baixa'>('Todas');
  const [filterAssignee, setFilterAssignee] = useState<string>('Todos');

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchUrgency = filterUrgency === 'Todas' || t.urgency === filterUrgency;
      const matchAssignee = filterAssignee === 'Todos' || t.assignee === filterAssignee;
      return matchUrgency && matchAssignee;
    });
  }, [tasks, filterUrgency, filterAssignee]);

  const columns: KanbanColumn[] = useMemo(() => {
    const pendentes = filteredTasks.filter(
      (t) => t.status === 'pendente' || t.status === 'critico' || t.status === 'atrasada' || t.status === 'agendada'
    );
    const emCurso = filteredTasks.filter((t) => t.status === 'em_curso');
    const concluidas = filteredTasks.filter((t) => t.status === 'concluida');

    return [
      {
        id: 'pendente',
        title: 'A Fazer / Pendentes',
        badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
        tasks: pendentes,
      },
      {
        id: 'em_curso',
        title: 'Em Curso / Em Progresso',
        badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
        tasks: emCurso,
      },
      {
        id: 'concluida',
        title: 'Concluídas',
        badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
        tasks: concluidas,
      },
    ];
  }, [filteredTasks]);

  const moveTask = async (taskId: string, targetCol: KanbanColumnId) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    if (targetCol === 'concluida' && task.status !== 'concluida') {
      await toggleTaskStatus(taskId);
    } else if (targetCol !== 'concluida' && task.status === 'concluida') {
      await toggleTaskStatus(taskId);
    }
  };

  const assignees = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach((t) => {
      if (t.assignee) set.add(t.assignee);
    });
    return Array.from(set);
  }, [tasks]);

  return {
    columns,
    tasksCount: tasks.length,
    completedCount: tasks.filter((t) => t.status === 'concluida').length,
    pendingCount: tasks.filter((t) => t.status !== 'concluida').length,
    filterUrgency,
    setFilterUrgency,
    filterAssignee,
    setFilterAssignee,
    assignees,
    moveTask,
    createTask,
    toggleTaskStatus,
  };
}
