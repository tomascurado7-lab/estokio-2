import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Task } from '../types';

export interface ShiftInfo {
  name: 'Manhã' | 'Almoço' | 'Tarde/Jantar';
  timeRange: string;
  totalShiftTasks: number;
  completedCount: number;
  urgentCount: number;
  percentage: number;
}

export function useTasks() {
  const { tasks, toggleTaskStatus, reassignTask, createTask, showToast } = useApp();

  const [activeTab, setActiveTab] = useState<'hoje' | 'pendentes' | 'concluidas'>('hoje');
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [filterAssignee, setFilterAssignee] = useState<string>('Todos');
  const [filterLocation, setFilterLocation] = useState<string>('Todos');
  const [filterPriority, setFilterPriority] = useState<string>('Todas');

  const [alertDismissed, setAlertDismissed] = useState(false);

  // Shift calculation
  const currentShift = useMemo<ShiftInfo>(() => {
    const hour = new Date().getHours();
    let name: 'Manhã' | 'Almoço' | 'Tarde/Jantar' = 'Almoço';
    let timeRange = '11:30 – 15:30';

    if (hour >= 6 && hour < 11.5) {
      name = 'Manhã';
      timeRange = '06:00 – 11:30';
    } else if (hour >= 11.5 && hour < 16) {
      name = 'Almoço';
      timeRange = '11:30 – 15:30';
    } else {
      name = 'Tarde/Jantar';
      timeRange = '15:30 – 23:00';
    }

    // Shift tasks (today's active routines)
    const shiftTasks = tasks.filter((t) => t.category !== 'rotina_tarde' || t.status === 'concluida');
    const totalShiftTasks = Math.max(6, shiftTasks.length);
    const completedCount = tasks.filter((t) => t.status === 'concluida').length;
    const urgentCount = tasks.filter((t) => (t.urgency === 'Alta' || t.status === 'critico') && t.status !== 'concluida').length;
    const percentage = totalShiftTasks > 0 ? Math.round((completedCount / totalShiftTasks) * 100) : 65;

    return {
      name,
      timeRange,
      totalShiftTasks,
      completedCount,
      urgentCount,
      percentage: Math.min(100, Math.max(0, percentage))
    };
  }, [tasks]);

  // Tab filtering
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      // Tab filter
      if (activeTab === 'pendentes' && t.status === 'concluida') return false;
      if (activeTab === 'concluidas' && t.status !== 'concluida') return false;

      // Dropdown filters
      if (filterAssignee !== 'Todos' && !t.assignee.toLowerCase().includes(filterAssignee.toLowerCase())) return false;
      if (filterLocation !== 'Todos' && t.location && !t.location.toLowerCase().includes(filterLocation.toLowerCase())) return false;
      if (filterPriority !== 'Todas' && t.urgency !== filterPriority) return false;

      return true;
    });
  }, [tasks, activeTab, filterAssignee, filterLocation, filterPriority]);

  // Section categorization
  const highPriorityTasks = useMemo(() => {
    return filteredTasks.filter((t) => t.urgency === 'Alta' || t.status === 'critico' || t.category === 'prioridade_alta');
  }, [filteredTasks]);

  const morningRoutineTasks = useMemo(() => {
    return filteredTasks.filter((t) => (t.category === 'rotina_manha' || t.category === 'Contagem' || t.category === 'Validade') && t.urgency !== 'Alta' && t.status !== 'critico');
  }, [filteredTasks]);

  const afternoonRoutineTasks = useMemo(() => {
    return filteredTasks.filter((t) => (t.category === 'rotina_tarde' || t.category === 'Desperdício') && t.urgency !== 'Alta' && t.status !== 'critico');
  }, [filteredTasks]);

  const otherTasks = useMemo(() => {
    return filteredTasks.filter((t) =>
      !highPriorityTasks.includes(t) &&
      !morningRoutineTasks.includes(t) &&
      !afternoonRoutineTasks.includes(t)
    );
  }, [filteredTasks, highPriorityTasks, morningRoutineTasks, afternoonRoutineTasks]);

  // Contadores para as abas
  const todayCount = tasks.length;
  const pendingCount = tasks.filter((t) => t.status !== 'concluida').length;
  const completedCount = tasks.filter((t) => t.status === 'concluida').length;

  const operationalAlert = useMemo(() => ({
    message: `Existem **${currentShift.urgentCount} tarefas urgentes** no turno de **${currentShift.name}**. Pode reatribuir a conferência prioritária para equilibrar a equipa.`,
    suggestedAssignee: 'Sub-chefe João',
    taskId: tasks.find((t) => t.status !== 'concluida')?.id || 'task-1',
    timeAgo: 'Atualizado agora'
  }), [currentShift.urgentCount, currentShift.name, tasks]);

  return {
    tasks,
    filteredTasks,
    highPriorityTasks,
    morningRoutineTasks,
    afternoonRoutineTasks,
    otherTasks,
    currentShift,
    activeTab,
    setActiveTab,
    selectedDate,
    setSelectedDate,
    filterAssignee,
    setFilterAssignee,
    filterLocation,
    setFilterLocation,
    filterPriority,
    setFilterPriority,
    todayCount,
    pendingCount,
    completedCount,
    alertDismissed,
    setAlertDismissed,
    operationalAlert,
    toggleTaskStatus,
    reassignTask,
    createTask,
    showToast
  };
}
