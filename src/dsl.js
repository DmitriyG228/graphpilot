// Flow DSL - expressive, concise tree of nodes and edges with per-node goals

export function flow(name, spec) {
  return { name, ...spec };
}

export function node(key, config) {
  return { key, ...config };
}

export function edge(from, to, condition = undefined) {
  return { from, to, condition };
}

// Example condition helpers
export const when = (expr) => ({ when: expr });


