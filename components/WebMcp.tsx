'use client';
/**
 * WebMCP: offers the site's read-only tools (lib/agent-tools.ts) to AI agents running in the visitor's browser, on
 * every page. Each tool runs on this site's MCP server (/mcp). Browsers without WebMCP skip this entirely.
 * The contact form is a WebMCP tool too, declared with toolname/tooldescription in components/outcrowd/contact-us/Main.tsx.
 */
import { useEffect } from 'react';
import { TOOLS } from '@/lib/agent-tools';

type ToolResult = { content?: { type: string; text?: string }[]; structuredContent?: unknown; isError?: boolean };
interface ModelContext {
  registerTool(tool: Record<string, unknown>, options?: { signal?: AbortSignal }): unknown;
}

async function run(name: string, args: unknown, signal?: AbortSignal) {
  try {
    const r = await fetch('/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args ?? {} } }),
      signal,
    });
    const j = (await r.json()) as { result?: ToolResult; error?: { message: string } };
    if (j.error) return { error: j.error.message };
    return j.result ?? { error: 'No result' };
  } catch (e) {
    return { error: (e as Error).name === 'AbortError' ? 'Cancelled' : 'Could not reach beyondlogik.com' };
  }
}

export default function WebMcp() {
  useEffect(() => {
    const mc = ((document as unknown as { modelContext?: ModelContext }).modelContext
      ?? (navigator as unknown as { modelContext?: ModelContext }).modelContext);
    if (!mc || typeof mc.registerTool !== 'function') return;
    const stop = new AbortController();
    const handles: unknown[] = [];
    for (const t of TOOLS) {
      try {
        handles.push(mc.registerTool({
          name: t.name,
          title: t.title,
          description: t.description,
          inputSchema: t.inputSchema,
          annotations: { readOnlyHint: true },
          execute: (input: unknown, client?: { signal?: AbortSignal }) => run(t.name, input, client?.signal),
        }, { signal: stop.signal }));
      } catch { /* already registered, or an older WebMCP build: skip this tool */ }
    }
    return () => {
      stop.abort();
      // early WebMCP builds returned a handle to unregister with, instead of taking a signal
      for (const h of handles) (h as { unregister?: () => void } | undefined)?.unregister?.();
    };
  }, []);
  return null;
}
