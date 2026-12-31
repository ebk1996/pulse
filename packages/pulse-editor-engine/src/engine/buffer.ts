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

  constructor(initial = "", private readonly maxHistory = 1000) {
    if (!Number.isInteger(maxHistory) || maxHistory < 1) {
      throw new Error("maxHistory must be a positive integer.");
    }
    this.chunks = initial.length ? [initial] : [];
  }

  get length(): number {
    return this.chunks.reduce((acc, chunk) => acc + chunk.length, 0);
  }

  get canUndo(): boolean { return this.undoStack.length > 0; }
  get canRedo(): boolean { return this.redoStack.length > 0; }

  toString(): string {
    return this.chunks.join("");
  }

  applyEdit(start: number, end: number, inserted: string, recordUndo = true): void {
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
      throw new Error("Edit offsets must be safe integers.");
    }
    if (typeof inserted !== "string") throw new Error("Inserted content must be a string.");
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
      if (this.undoStack.length > this.maxHistory) this.undoStack.shift();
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
    if (this.redoStack.length > this.maxHistory) this.redoStack.shift();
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
    if (this.undoStack.length > this.maxHistory) this.undoStack.shift();
    return true;
  }

  clearHistory(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  search(query: string): number[] {
    if (!query) return [];
    const text = this.toString();
    const hits: number[] = [];
    let index = text.indexOf(query);
    while (index !== -1) {
      hits.push(index);
      index = text.indexOf(query, index + Math.max(1, query.length));
    }
    return hits;
  }
}
