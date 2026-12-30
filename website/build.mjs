#!/usr/bin/env node
/**
 * website/build.mjs
 *
 * Zero-dependency data build for the static AgentRoster site.
 *
 * Reads (relative to the workspace root, i.e. the parent of website/):
 *   - team.json
 *   - agents/*.md
 *   - templates/handoff.md
 *   - workflows.md
 *   - runs/2026-12-28-smoke-test/*.md
 *   - runs/2026-12-28-agent-website/copy.json (optional)
 *
 * Emits:
 *   - website/data.js  ->  window.AGENT_TEAM_DATA = { ... };
 *
 * Run:  node website/build.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const websiteDir = path.dirname(__filename);
const rootDir = path.dirname(websiteDir);

const RUN_ID = '2026-12-28-agent-website';
const SMOKE_RUN_ID = '2026-12-28-smoke-test';

const REL = {
  team: 'team.json',
  agentsDir: 'agents',
  handoffTemplate: 'templates/handoff.md',
  workflows: 'workflows.md',
  smokeDir: `runs/${SMOKE_RUN_ID}`,
  copy: `runs/${RUN_ID}/copy.json`,
  out: 'website/data.js',
};

/* ------------------------------------------------------------------ */
/* Small utilities                                                     */
/* ------------------------------------------------------------------ */

const toPosix = (p) => p.split(path.sep).join('/');

function abs(rel) {
  return path.join(rootDir, ...rel.split('/'));
}

function normalizeNewlines(text) {
  return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

function readTextIfExists(rel) {
  const file = abs(rel);
  if (!fs.existsSync(file)) return null;
  return normalizeNewlines(fs.readFileSync(file, 'utf8'));
}

function readTextRequired(rel) {
  const text = readTextIfExists(rel);
  if (text === null) throw new Error(`Missing required workspace file: ${rel}`);
  return text;
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';
}

function oneLine(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function stripInlineMd(text) {
  return String(text || '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleCaseFromSlug(slug) {
  return String(slug || '')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

const MODEL_CLASS_LABELS = {
  'open-source': 'Open-Source',
  gemini: 'Gemini',
  codex: 'Codex',
  anthropic: 'Anthropic',
  openai: 'OpenAI',
};

function modelClassLabel(modelClass) {
  const key = String(modelClass || '').toLowerCase();
  return MODEL_CLASS_LABELS[key] || titleCaseFromSlug(key) || 'Unclassified';
}

/* ------------------------------------------------------------------ */
/* Markdown parsing: agents/<id>.md                                    */
/* ------------------------------------------------------------------ */

const SECTION_KEY_BY_HEADING = new Map([
  ['mission', 'mission'],
  ['core responsibilities', 'responsibilities'],
  ['responsibilities', 'responsibilities'],
  ['working method', 'workingMethod'],
  ['required deliverable', 'deliverable'],
  ['deliverable', 'deliverable'],
  ['boundaries & guardrails', 'guardrails'],
  ['guardrails', 'guardrails'],
  ['boundaries', 'guardrails'],
]);

/** Parse `- item` bullets, attaching indented sub-bullets to the previous item. */
function parseBulletList(lines) {
  const items = [];
  let current = null;
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) continue;
    const indent = (line.match(/^(\s*)/) || ['', ''])[1].length;
    const bullet = /^(\s*)[-*+]\s+(.*)$/.exec(line);
    if (bullet) {
      const text = bullet[2].trim();
      if (indent >= 2 && current) {
        current.sub.push(text);
      } else {
        current = { text, sub: [] };
        items.push(current);
      }
      continue;
    }
    if (!current) continue;
    // Continuation line (indented or lazy wrap) belongs to the current item.
    const trimmed = line.trim();
    if (indent >= 2) {
      if (current.sub.length) current.sub[current.sub.length - 1] += ` ${trimmed}`;
      else current.text += ` ${trimmed}`;
    } else if (/^\d+[.)]\s+/.test(trimmed)) {
      current.sub.push(trimmed.replace(/^\d+[.)]\s+/, ''));
    } else {
      current.text += ` ${trimmed}`;
    }
  }
  return items;
}

/** Parse `1. item` numbered steps (wrapped lines are joined). */
function parseNumberedList(lines) {
  const items = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^\d+[.)]\s+(.*)$/.exec(line);
    if (m) {
      items.push(m[1].trim());
    } else if (items.length) {
      items[items.length - 1] += ` ${line}`;
    }
  }
  return items;
}

/**
 * Parse a role prompt file into structured sections.
 * @returns {{sections: {mission: string, responsibilities: string[], workingMethod: string[], deliverable: {text: string, sub: string[]}[], guardrails: {text: string, sub: string[]}[]}, raw: string}}
 */
function parseAgentPrompt(raw) {
  const lines = raw.split('\n');
  const sections = {
    mission: '',
    responsibilities: [],
    workingMethod: [],
    deliverable: [],
    guardrails: [],
  };

  let currentKey = null;
  let buffer = [];

  const flush = () => {
    if (!currentKey) {
      buffer = [];
      return;
    }
    if (currentKey === 'mission') {
      sections.mission = oneLine(buffer.join(' '));
    } else if (currentKey === 'responsibilities') {
      sections.responsibilities = parseBulletList(buffer).map((item) => item.text);
    } else if (currentKey === 'workingMethod') {
      sections.workingMethod = parseNumberedList(buffer);
    } else if (currentKey === 'deliverable') {
      sections.deliverable = parseBulletList(buffer);
    } else if (currentKey === 'guardrails') {
      sections.guardrails = parseBulletList(buffer);
    }
    buffer = [];
  };

  for (const line of lines) {
    const heading = /^##\s+(.+?)\s*$/.exec(line);
    if (heading) {
      flush();
      const headingText = heading[1].trim().toLowerCase();
      currentKey = SECTION_KEY_BY_HEADING.get(headingText) || null;
      continue;
    }
    if (/^#\s+/.test(line) && !currentKey) continue; // document title
    if (currentKey) buffer.push(line);
  }
  flush();

  return { sections, raw };
}

/* ------------------------------------------------------------------ */
/* Markdown parsing: workflows.md                                      */
/* ------------------------------------------------------------------ */

function parseWorkflows(raw) {
  const sections = [];
  const parts = raw.split(/^##\s+/m).slice(1);
  for (const part of parts) {
    const lines = part.split('\n');
    const heading = (lines.shift() || '').trim();
    const numbered = /^(\d+)[.)]\s+(.*)$/.exec(heading);
    if (!numbered) continue; // e.g. "Scaling Tips" is not a playbook
    const body = lines.join('\n');

    // Best-for paragraph: first prose paragraph before the first fenced block / list.
    const beforeFence = body.split(/```/)[0];
    const paragraphs = beforeFence
      .split(/\n\s*\n/)
      .map((p) => oneLine(p))
      .filter((p) => p && !p.startsWith('#') && !p.startsWith('-') && !p.startsWith('>'));
    const bestFor = paragraphs[0] || '';

    const mermaidMatch = /```mermaid\s*\n([\s\S]*?)```/.exec(body);
    const mermaid = mermaidMatch ? mermaidMatch[1].trim() : '';

    // Trigger blockquote, notes bullets, and dependency notes from the prose.
    let trigger = '';
    const notes = [];
    const allLines = body.split('\n');
    let inFence = false;
    let i = 0;
    while (i < allLines.length) {
      const line = allLines[i];
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        i += 1;
        continue;
      }
      if (inFence) {
        i += 1;
        continue;
      }
      if (/^\s*[-*]\s+\*\*Copy-paste trigger:?\*\*\s*$/i.test(line)) {
        i += 1;
        const quote = [];
        while (i < allLines.length) {
          const l = allLines[i];
          if (/^\s*>\s?/.test(l)) {
            quote.push(l.replace(/^\s*>\s?/, ''));
            i += 1;
          } else if (l.trim() === '' && quote.length && i + 1 < allLines.length && /^\s*>\s?/.test(allLines[i + 1])) {
            quote.push('');
            i += 1;
          } else {
            break;
          }
        }
        trigger = oneLine(quote.join(' '));
        continue;
      }
      const note = /^\s*[-*]\s+(.*)$/.exec(line);
      if (note) notes.push(note[1].trim());
      i += 1;
    }

    // Edge labels (artifacts passed between stages) from the mermaid diagram.
    const artifacts = [];
    for (const m of mermaid.matchAll(/\|"([^"]+)"\|/g)) {
      const label = m[1].trim();
      if (label && !artifacts.includes(label)) artifacts.push(label);
    }

    sections.push({
      number: Number(numbered[1]),
      title: numbered[2].trim(),
      bestFor,
      mermaid,
      artifacts,
      trigger,
      notes,
    });
  }
  return sections;
}

/* ------------------------------------------------------------------ */
/* Markdown parsing: runs/<smoke>/<id>.md                              */
/* ------------------------------------------------------------------ */

function extractYamlField(text, key) {
  const re = new RegExp(`^[ \\t]*${key}:[ \\t]*(.+?)[ \\t]*$`, 'm');
  const m = re.exec(text);
  if (!m) return '';
  return m[1].replace(/^["']|["']$/g, '').trim();
}

function extractSummaryBullets(text) {
  const bullets = [];
  const heading = /^###\s+Summary\s*$/m.exec(text);
  if (!heading) return bullets;
  const after = text.slice(heading.index + heading[0].length);
  const block = after.split(/^###\s+/m)[0];
  for (const line of block.split('\n')) {
    const m = /^\s*[-*]\s+(.*)$/.exec(line);
    if (m) bullets.push(m[1].trim());
  }
  return bullets;
}

function extractFallbackSummary(text) {
  // Used when a smoke-test file has no "### Summary" heading (e.g. report-style outputs).
  const lines = text.split('\n');
  let inFence = false;
  const paragraphs = [];
  let current = [];
  const pushParagraph = () => {
    if (current.length) {
      paragraphs.push(oneLine(current.join(' ')));
      current = [];
    }
  };
  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      pushParagraph();
      continue;
    }
    if (inFence) continue;
    const trimmed = line.trim();
    if (!trimmed) {
      pushParagraph();
      continue;
    }
    if (/^#{1,6}\s/.test(trimmed)) {
      pushParagraph();
      continue;
    }
    // Skip list items, tables, blockquotes, and YAML-ish key lines.
    if (/^([-*+>|]|\d+[.)])\s/.test(trimmed)) continue;
    if (/^[A-Za-z_][\w-]*:\s/.test(trimmed)) continue;
    current.push(trimmed);
  }
  pushParagraph();
  const prose = paragraphs.filter((p) => stripInlineMd(p).length >= 40);
  return prose.slice(0, 2);
}

function parseSmokeTest(raw, agentId, relFile) {
  const statusRaw = extractYamlField(raw, 'status');
  const status = (statusRaw || 'unknown').toLowerCase();
  const passed = ['complete', 'completed', 'pass', 'passed', 'ok', 'success'].includes(status);
  const statusLabel = passed ? 'PASS' : status === 'unknown' ? 'UNKNOWN' : 'FAIL';
  const runId = extractYamlField(raw, 'run_id');
  const dateMatch = /^(\d{4}-\d{2}-\d{2})/.exec(runId);
  const modelUsed = extractYamlField(raw, 'model_used');
  const nextRecommendedAgent = extractYamlField(raw, 'next_recommended_agent');
  const parsedAgentId = extractYamlField(raw, 'agent_id') || agentId;

  let summary = extractSummaryBullets(raw);
  let summarySource = 'summary-section';
  if (!summary.length) {
    summary = extractFallbackSummary(raw);
    summarySource = summary.length ? 'derived-from-prose' : 'none';
  }

  return {
    agentId: parsedAgentId,
    status: statusRaw || 'unknown',
    statusLabel,
    passed,
    modelUsed,
    runId,
    date: dateMatch ? dateMatch[1] : '',
    nextRecommendedAgent,
    summary,
    summarySource,
    file: relFile,
    raw,
  };
}

/* ------------------------------------------------------------------ */
/* Optional marketing copy (runs/<run>/copy.json)                      */
/* ------------------------------------------------------------------ */

function loadCopy() {
  const text = readTextIfExists(REL.copy);
  if (text === null) return { data: null, warning: '' };
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { data: null, warning: 'copy.json is not a JSON object; using derived copy.' };
    }
    return { data: parsed, warning: '' };
  } catch (err) {
    return { data: null, warning: `copy.json could not be parsed (${err.message}); using derived copy.` };
  }
}

function firstString(source, keys) {
  if (!source || typeof source !== 'object') return '';
  for (const key of keys) {
    const value = nonEmptyString(source[key]);
    if (value) return value;
  }
  return '';
}

/* ------------------------------------------------------------------ */
/* Copy derivation fallbacks                                           */
/* ------------------------------------------------------------------ */

function deriveDescription(sections, agent) {
  const mission = stripInlineMd(sections.mission || '');
  if (!mission) {
    return `${agent.name} is a ${modelClassLabel(agent.modelClass)} specialist on the team.`;
  }
  const firstSentence = mission.split(/(?<=[.!?])\s+/)[0] || mission;
  if (firstSentence.length <= 210) return firstSentence;
  return `${firstSentence.slice(0, 207).replace(/\s+\S*$/, '')}…`;
}

function deriveWhenToInvoke(agent) {
  const owns = Array.isArray(agent.owns) ? agent.owns.filter((o) => nonEmptyString(o)) : [];
  if (!owns.length) return `Invoke when the task matches ${agent.name}'s mission.`;
  const parts = owns.map((o) => {
    const t = stripInlineMd(o).replace(/[.\s]+$/, '');
    return t.charAt(0).toLowerCase() + t.slice(1);
  });
  return `Use for ${parts.join('; ')}.`;
}

/* ------------------------------------------------------------------ */
/* Main build                                                          */
/* ------------------------------------------------------------------ */

function build() {
  const teamRaw = readTextRequired(REL.team);
  let team;
  try {
    team = JSON.parse(teamRaw);
  } catch (err) {
    throw new Error(`team.json is not valid JSON: ${err.message}`);
  }
  if (!team || !Array.isArray(team.agents) || team.agents.length === 0) {
    throw new Error('team.json must contain a non-empty "agents" array.');
  }

  const handoffTemplate = readTextRequired(REL.handoffTemplate);
  const workflowsRaw = readTextRequired(REL.workflows);
  const workflowSections = parseWorkflows(workflowsRaw);
  const { data: copyData, warning: copyWarning } = loadCopy();

  /* ---- agents ---- */

  const agentIds = team.agents.map((a) => a.id);
  const agentIdSet = new Set(agentIds);

  const smokeDirAbs = abs(REL.smokeDir);
  const smokeFiles = fs.existsSync(smokeDirAbs)
    ? fs.readdirSync(smokeDirAbs).filter((f) => f.toLowerCase().endsWith('.md')).sort()
    : [];
  const smokeByAgent = new Map();
  for (const file of smokeFiles) {
    const relFile = `${REL.smokeDir}/${toPosix(file)}`;
    const raw = readTextIfExists(relFile);
    if (raw === null) continue;
    const parsed = parseSmokeTest(raw, path.basename(file, path.extname(file)), relFile);
    smokeByAgent.set(parsed.agentId, parsed);
    // Also index by filename stem when it differs from the YAML agent_id.
    const stem = path.basename(file, path.extname(file));
    if (!smokeByAgent.has(stem)) smokeByAgent.set(stem, parsed);
  }

  const copyAgents = copyData && typeof copyData.agents === 'object' && copyData.agents ? copyData.agents : {};
  let copyFieldsUsed = 0;

  const agents = team.agents.map((agent) => {
    const id = String(agent.id);
    const promptRel = nonEmptyString(agent.promptFile) || `${REL.agentsDir}/${id}.md`;
    const promptRaw = readTextIfExists(promptRel);
    if (promptRaw === null) {
      throw new Error(`Missing prompt file for agent "${id}": ${promptRel}`);
    }
    const { sections } = parseAgentPrompt(promptRaw);

    const copyEntry = (copyAgents[id] && typeof copyAgents[id] === 'object' ? copyAgents[id] : null)
      || (copyData && typeof copyData[id] === 'object' ? copyData[id] : null)
      || {};

    const description = firstString(copyEntry, ['description', 'shortDescription', 'cardDescription', 'summary', 'blurb']);
    const whenToInvoke = firstString(copyEntry, ['whenToInvoke', 'when', 'invokeWhen', 'bestFor', 'useFor']);
    const tagline = firstString(copyEntry, ['tagline', 'eyebrow', 'kicker']);
    const category = firstString(copyEntry, ['category', 'group', 'section']);
    const handle = firstString(copyEntry, ['handle', 'slug']);
    const characterName = nonEmptyString(agent.characterName)
      || firstString(copyEntry, ['characterName', 'nickname', 'firstName'])
      || nonEmptyString(agent.name)
      || titleCaseFromSlug(id);
    const officeActivity = firstString(copyEntry, ['officeActivity', 'activity', 'statusText'])
      || (Array.isArray(agent.owns) ? nonEmptyString(agent.owns[0]) : '')
      || 'Working with the team';
    if (description) copyFieldsUsed += 1;
    if (firstString(copyEntry, ['characterName', 'nickname', 'firstName'])) copyFieldsUsed += 1;
    if (firstString(copyEntry, ['officeActivity', 'activity', 'statusText'])) copyFieldsUsed += 1;

    const target = agent.target && typeof agent.target === 'object' ? agent.target : {};
    const modelSelection = agent.modelSelection && typeof agent.modelSelection === 'object' ? agent.modelSelection : {};
    const allowedOptions = agent.allowedOptions && typeof agent.allowedOptions === 'object' && !Array.isArray(agent.allowedOptions)
      ? agent.allowedOptions
      : {};
    const defaultOptions = target.options && typeof target.options === 'object' && !Array.isArray(target.options)
      ? target.options
      : {};
    const optionKeys = Object.keys(allowedOptions);

    const providerKey = nonEmptyString(target.providerInstanceId) || nonEmptyString(modelSelection.instanceId);
    const provider = team.providers && team.providers[providerKey] ? team.providers[providerKey] : null;

    const smokeRecord = smokeByAgent.get(id) || null;
    const smoke = smokeRecord
      ? { ...smokeRecord }
      : {
          agentId: id,
          status: 'not-run',
          statusLabel: 'NOT RUN',
          passed: false,
          modelUsed: '',
          runId: '',
          date: '',
          nextRecommendedAgent: '',
          summary: [],
          summarySource: 'none',
          file: '',
          raw: '',
        };

    const playbooks = (Array.isArray(team.playbooks) ? team.playbooks : [])
      .map((pb) => {
        const stages = Array.isArray(pb.stages) ? pb.stages : [];
        for (let i = 0; i < stages.length; i += 1) {
          const stage = Array.isArray(stages[i]) ? stages[i] : [];
          if (stage.includes(id)) {
            return {
              id: pb.id,
              name: pb.name,
              stageIndex: i,
              stageCount: stages.length,
              parallelWith: stage.filter((other) => other !== id),
            };
          }
        }
        return null;
      })
      .filter(Boolean);

    return {
      id,
      name: nonEmptyString(agent.name) || titleCaseFromSlug(id),
      characterName,
      officeActivity,
      handle: handle || `@team/${id}`,
      category: category || titleCaseFromSlug(agent.delegateRole || agent.modelClass || 'Specialist'),
      tagline: tagline || '',
      description: description || deriveDescription(sections, agent),
      descriptionSource: description ? 'copy.json' : 'derived',
      whenToInvoke: whenToInvoke || deriveWhenToInvoke(agent),
      whenToInvokeSource: whenToInvoke ? 'copy.json' : 'derived',
      modelClass: String(agent.modelClass || '').toLowerCase(),
      modelClassLabel: modelClassLabel(agent.modelClass),
      modelLabel: nonEmptyString(agent.modelLabel) || '',
      promptFile: promptRel,
      delegateRole: nonEmptyString(agent.delegateRole) || 'general',
      defaultMode: nonEmptyString(agent.defaultMode) || 'async',
      defaultIsolation: nonEmptyString(agent.defaultIsolation) || 'shared',
      nonGitIsolation: nonEmptyString(agent.nonGitIsolation) || nonEmptyString(agent.defaultIsolation) || 'shared',
      target: {
        providerInstanceId: providerKey,
        driverKind: nonEmptyString(target.driverKind) || nonEmptyString(provider?.driverKind) || providerKey,
        model: nonEmptyString(target.model) || nonEmptyString(modelSelection.model),
        options: { ...defaultOptions },
      },
      modelSelection: {
        instanceId: nonEmptyString(modelSelection.instanceId) || providerKey,
        model: nonEmptyString(modelSelection.model) || nonEmptyString(target.model),
        options: { ...(modelSelection.options && typeof modelSelection.options === 'object' ? modelSelection.options : {}) },
      },
      allowedOptions: Object.fromEntries(optionKeys.map((k) => [k, Array.isArray(allowedOptions[k]) ? allowedOptions[k].map(String) : []])),
      optionKeys,
      fallbackTargets: Array.isArray(agent.fallbackTargets)
        ? agent.fallbackTargets
            .filter((fb) => fb && typeof fb === 'object' && fb.providerInstanceId && fb.model)
            .map((fb) => ({
              providerInstanceId: String(fb.providerInstanceId),
              driverKind: nonEmptyString(fb.driverKind) || String(fb.providerInstanceId),
              model: String(fb.model),
              options: fb.options && typeof fb.options === 'object' && !Array.isArray(fb.options) ? { ...fb.options } : {},
              reason: nonEmptyString(fb.reason) || '',
            }))
        : [],
      owns: Array.isArray(agent.owns) ? agent.owns.map(String) : [],
      handoffsTo: Array.isArray(agent.handoffsTo) ? agent.handoffsTo.filter((x) => agentIdSet.has(x)) : [],
      receivesFrom: [],
      deliverableFormat: nonEmptyString(agent.deliverableFormat) || '',
      autonomyLevel: typeof agent.autonomyLevel === 'number' ? agent.autonomyLevel : null,
      autonomyLabel: nonEmptyString(agent.autonomyLabel) || '',
      cognitiveRole: nonEmptyString(agent.cognitiveRole) || '',
      agiCapabilities: Array.isArray(agent.agiCapabilities) ? agent.agiCapabilities.map(String) : [],
      provider: {
        id: providerKey,
        displayName: nonEmptyString(provider?.displayName) || providerKey,
        driverKind: nonEmptyString(provider?.driverKind) || nonEmptyString(target.driverKind) || providerKey,
      },
      sections: {
        mission: sections.mission,
        responsibilities: sections.responsibilities,
        workingMethod: sections.workingMethod,
        deliverable: sections.deliverable,
        guardrails: sections.guardrails,
      },
      promptRaw,
      promptLines: promptRaw.split('\n').length,
      promptChars: promptRaw.length,
      playbooks,
      smoke,
    };
  });

  // Reverse handoff links, preserving roster order.
  for (const agent of agents) {
    for (const source of agents) {
      if (source.handoffsTo.includes(agent.id)) agent.receivesFrom.push(source.id);
    }
  }

  /* ---- playbooks ---- */

  const playbooks = (Array.isArray(team.playbooks) ? team.playbooks : []).map((pb, index) => {
    const stages = (Array.isArray(pb.stages) ? pb.stages : []).map((stage) =>
      (Array.isArray(stage) ? stage : []).filter((id) => agentIdSet.has(id)),
    );
    const workflow = workflowSections.find((s) => s.title.toLowerCase() === String(pb.name || '').toLowerCase())
      || workflowSections[index]
      || null;
    const involved = [];
    for (const stage of stages) for (const id of stage) if (!involved.includes(id)) involved.push(id);
    return {
      id: String(pb.id),
      index,
      name: nonEmptyString(pb.name) || titleCaseFromSlug(pb.id),
      category: nonEmptyString(pb.category) || 'General',
      defaultProfile: nonEmptyString(pb.defaultProfile) || 'deep',
      recommendedTemplates: Array.isArray(pb.recommendedTemplates) ? pb.recommendedTemplates.map(String) : [],
      stages,
      stageCount: stages.length,
      agentCount: involved.length,
      agents: involved,
      hasParallelStages: stages.some((s) => s.length > 1),
      bestFor: workflow?.bestFor || '',
      trigger: workflow?.trigger || '',
      notes: workflow?.notes || [],
      artifacts: workflow?.artifacts || [],
      mermaid: workflow?.mermaid || '',
      source: workflow ? `${REL.workflows} → ${workflow.number}. ${workflow.title}` : REL.workflows,
    };
  });

  /* ---- providers ---- */

  const providerEntries = Object.entries(team.providers || {}).map(([key, p]) => {
    const usedBy = agents.filter((a) => a.target.providerInstanceId === key).map((a) => a.id);
    return {
      id: key,
      displayName: nonEmptyString(p?.displayName) || key,
      driverKind: nonEmptyString(p?.driverKind) || key,
      usedFor: nonEmptyString(p?.usedFor) || '',
      agents: usedBy,
      agentCount: usedBy.length,
    };
  });

  /* ---- smoke tests (roster order) ---- */

  const smokeTests = agents.map((a) => a.smoke);
  const smokePassed = smokeTests.filter((s) => s.passed).length;
  const smokeTotal = smokeTests.length;
  const smokeDates = [...new Set(smokeTests.map((s) => s.date).filter(Boolean))].sort();
  const smokeDate = smokeDates.join(', ');

  /* ---- hero / brand copy ---- */

  const heroSource = copyData && typeof copyData.hero === 'object' && copyData.hero ? copyData.hero : {};
  const hero = {
    brandName: firstString(copyData, ['brandName', 'name']) || firstString(heroSource, ['brandName']) || nonEmptyString(team.teamName) || 'Agent Team',
    teamName: nonEmptyString(team.teamName) || 'Agent Team',
    eyebrow: firstString(copyData, ['heroEyebrow', 'eyebrow']) || firstString(heroSource, ['eyebrow', 'heroEyebrow']) || `${nonEmptyString(team.teamName) || 'Agent'} Directory`,
    title: firstString(copyData, ['heroTitle', 'heroHeadline', 'headline']) || firstString(heroSource, ['title', 'headline']) || 'Agent Directory & Control UI',
    subtitle: firstString(copyData, ['heroSubtitle', 'heroDescription', 'subtitle']) || firstString(heroSource, ['subtitle', 'description']) || nonEmptyString(team.description) || 'A self-contained directory of the team roster, prompts, playbooks, and verification logs.',
    searchPlaceholder: firstString(copyData, ['searchPlaceholder']) || 'Search agents, models, or responsibilities…',
  };

  /* ---- honest stats (computed only from real data) ---- */

  const modelClasses = [...new Set(agents.map((a) => a.modelClass).filter(Boolean))];
  const totalStages = playbooks.reduce((sum, p) => sum + p.stageCount, 0);
  const stats = [
    {
      id: 'agents',
      label: 'Agents',
      value: String(agents.length),
      detail: `${providerEntries.length} providers · ${modelClasses.length} model classes`,
      icon: 'users',
    },
    {
      id: 'providers',
      label: 'Providers',
      value: String(providerEntries.length),
      detail: providerEntries.map((p) => p.displayName).join(' · '),
      icon: 'plug',
    },
    {
      id: 'playbooks',
      label: 'Playbooks',
      value: String(playbooks.length),
      detail: `${totalStages} stages · parallel fan-out`,
      icon: 'route',
    },
    {
      id: 'smoke',
      label: 'Smoke-Tested',
      value: `${smokePassed}/${smokeTotal}`,
      detail: smokeTotal === 0
        ? 'No smoke-test logs found'
        : smokePassed === smokeTotal
          ? `All PASS${smokeDate ? ` · ${smokeDate}` : ''}`
          : `${smokePassed} of ${smokeTotal} passed${smokeDate ? ` · ${smokeDate}` : ''}`,
      icon: 'shield',
    },
  ];

  /* ---- reference docs ---- */

  const meta = {
    brandName: hero.brandName,
    teamName: hero.teamName,
    schemaVersion: nonEmptyString(team.schemaVersion) || '',
    updatedAt: nonEmptyString(team.updatedAt) || '',
    description: nonEmptyString(team.description) || '',
    generatedAt: new Date().toISOString(),
    generator: 'website/build.mjs',
    runId: RUN_ID,
    smokeRunId: SMOKE_RUN_ID,
    copySource: copyData ? (copyFieldsUsed > 0 ? 'copy.json' : 'copy.json (no usable agent fields)') : 'derived',
    copyFile: REL.copy,
    copyWarning,
    counts: {
      agents: agents.length,
      providers: providerEntries.length,
      playbooks: playbooks.length,
      stages: totalStages,
      smokePassed,
      smokeTotal,
    },
    smokeDate,
    files: {
      team: REL.team,
      agentsDir: `${REL.agentsDir}/`,
      workflows: REL.workflows,
      handoffTemplate: REL.handoffTemplate,
      smokeDir: `${REL.smokeDir}/`,
      copy: REL.copy,
    },
    cli: {
      validate: 'powershell -ExecutionPolicy Bypass -File .\\scripts\\validate-team.ps1',
      build: 'node website/build.mjs',
      serve: 'node website/serve.mjs',
      port: 'PORT=4173',
      url: 'http://127.0.0.1:4173',
    },
  };

  /* ---- memory & AGI research docs ---- */

  const agiFramework = team.agiFramework && typeof team.agiFramework === 'object' ? team.agiFramework : null;
  const memDirRel = nonEmptyString(team.paths?.memoryDir) || 'memory';
  const reflexionRel = nonEmptyString(team.templates?.reflexionLog) || 'templates/reflexion-log.md';
  const researchBriefRel = nonEmptyString(agiFramework?.researchBriefPath) || '';

  const memDocSpecs = [
    {
      id: 'procedural',
      label: 'Procedural Lessons',
      rel: `${memDirRel}/procedural-lessons.md`,
      desc: 'Distilled engineering, caching, fallback, and honesty rules read before non-trivial runs.',
    },
    {
      id: 'episodic',
      label: 'Episodic Log',
      rel: `${memDirRel}/episodic-log.md`,
      desc: 'Chronological record of real observed failures, root causes, and verified fixes.',
    },
    {
      id: 'contract',
      label: 'Memory Contract',
      rel: `${memDirRel}/README.md`,
      desc: 'Maps CoALA Working / Semantic / Episodic / Procedural memory tiers to repository files.',
    },
    {
      id: 'reflexion',
      label: 'Reflexion Template',
      rel: reflexionRel,
      desc: 'Verbal reinforcement-learning critique template filled after build, test, or QA failures.',
    },
  ];
  if (researchBriefRel) {
    memDocSpecs.push({
      id: 'research',
      label: 'AGI Research Brief',
      rel: researchBriefRel,
      desc: 'Full cited research brief covering DeepMind Levels of AGI, CoALA, Reflexion, and ARC-AGI-3.',
    });
  }

  const memoryDocs = memDocSpecs
    .map((spec) => {
      const raw = readTextIfExists(spec.rel);
      if (raw === null) return null;
      return {
        id: spec.id,
        label: spec.label,
        path: spec.rel,
        desc: spec.desc,
        raw,
        lines: raw.split('\n').length,
      };
    })
    .filter(Boolean);

  /* ---- CEO gate & real completed runs seed ---- */

  const ceoGate = team.ceoGate && typeof team.ceoGate === 'object' ? team.ceoGate : null;
  const ceoApprovalRel = nonEmptyString(team.templates?.ceoApproval) || nonEmptyString(ceoGate?.approvalTemplate) || 'templates/ceo-approval.md';
  const ceoApprovalTemplate = readTextIfExists(ceoApprovalRel) || '';

  const runsDirAbs = abs('runs');
  const ceoSeedRuns = [];
  if (fs.existsSync(runsDirAbs)) {
    const runFolders = fs.readdirSync(runsDirAbs, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
      .reverse();
    for (const folder of runFolders) {
      const folderAbs = path.join(runsDirAbs, folder);
      const files = fs.readdirSync(folderAbs)
        .filter((f) => /\.(md|json)$/i.test(f))
        .sort();
      if (!files.length) continue;
      const mdFiles = files.filter((f) => f.toLowerCase().endsWith('.md'));
      const primaryMd = mdFiles[mdFiles.length - 1] || files[0];
      const primaryRel = `runs/${folder}/${primaryMd}`;
      const rawDoc = readTextIfExists(primaryRel) || '';
      const headingMatch = /^#\s+(.+)$/m.exec(rawDoc);
      const titleFromFolder = titleCaseFromSlug(folder.replace(/^\d{4}-\d{2}-\d{2}-/, ''));
      const title = headingMatch ? stripInlineMd(headingMatch[1]) : titleFromFolder;
      const summaryBullets = extractSummaryBullets(rawDoc);
      const fallbackSum = summaryBullets.length ? summaryBullets : extractFallbackSummary(rawDoc);
      const summary = fallbackSum.length
        ? stripInlineMd(fallbackSum[0]).slice(0, 220)
        : `Completed team run with ${files.length} artifact file${files.length === 1 ? '' : 's'} ready for executive review.`;
      const dateMatch = /^(\d{4}-\d{2}-\d{2})/.exec(folder);
      const submittedBy = extractYamlField(rawDoc, 'agent_id') || (folder.includes('smoke') ? 'all-10-agents' : 'team');
      const qaRaw = extractYamlField(rawDoc, 'qa_gate') || extractYamlField(rawDoc, 'status') || 'complete';
      ceoSeedRuns.push({
        id: `seed-${folder}`,
        runId: folder,
        title,
        playbookId: folder.includes('smoke') ? 'smoke-test' : 'custom-run',
        summary,
        artifacts: files.map((f) => `runs/${folder}/${f}`),
        submittedBy,
        submittedAt: dateMatch ? `${dateMatch[1]}T18:00:00Z` : new Date().toISOString(),
        qaGate: qaRaw.toLowerCase(),
        source: 'repo-run',
      });
    }
  }

  const data = {
    meta,
    hero,
    stats,
    providers: providerEntries,
    agents,
    playbooks,
    smokeTests,
    reasoningProfiles: team.reasoningProfiles && typeof team.reasoningProfiles === 'object' ? team.reasoningProfiles : {},
    fallbackPolicy: team.fallbackPolicy && typeof team.fallbackPolicy === 'object' ? team.fallbackPolicy : null,
    agiFramework,
    memoryDocs,
    ceoGate,
    ceoApprovalTemplate,
    ceoApprovalTemplatePath: ceoApprovalRel,
    ceoSeedRuns,
    templatesMap: team.templates && typeof team.templates === 'object' ? team.templates : {},
    teamJsonRaw: teamRaw,
    teamJsonPath: REL.team,
    handoffTemplate,
    handoffTemplatePath: REL.handoffTemplate,
    workflowsRaw,
    workflowsPath: REL.workflows,
  };

  return data;
}

/* ------------------------------------------------------------------ */
/* Emit                                                                */
/* ------------------------------------------------------------------ */

function main() {
  const data = build();
  const json = JSON.stringify(data, null, 2)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const banner = '/* Auto-generated by website/build.mjs — do not edit by hand. Rebuild with: node website/build.mjs */\n';
  const output = `${banner}window.AGENT_TEAM_DATA = ${json};\n`;
  const outFile = abs(REL.out);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, output, 'utf8');

  const { meta } = data;
  const kb = (Buffer.byteLength(output, 'utf8') / 1024).toFixed(1);
  const passed = meta.counts.smokePassed;
  console.log(`Built ${REL.out} (${kb} kB)`);
  console.log(`  Agents:      ${meta.counts.agents}`);
  console.log(`  Providers:   ${meta.counts.providers}`);
  console.log(`  Playbooks:   ${meta.counts.playbooks} (${meta.counts.stages} stages)`);
  console.log(`  Smoke tests: ${passed}/${meta.counts.smokeTotal} PASS${meta.smokeDate ? ` (${meta.smokeDate})` : ''}`);
  console.log(`  Memory docs: ${data.memoryDocs.length} (${data.agiFramework ? `AGI ceiling L${data.agiFramework.autonomyCeiling}` : 'no agiFramework'})`);
  console.log(`  CEO queue:   ${data.ceoSeedRuns.length} real repo run(s)`);
  console.log(`  Copy source: ${meta.copySource}`);
  if (meta.copyWarning) console.warn(`  Warning: ${meta.copyWarning}`);
  const missingSmoke = data.agents.filter((a) => !a.smoke.runId).map((a) => a.id);
  if (missingSmoke.length) console.warn(`  Warning: no smoke-test log found for: ${missingSmoke.join(', ')}`);
}

main();
