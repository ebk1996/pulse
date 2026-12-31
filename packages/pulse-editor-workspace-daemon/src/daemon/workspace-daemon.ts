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

export class WorkspaceDaemon {
  private sessions = new Map<string, WorkspaceSession>();

  createSession(id: string, roots: string[]): WorkspaceSession {
    const session: WorkspaceSession = {
      id,
      roots,
      openFiles: new Map(),
      diagnostics: new Map(),
    };
    this.sessions.set(id, session);
    return session;
  }

  syncDocument(sessionId: string, file: string, version: number): void {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error(`Unknown session: ${sessionId}`);
    session.openFiles.set(file, version);
  }

  publishDiagnostics(sessionId: string, file: string, items: Diagnostic[]): void {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error(`Unknown session: ${sessionId}`);
    session.diagnostics.set(file, items);
  }

  snapshot(sessionId: string) {
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    return {
      id: session.id,
      roots: session.roots,
      openFileCount: session.openFiles.size,
      diagnosticsCount: [...session.diagnostics.values()].reduce((n, d) => n + d.length, 0),
    };
  }
}
