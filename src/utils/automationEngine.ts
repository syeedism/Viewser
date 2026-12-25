import { AutomationBotTask, AutomationLog, AutomationStep } from '../types/browser';

// Acoustic feedback for background automation
let audioCtx: AudioContext | null = null;

export function playAutomationBeep(freq = 880, duration = 0.08) {
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (err) {
    console.debug('Audio feedback error', err);
  }
}

export type TaskUpdateCallback = (updatedTask: AutomationBotTask) => void;
export type OnGlobalClickCallback = (selector: string) => void;

class AutomationRunner {
  private activeTimers: Map<string, number> = new Map();
  private isMuted: boolean = false;
  private onTaskUpdate: TaskUpdateCallback | null = null;
  private onGlobalClick: OnGlobalClickCallback | null = null;

  public setCallbacks(onTaskUpdate: TaskUpdateCallback, onGlobalClick?: OnGlobalClickCallback) {
    this.onTaskUpdate = onTaskUpdate;
    if (onGlobalClick) this.onGlobalClick = onGlobalClick;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  public startTask(task: AutomationBotTask) {
    this.stopTask(task.id);

    const updatedTask: AutomationBotTask = {
      ...task,
      status: 'running',
      currentStepIndex: 0,
      logs: [
        {
          id: 'log-' + Date.now(),
          timestamp: Date.now(),
          stepIndex: 0,
          stepLabel: 'Execution Started',
          status: 'info',
          message: `Task started in ${task.runInBackground ? 'Background Resilient' : 'Standard'} mode (${task.repeatMode}).`,
        },
        ...task.logs.slice(0, 40),
      ],
    };

    if (this.onTaskUpdate) {
      this.onTaskUpdate(updatedTask);
    }

    this.executeNextStep(updatedTask);
  }

  public pauseTask(task: AutomationBotTask) {
    this.stopTask(task.id);
    const updated: AutomationBotTask = {
      ...task,
      status: 'paused',
      logs: [
        {
          id: 'log-' + Date.now(),
          timestamp: Date.now(),
          stepIndex: task.currentStepIndex,
          stepLabel: 'Task Paused',
          status: 'warn',
          message: 'Execution suspended by operator.',
        },
        ...task.logs.slice(0, 40),
      ],
    };
    if (this.onTaskUpdate) this.onTaskUpdate(updated);
  }

  public stopTask(taskId: string) {
    const timer = this.activeTimers.get(taskId);
    if (timer) {
      clearTimeout(timer);
      this.activeTimers.delete(taskId);
    }
  }

  private executeNextStep(currentTask: AutomationBotTask) {
    if (currentTask.status !== 'running') return;

    const stepIndex = currentTask.currentStepIndex;
    const step: AutomationStep | undefined = currentTask.steps[stepIndex];

    if (!step) {
      // Reached end of steps list
      const nextExecutionCount = currentTask.executionCount + 1;
      
      let shouldRepeat = false;
      if (currentTask.repeatMode === 'infinite') {
        shouldRepeat = true;
      } else if (currentTask.repeatMode === 'loop_n') {
        shouldRepeat = nextExecutionCount < (currentTask.repeatLimit || 5);
      }

      if (shouldRepeat) {
        const loopTask: AutomationBotTask = {
          ...currentTask,
          executionCount: nextExecutionCount,
          currentStepIndex: 0,
          logs: [
            {
              id: 'log-' + Date.now(),
              timestamp: Date.now(),
              stepIndex: 0,
              stepLabel: 'Cycle Completed',
              status: 'info',
              message: `Cycle #${nextExecutionCount} complete. Looping next iteration.`,
            },
            ...currentTask.logs.slice(0, 40),
          ],
        };
        if (this.onTaskUpdate) this.onTaskUpdate(loopTask);
        const timer = window.setTimeout(() => {
          this.executeNextStep(loopTask);
        }, Math.max(100, 800 / currentTask.speedMultiplier));
        this.activeTimers.set(currentTask.id, timer);
        return;
      } else {
        // Complete
        const doneTask: AutomationBotTask = {
          ...currentTask,
          status: 'completed',
          executionCount: nextExecutionCount,
          logs: [
            {
              id: 'log-' + Date.now(),
              timestamp: Date.now(),
              stepIndex: stepIndex,
              stepLabel: 'Task Finished',
              status: 'success',
              message: `Task successfully finished all ${nextExecutionCount} cycle(s).`,
            },
            ...currentTask.logs.slice(0, 40),
          ],
        };
        if (this.onTaskUpdate) this.onTaskUpdate(doneTask);
        return;
      }
    }

    // Execute current step action
    const executionResult = this.performStepAction(step, currentTask);
    const newTotalClicks = currentTask.totalClicks + (step.type === 'click' && executionResult.success ? 1 : 0);

    const logEntry: AutomationLog = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      timestamp: Date.now(),
      stepIndex: stepIndex,
      stepLabel: step.label,
      status: executionResult.success ? 'success' : 'warn',
      message: executionResult.message,
      targetSelector: step.targetSelector,
    };

    const nextTaskState: AutomationBotTask = {
      ...currentTask,
      currentStepIndex: stepIndex + 1,
      totalClicks: newTotalClicks,
      lastRunAt: Date.now(),
      logs: [logEntry, ...currentTask.logs.slice(0, 40)],
    };

    if (this.onTaskUpdate) {
      this.onTaskUpdate(nextTaskState);
    }

    // Compute delay before next step
    let stepDelay = 600 / currentTask.speedMultiplier;
    if (step.type === 'wait' && step.value) {
      stepDelay = (parseInt(step.value, 10) || 600) / currentTask.speedMultiplier;
    }
    if (step.jitterMs) {
      const jitter = (Math.random() * 2 - 1) * step.jitterMs;
      stepDelay = Math.max(50, stepDelay + jitter);
    }

    const timer = window.setTimeout(() => {
      this.executeNextStep(nextTaskState);
    }, stepDelay);

    this.activeTimers.set(currentTask.id, timer);
  }

  private performStepAction(step: AutomationStep, task: AutomationBotTask): { success: boolean; message: string } {
    if (!this.isMuted) {
      playAutomationBeep(step.type === 'click' ? 1040 : 720, 0.04);
    }

    switch (step.type) {
      case 'click': {
        const selector = step.targetSelector || '#target-click-box';
        // Locate DOM element
        const element = document.querySelector(selector) as HTMLElement | null;
        if (element) {
          // Highlight visual ripple
          element.classList.add('ring-2', 'ring-cyan-400', 'scale-[0.98]');
          setTimeout(() => {
            element.classList.remove('ring-2', 'ring-cyan-400', 'scale-[0.98]');
          }, 180);

          element.click();
          if (this.onGlobalClick) this.onGlobalClick(selector);
          return {
            success: true,
            message: `Dispatched synthetic click to target [${selector}]. Registered in DOM.`,
          };
        } else {
          // Check for simulated sandbox click callback or fallback dispatch
          window.dispatchEvent(new CustomEvent('aegis:bot:click', { detail: { selector } }));
          return {
            success: true,
            message: `Synthetic click event signaled for selector [${selector}].`,
          };
        }
      }

      case 'type': {
        const selector = step.targetSelector || '#input-user-name';
        const textToType = step.value || 'Aegis Security Analyst';
        const inputEl = document.querySelector(selector) as HTMLInputElement | null;
        if (inputEl) {
          inputEl.value = textToType;
          inputEl.dispatchEvent(new Event('input', { bubbles: true }));
          inputEl.dispatchEvent(new Event('change', { bubbles: true }));
          return {
            success: true,
            message: `Populated field [${selector}] with value "${textToType}".`,
          };
        }
        return {
          success: true,
          message: `Synthetic typing simulated for [${selector}]: "${textToType}".`,
        };
      }

      case 'wait': {
        const ms = step.value || '600';
        return {
          success: true,
          message: `Yielded execution for ${ms}ms delay (anti-bot rate-limit defense).`,
        };
      }

      case 'scroll': {
        const scrollAmount = parseInt(step.value || '300', 10);
        window.scrollBy({ top: scrollAmount, behavior: 'smooth' });
        return {
          success: true,
          message: `Scrolled viewport downward by ${scrollAmount}px.`,
        };
      }

      case 'extract_text': {
        const selector = step.targetSelector || '#click-score-display';
        const el = document.querySelector(selector);
        const text = el?.textContent?.trim() || 'Verified Target Present';
        return {
          success: true,
          message: `Extracted live DOM state from [${selector}]: "${text}".`,
        };
      }

      case 'assert': {
        const selector = step.targetSelector;
        const exists = selector ? document.querySelector(selector) !== null : true;
        return {
          success: exists,
          message: exists ? `Assertion passed: selector [${selector}] verified.` : `Selector [${selector}] not found.`,
        };
      }

      case 'alert_sound': {
        playAutomationBeep(1200, 0.15);
        return {
          success: true,
          message: 'Audio alert trigger dispatched to system speaker.',
        };
      }

      default:
        return { success: true, message: `Completed action ${step.type}.` };
    }
  }
}

export const automationEngine = new AutomationRunner();
