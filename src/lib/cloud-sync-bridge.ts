'use client';

/**
 * Tiny bridge so non-React code (store actions, login page) can ask the
 * PortalCloudSyncProvider to save immediately or re-download member data.
 */
type Handlers = {
  flush: () => Promise<void>;
  refresh: () => Promise<void>;
  isActive: () => boolean;
};

let handlers: Handlers | null = null;

export function registerCloudSyncHandlers(next: Handlers | null) {
  handlers = next;
}

export async function flushPortalState(): Promise<void> {
  await handlers?.flush();
}

export async function refreshPortalState(): Promise<void> {
  await handlers?.refresh();
}

export function isCloudSyncActive(): boolean {
  return handlers?.isActive() ?? false;
}
