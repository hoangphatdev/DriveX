/**
 * DriveX BA — User Story / Acceptance Criteria structural review.
 * Manual, read-only; Node.js built-ins only (Node 20+).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = 'docs/product/user-stories.md';
const storyId = /^US-\d{2,3}$/;

function help() {
  console.log('Usage: node scripts/ba-ac-review.mjs [US-11 ...] [--json]');
  console.log('Exit: 0 = structural review without findings; 1 = findings or input/read error.');
}

function parseStories(content) {
  const stories = [];
  let story = null;
  let section = null;
  let scenario = null;
  for (const [index, line] of content.split(/\r?\n/).entries()) {
    const lineNo = index + 1;
    const heading = line.match(/^###\s+(US-\d{2,3}):\s*(.+)$/);
    if (heading) {
      story = { id: heading[1], title: heading[2], line: lineNo, parts: [], scenarios: [] };
      stories.push(story);
      section = null;
      scenario = null;
      continue;
    }
    if (/^#{1,6}\s|^---\s*$/.test(line)) {
      story = null;
      section = null;
      scenario = null;
    }
    if (!story) continue;

    if (/^\s*[-*]\s+\*\*User Story:\*\*/i.test(line)) {
      section = 'story';
      scenario = null;
    } else if (/^\s*[-*]\s+\*\*Acceptance Criteria(?:\s*\(AC\))?:\*\*/i.test(line)) {
      section = 'ac';
      scenario = null;
    } else if (/^\s*[-*]\s+\*\*[^*]+:\*\*/.test(line)) {
      section = null;
      scenario = null;
    }

    if (section === 'story') {
      const part = line.match(/^\s*\*\*(As a|I want to|so that)\*\*\s+(.+?)\s*$/i);
      if (part) story.parts.push({ kind: part[1].toLowerCase(), text: part[2], line: lineNo });
    }
    if (section === 'ac') {
      const part = line.match(/^\s*(?:[-*]\s+)?\*\*(Given|When|Then)\*\*(?:\s+(.*))?\s*$/i);
      if (!part) continue;
      const kind = part[1].toLowerCase();
      if (kind === 'given' || !scenario) {
        scenario = { line: lineNo, parts: [] };
        story.scenarios.push(scenario);
      }
      scenario.parts.push({ kind, text: (part[2] ?? '').trim(), line: lineNo });
    }
  }
  return stories;
}

function review(stories) {
  const findings = [];
  const expectedStory = ['as a', 'i want to', 'so that'];
  const expectedScenario = ['given', 'when', 'then'];
  const seen = new Set();
  for (const story of stories) {
    const add = (line, message) => findings.push({ id: story.id, line, message });
    if (seen.has(story.id)) add(story.line, 'Duplicate story ID.');
    seen.add(story.id);
    if (story.parts.map((part) => part.kind).join('|') !== expectedStory.join('|')) {
      add(story.line, 'Expected As a / I want to / so that, once each, in that order.');
    }
    if (!story.scenarios.length) add(story.line, 'No Given/When/Then scenarios recognized.');
    for (const [index, scenario] of story.scenarios.entries()) {
      if (scenario.parts.map((part) => part.kind).join('|') !== expectedScenario.join('|')) {
        add(scenario.line, `Scenario ${index + 1}: expected Given / When / Then in order.`);
      }
      for (const part of scenario.parts) {
        if (!part.text) add(part.line, `Scenario ${index + 1}: empty ${part.kind} text.`);
      }
    }
  }
  return findings;
}

function main(args) {
  if (args.length === 1 && args[0] === '--help') return help();
  const json = args.includes('--json');
  const ids = [...new Set(args.filter((arg) => arg !== '--json').map((arg) => arg.toUpperCase()))];
  if (ids.some((id) => !storyId.test(id))) throw new Error('Expected story IDs such as US-11.');
  const allStories = parseStories(readFileSync(resolve(root, source), 'utf8'));
  if (!allStories.length) throw new Error('No story headings found; check Markdown format.');
  const missing = ids.filter((id) => !allStories.some((story) => story.id === id));
  if (missing.length) throw new Error(`Unknown story IDs: ${missing.join(', ')}`);
  const stories = allStories.filter((story) => !ids.length || ids.includes(story.id));
  const findings = review(stories);
  const summary = {
    stories: stories.length,
    scenarios: stories.reduce((sum, story) => sum + story.scenarios.length, 0),
    findings: findings.length,
  };
  const report = {
    source, summary, stories: stories.map((story) => ({
      id: story.id, title: story.title, line: story.line, scenarios: story.scenarios.length,
    })), findings,
    limitation: 'Structural review only; does not verify business correctness or test coverage.',
  };
  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log('DriveX BA — Acceptance Criteria review (read-only)');
    for (const story of report.stories) {
      const count = findings.filter((item) => item.id === story.id).length;
      console.log(`${story.id}: ${story.scenarios} scenario(s), ${count} finding(s) — ${source}:${story.line}`);
    }
    for (const item of findings) console.log(`[FINDING] ${source}:${item.line} ${item.id}: ${item.message}`);
    console.log(`\n${summary.stories} stories, ${summary.scenarios} scenarios, ${summary.findings} findings.`);
    console.log(report.limitation);
  }
  if (findings.length) process.exitCode = 1;
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`AC review failed: ${error.message}`);
  process.exitCode = 1;
}
