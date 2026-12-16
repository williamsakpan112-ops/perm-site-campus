// Road graph and points of interest. Pure logic: no Three.js, no DOM.
import { ROADS, ROAD_HALF, BUILDINGS, OPEN_POIS } from './data.js?v=11';

export const POIS = [];
BUILDINGS.forEach((b) => POIS.push({ id: b.id, name: b.name, kind: b.kind, x: b.door[0], z: b.door[1], r: 4.5, interior: true, bld: b }));
OPEN_POIS.forEach((p) => POIS.push({ id: p.id, name: p.name, kind: p.kind, x: p.door[0], z: p.door[1], r: p.r || 5, interior: false, cx: p.x, cz: p.z }));
export const POI_BY_ID = Object.fromEntries(POIS.map((p) => [p.id, p]));

function projectOnRoad(road, x, z) {
  if (road.a === 'h') return { x: Math.max(road.from, Math.min(road.to, x)), z: road.c, d: Math.abs(z - road.c) };
  return { x: road.c, z: Math.max(road.from, Math.min(road.to, z)), d: Math.abs(x - road.c) };
}

export function buildNav() {
  const nodes = new Map();
  const key = (x, z) => x.toFixed(1) + ',' + z.toFixed(1);
  const addNode = (id, x, z) => { if (!nodes.has(id)) nodes.set(id, { id, x, z, edges: [] }); return nodes.get(id); };
  const link = (a, b) => {
    if (a === b) return;
    const A = nodes.get(a), B = nodes.get(b);
    const w = Math.hypot(A.x - B.x, A.z - B.z);
    if (!A.edges.some((e) => e.to === b)) A.edges.push({ to: b, w });
    if (!B.edges.some((e) => e.to === a)) B.edges.push({ to: a, w });
  };
  const stops = ROADS.map(() => []);
  // road endpoints and intersections
  ROADS.forEach((r, i) => {
    const e0 = r.a === 'h' ? [r.from, r.c] : [r.c, r.from];
    const e1 = r.a === 'h' ? [r.to, r.c] : [r.c, r.to];
    [e0, e1].forEach(([x, z]) => { addNode(key(x, z), x, z); stops[i].push(key(x, z)); });
  });
  ROADS.forEach((r, i) => ROADS.forEach((s, j) => {
    if (r.a === 'h' && s.a === 'v' && s.c >= r.from && s.c <= r.to && r.c >= s.from && r.c <= s.to) {
      const k = key(s.c, r.c); addNode(k, s.c, r.c); stops[i].push(k); stops[j].push(k);
    }
  }));
  // each POI door connects to the nearest road
  const poiNode = {};
  POIS.forEach((p) => {
    let best = null, bi = -1;
    ROADS.forEach((r, i) => { const pr = projectOnRoad(r, p.x, p.z); if (!best || pr.d < best.d) { best = pr; bi = i; } });
    const dId = 'D:' + p.id; addNode(dId, p.x, p.z);
    const k = key(best.x, best.z); addNode(k, best.x, best.z);
    stops[bi].push(k); link(dId, k);
    poiNode[p.id] = dId;
  });
  ROADS.forEach((r, i) => {
    const uniq = Array.from(new Set(stops[i]));
    uniq.sort((a, b) => (r.a === 'h' ? nodes.get(a).x - nodes.get(b).x : nodes.get(a).z - nodes.get(b).z));
    for (let k = 0; k < uniq.length - 1; k++) link(uniq[k], uniq[k + 1]);
  });

  function nearest(x, z) {
    let best = null, bd = Infinity;
    nodes.forEach((n) => { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; best = n.id; } });
    return best;
  }
  function route(fromId, toId) {
    if (fromId === toId) return [nodes.get(fromId)];
    const dist = new Map([[fromId, 0]]), prev = new Map(), open = new Set([fromId]);
    while (open.size) {
      let cur = null, cd = Infinity;
      open.forEach((id) => { if (dist.get(id) < cd) { cd = dist.get(id); cur = id; } });
      open.delete(cur);
      if (cur === toId) break;
      nodes.get(cur).edges.forEach((e) => {
        const nd = cd + e.w;
        if (nd < (dist.has(e.to) ? dist.get(e.to) : Infinity)) { dist.set(e.to, nd); prev.set(e.to, cur); open.add(e.to); }
      });
    }
    if (!dist.has(toId)) return null;
    const out = []; let c = toId;
    while (c) { out.unshift(nodes.get(c)); c = prev.get(c); }
    return out;
  }
  const length = (pts) => { let d = 0; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); return d; };
  return { nodes, poiNode, nearest, route, length };
}

export function roadDistance(x, z) {
  let d = Infinity;
  ROADS.forEach((r) => { d = Math.min(d, projectOnRoad(r, x, z).d); });
  return d - ROAD_HALF;
}
