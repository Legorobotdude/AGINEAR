# DevPlan Roadmap

## V0.1 - Core Engine
status: completed
progress: 100%

Lossless CST parser, mutator, and serializer for todo.md and roadmap.md.

- [x] Schema types and defaults
- [x] CST parser with round-trip fidelity
- [x] Mutation operations
- [x] Serializer
- [x] Config loader

## V0.2 - Interfaces
status: in-progress
progress: 85%

CLI, MCP server, and Web GUI all powered by the shared core.

- [x] CLI with all commands
- [x] MCP server with 8 tools
- [x] Web GUI with Kanban board
- [x] Roadmap timeline view
- [ ] Drag-and-drop polish
- [ ] WebSocket reconnection

## V0.3 - Publish
status: planned

Bundle and publish to npm as a single zero-dep package.

- [ ] tsup bundling for single artifact
- [ ] npx devplan zero-install support
- [ ] README and documentation
- [ ] npm publish
