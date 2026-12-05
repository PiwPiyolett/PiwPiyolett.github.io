/**
 * A procedural "neural network": nodes spread over a disc, each linked to its nearest
 * node closer to the centre (a tree growing outward) plus a few cross links.
 * Particles are scattered along the links; each gets a grow-delay = its path distance
 * from the centre, so the loader can make the network sprout from a single point.
 */
export type NetworkSample = {
  /** world px positions relative to viewport centre: (x, y, z) per particle */
  positions: Float32Array;
  /** 0..1 grow delay per particle */
  delay: Float32Array;
};

/** Small deterministic PRNG so the network looks the same on every visit. */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Node = { x: number; y: number; z: number; d: number };

export function buildNetwork(count: number, radius: number, seed = 7): NetworkSample {
  const rand = mulberry32(seed);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;

  // nodes: centre first, then a jittered disc (sqrt for even area density)
  const nodes: Node[] = [{ x: 0, y: 0, z: 0, d: 0 }];
  const N = 58;
  while (nodes.length < N) {
    const a = rand() * Math.PI * 2;
    const r = radius * Math.sqrt(0.04 + rand() * 0.96);
    const n = { x: Math.cos(a) * r * 1.25, y: Math.sin(a) * r * 0.85, z: (rand() - 0.5) * radius * 0.3, d: 0 };
    if (nodes.every((o) => Math.hypot(o.x - n.x, o.y - n.y) > radius * 0.09)) nodes.push(n);
  }
  nodes.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));

  // tree edges: each node to its nearest more-central node; path distance accumulates
  const edges: [number, number][] = [];
  const dist = (a: Node, b: Node) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  for (let i = 1; i < nodes.length; i++) {
    let best = 0;
    let bestD = Infinity;
    for (let j = 0; j < i; j++) {
      const dd = dist(nodes[i], nodes[j]);
      if (dd < bestD) [best, bestD] = [j, dd];
    }
    nodes[i].d = nodes[best].d + bestD;
    edges.push([best, i]);
  }
  // a few cross links make it read as a mesh, not a tree
  for (let k = 0; k < 18; k++) {
    const i = 1 + Math.floor(rand() * (nodes.length - 1));
    const others = nodes
      .map((n, j) => [j, dist(nodes[i], n)] as const)
      .filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1]);
    const j = others[1 + Math.floor(rand() * 2)][0];
    edges.push(nodes[i].d < nodes[j].d ? [i, j] : [j, i]);
  }

  const maxD = Math.max(...nodes.map((n) => n.d)) || 1;
  const lengths = edges.map(([a, b]) => dist(nodes[a], nodes[b]));
  const total = lengths.reduce((s, l) => s + l, 0);

  const positions = new Float32Array(count * 3);
  const delay = new Float32Array(count);
  for (let p = 0; p < count; p++) {
    let x: number, y: number, z: number, d: number;
    if (rand() < 0.22) {
      // cluster around a node (the "soma")
      const n = nodes[Math.floor(rand() * nodes.length)];
      const s = radius * 0.025;
      x = n.x + gauss() * s;
      y = n.y + gauss() * s;
      z = n.z + gauss() * s;
      d = n.d;
    } else {
      // along a link, picked proportionally to its length
      let pick = rand() * total;
      let e = 0;
      while (pick > lengths[e] && e < edges.length - 1) pick -= lengths[e++];
      const [ia, ib] = edges[e];
      const a = nodes[ia];
      const b = nodes[ib];
      const t = rand();
      x = a.x + (b.x - a.x) * t + gauss() * 1.5;
      y = a.y + (b.y - a.y) * t + gauss() * 1.5;
      z = a.z + (b.z - a.z) * t;
      d = a.d + lengths[e] * t;
    }
    positions.set([x, y, z], p * 3);
    delay[p] = Math.min(d / maxD, 1);
  }
  return { positions, delay };
}
