import {
  getPack,
  interpolatePack,
  type PackStep,
  type WorkflowPack,
} from '@vaneck/workflow-packs';
import type { ExecutorContext, RunResult } from './executor';

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runPackStep(
  step: PackStep,
  slots: Record<string, string>,
  ctx: ExecutorContext,
): Promise<string> {
  switch (step.action) {
    case 'launch': {
      const pkg = interpolatePack(step.packageName, slots);
      await ctx.bridge.launchApp(pkg);
      return `Pack launch ${pkg}`;
    }
    case 'openUrl': {
      const url = interpolatePack(step.url, slots);
      if (!ctx.bridge.openUrl) throw new Error('openUrl indisponible');
      await ctx.bridge.openUrl(url);
      return `Pack openUrl`;
    }
    case 'ussd': {
      const code = interpolatePack(step.code, slots);
      await ctx.bridge.dialUssd(code);
      return `Pack USSD ${code}`;
    }
    case 'confirm': {
      const summary = interpolatePack(step.summary, slots);
      const ok = await ctx.requestConfirmation(summary);
      if (!ok) throw new Error('cancelled');
      return 'Pack confirmé';
    }
    case 'sleep': {
      await sleep(step.ms);
      return `Pack sleep ${step.ms}`;
    }
    case 'waitFor': {
      const value = step.selector.value;
      const timeout = step.timeoutMs ?? 8000;
      if (ctx.bridge.waitForText) {
        const ok = await ctx.bridge.waitForText(value, timeout);
        if (!ok) throw new Error(`waitFor failed: ${value}`);
      } else {
        await sleep(Math.min(timeout, 1000));
      }
      return `Pack waitFor ${value}`;
    }
    case 'click': {
      const value = step.selector.value;
      if (ctx.bridge.findNodeByText) {
        const id = await ctx.bridge.findNodeByText(value, true);
        if (id) await ctx.bridge.performClick(id);
      }
      return `Pack click ${value}`;
    }
    case 'type': {
      const text = interpolatePack(step.text, slots);
      const value = step.selector.value;
      if (ctx.bridge.findNodeByText) {
        const id = await ctx.bridge.findNodeByText(value, true);
        if (id) await ctx.bridge.setText(id, text);
      }
      return `Pack type`;
    }
    default:
      return 'Pack step ignoré';
  }
}

export async function runWorkflowPack(
  packId: string,
  slots: Record<string, string>,
  ctx: ExecutorContext,
): Promise<RunResult> {
  const pack: WorkflowPack | undefined = getPack(packId);
  if (!pack) {
    return {
      ok: false,
      message: `Pack inconnu : ${packId}`,
      stepsCompleted: 0,
    };
  }

  let stepsCompleted = 0;
  try {
    for (let i = 0; i < pack.steps.length; i++) {
      const step = pack.steps[i];
      ctx.onStep?.(i, step.action, 'running');
      const detail = await runPackStep(step, slots, ctx);
      stepsCompleted++;
      ctx.onStep?.(i, step.action, 'succeeded', detail);
    }
    return {
      ok: true,
      message: `Pack « ${pack.id} » exécuté (${pack.description}).`,
      stepsCompleted,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    if (detail === 'cancelled') {
      return { ok: false, message: 'Action annulée.', stepsCompleted };
    }
    return {
      ok: false,
      message: `Pack échoué : ${detail}`,
      stepsCompleted,
    };
  }
}
