// Shared helper for optional native DSH integration tests.
// Supports both DSH 0.2.x (SessionStore exported from @deepseek-ai/dsh-session
// with ctx.sessions.create/fork) and DSH 0.3.x (SessionStore split into
// @deepseek-ai/dsh-session-store + ArraySessionData in @deepseek-ai/dsh-session-data).
import { existsSync } from "node:fs";

export async function loadSessionRuntime(modulesRoot) {
  const resolve = (pkg) => new URL(`${pkg}/lib/index.js`, modulesRoot);
  const hasStore = existsSync(resolve("@deepseek-ai/dsh-session-store"));
  const hasData = existsSync(resolve("@deepseek-ai/dsh-session-data"));
  const [session, store, data] = await Promise.all([
    import(resolve("@deepseek-ai/dsh-session").href),
    hasStore ? import(resolve("@deepseek-ai/dsh-session-store").href) : Promise.resolve({}),
    hasData ? import(resolve("@deepseek-ai/dsh-session-data").href) : Promise.resolve({}),
  ]);
  return { ...session, ...store, ...data };
}

export function installTestSessionServices(ctx, runtime) {
  if (typeof runtime.SessionDataService === "function") {
    new runtime.SessionDataService(ctx);
  }
  const store = new runtime.SessionStore(ctx);
  return store;
}

export async function waitTestSessionServices(ctx) {
  // In DSH 0.3.x SessionStore registers requestHeader/requestContext states asynchronously
  // via ctx.inject(['sessionData'], ...); flush the microtask queue so Session.requestHeader() works.
  await Promise.resolve();
  await Promise.resolve();
}

export async function prepareForkSeed(forkProvider, parentAgent, runtime) {
  if (typeof forkProvider?.prepareContinuable === "function") {
    return forkProvider.prepareContinuable({ parent: parentAgent });
  }
  if (forkProvider?.inheritsParentContext === false) {
    return {};
  }
  // DSH 0.3.x: ForkInProcessProvider is declarative (inheritsParentContext: true);
  // the subagent manager forks completed turns using buildForkCreation.
  const events = parentAgent.session.snapshotEvents();
  const lastEnd = events.findLast((e) => e.type === "turn/end");
  const at = lastEnd ? lastEnd.seq : events.length - 1;
  const creation = runtime.buildForkCreation(parentAgent.session, "synthetic-fork-seed", { at });
  return { seed: creation.options?.seed ?? creation.seed };
}

export function createTestSession(sessions, runtime, id, options = {}) {
  if (typeof sessions.create === "function") {
    return sessions.create(id, options);
  }
  const meta = {
    ...(options.meta ?? {}),
    ...(options.seed !== undefined && options.meta?.isSeeded === undefined ? { isSeeded: true } : {}),
  };
  const header = runtime.buildSessionHeader(id, meta);
  const seed = options.seed;
  const inherited = options.inheritedEventCount ?? (seed ? seed.length : 0);
  const checked = runtime.checkSessionLog(id, header, seed, runtime.SessionLogOffset(inherited), "live");
  const service = sessions.ctx?.get?.("sessionData");
  const data = new runtime.ArraySessionData(checked, service);
  const session = sessions.prepare(data, { mode: "create" });
  sessions.enter(session);
  sessions.announce(session);
  return session;
}

export function createDetachedTestSession(runtime, id, cwd, extra = {}, ctx = undefined) {
  if (typeof runtime.Session?.create === "function") {
    return runtime.Session.create(id, undefined, {
      version: 4, id, createdAt: 1000, cwd, isSeeded: false, delegationDepth: 0, ...extra,
    });
  }
  const header = runtime.buildSessionHeader(id, { createdAt: 1000, cwd, isSeeded: false, delegationDepth: 0, ...extra });
  const checked = runtime.checkSessionLog(id, header, undefined, runtime.SessionLogOffset(0), "live");
  const service = ctx?.get?.("sessionData");
  const data = new runtime.ArraySessionData(checked, service);
  return runtime.Session.fromData(data, { mode: "create" });
}

export function forkTestSession(sessions, runtime, source, throughSeq, newId) {
  if (typeof sessions.fork === "function") {
    return sessions.fork(source, throughSeq, newId);
  }
  const creation = runtime.buildForkCreation(source, newId, { at: throughSeq });
  const seed = creation.options?.seed ?? creation.seed;
  const inherited = creation.options?.inheritedEventCount ?? creation.inheritedEventCount ?? (seed ? seed.length : 0);
  const checked = runtime.checkSessionLog(
    newId, creation.header, seed, runtime.SessionLogOffset(inherited), "live",
  );
  const service = sessions.ctx?.get?.("sessionData");
  const data = new runtime.ArraySessionData(checked, service);
  const session = sessions.prepare(data, { mode: "create" });
  sessions.enter(session);
  sessions.announce(session);
  return session;
}

export function restoreTestSession(runtime, id, events, header, inheritedEventCount, eventState, ctx = undefined) {
  if (typeof runtime.Session?.fromRestore === "function") {
    return runtime.Session.fromRestore(id, events, header, inheritedEventCount, eventState);
  }
  const checked = runtime.checkSessionLog(id, header, events, runtime.SessionLogOffset(inheritedEventCount), "live");
  const service = ctx?.get?.("sessionData");
  const data = new runtime.ArraySessionData(checked, service);
  return runtime.Session.fromData(data, { mode: "restore" });
}
