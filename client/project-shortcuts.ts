import { useLayoutEffect } from "react";
import { useAgents } from "@getpaseo/plugin/client";

// Only tell the companion workspace view about shortcuts that are mounted in
// this client. No Bot records, credentials or persisted sidebar state change.
const channel = Symbol.for("paseo.project-assistant-tiles.v1");
type Channel = {
  tiles: Map<symbol, readonly string[]>;
  visible: ReadonlySet<string>;
  listeners: Set<() => void>;
};
const registry = globalThis as typeof globalThis & { [channel]?: Channel };
const state: Channel = registry[channel] ??= { tiles: new Map(), visible: new Set(), listeners: new Set() };
function publish() {
  state.visible = new Set([...state.tiles.values()].flat());
  for (const notify of state.listeners) notify();
}

export function useProjectShortcuts(hostId: string) {
  const groups = useAgents({
    where: agent => agent.hostId === hostId && !agent.background && !agent.parentAgentId &&
      agent.labels?.["alice.role"] === "project-coordinator" &&
      /[\\/]\.paseo[\\/]project-bots[\\/]?$/.test(agent.cwd),
    groupBy: agent => agent.title?.split(/\s+·\s+/, 1)[0]?.trim() || "",
    orderBy: "createdAt",
  });
  useLayoutEffect(() => {
    const keys = groups.flatMap(group => group.items.map(ref => ref.key));
    if (keys.length === 0) return;
    const token = Symbol();
    state.tiles.set(token, keys);
    publish();
    return () => { state.tiles.delete(token); publish(); };
  }, [groups]);
  return groups.flatMap(group => group.items.map(ref => ({ ref, name: group.key })));
}
