import { useSyncExternalStore } from 'react'
import { createWorkspace, parseWorkspace, type Workspace } from '../domain/session'

export const workspaceKey = 'one-day-reset.workspace'
type Status = 'ready' | 'invalid' | 'writeFailed'
type Snapshot = { workspace: Workspace; status: Status }

function read(): { raw: string | null; snapshot: Snapshot } {
  let raw: string | null
  try {
    raw = localStorage.getItem(workspaceKey)
  } catch {
    return { raw: null, snapshot: { workspace: createWorkspace(), status: 'writeFailed' } }
  }
  try {
    return {
      raw,
      snapshot: {
        workspace: raw === null ? createWorkspace() : parseWorkspace(raw),
        status: 'ready',
      },
    }
  } catch {
    return { raw, snapshot: { workspace: createWorkspace(), status: 'invalid' } }
  }
}

const listeners = new Set<() => void>()
let { raw: lastStored, snapshot } = read()

function publish(next: Snapshot) {
  snapshot = next
  listeners.forEach((listener) => listener())
}

function refresh() {
  const result = read()
  if (result.raw === lastStored || result.snapshot.status === 'writeFailed') return
  lastStored = result.raw
  publish(result.snapshot)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

window.addEventListener('storage', (event) => {
  if (event.key === workspaceKey || event.key === null) refresh()
})

export function updateWorkspace(update: (current: Workspace) => Workspace, restore = false) {
  refresh()
  const workspace = update(snapshot.workspace)
  if (workspace === snapshot.workspace && !restore) return
  if (snapshot.status === 'invalid' && !restore) {
    publish({ workspace, status: 'invalid' })
    return
  }
  try {
    const raw = JSON.stringify(workspace)
    localStorage.setItem(workspaceKey, raw)
    lastStored = raw
    publish({ workspace, status: 'ready' })
  } catch {
    publish({ workspace, status: 'writeFailed' })
  }
}

export function getWorkspaceSnapshot() {
  return snapshot
}

export function useWorkspace() {
  return useSyncExternalStore(subscribe, getWorkspaceSnapshot)
}
