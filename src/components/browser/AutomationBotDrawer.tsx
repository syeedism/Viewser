import React, { useState } from 'react';
import { AutomationBotTask, AutomationStep, StepActionType } from '../../types/browser';
import { automationEngine } from '../../utils/automationEngine';
import { 
  Bot, Play, Pause, Square, FastForward, Volume2, VolumeX, 
  Plus, Trash2, Crosshair, ArrowDown, CheckCircle2, AlertTriangle, 
  Info, ExternalLink, X, Minimize2, Sparkles, RefreshCw, Edit3
} from 'lucide-react';

interface AutomationBotDrawerProps {
  tasks: AutomationBotTask[];
  activeTaskId: string;
  onSelectTask: (taskId: string) => void;
  onUpdateTask: (task: AutomationBotTask) => void;
  onAddNewTask: (task: AutomationBotTask) => void;
  onOpenScriptEditor: (task?: AutomationBotTask) => void;
  onClose: () => void;
  onMinimizeApp: () => void;
  currentTabUrl: string;
}

export const AutomationBotDrawer: React.FC<AutomationBotDrawerProps> = ({
  tasks,
  activeTaskId,
  onSelectTask,
  onUpdateTask,
  onAddNewTask,
  onOpenScriptEditor,
  onClose,
  onMinimizeApp,
  currentTabUrl,
}) => {
  const currentTask = tasks.find(t => t.id === activeTaskId) || tasks[0];
  const [isMuted, setIsMuted] = useState(false);
  const [isBuildingNew, setIsBuildingNew] = useState(false);

  // New Step Modal/Inline state
  const [showAddStep, setShowAddStep] = useState(false);
  const [newStepType, setNewStepType] = useState<StepActionType>('click');
  const [newStepLabel, setNewStepLabel] = useState('');
  const [newStepSelector, setNewStepSelector] = useState('#target-click-box');
  const [newStepValue, setNewStepValue] = useState('600');

  // Handle Mute
  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    automationEngine.setMuted(next);
  };

  // Execution actions
  const handleStart = () => {
    automationEngine.startTask(currentTask);
  };

  const handlePause = () => {
    automationEngine.pauseTask(currentTask);
  };

  const handleStop = () => {
    automationEngine.stopTask(currentTask.id);
    onUpdateTask({
      ...currentTask,
      status: 'idle',
      currentStepIndex: 0,
      logs: [
        {
          id: 'log-' + Date.now(),
          timestamp: Date.now(),
          stepIndex: 0,
          stepLabel: 'Task Reset',
          status: 'info',
          message: 'Execution stopped and reset to start.',
        },
        ...currentTask.logs.slice(0, 40),
      ],
    });
  };

  const handleSpeedChange = (mult: number) => {
    onUpdateTask({ ...currentTask, speedMultiplier: mult });
  };

  const handleToggleBackground = () => {
    onUpdateTask({ ...currentTask, runInBackground: !currentTask.runInBackground });
  };

  const handleAddStepToTask = (e: React.FormEvent) => {
    e.preventDefault();
    const newStep: AutomationStep = {
      id: 'step-' + Date.now(),
      type: newStepType,
      label: newStepLabel.trim() || `${newStepType.toUpperCase()} on target`,
      targetSelector: newStepType === 'click' || newStepType === 'type' || newStepType === 'extract_text' ? newStepSelector : undefined,
      value: newStepType === 'type' || newStepType === 'wait' || newStepType === 'scroll' ? newStepValue : undefined,
    };

    onUpdateTask({
      ...currentTask,
      steps: [...currentTask.steps, newStep],
    });

    setShowAddStep(false);
    setNewStepLabel('');
  };

  const handleDeleteStep = (stepId: string) => {
    onUpdateTask({
      ...currentTask,
      steps: currentTask.steps.filter(s => s.id !== stepId),
    });
  };

  const handleCreateNewTask = () => {
    const newTask: AutomationBotTask = {
      id: 'task-custom-' + Date.now(),
      title: 'Custom Automation Recipe',
      description: 'Custom website automation task built by operator.',
      targetDomain: currentTabUrl || '*',
      trigger: 'manual',
      status: 'idle',
      runInBackground: true,
      speedMultiplier: 1,
      repeatMode: 'infinite',
      repeatLimit: 100,
      currentStepIndex: 0,
      executionCount: 0,
      totalClicks: 0,
      steps: [
        {
          id: 'step-1',
          type: 'click',
          label: 'Click Target Button',
          targetSelector: '#target-click-box',
        },
        {
          id: 'step-2',
          type: 'wait',
          label: 'Wait 500ms',
          value: '500',
        },
      ],
      logs: [],
    };
    onAddNewTask(newTask);
    onSelectTask(newTask.id);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full max-w-xl bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col">
      
      {/* Top Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-100">Automation Bot Studio</h3>
              <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-medium ${
                currentTask.status === 'running' 
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-pulse'
                  : currentTask.status === 'paused'
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'bg-slate-800 text-slate-400'
              }`}>
                {currentTask.status.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-slate-400">Executes clicks and complex multi-step workflows even when minimized.</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onMinimizeApp}
            title="Minimize Browser - Bot keeps running in background"
            className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 rounded transition-colors"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Task Selector Dropdown & Quick Actions */}
      <div className="p-4 border-b border-slate-800 bg-slate-950/50 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1">
            <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Select Preloaded Bot Recipe
            </label>
            <select
              value={currentTask.id}
              onChange={(e) => onSelectTask(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              {tasks.map(t => (
                <option key={t.id} value={t.id}>
                  {t.title} {t.status === 'running' ? '● RUNNING' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-5 flex items-center gap-1.5">
            <button
              onClick={() => onOpenScriptEditor(currentTask)}
              className="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap border border-slate-700"
              title="Open dedicated script editor for this task"
            >
              <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
              Edit Script
            </button>
            <button
              onClick={() => onOpenScriptEditor(undefined)}
              className="px-2.5 py-2 bg-cyan-700 hover:bg-cyan-600 text-white rounded text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shadow-sm"
              title="Create new automation script with custom sequence"
            >
              <Plus className="w-3.5 h-3.5" />
              New Script
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-400">{currentTask.description}</p>

        {/* Target Website Rule */}
        <div className="flex items-center justify-between text-xs text-slate-400 font-mono bg-slate-900/60 px-3 py-1.5 rounded border border-slate-800/60">
          <span>Target Website: <strong className="text-cyan-300">{currentTask.targetDomain}</strong></span>
          <span className="text-slate-500">Mode: {currentTask.repeatMode}</span>
        </div>
      </div>

      {/* Execution Control Center */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/60 space-y-3">
        <div className="flex items-center justify-between">
          
          {/* Play/Pause/Stop Group */}
          <div className="flex items-center gap-2">
            {currentTask.status === 'running' ? (
              <button
                onClick={handlePause}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
                Pause
              </button>
            ) : (
              <button
                onClick={handleStart}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Start Bot
              </button>
            )}

            <button
              onClick={handleStop}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs flex items-center gap-1 transition-colors"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Reset
            </button>

            {/* Audio Feedback Chime Toggle */}
            <button
              onClick={handleToggleMute}
              title={isMuted ? 'Muted (Audio alerts off)' : 'Audio feedback on (Clicks chime)'}
              className={`p-2 rounded text-xs transition-colors ${
                isMuted ? 'text-slate-500 bg-slate-800' : 'text-emerald-400 bg-slate-800 hover:bg-slate-700'
              }`}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Speed Multiplier */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800">
            {[0.5, 1, 2, 5].map((speed) => (
              <button
                key={speed}
                onClick={() => handleSpeedChange(speed)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                  currentTask.speedMultiplier === speed
                    ? 'bg-cyan-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>

        {/* Live Counters HUD */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Total Clicks</div>
            <div className="text-lg font-bold font-mono text-cyan-400 tabular-nums">{currentTask.totalClicks}</div>
          </div>

          <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Cycles Completed</div>
            <div className="text-lg font-bold font-mono text-emerald-400 tabular-nums">{currentTask.executionCount}</div>
          </div>

          <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Active Step</div>
            <div className="text-lg font-bold font-mono text-slate-200 tabular-nums">
              {currentTask.currentStepIndex + 1}/{currentTask.steps.length}
            </div>
          </div>
        </div>

        {/* Minimize Banner Promo */}
        <div className="flex items-center justify-between p-2.5 rounded bg-indigo-950/30 border border-indigo-500/30 text-xs">
          <div className="flex items-center gap-2 text-indigo-200">
            <Minimize2 className="w-4 h-4 text-indigo-400" />
            <span>Runs automatically even if minimized.</span>
          </div>
          <button
            onClick={onMinimizeApp}
            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[11px] font-medium transition-colors"
          >
            Minimize Now
          </button>
        </div>
      </div>

      {/* Main Content: Steps and Logs */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* Step Sequence Timeline */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Execution Sequence ({currentTask.steps.length} Steps)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenScriptEditor(currentTask)}
                className="text-xs text-slate-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
              >
                <Edit3 className="w-3 h-3 text-cyan-400" />
                Script Editor
              </button>
              <button
                onClick={() => setShowAddStep(true)}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Step
              </button>
            </div>
          </div>

          {/* Add Step Form Inline */}
          {showAddStep && (
            <form onSubmit={handleAddStepToTask} className="p-3 rounded-lg bg-slate-950 border border-cyan-500/40 space-y-3 text-xs">
              <div className="flex items-center justify-between font-semibold text-cyan-300">
                <span>Add Step to Task</span>
                <button type="button" onClick={() => setShowAddStep(false)} className="text-slate-400 hover:text-slate-200">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Action Type</label>
                  <select
                    value={newStepType}
                    onChange={(e) => setNewStepType(e.target.value as StepActionType)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-200"
                  >
                    <option value="click">Click Element</option>
                    <option value="type">Type Text</option>
                    <option value="wait">Wait (Delay)</option>
                    <option value="scroll">Scroll Viewport</option>
                    <option value="extract_text">Read Text</option>
                    <option value="alert_sound">Play Alert Chime</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Step Label</label>
                  <input
                    type="text"
                    placeholder="e.g. Click Claim Button"
                    value={newStepLabel}
                    onChange={(e) => setNewStepLabel(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-200"
                  />
                </div>
              </div>

              {(newStepType === 'click' || newStepType === 'type' || newStepType === 'extract_text') && (
                <div>
                  <label className="text-slate-400 block mb-1">Target CSS Selector</label>
                  <input
                    type="text"
                    placeholder="#target-click-box, .claim-reward, button.primary"
                    value={newStepSelector}
                    onChange={(e) => setNewStepSelector(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-cyan-300 font-mono"
                  />
                </div>
              )}

              {(newStepType === 'type' || newStepType === 'wait' || newStepType === 'scroll') && (
                <div>
                  <label className="text-slate-400 block mb-1">
                    {newStepType === 'wait' ? 'Milliseconds' : newStepType === 'scroll' ? 'Scroll Pixels' : 'Text to Type'}
                  </label>
                  <input
                    type="text"
                    value={newStepValue}
                    onChange={(e) => setNewStepValue(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-200"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddStep(false)}
                  className="px-3 py-1 bg-slate-800 text-slate-400 rounded hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white font-medium rounded"
                >
                  Save Step
                </button>
              </div>
            </form>
          )}

          {/* Steps List */}
          <div className="space-y-1.5">
            {currentTask.steps.map((step, idx) => {
              const isCurrent = currentTask.status === 'running' && currentTask.currentStepIndex === idx;
              return (
                <div
                  key={step.id}
                  className={`p-2.5 rounded border text-xs flex items-center justify-between transition-all ${
                    isCurrent
                      ? 'bg-cyan-950/40 border-cyan-400 text-white ring-1 ring-cyan-500/50 shadow-sm'
                      : 'bg-slate-950/40 border-slate-800/80 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <span className="font-mono text-[10px] text-slate-500 w-4">{idx + 1}.</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold uppercase ${
                      step.type === 'click' ? 'bg-cyan-950 text-cyan-400 border border-cyan-500/30' :
                      step.type === 'wait' ? 'bg-amber-950 text-amber-400 border border-amber-500/30' :
                      step.type === 'type' ? 'bg-purple-950 text-purple-400 border border-purple-500/30' :
                      'bg-slate-800 text-slate-400'
                    }`}>
                      {step.type}
                    </span>
                    <span className="font-medium truncate">{step.label}</span>
                    {step.targetSelector && (
                      <span className="text-[10px] font-mono text-slate-500 truncate max-w-[140px]">
                        [{step.targetSelector}]
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {isCurrent && (
                      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping mr-1" />
                    )}
                    {currentTask.steps.length > 1 && (
                      <button
                        onClick={() => handleDeleteStep(step.id)}
                        className="p-1 text-slate-500 hover:text-red-400 rounded transition-colors"
                        title="Delete step"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Execution Logs */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Live Bot Activity Logs ({currentTask.logs.length})
            </span>
            <button
              onClick={() => onUpdateTask({ ...currentTask, logs: [] })}
              className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors"
            >
              Clear Logs
            </button>
          </div>

          <div className="h-44 overflow-y-auto bg-slate-950 border border-slate-800 rounded p-2.5 space-y-1 font-mono text-[11px]">
            {currentTask.logs.length === 0 ? (
              <div className="text-slate-600 text-center py-6 font-sans">No activity logs recorded yet.</div>
            ) : (
              currentTask.logs.map((log) => {
                const timeStr = new Date(log.timestamp).toLocaleTimeString();
                return (
                  <div key={log.id} className="flex items-start gap-2 leading-tight">
                    <span className="text-slate-500 shrink-0">{timeStr}</span>
                    <span className={`shrink-0 ${
                      log.status === 'success' ? 'text-emerald-400' :
                      log.status === 'warn' ? 'text-amber-400' :
                      log.status === 'error' ? 'text-red-400' : 'text-cyan-400'
                    }`}>
                      [{log.status.toUpperCase()}]
                    </span>
                    <span className="text-slate-300 break-all">{log.message}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs text-slate-400">
        <span>Engine: Background Web Worker Timer</span>
        <button
          onClick={onClose}
          className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-medium transition-colors"
        >
          Close Drawer
        </button>
      </div>

    </div>
  );
};
