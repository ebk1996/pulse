import { isAbsolute, relative, resolve, sep } from "node:path";

export interface Diagnostic {
  file: string;
  line: number;
  column: number;
  severity: "error" | "warning" | "info";
  message: string;
  source: string;
}

export interface WorkspaceSession {
  id: string;
  roots: string[];
  openFiles: Map<string, number>;
  diagnostics: Map<string, Diagnostic[]>;
}

function isWithinRoot(file: string, root: string): boolean {
  const rel = relative(resolve(root), resolve(file));
  return rel === "" || (rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

export class WorkspaceDaemon {
  private sessions = new Map<string, WorkspaceSession>();

  createSession(id: string, roots: string[]): WorkspaceSession {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) {
      throw new Error("Invalid workspace session id.");
    }
    if (this.sessions.has(id)) throw new Error(`Workspace session already exists: ${id}`);
    if (!Array.isArray(roots) || roots.length === 0 ||
        roots.some((root) => typeof root !== "string" || !isAbsolute(root))) {
      throw new Error("Workspace roots must be a non-empty list of absolute paths.");
    }
    const normalizedRoots = [...new Set(roots.map((root) => resolve(root)))];
    const session: WorkspaceSession = {
      id,
      roots: normalizedRoots,
      openFiles: new Map(),
      diagnostics: new Map(),
    };
    this.sessions.set(id, session);
    return session;
  }

  private requireSession(sessionId: string): WorkspaceSession {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error(`Unknown session: ${sessionId}`);
    return session;
  }

  private assertInWorkspace(session: WorkspaceSession, file: string): string {
    if (typeof file !== "string" || !isAbsolute(file)) {
      throw new Error("Workspace file paths must be absolute.");
    }
    const normalized = resolve(file);
    if (!session.roots.some((root) => isWithinRoot(normalized, root))) {
      throw new Error("File is outside the workspace roots.");
    }
    return normalized;
  }

  syncDocument(sessionId: string, file: string, version: number): void {
    const session = this.requireSession(sessionId);
    const normalized = this.assertInWorkspace(session, file);
    if (!Number.isSafeInteger(version) || version < 0) {
      throw new Error("Document version must be a non-negative safe integer.");
    }
    session.openFiles.set(normalized, version);
  }

  publishDiagnostics(sessionId: string, file: string, items: Diagnostic[]): void {
    const session = this.requireSession(sessionId);
    const normalized = this.assertInWorkspace(session, file);
    if (!Array.isArray(items)) throw new Error("Diagnostics must be an array.");
    for (const item of items) {
      if (!Number.isSafeInteger(item.line) || item.line < 0 ||
          !Number.isSafeInteger(item.column) || item.column < 0 ||
          !["error", "warning", "info"].includes(item.severity) ||
          typeof item.message !== "string" || typeof item.source !== "string") {
        throw new Error("Invalid diagnostic record.");
      }
    }
    session.diagnostics.set(normalized, items.map((item) => ({ ...item, file: normalized })));
  }

  closeSession(sessionId: string): boolean {
    return this.sessions.delete(sessionId);
  }

  snapshot(sessionId: string) {
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    return {
      id: session.id,
      roots: [...session.roots],
      openFileCount: session.openFiles.size,
      diagnosticsCount: [...session.diagnostics.values()].reduce((n, diagnostics) => n + diagnostics.length, 0),
    };
  }
}
