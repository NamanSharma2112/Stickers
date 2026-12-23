import { CAST } from './cast.js';
import { sculpt } from './sculpt.js';

self.onmessage = ({ data: id }) => {
  const { verts, index } = sculpt(CAST[id]);
  self.postMessage({ id, verts, index }, [verts.buffer, index.buffer]);
};
