import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Sliders,
  Plus,
  Check,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  ChevronRight,
  Truck,
  RotateCcw,
  Trash2,
  User,
  MapPin,
  Flame,
  Sun,
  Moon,
  Zap,
  Snowflake,
  X,
  Play,
  ArrowRight,
  CalendarDays,
  ShieldCheck,
  CheckSquare
} from 'lucide-react';
import confetti from 'canvas-confetti';

import { useApp } from '../../context/AppContext';
import { useTasks } from '../../hooks/useTasks';
import { Task } from '../../types';

export const MobileTasks: React.FC = () => {
  const { setMobileScreen, setSelectedProduct, products, showToast } = useApp();

  const {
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
    createTask
  } = useTasks();

  // Modals & Sheets
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [reassignModalTask, setReassignModalTask] = useState<Task | null>(null);
  const [expirySheetOpen, setExpirySheetOpen] = useState(false);

  // New task form state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskType, setNewTaskType] = useState('Receção');
  const [newTaskUrgency, setNewTaskUrgency] = useState<'Alta' | 'Média' | 'Baixa'>('Alta');
  const [newTaskLocation, setNewTaskLocation] = useState('Cozinha');
  const [newTaskAssignee, setNewTaskAssignee] = useState('Chef Rafael');
  const [newTaskTimeSlot, setNewTaskTimeSlot] = useState('11:00 – 12:30');
  const [newTaskRepeat, setNewTaskRepeat] = useState('Diária');

  // Trigger celebration confetti
  const triggerCelebration = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (e) {}
  };

  // Handle task status toggle
  const handleToggle = async (task: Task) => {
    await toggleTaskStatus(task.id);
    if (task.status !== 'concluida') {
      showToast(`Tarefa "${task.title}" concluída!`, 'success');
      if (currentShift.percentage >= 80) {
        triggerCelebration();
      }
    }
  };

  // Create Task Submission
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    await createTask({
      title: newTaskTitle.trim(),
      timeSlot: newTaskTimeSlot,
      urgency: newTaskUrgency,
      assignee: newTaskAssignee,
      category: newTaskType
    });

    setNewTaskTitle('');
    setCreateSheetOpen(false);
    showToast(`Tarefa "${newTaskTitle.trim()}" criada com sucesso!`, 'success');
  };

  // Quick Template Applier
  const applyTemplate = (title: string, type: string, urgency: 'Alta' | 'Média' | 'Baixa', slot: string) => {
    setNewTaskTitle(title);
    setNewTaskType(type);
    setNewTaskUrgency(urgency);
    setNewTaskTimeSlot(slot);
  };

  // Reassign Task Handler
  const handleReassign = async (newAssignee: string) => {
    if (!reassignModalTask) return;
    await reassignTask(reassignModalTask.id, newAssignee);
    setReassignModalTask(null);
    showToast(`Tarefa reatribuída a ${newAssignee}`, 'info');
  };

  // Format Helper for Markdown bold inside Operational Alert card
  const renderHighlightedText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <span key={index} className="font-extrabold text-white underline decoration-blue-400 decoration-2 underline-offset-2">
            {part.slice(2, -2)}
          </span>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  // Route Navigator for Tasks
  const handleTaskAction = (task: Task) => {
    if (task.targetRoute === 'reception') {
      setMobileScreen('reception');
    } else if (task.targetRoute === 'count_stock') {
      setMobileScreen('count_stock');
    } else if (task.targetRoute === 'waste') {
      setMobileScreen('waste');
    } else if (task.targetRoute === 'stock') {
      const frango = products.find((p) => p.name.toLowerCase().includes('frango'));
      if (frango) setSelectedProduct(frango);
      setMobileScreen('product_detail');
    } else if (task.title.toLowerCase().includes('validade')) {
      setExpirySheetOpen(true);
    } else {
      handleToggle(task);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F4F6FB] dark:bg-[#09111e] pb-28 text-[#121b2e] dark:text-white transition-colors duration-200">
      {/* 1. Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0c1626]/90 backdrop-blur-md border-b border-[#c2c6d8]/40 dark:border-white/10 px-4 py-3 h-14 flex justify-between items-center shadow-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileScreen('home')}
            aria-label="Voltar"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#246bfd] hover:bg-blue-50 dark:hover:bg-blue-900/20 active:scale-95 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.4]" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-[#121b2e] dark:text-white tracking-tight">Tarefas &amp; Operações</h1>
            <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#246bfd]" />
              Restaurante Central • Maputo
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Calendar Picker Button */}
          <button
            onClick={() => setCalendarModalOpen(true)}
            aria-label="Calendário"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#555e68] dark:text-[#8ea3bf] hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
          >
            <CalendarIcon className="w-5 h-5" />
          </button>

          {/* Filter Button */}
          <button
            onClick={() => setFilterSheetOpen(true)}
            aria-label="Filtros"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#555e68] dark:text-[#8ea3bf] hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
          >
            <Sliders className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="px-4 pt-3 max-w-xl mx-auto space-y-4">
        {/* 2. Cartão do Turno */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#246bfd] opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-[#246bfd]" />
              </span>
              <span className="text-xs font-black uppercase tracking-wider text-[#121b2e] dark:text-white">
                Turno {currentShift.name} • Turno Activo
              </span>
            </div>

            <span className="text-sm font-black text-[#246bfd]">
              {currentShift.percentage}% Concluído
            </span>
          </div>

          {/* Progress Bar with Spring Animation */}
          <div className="w-full bg-slate-100 dark:bg-white/10 h-2.5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${currentShift.percentage}%` }}
              transition={{ type: 'spring', damping: 20, stiffness: 100 }}
              className="bg-[#246bfd] h-full rounded-full"
            />
          </div>

          <div className="flex justify-between items-center text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
            <span>{currentShift.completedCount} de {currentShift.totalShiftTasks} tarefas operacionais cumpridas</span>
            <span className="font-extrabold text-rose-600 dark:text-rose-400">
              Faltam {currentShift.urgentCount} urgentes
            </span>
          </div>
        </motion.div>

        {/* 3. Segmented Tabs (Hoje | Pendentes | Concluídas) with sliding white indicator */}
        <div className="relative bg-slate-200/80 dark:bg-white/10 p-1 rounded-2xl flex items-center select-none shadow-inner">
          <button
            onClick={() => setActiveTab('hoje')}
            className={`relative flex-1 py-2 text-xs font-black transition-colors z-10 flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'hoje' ? 'text-[#246bfd] dark:text-white' : 'text-[#555e68] dark:text-[#8ea3bf]'
            }`}
          >
            {activeTab === 'hoje' && (
              <motion.div
                layoutId="tasks-tab-indicator"
                className="absolute inset-0 bg-white dark:bg-[#246bfd] rounded-xl shadow-sm z-[-1]"
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              />
            )}
            <span>Hoje</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-100 dark:bg-blue-900/40 text-[#246bfd] dark:text-blue-300 font-black">
              {todayCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('pendentes')}
            className={`relative flex-1 py-2 text-xs font-black transition-colors z-10 flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'pendentes' ? 'text-[#246bfd] dark:text-white' : 'text-[#555e68] dark:text-[#8ea3bf]'
            }`}
          >
            {activeTab === 'pendentes' && (
              <motion.div
                layoutId="tasks-tab-indicator"
                className="absolute inset-0 bg-white dark:bg-[#246bfd] rounded-xl shadow-sm z-[-1]"
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              />
            )}
            <span>Pendentes</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-black">
              {pendingCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('concluidas')}
            className={`relative flex-1 py-2 text-xs font-black transition-colors z-10 flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'concluidas' ? 'text-[#246bfd] dark:text-white' : 'text-[#555e68] dark:text-[#8ea3bf]'
            }`}
          >
            {activeTab === 'concluidas' && (
              <motion.div
                layoutId="tasks-tab-indicator"
                className="absolute inset-0 bg-white dark:bg-[#246bfd] rounded-xl shadow-sm z-[-1]"
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              />
            )}
            <span>Concluídas</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 font-black">
              {completedCount}
            </span>
          </button>
        </div>

        {/* 4. Operational Shift Alert Card */}
        <AnimatePresence>
          {!alertDismissed && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, height: 0, margin: 0 }}
              className="bg-[#121f35] dark:bg-[#0b1525] rounded-3xl p-5 text-white shadow-xl border border-blue-500/30 space-y-3 relative overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#246bfd] text-white flex items-center justify-center shadow-xs">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-blue-300">Prioridade de Turno</h3>
                    <p className="text-[10px] text-slate-400">{operationalAlert.timeAgo}</p>
                  </div>
                </div>

                <span className="text-[10px] font-bold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-500/30">
                  Otimização Operacional
                </span>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                {renderHighlightedText(operationalAlert.message)}
              </p>

              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => {
                    const task1 = filteredTasks.find((t) => t.id === operationalAlert.taskId) || filteredTasks[0];
                    if (task1) setReassignModalTask(task1);
                  }}
                  className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-md cursor-pointer"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Reatribuir ({operationalAlert.suggestedAssignee})</span>
                </button>

                <button
                  onClick={() => {
                    setAlertDismissed(true);
                    showToast('Aviso dispensado.', 'info');
                  }}
                  className="py-2 px-3 rounded-xl border border-white/20 hover:bg-white/10 text-xs font-bold active:scale-95 transition-all cursor-pointer"
                >
                  Dispensar
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 5. Section: PRIORIDADE ALTA */}
        {highPriorityTasks.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                <h2 className="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 stroke-[2.5]" />
                  Prioridade Alta
                </h2>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                {highPriorityTasks.length} URGENTES
              </span>
            </div>

            <div className="space-y-2.5">
              {highPriorityTasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-white dark:bg-[#121f35] rounded-3xl p-4 border border-rose-200 dark:border-rose-900/40 shadow-xs space-y-3 transition-all hover:border-rose-400"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        onClick={() => handleToggle(task)}
                        className={`w-6 h-6 rounded-lg border-2 mt-0.5 flex items-center justify-center transition-all cursor-pointer ${
                          task.status === 'concluida'
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-white/20 hover:border-[#246bfd]'
                        }`}
                      >
                        {task.status === 'concluida' && <Check className="w-4 h-4 stroke-[3]" />}
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className={`text-sm font-extrabold text-[#121b2e] dark:text-white truncate ${
                            task.status === 'concluida' ? 'line-through opacity-60' : ''
                          }`}>
                            {task.title}
                          </h3>
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            task.status === 'critico'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          }`}>
                            {task.status.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] mt-0.5">
                          {task.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/5 text-xs">
                    <div className="flex items-center gap-3 text-[#555e68] dark:text-[#8ea3bf]">
                      <span className="flex items-center gap-1 font-semibold">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {task.timeSlot}
                      </span>
                      <span className="flex items-center gap-1 font-semibold">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        {task.assignee}
                      </span>
                    </div>

                    <button
                      onClick={() => handleTaskAction(task)}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1 active:scale-95 transition-all shadow-xs cursor-pointer"
                    >
                      <span>{task.targetRoute === 'reception' ? 'Conferir' : task.targetRoute === 'stock' ? 'Ver pedido' : 'Abrir'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 6. Section: ROTINA DA MANHÃ */}
        {morningRoutineTasks.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 stroke-[2.5]" />
                Rotina da Manhã
              </h2>
              <span className="text-[10px] font-bold text-[#555e68] dark:text-[#8ea3bf]">
                {morningRoutineTasks.length} tarefas
              </span>
            </div>

            <div className="space-y-2.5">
              {morningRoutineTasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-white dark:bg-[#121f35] rounded-3xl p-4 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        onClick={() => handleToggle(task)}
                        className={`w-6 h-6 rounded-lg border-2 mt-0.5 flex items-center justify-center transition-all cursor-pointer ${
                          task.status === 'concluida'
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-white/20 hover:border-[#246bfd]'
                        }`}
                      >
                        {task.status === 'concluida' && <Check className="w-4 h-4 stroke-[3]" />}
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className={`text-sm font-extrabold text-[#121b2e] dark:text-white truncate ${
                            task.status === 'concluida' ? 'line-through opacity-60' : ''
                          }`}>
                            {task.title}
                          </h3>
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            task.status === 'concluida'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                          }`}>
                            {task.status === 'concluida' ? 'CONCLUÍDA' : 'EM CURSO'}
                          </span>
                        </div>
                        <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] mt-0.5">
                          {task.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/5 text-xs">
                    <div className="flex items-center gap-3 text-[#555e68] dark:text-[#8ea3bf]">
                      <span className="font-semibold">{task.timeSlot}</span>
                      <span className="font-semibold">{task.assignee}</span>
                    </div>

                    <button
                      onClick={() => handleTaskAction(task)}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 font-bold text-xs flex items-center gap-1 active:scale-95 transition-all cursor-pointer text-[#246bfd]"
                    >
                      <span>{task.targetRoute === 'count_stock' ? 'Continuar ▷' : 'Iniciar'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 7. Section: ROTINA DE ENCERRAMENTO / TARDE */}
        {afternoonRoutineTasks.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 stroke-[2.5]" />
                Rotina de Encerramento / Tarde
              </h2>
              <span className="text-[10px] font-bold text-[#555e68] dark:text-[#8ea3bf]">
                {afternoonRoutineTasks.length} tarefa
              </span>
            </div>

            <div className="space-y-2.5">
              {afternoonRoutineTasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-white dark:bg-[#121f35] rounded-3xl p-4 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        onClick={() => handleToggle(task)}
                        className={`w-6 h-6 rounded-lg border-2 mt-0.5 flex items-center justify-center transition-all cursor-pointer ${
                          task.status === 'concluida'
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-white/20 hover:border-[#246bfd]'
                        }`}
                      >
                        {task.status === 'concluida' && <Check className="w-4 h-4 stroke-[3]" />}
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className={`text-sm font-extrabold text-[#121b2e] dark:text-white truncate ${
                            task.status === 'concluida' ? 'line-through opacity-60' : ''
                          }`}>
                            {task.title}
                          </h3>
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                            {task.status.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] mt-0.5">
                          {task.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-white/5 text-xs">
                    <div className="flex items-center gap-3 text-[#555e68] dark:text-[#8ea3bf]">
                      <span className="font-semibold">{task.timeSlot}</span>
                      <span className="font-semibold">{task.assignee}</span>
                    </div>

                    <button
                      onClick={() => handleTaskAction(task)}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 font-bold text-xs flex items-center gap-1 active:scale-95 transition-all cursor-pointer text-[#246bfd]"
                    >
                      <span>Detalhes</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Other Tasks if any */}
        {otherTasks.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="text-xs font-black uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Outras Tarefas
            </h2>
            <div className="space-y-2.5">
              {otherTasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-white dark:bg-[#121f35] rounded-3xl p-4 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleToggle(task)}
                      className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all cursor-pointer ${
                        task.status === 'concluida'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-white/20'
                      }`}
                    >
                      {task.status === 'concluida' && <Check className="w-4 h-4 stroke-[3]" />}
                    </button>
                    <div>
                      <p className={`text-xs font-bold text-[#121b2e] dark:text-white ${
                        task.status === 'concluida' ? 'line-through opacity-60' : ''
                      }`}>
                        {task.title}
                      </p>
                      <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">{task.timeSlot} · {task.assignee}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* 8. Botão "+" Flutuante Azul no Canto Inferior Direito (Roda 45°) */}
      <div className="fixed bottom-22 right-5 z-40">
        <motion.button
          onClick={() => setCreateSheetOpen(!createSheetOpen)}
          animate={{ rotate: createSheetOpen ? 45 : 0 }}
          transition={{ type: 'spring', damping: 15, stiffness: 200 }}
          className="w-14 h-14 rounded-full bg-[#246bfd] text-white flex items-center justify-center shadow-2xl hover:bg-blue-600 active:scale-95 transition-all cursor-pointer"
          title="Nova Tarefa"
        >
          <Plus className="w-7 h-7 stroke-[2.5]" />
        </motion.button>
      </div>

      {/* MODAL / SHEET: Create Task Bottom Sheet */}
      <AnimatePresence>
        {createSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCreateSheetOpen(false)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl p-5 shadow-2xl z-10 border-t border-slate-200 dark:border-white/10 space-y-4 max-h-[90vh] flex flex-col"
            >
              <div className="w-12 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto" />
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
                <div>
                  <h3 className="text-base font-black text-[#121b2e] dark:text-white">Criar Nova Tarefa</h3>
                  <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">Atribua rotinas e prioridades operacionais</p>
                </div>
                <button onClick={() => setCreateSheetOpen(false)} className="p-1 text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Template Chips */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Modelos Rápidos:</span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyTemplate('Abertura da Cozinha & Mise-en-place', 'Limpeza', 'Alta', '07:30 – 09:00')}
                    className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-white/5 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-[#246bfd]"
                  >
                    Abertura da cozinha
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate('Fecho do Bar & Reconciliação', 'Limpeza', 'Média', '23:00 – 00:00')}
                    className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-white/5 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-[#246bfd]"
                  >
                    Fecho do bar
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate('Contagem Semanal de Bebidas', 'Contagem', 'Média', '14:00 – 16:00')}
                    className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-white/5 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-[#246bfd]"
                  >
                    Contagem semanal
                  </button>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleCreateTask} className="space-y-3 flex-1 overflow-y-auto pr-1">
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">Título da Tarefa *</label>
                  <input
                    type="text"
                    required
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Ex: Receção de hortaliças..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white outline-none focus:border-[#246bfd] font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">Tipo</label>
                    <select
                      value={newTaskType}
                      onChange={(e) => setNewTaskType(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-[#121b2e] dark:text-white"
                    >
                      <option value="Receção">Receção</option>
                      <option value="Contagem">Contagem</option>
                      <option value="Validade">Validade</option>
                      <option value="Desperdício">Desperdício</option>
                      <option value="Limpeza">Limpeza</option>
                      <option value="Manutenção">Manutenção</option>
                      <option value="Outra">Outra</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">Prioridade</label>
                    <select
                      value={newTaskUrgency}
                      onChange={(e) => setNewTaskUrgency(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-[#121b2e] dark:text-white"
                    >
                      <option value="Alta">Alta</option>
                      <option value="Média">Média</option>
                      <option value="Baixa">Baixa</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">Responsável</label>
                    <select
                      value={newTaskAssignee}
                      onChange={(e) => setNewTaskAssignee(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-[#121b2e] dark:text-white"
                    >
                      <option value="Chef Rafael">Chef Rafael</option>
                      <option value="Sub-chefe João">Sub-chefe João</option>
                      <option value="Equipa Cozinha">Equipa Cozinha</option>
                      <option value="Equipa Bar">Equipa Bar</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">Horário</label>
                    <input
                      type="text"
                      value={newTaskTimeSlot}
                      onChange={(e) => setNewTaskTimeSlot(e.target.value)}
                      placeholder="09:00 – 11:00"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-[#121b2e] dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-[#246bfd] text-white font-bold rounded-xl text-xs hover:bg-blue-600 transition-all cursor-pointer shadow-md mt-2"
                >
                  Criar Tarefa
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL / SHEET: Reassign Task Sheet */}
      <AnimatePresence>
        {reassignModalTask && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReassignModalTask(null)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl p-5 shadow-2xl z-10 border-t border-slate-200 dark:border-white/10 space-y-3"
            >
              <div className="w-12 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto" />
              <h3 className="text-base font-black text-[#121b2e] dark:text-white">Reatribuir Responsável</h3>
              <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">
                Tarefa: <span className="font-bold">{reassignModalTask.title}</span>
              </p>

              <div className="space-y-2 pt-2">
                {['Chef Rafael', 'Sub-chefe João', 'Equipa Cozinha', 'Equipa Bar'].map((person) => (
                  <button
                    key={person}
                    onClick={() => handleReassign(person)}
                    className="w-full p-3 rounded-2xl border border-slate-200 dark:border-white/10 hover:bg-blue-50 dark:hover:bg-blue-950/30 flex items-center justify-between text-xs font-bold text-[#121b2e] dark:text-white transition-all cursor-pointer"
                  >
                    <span>{person}</span>
                    <ArrowRight className="w-4 h-4 text-[#246bfd]" />
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL / SHEET: Expiry Check Sheet */}
      <AnimatePresence>
        {expirySheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setExpirySheetOpen(false)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl p-5 shadow-2xl z-10 border-t border-slate-200 dark:border-white/10 space-y-4 max-h-[85vh] flex flex-col"
            >
              <div className="w-12 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto" />
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-[#121b2e] dark:text-white">Verificar Validade de Frescos</h3>
                  <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">4 itens expiram nos próximos 2 dias</p>
                </div>
                <button onClick={() => setExpirySheetOpen(false)} className="p-1 text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2 flex-1 overflow-y-auto pr-1">
                {[
                  { name: 'Alface Americana', stock: '6 un', exp: 'Amanhã', risk: 'Alto' },
                  { name: 'Tomate Fresco', stock: '12,5 kg', exp: 'Em 2 dias', risk: 'Médio' },
                  { name: 'Frango do Campo', stock: '2,4 kg', exp: 'Em 2 dias', risk: 'Alto' },
                  { name: 'Leite Meio-Gordo', stock: '8 un', exp: 'Em 2 dias', risk: 'Médio' },
                ].map((item) => (
                  <div key={item.name} className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl flex items-center justify-between border border-slate-100 dark:border-white/5 text-xs">
                    <div>
                      <p className="font-bold text-[#121b2e] dark:text-white">{item.name}</p>
                      <p className="text-[11px] text-rose-500 font-semibold">{item.exp} · {item.stock}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setExpirySheetOpen(false);
                          setMobileScreen('waste');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/50 text-[11px] font-bold"
                      >
                        Descartar
                      </button>
                      <button
                        onClick={() => {
                          setExpirySheetOpen(false);
                          showToast(`Item "${item.name}" marcado para consumo imediato!`, 'success');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 text-[11px] font-bold"
                      >
                        Usar Hoje
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Calendar Date Selector */}
      <AnimatePresence>
        {calendarModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCalendarModalOpen(false)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#121f35] rounded-3xl p-5 shadow-2xl z-10 border border-slate-200 dark:border-white/10 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#121b2e] dark:text-white uppercase tracking-wider">
                  Selecionar Data da Operação
                </h3>
                <button onClick={() => setCalendarModalOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full p-3 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-[#121b2e] dark:text-white outline-none"
              />

              <button
                onClick={() => {
                  setCalendarModalOpen(false);
                  showToast(`Data alterada para ${selectedDate}`, 'info');
                }}
                className="w-full py-2.5 bg-[#246bfd] text-white font-bold rounded-xl text-xs shadow-xs"
              >
                Confirmar Data
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Filters Sheet */}
      <AnimatePresence>
        {filterSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFilterSheetOpen(false)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl p-5 shadow-2xl z-10 border-t border-slate-200 dark:border-white/10 space-y-4"
            >
              <div className="w-12 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto" />
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-[#121b2e] dark:text-white">Filtrar Tarefas</h3>
                <button
                  onClick={() => {
                    setFilterAssignee('Todos');
                    setFilterLocation('Todos');
                    setFilterPriority('Todas');
                  }}
                  className="text-xs font-bold text-rose-500 hover:underline"
                >
                  Limpar
                </button>
              </div>

              <div>
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">Responsável</label>
                <select
                  value={filterAssignee}
                  onChange={(e) => setFilterAssignee(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-[#121b2e] dark:text-white"
                >
                  <option value="Todos">Todos os Responsáveis</option>
                  <option value="Chef Rafael">Chef Rafael</option>
                  <option value="Sub-chefe João">Sub-chefe João</option>
                  <option value="Equipa Cozinha">Equipa Cozinha</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">Prioridade</label>
                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-[#121b2e] dark:text-white"
                >
                  <option value="Todas">Todas as Prioridades</option>
                  <option value="Alta">Alta</option>
                  <option value="Média">Média</option>
                  <option value="Baixa">Baixa</option>
                </select>
              </div>

              <button
                onClick={() => setFilterSheetOpen(false)}
                className="w-full py-3 bg-[#246bfd] text-white font-bold rounded-xl text-xs shadow-md"
              >
                Aplicar Filtros
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
