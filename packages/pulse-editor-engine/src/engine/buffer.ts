export interface EditOp {
  start: number;
  end: number;
  inserted: string;
  timestamp: number;
}

export class RopeBuffer {
  private chunks: string[];
  private undoStack: EditOp[] = [];
  private redoStack: EditOp[] = [];

  constructor(initial = "") {
    this.chunks = initial.length ? [initial] : [];
  }

  get length(): number {
    return this.chunks.reduce((acc, c) => acc + c.length, 0);
  }

  toString(): string {
    return this.chunks.join("");
  }

  applyEdit(start: number, end: number, inserted: string, recordUndo = true): void {
    const full = this.toString();
    const clampedStart = Math.max(0, Math.min(start, full.length));
    const clampedEnd = Math.max(clampedStart, Math.min(end, full.length));
    const removed = full.slice(clampedStart, clampedEnd);

    const next = full.slice(0, clampedStart) + inserted + full.slice(clampedEnd);
    this.chunks = next.length ? [next] : [];

    if (recordUndo) {
      this.undoStack.push({
        start: clampedStart,
        end: clampedStart + inserted.length,
        inserted: removed,
        timestamp: Date.now(),
      });
      this.redoStack = [];
    }
  }

  undo(): boolean {
    const op = this.undoStack.pop();
    if (!op) return false;
    const current = this.toString();
    const currentSlice = current.slice(op.start, op.end);
    this.applyEdit(op.start, op.end, op.inserted, false);
    this.redoStack.push({
      start: op.start,
      end: op.start + op.inserted.length,
      inserted: currentSlice,
      timestamp: Date.now(),
    });
    return true;
  }

  redo(): boolean {
    const op = this.redoStack.pop();
    if (!op) return false;
    const current = this.toString();
    const currentSlice = current.slice(op.start, op.end);
    this.applyEdit(op.start, op.end, op.inserted, false);
    this.undoStack.push({
      start: op.start,
      end: op.start + op.inserted.length,
      inserted: currentSlice,
      timestamp: Date.now(),
    });
    return true;
  }

  search(query: string): number[] {
    if (!query) return [];
    const text = this.toString();
    const hits: number[] = [];
    let idx = text.indexOf(query);
    while (idx !== -1) {
      hits.push(idx);
      idx = text.indexOf(query, idx + Math.max(1, query.length));
    }
    return hits;
  }
}
