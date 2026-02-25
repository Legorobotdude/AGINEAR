import { serializeNodes } from '../parser/markdown-cst.js';
import type { RoadmapCST } from '../parser/roadmap-parser.js';

export function serializeRoadmap(cst: RoadmapCST): string {
  return serializeNodes(cst.nodes);
}
