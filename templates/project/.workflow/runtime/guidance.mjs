export function guidance(project, session) {
  for (const [source, value] of [['project', project], ['session', session]]) {
    if (value !== undefined && !['light', 'standard', 'guided'].includes(value)) {
      throw new Error(`Invalid ${source} guidance. Choose light, standard or guided.`);
    }
  }
  const level = session ?? project ?? 'standard';
  const source = session !== undefined ? 'session' : project !== undefined ? 'project' : 'default';
  const instruction = level === 'guided' ? ' Follow the method one step at a time, checking each result without extra approvals.' : '';
  return `ANTS guidance: ${level} (${source}).${instruction}`;
}
