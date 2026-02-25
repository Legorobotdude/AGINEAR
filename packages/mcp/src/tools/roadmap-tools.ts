import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  parseRoadmapCST,
  roadmapDocumentFromCST,
  serializeRoadmap,
  updateMilestone,
  readMarkdownFile,
  writeMarkdownFile,
  type RoadmapDocument,
  type Milestone,
} from '@devplan/core';

interface MilestoneMatch {
  id: string;
  title: string;
}

function findMilestoneBySearch(doc: RoadmapDocument, search: string): MilestoneMatch | { ambiguous: MilestoneMatch[] } | null {
  const matches: MilestoneMatch[] = [];
  const searchLower = search.toLowerCase();

  for (const milestone of doc.milestones) {
    if (
      milestone.id.startsWith(search) ||
      milestone.title.toLowerCase().includes(searchLower)
    ) {
      matches.push({ id: milestone.id, title: milestone.title });
    }
  }

  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];
  return { ambiguous: matches };
}

function errorResult(message: string) {
  return { content: [{ type: 'text' as const, text: message }], isError: true };
}

function textResult(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

export function registerRoadmapTools(server: McpServer, roadmapPath: string): void {
  server.tool(
    'get_roadmap',
    'Get the full project roadmap as JSON',
    {},
    async () => {
      try {
        const content = await readMarkdownFile(roadmapPath);
        const cst = parseRoadmapCST(content);
        const doc = roadmapDocumentFromCST(cst);
        return textResult(doc);
      } catch (err) {
        return errorResult(`Failed to read roadmap: ${(err as Error).message}`);
      }
    },
  );

  server.tool(
    'update_milestone',
    'Update a milestone status or progress in roadmap.md',
    {
      search: z.string(),
      status: z.string().optional(),
      progress: z.number().optional(),
    },
    async (params) => {
      try {
        const content = await readMarkdownFile(roadmapPath);
        const cst = parseRoadmapCST(content);
        const doc = roadmapDocumentFromCST(cst);

        const match = findMilestoneBySearch(doc, params.search);
        if (!match) return errorResult(`No milestone found matching "${params.search}"`);
        if ('ambiguous' in match) {
          const list = match.ambiguous.map((m) => `  - [${m.id}] ${m.title}`).join('\n');
          return errorResult(`Ambiguous match for "${params.search}". Matching milestones:\n${list}`);
        }

        const updates: { status?: string; progress?: number } = {};
        if (params.status !== undefined) updates.status = params.status;
        if (params.progress !== undefined) updates.progress = params.progress;

        const ok = updateMilestone(cst, match.id, updates);
        if (!ok) return errorResult(`Failed to update milestone "${match.title}"`);

        const serialized = serializeRoadmap(cst);
        await writeMarkdownFile(roadmapPath, serialized);

        // Re-read to return updated state
        const updatedCst = parseRoadmapCST(serialized);
        const updatedDoc = roadmapDocumentFromCST(updatedCst);
        const updatedMilestone = updatedDoc.milestones.find((m) => m.title === match.title);

        return textResult({
          status: 'updated',
          milestone: updatedMilestone ?? { id: match.id, title: match.title, ...updates },
        });
      } catch (err) {
        return errorResult(`Failed to update milestone: ${(err as Error).message}`);
      }
    },
  );
}
