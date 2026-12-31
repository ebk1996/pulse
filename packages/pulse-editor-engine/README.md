# Pulse Editor Engine

The current editor engine contains RopeBuffer, a minimal editable text buffer with search, bounded undo/redo history and offset validation.

Despite its historical name, RopeBuffer currently stores content as one flat string chunk. It is suitable as an MVP state primitive, not as a high-performance balanced rope or a large-file editor engine. Incremental parsing, collaborative editing, language services, persistence and large-file benchmarks are not implemented.
