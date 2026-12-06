import { applyActivity, finishPendingTools } from './activity.js';

// One active turn per reader. Keep its baseline out of the public JSON snapshot.
const activeTurns = new WeakMap();

/** All retained data is display metadata; message and tool output bodies are discarded. */
export function createState() {
  return {
    session: {
      id: null, cwd: null, model: null, effort: null, provider: null,
      cliVersion: null, startedAt: null, updatedAt: null, endedAt: null, lastReplyAt: null,
      name: null, mode: null, personality: null,
      status: 'idle', source: null, path: null,
      approvalPolicy: null, approvalsReviewer: null,
    },
    context: { usedTokens: null, windowTokens: null, percent: null, updatedAt: null },
    tokens: { input: null, cached: null, output: null, reasoning: null, total: null },
    lastTurn: null,
    hostMemory: null,
    environment: { instructionReads: 0, mcpReady: null, hookRuns: 0 },
    rateLimits: { primary: null, secondary: null, planType: null, updatedAt: null },
    tools: [],
    agents: [],
    skills: [],
    plugins: [],
    plan: [],
    compactions: 0,
    diagnostics: { malformedLines: 0, oversizedLines: 0 },
    git: null,
  };
}

export const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export const count = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
export const shortText = (value, max = 180) =>
  typeof value === 'string' ? value.replace(/\s+/gu, ' ').trim().slice(0, max) : null;
export function timestamp(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const result = typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(result) && result >= 0 ? result : null;
}

function updateApprovals(state, payload) {
  if ('approval_policy' in payload) {
    const value = payload.approval_policy;
    const granular = isObject(value) && isObject(value.granular)
      && ['sandbox_approval', 'rules', 'mcp_elicitations'].every(key => typeof value.granular[key] === 'boolean');
    state.session.approvalPolicy = ['untrusted', 'on-request', 'on-failure', 'never'].includes(value)
      ? value : granular ? 'granular' : null;
  }
  if ('approvals_reviewer' in payload) {
    state.session.approvalsReviewer = ['user', 'auto_review', 'guardian_subagent'].includes(payload.approvals_reviewer)
      ? payload.approvals_reviewer : null;
  }
}

function updateContext(state, usage, window, now) {
  if (window !== undefined) state.context.windowTokens = count(window) > 0 ? window : null;
  if (isObject(usage)) {
    state.context.usedTokens = count(usage.total_tokens);
    state.context.updatedAt = now;
  }
  const { usedTokens, windowTokens } = state.context;
  state.context.percent = usedTokens !== null && windowTokens > 0
    ? Math.min(100, usedTokens / windowTokens * 100)
    : null;
}

function matchesTurn(turn, id) {
  return !turn?.id || !id || turn.id === id;
}

function updateTokens(state, usage, turnUsage, turnId) {
  const turn = activeTurns.get(state);
  const matches = turn && matchesTurn(turn, turnId);
  if (isObject(usage)) {
    state.tokens = {
      input: count(usage.input_tokens), cached: count(usage.cached_input_tokens),
      output: count(usage.output_tokens), reasoning: count(usage.reasoning_output_tokens),
      total: count(usage.total_tokens),
    };
    if (matches) turn.latest = state.tokens;
  }
  if (matches && isObject(turnUsage)) {
    turn.reported = { total: count(turnUsage.total_tokens), output: count(turnUsage.output_tokens) };
  }
}

function difference(end, start) {
  return count(end) !== null && count(start) !== null && end >= start ? end - start : null;
}

function finishTurn(state, payload, now) {
  const turn = activeTurns.get(state);
  const delta = key => turn?.reported?.[key] ?? difference(turn?.latest?.[key], turn?.baseline[key]);
  state.lastTurn = {
    totalTokens: delta('total'), outputTokens: delta('output'),
    durationMs: count(payload.duration_ms) ?? difference(now, turn?.start),
  };
  if (!turn?.sawFinalReply && typeof payload.last_agent_message === 'string' && payload.last_agent_message.trim()) {
    recordReply(state, now);
  }
  activeTurns.delete(state);
}

function recordReply(state, now, phase) {
  if (now === null) return;
  state.session.lastReplyAt = Math.max(now, state.session.lastReplyAt ?? 0);
  const turn = activeTurns.get(state);
  if (turn && phase === 'final_answer') turn.sawFinalReply = true;
}

function updateMode(state, mode) {
  if (mode !== undefined) state.session.mode = ['plan', 'default'].includes(mode) ? mode : null;
}

function applySettings(state, settings) {
  if (!isObject(settings)) return;
  const nested = settings.collaboration_mode?.settings;
  const model = Object.hasOwn(settings, 'model') ? settings.model : nested?.model;
  if (typeof model === 'string' && model.trim()) state.session.model = shortText(model, 100);
  const effort = Object.hasOwn(settings, 'reasoning_effort') ? settings.reasoning_effort
    : Object.hasOwn(settings, 'effort') ? settings.effort : nested?.reasoning_effort;
  if (effort !== undefined) state.session.effort = shortText(effort, 24);
  updateMode(state, settings.collaboration_mode?.mode);
  if ('personality' in settings) {
    state.session.personality = ['none', 'friendly', 'pragmatic'].includes(settings.personality) ? settings.personality : null;
  }
  updateApprovals(state, settings);
}

function limitWindow(window) {
  if (!isObject(window) || count(window.used_percent) === null) return null;
  return {
    usedPercent: Math.min(100, window.used_percent),
    windowMinutes: count(window.window_minutes),
    resetsAt: count(window.resets_at),
  };
}

function updateLimits(state, limits, now) {
  if (!isObject(limits)) return;
  state.rateLimits = {
    primary: limitWindow(limits.primary),
    secondary: limitWindow(limits.secondary),
    planType: shortText(limits.plan_type, 32),
    updatedAt: now,
  };
}

function compact(state, now) {
  state.compactions++;
  state.context.usedTokens = null;
  state.context.percent = null;
  state.context.updatedAt = now;
}

export function replacePlan(state, plan) {
  if (!Array.isArray(plan)) return;
  state.plan = plan.filter(item => isObject(item) && typeof item.step === 'string'
    && ['pending', 'in_progress', 'completed'].includes(item.status))
    .slice(0, 100)
    .map(item => ({ step: shortText(item.step, 240), status: item.status }));
}

/** Reduce one Codex rollout record in place. Unknown versions/records are ignored. */
export function applyRecord(state, record) {
  if (!isObject(record) || !isObject(record.payload)) return state;
  const payload = record.payload;
  const now = timestamp(record.timestamp);
  if (now !== null) state.session.updatedAt = now;
  switch (record.type) {
    case 'session_meta':
      Object.assign(state.session, {
        id: shortText(payload.id ?? payload.session_id, 128),
        cwd: typeof payload.cwd === 'string' ? payload.cwd : null,
        provider: shortText(payload.model_provider, 80),
        cliVersion: shortText(payload.cli_version, 40),
        startedAt: timestamp(payload.timestamp) ?? now,
        source: typeof payload.source === 'string' ? shortText(payload.source, 40)
          : isObject(payload.source) && 'subagent' in payload.source ? 'subagent' : null,
      });
      break;
    case 'turn_context':
      if (typeof payload.cwd === 'string') state.session.cwd = payload.cwd;
      applySettings(state, payload);
      break;
    case 'token_usage_record':
      updateContext(state, payload.usage, undefined, now);
      updateTokens(state, payload.thread_token_usage, payload.turn_token_usage, payload.turn_id);
      break;
    case 'compacted':
      compact(state, now);
      break;
    case 'response_item':
      if (payload.type === 'message' && payload.role === 'assistant' && Array.isArray(payload.content)
        && payload.content.some(item => item?.type === 'output_text' && typeof item.text === 'string' && item.text.trim())) {
        recordReply(state, now, payload.phase);
      }
      applyActivity(state, payload, now);
      break;
    case 'event_msg':
      switch (payload.type) {
        case 'agent_message':
          if (typeof payload.message === 'string' && payload.message.trim()) recordReply(state, now, payload.phase);
          break;
        case 'item_completed':
          if (payload.item?.type === 'AgentMessage') {
            recordReply(state, count(payload.completed_at_ms) ?? now, payload.item.phase);
          }
          break;
        case 'session_configured':
          applySettings(state, payload);
          if ('thread_name' in payload) state.session.name = shortText(payload.thread_name, 100);
          break;
        case 'thread_name_updated':
          if ('thread_name' in payload) state.session.name = shortText(payload.thread_name, 100);
          break;
        case 'thread_settings_applied':
          if (!payload.thread_id || !state.session.id || payload.thread_id === state.session.id) {
            applySettings(state, payload.thread_settings);
          }
          break;
        case 'mcp_startup_complete':
          state.environment.mcpReady = Array.isArray(payload.ready) && payload.ready.every(name => typeof name === 'string' && name)
            ? new Set(payload.ready).size : null;
          break;
        case 'hook_completed':
          if (typeof payload.run?.id === 'string' && payload.run.id
            && ['completed', 'failed', 'blocked', 'stopped'].includes(payload.run.status)) state.environment.hookRuns++;
          break;
        case 'token_count':
          if (isObject(payload.info)) {
            updateContext(state, payload.info.last_token_usage, payload.info.model_context_window, now);
            updateTokens(state, payload.info.total_token_usage);
          }
          updateLimits(state, payload.rate_limits, now);
          break;
        case 'task_started':
        case 'turn_started':
          activeTurns.set(state, { id: shortText(payload.turn_id, 128), start: now, baseline: state.tokens });
          state.session.endedAt = null;
          updateMode(state, payload.collaboration_mode_kind);
          finishPendingTools(state, 'interrupted', now, true);
          state.session.status = 'working';
          state.plan = [];
          updateContext(state, null, payload.model_context_window, now);
          break;
        case 'task_complete':
        case 'turn_complete':
          if (!matchesTurn(activeTurns.get(state), payload.turn_id)) break;
          finishTurn(state, payload, now);
          state.session.status = 'complete';
          state.session.endedAt = now;
          // An absent tool result cannot prove success.
          finishPendingTools(state, 'interrupted', now, true);
          break;
        case 'turn_aborted':
          if (!matchesTurn(activeTurns.get(state), payload.turn_id)) break;
          activeTurns.delete(state);
          state.session.status = 'interrupted';
          state.session.endedAt = now;
          finishPendingTools(state, 'interrupted', now);
          break;
        case 'plan_update':
          replacePlan(state, payload.plan);
          break;
        default:
          applyActivity(state, payload, now);
      }
      break;
  }
  return state;
}
