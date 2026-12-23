/* Builds bodies off the main thread, and falls back to it where module workers are not allowed. */
import { CAST } from './cast.js';
import { assemble, sculpt } from './sculpt.js';

const bodies = new Map();
const waiting = new Map();
let worker;

function finish(id, mesh) {
  const { bones, full } = assemble(CAST[id]);
  const body = { ...mesh, bones, field: full };
  bodies.set(id, body);
  const list = waiting.get(id) || [];
  waiting.delete(id);
  for (const f of list) f(body);
}

/** One at a time, yielding between bodies so the page stays responsive. */
let local = false;
function buildHere() {
  if (local) return;
  local = true;
  const step = () => {
    const [id] = waiting.keys();
    if (!id) {
      local = false;
      return;
    }
    finish(id, sculpt(CAST[id]));
    setTimeout(step, 30);
  };
  setTimeout(step, 0);
}

function start() {
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (waiting.has(data.id)) finish(data.id, data);
    };
    worker.onerror = (e) => {
      e.preventDefault?.();
      worker = null;
      buildHere();
    };
  } catch {
    worker = null;
  }
}

export const getBody = (id) => bodies.get(id) || null;

export function requestBody(id, done) {
  if (bodies.has(id)) return done(bodies.get(id));
  if (waiting.has(id)) return waiting.get(id).push(done);
  waiting.set(id, [done]);
  if (worker === undefined) start();
  if (worker) worker.postMessage(id);
  else buildHere();
}
