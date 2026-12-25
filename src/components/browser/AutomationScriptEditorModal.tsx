import React, { useState, useEffect } from 'react';
import { AutomationBotTask, AutomationStep, StepActionType } from '../../types/browser';
import { 
  Bot, Save, Plus, Trash2, ArrowUp, ArrowDown, Copy, 
  Code, Settings2, Play, Globe, Clock, Layers, Sparkles, 
  X, Check, AlertCircle, Volume2, MousePointer, Type, 
  Eye, RefreshCw, Download, Upload, Zap
} from 'lucide-react';

interface AutomationScriptEditorModalProps {
  task: AutomationBotTask | null; // null if creating a new task from scratch
  currentTabUrl: string;
  onSaveTask: (savedTask: AutomationBotTask, runImmediately?: boolean) => void;
  onDeleteTask?: (taskId: string) => void;
  onClose: () => void;
}

export const AutomationScriptEditorModal: React.FC<AutomationScriptEditorModalProps> = ({
  task,
  currentTabUrl,
  onSaveTask,
  onDeleteTask,
  onClose,
}) => {
  const isEditing = !!task;

  // Tabs: 'builder' | 'triggers' | 'json'
  const [activeTab, setActiveTab] = useState<'builder' | 'triggers' | 'json'>('builder');

  // Script Metadata State
  const [title, setTitle] = useState(task?.title || 'Custom Click & Action Sequence');
  const [description, setDescription] = useState(
    task?.description || 'Automated sequence of clicks, typing, and wait delays for target site.'
  );
  const [targetDomain, setTargetDomain] = useState(task?.targetDomain || (currentTabUrl || 'aegis://test-sandbox'));
  const [trigger, setTrigger] = useState<'manual' | 'interval' | 'page_load'>(task?.trigger || 'manual');
  const [intervalSeconds, setIntervalSeconds] = useState(task?.intervalSeconds || 3);
  const [repeatMode, setRepeatMode] = useState<'once' | 'loop_n' | 'infinite'>(task?.repeatMode || 'infinite');
  const [repeatLimit, setRepeatLimit] = useState(task?.repeatLimit || 50);
  const [speedMultiplier, setSpeedMultiplier] = useState(task?.speedMultiplier || 1);
  const [runInBackground, setRunInBackground] = useState(task ? task.runInBackground : true);

  // Steps State
  const [steps, setSteps] = useState<AutomationStep[]>(
    task?.steps ? JSON.parse(JSON.stringify(task.steps)) : [
      {
        id: 'step-1',
        type: 'wait',
        label: 'Delay before action cycle',
        value: '500',
        jitterMs: 50,
      },
      {
        id: 'step-2',
        type: 'click',
        label: 'Click Primary Target Button',
        targetSelector: '#target-click-box',
        jitterMs: 25,
      },
    ]
  );

  // Raw JSON state for the code editor
  const [jsonCode, setJsonCode] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Synchronize JSON tab when switching
  useEffect(() => {
    if (activeTab === 'json') {
      const exportObj = {
        title,
        description,
        targetDomain,
        trigger,
        intervalSeconds,
        repeatMode,
        repeatLimit,
        speedMultiplier,
        runInBackground,
        steps,
      };
      setJsonCode(JSON.stringify(exportObj, null, 2));
      setJsonError(null);
    }
  }, [activeTab]);

  // Handle JSON Import / Update
  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonCode);
      if (parsed.title) setTitle(parsed.title);
      if (parsed.description) setDescription(parsed.description);
      if (parsed.targetDomain) setTargetDomain(parsed.targetDomain);
      if (parsed.trigger) setTrigger(parsed.trigger);
      if (parsed.intervalSeconds) setIntervalSeconds(parsed.intervalSeconds);
      if (parsed.repeatMode) setRepeatMode(parsed.repeatMode);
      if (parsed.repeatLimit) setRepeatLimit(parsed.repeatLimit);
      if (parsed.speedMultiplier) setSpeedMultiplier(parsed.speedMultiplier);
      if (typeof parsed.runInBackground === 'boolean') setRunInBackground(parsed.runInBackground);
      if (Array.isArray(parsed.steps)) setSteps(parsed.steps);
      setJsonError(null);
      setActiveTab('builder');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setJsonError('Invalid JSON format: ' + message);
    }
  };

  // Step Management
  const handleAddStep = (type: StepActionType) => {
    const newStepId = 'step-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5);
    let defaultStep: AutomationStep = {
      id: newStepId,
      type,
      label: `Perform ${type.toUpperCase()}`,
    };

    switch (type) {
      case 'click':
        defaultStep = {
          ...defaultStep,
          label: 'Click Element',
          targetSelector: '#target-click-box',
          jitterMs: 30,
        };
        break;
      case 'type':
        defaultStep = {
          ...defaultStep,
          label: 'Type Text Value',
          targetSelector: '#input-user-name',
          value: 'Sample Automated Input',
        };
        break;
      case 'wait':
        defaultStep = {
          ...defaultStep,
          label: 'Wait Delay',
          value: '500',
          jitterMs: 100,
        };
        break;
      case 'scroll':
        defaultStep = {
          ...defaultStep,
          label: 'Scroll Downward',
          value: '350',
        };
        break;
      case 'extract_text':
        defaultStep = {
          ...defaultStep,
          label: 'Extract DOM Text Content',
          targetSelector: '#click-score-display',
        };
        break;
      case 'alert_sound':
        defaultStep = {
          ...defaultStep,
          label: 'Play Alert Chime',
          value: '1040',
        };
        break;
      case 'run_script':
        defaultStep = {
          ...defaultStep,
          label: 'Execute Inline JavaScript',
          value: `console.log('[Bot Action] Step executed at ' + new Date().toLocaleTimeString());`,
        };
        break;
      case 'assert':
        defaultStep = {
          ...defaultStep,
          label: 'Verify Element Exists',
          targetSelector: '#target-click-box',
        };
        break;
    }

    setSteps([...steps, defaultStep]);
  };

  const handleUpdateStep = (index: number, updates: Partial<AutomationStep>) => {
    setSteps(prev => {
      const next = [...prev];
      next[index] = { ...next[index], ...updates };
      return next;
    });
  };

  const handleDeleteStep = (index: number) => {
    if (steps.length <= 1) {
      setValidationError('A script must contain at least one action step.');
      return;
    }
    setSteps(steps.filter((_, i) => i !== index));
    setValidationError(null);
  };

  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    const next = [...steps];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setSteps(next);
  };

  const handleDuplicateStep = (index: number) => {
    const item = steps[index];
    const duplicate: AutomationStep = {
      ...item,
      id: 'step-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
      label: item.label + ' (Copy)',
    };
    const next = [...steps];
    next.splice(index + 1, 0, duplicate);
    setSteps(next);
  };

  // Quick Selector Presets
  const applySelectorPreset = (stepIdx: number, selector: string) => {
    handleUpdateStep(stepIdx, { targetSelector: selector });
  };

  // Save Task
  const handleSave = (runImmediately = false) => {
    if (!title.trim()) {
      setValidationError('Please specify a title for this automation script.');
      return;
    }
    if (steps.length === 0) {
      setValidationError('Please add at least one execution step.');
      return;
    }

    const savedTask: AutomationBotTask = {
      id: task?.id || 'task-custom-' + Date.now(),
      title: title.trim(),
      description: description.trim(),
      targetDomain: targetDomain.trim() || '*',
      trigger,
      intervalSeconds: trigger === 'interval' ? Number(intervalSeconds) || 3 : undefined,
      status: task?.status || 'idle',
      runInBackground,
      speedMultiplier,
      repeatMode,
      repeatLimit: repeatMode === 'loop_n' ? Number(repeatLimit) || 10 : undefined,
      currentStepIndex: 0,
      executionCount: task?.executionCount || 0,
      totalClicks: task?.totalClicks || 0,
      steps,
      logs: task?.logs || [
        {
          id: 'log-saved-' + Date.now(),
          timestamp: Date.now(),
          stepIndex: 0,
          stepLabel: 'Script Saved',
          status: 'info',
          message: `Saved script with ${steps.length} sequential steps for domain [${targetDomain}].`,
        },
      ],
    };

    setSaveSuccess(true);
    setTimeout(() => {
      onSaveTask(savedTask, runImmediately);
      onClose();
    }, 400);
  };

  // Export JSON file download
  const handleExportJson = () => {
    const exportObj = {
      title,
      description,
      targetDomain,
      trigger,
      intervalSeconds,
      repeatMode,
      repeatLimit,
      speedMultiplier,
      runInBackground,
      steps,
      exportedAt: new Date().toISOString(),
      schema: 'Aegis-Automation-Bot-v1',
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_script.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-slate-100">
                  {isEditing ? 'Edit Automation Script' : 'Create Automation Script'}
                </h3>
                <span className="text-xs px-2 py-0.5 rounded font-mono font-medium bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                  {steps.length} STEPS
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Define precise sequences of clicks, typing, waits, and assertions for any website.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportJson}
              title="Export script as JSON file"
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1.5 transition-colors border border-slate-700"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Export JSON</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Switcher & Quick Metadata Bar */}
        <div className="px-6 border-b border-slate-800 bg-slate-950/40 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs font-medium">
            <button
              onClick={() => setActiveTab('builder')}
              className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'builder'
                  ? 'border-cyan-400 text-cyan-300 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Sequence Builder ({steps.length})
            </button>
            <button
              onClick={() => setActiveTab('triggers')}
              className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'triggers'
                  ? 'border-cyan-400 text-cyan-300 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              Target Website & Triggers
            </button>
            <button
              onClick={() => setActiveTab('json')}
              className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'json'
                  ? 'border-cyan-400 text-cyan-300 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              JSON Manifest Code
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs py-2 font-mono text-slate-400">
            <span>Target:</span>
            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-300 font-semibold truncate max-w-[200px]">
              {targetDomain}
            </span>
          </div>
        </div>

        {/* Validation Warning Alert */}
        {validationError && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-xs text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          
          {/* TAB 1: SEQUENCE BUILDER */}
          {activeTab === 'builder' && (
            <div className="space-y-6">
              
              {/* Script Title & Description Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Script Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setValidationError(null);
                    }}
                    placeholder="e.g. Perpetual Button Spammer & Reward Harvester"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 font-medium focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Target Website Rule *
                  </label>
                  <input
                    type="text"
                    required
                    value={targetDomain}
                    onChange={(e) => setTargetDomain(e.target.value)}
                    placeholder="e.g. aegis://test-sandbox or *"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-cyan-300 font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Action Buttons to Add Step */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Insert Execution Step
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Steps execute in top-to-bottom sequence
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleAddStep('click')}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <MousePointer className="w-3.5 h-3.5 text-cyan-400" />
                    + Click Element
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddStep('type')}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-purple-300 border border-purple-500/30 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <Type className="w-3.5 h-3.5 text-purple-400" />
                    + Type Text
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddStep('wait')}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/30 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    + Wait / Sleep Delay
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddStep('scroll')}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-blue-300 border border-blue-500/30 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowDown className="w-3.5 h-3.5 text-blue-400" />
                    + Scroll Viewport
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddStep('extract_text')}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/30 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    + Read DOM Text
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddStep('alert_sound')}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-pink-300 border border-pink-500/30 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-pink-400" />
                    + Audio Chime
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddStep('run_script')}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-indigo-500/30 rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <Code className="w-3.5 h-3.5 text-indigo-400" />
                    + JavaScript Code
                  </button>
                </div>
              </div>

              {/* Step Sequence Cards */}
              <div className="space-y-3">
                {steps.map((step, idx) => {
                  return (
                    <div
                      key={step.id}
                      className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700/80 transition-all space-y-3"
                    >
                      {/* Step Header */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-900 border border-slate-800 font-mono text-xs font-semibold text-slate-300">
                            {idx + 1}
                          </span>

                          <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold uppercase ${
                            step.type === 'click' ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/30' :
                            step.type === 'type' ? 'bg-purple-950 text-purple-300 border border-purple-500/30' :
                            step.type === 'wait' ? 'bg-amber-950 text-amber-300 border border-amber-500/30' :
                            step.type === 'scroll' ? 'bg-blue-950 text-blue-300 border border-blue-500/30' :
                            step.type === 'extract_text' ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30' :
                            step.type === 'alert_sound' ? 'bg-pink-950 text-pink-300 border border-pink-500/30' :
                            'bg-slate-800 text-slate-300'
                          }`}>
                            {step.type}
                          </span>

                          <input
                            type="text"
                            value={step.label}
                            onChange={(e) => handleUpdateStep(idx, { label: e.target.value })}
                            placeholder="Step description or label"
                            className="bg-transparent text-xs font-semibold text-slate-200 border-b border-transparent hover:border-slate-700 focus:border-cyan-500 focus:outline-none px-1 py-0.5 w-64"
                          />
                        </div>

                        {/* Step Reorder & Action Buttons */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveStep(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-500 transition-colors"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveStep(idx, 'down')}
                            disabled={idx === steps.length - 1}
                            className="p-1 text-slate-500 hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-500 transition-colors"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateStep(idx)}
                            className="p-1 text-slate-500 hover:text-cyan-400 transition-colors ml-1"
                            title="Duplicate Step"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStep(idx)}
                            className="p-1 text-slate-500 hover:text-red-400 transition-colors ml-1"
                            title="Delete Step"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Step Configuration Fields */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
                        
                        {/* Selector Field (for click, type, extract, assert) */}
                        {(step.type === 'click' || step.type === 'type' || step.type === 'extract_text' || step.type === 'assert') && (
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400 font-medium flex items-center justify-between">
                              <span>Target CSS Selector *</span>
                              <span className="text-[10px] text-slate-500">e.g. #id, .class, button</span>
                            </label>
                            <input
                              type="text"
                              value={step.targetSelector || ''}
                              onChange={(e) => handleUpdateStep(idx, { targetSelector: e.target.value })}
                              placeholder="#target-click-box"
                              className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-cyan-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                            />
                            
                            {/* Preset Quick Chips */}
                            <div className="flex flex-wrap gap-1 pt-1">
                              {['#target-click-box', '#input-user-name', '#input-user-email', '#btn-submit-registration', '#live-asset-price'].map(preset => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => applySelectorPreset(idx, preset)}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-cyan-300 border border-slate-800 font-mono transition-colors"
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Value Field (for type, wait, scroll, run_script) */}
                        {(step.type === 'type' || step.type === 'wait' || step.type === 'scroll' || step.type === 'run_script') && (
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400 font-medium">
                              {step.type === 'type' ? 'Text to Type *' :
                               step.type === 'wait' ? 'Delay Duration (Milliseconds) *' :
                               step.type === 'scroll' ? 'Scroll Distance (Pixels) *' : 'JavaScript Code to Execute *'}
                            </label>
                            {step.type === 'run_script' ? (
                              <textarea
                                rows={2}
                                value={step.value || ''}
                                onChange={(e) => handleUpdateStep(idx, { value: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-800 rounded p-2 text-indigo-300 font-mono text-xs focus:outline-none focus:border-indigo-500"
                              />
                            ) : (
                              <input
                                type="text"
                                value={step.value || ''}
                                onChange={(e) => handleUpdateStep(idx, { value: e.target.value })}
                                placeholder={step.type === 'wait' ? '600' : step.type === 'scroll' ? '400' : 'Input text'}
                                className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
                              />
                            )}
                          </div>
                        )}

                        {/* Random Jitter Field (Anti-Bot variance) */}
                        {(step.type === 'click' || step.type === 'wait') && (
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400 font-medium flex items-center justify-between">
                              <span>Human-Like Timing Jitter (±ms)</span>
                              <span className="text-[10px] text-slate-500">Evades anti-bot detection</span>
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="500"
                              value={step.jitterMs || 0}
                              onChange={(e) => handleUpdateStep(idx, { jitterMs: parseInt(e.target.value, 10) || 0 })}
                              className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
                            />
                          </div>
                        )}

                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {/* TAB 2: TARGET WEBSITE & TRIGGERS */}
          {activeTab === 'triggers' && (
            <div className="space-y-6">
              
              {/* Target Domain Presets */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                <label className="text-xs font-semibold text-slate-300 block">
                  Target Website Scope
                </label>
                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    { label: 'Current Tab', val: currentTabUrl || 'aegis://test-sandbox' },
                    { label: 'Sandbox Target (aegis://test-sandbox)', val: 'aegis://test-sandbox' },
                    { label: 'Crypto Market (crypto-market.live)', val: 'https://crypto-market.live' },
                    { label: 'Hacker News (news.ycombinator.com)', val: 'https://news.ycombinator.com' },
                    { label: 'Wildcard * (All Websites)', val: '*' },
                  ].map((preset) => (
                    <button
                      key={preset.val}
                      type="button"
                      onClick={() => setTargetDomain(preset.val)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                        targetDomain === preset.val
                          ? 'bg-cyan-950/80 border-cyan-500/50 text-cyan-300 font-semibold'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={targetDomain}
                  onChange={(e) => setTargetDomain(e.target.value)}
                  placeholder="https://specific-website.com"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-cyan-300 font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Execution Trigger Mode */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    id: 'manual',
                    title: 'Manual Launch',
                    desc: 'Operator initiates via Bot Studio button or shortcut.',
                  },
                  {
                    id: 'page_load',
                    title: 'On Website Load',
                    desc: 'Triggers immediately when target website loads in tab.',
                  },
                  {
                    id: 'interval',
                    title: 'Recurring Interval',
                    desc: 'Repeats cycle every X seconds automatically.',
                  },
                ].map((trig) => (
                  <div
                    key={trig.id}
                    onClick={() => setTrigger(trig.id as 'manual' | 'interval' | 'page_load')}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      trigger === trig.id
                        ? 'bg-cyan-950/30 border-cyan-500/60 ring-1 ring-cyan-500/40 text-white'
                        : 'bg-slate-950/40 border-slate-800 hover:border-slate-700 text-slate-400'
                    }`}
                  >
                    <div className="font-semibold text-xs text-slate-200">{trig.title}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{trig.desc}</div>
                  </div>
                ))}
              </div>

              {trigger === 'interval' && (
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">Interval Frequency (Seconds):</span>
                  <input
                    type="number"
                    min="1"
                    max="3600"
                    value={intervalSeconds}
                    onChange={(e) => setIntervalSeconds(parseInt(e.target.value, 10) || 3)}
                    className="w-24 bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-slate-200 font-mono text-center"
                  />
                </div>
              )}

              {/* Repeat Mode & Limits */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3 text-xs">
                <span className="font-semibold text-slate-300 block">Cycle Repetition Policy</span>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'infinite', label: 'Infinite Loop (Continuous)' },
                    { id: 'loop_n', label: 'Loop N Cycles' },
                    { id: 'once', label: 'Run Single Cycle' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setRepeatMode(mode.id as 'once' | 'loop_n' | 'infinite')}
                      className={`p-3 rounded-lg border text-left font-medium transition-colors ${
                        repeatMode === mode.id
                          ? 'bg-cyan-950/60 border-cyan-500 text-cyan-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                {repeatMode === 'loop_n' && (
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-slate-400">Total cycle iterations limit:</span>
                    <input
                      type="number"
                      min="1"
                      max="10000"
                      value={repeatLimit}
                      onChange={(e) => setRepeatLimit(parseInt(e.target.value, 10) || 50)}
                      className="w-28 bg-slate-900 border border-slate-800 rounded px-2 py-1 font-mono text-center text-slate-200"
                    />
                  </div>
                )}
              </div>

              {/* Speed Multiplier & Background Persistence */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                
                {/* Speed Multiplier */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <span className="font-semibold text-slate-300 block">Execution Speed Multiplier</span>
                  <div className="flex items-center gap-2">
                    {[0.5, 1, 2, 5, 10].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setSpeedMultiplier(spd)}
                        className={`flex-1 py-1.5 rounded font-mono font-medium transition-colors ${
                          speedMultiplier === spd
                            ? 'bg-cyan-600 text-white font-bold'
                            : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500">Accelerates step delays and intervals proportionally.</p>
                </div>

                {/* Run In Background Checkbox */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-300">Background Window Resilience</span>
                    <input
                      type="checkbox"
                      checked={runInBackground}
                      onChange={(e) => setRunInBackground(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-0"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Keeps the automation bot executing reliably via Web Worker timers even when Aegis Browser is minimized or tab focus is lost.
                  </p>
                </div>

              </div>

            </div>
          )}

          {/* TAB 3: JSON MANIFEST CODE EDITOR */}
          {activeTab === 'json' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  Edit the raw JSON definition of this automation script.
                </span>
                <button
                  type="button"
                  onClick={handleApplyJson}
                  className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-semibold transition-colors"
                >
                  Validate & Apply to Builder
                </button>
              </div>

              {jsonError && (
                <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-xs text-red-300 font-mono">
                  {jsonError}
                </div>
              )}

              <textarea
                rows={16}
                value={jsonCode}
                onChange={(e) => setJsonCode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-cyan-300 focus:outline-none focus:border-cyan-500 leading-relaxed"
                spellCheck={false}
              />
            </div>
          )}

        </div>

        {/* Bottom Actions Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/90 flex flex-wrap items-center justify-between gap-3 text-xs">
          
          <div>
            {isEditing && onDeleteTask && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Delete this automation script?')) {
                    onDeleteTask(task.id);
                    onClose();
                  }
                }}
                className="text-red-400 hover:text-red-300 flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Script
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => handleSave(false)}
              className={`px-5 py-2 rounded-lg font-semibold text-white transition-all flex items-center gap-1.5 shadow-sm ${
                saveSuccess ? 'bg-emerald-600' : 'bg-cyan-600 hover:bg-cyan-500'
              }`}
            >
              {saveSuccess ? (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  Saved!
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Script
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSave(true)}
              className="px-5 py-2 rounded-lg font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-all flex items-center gap-1.5 shadow-sm"
              title="Save script and start running immediately"
            >
              <Zap className="w-4 h-4 fill-current" />
              Save & Run Now
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
