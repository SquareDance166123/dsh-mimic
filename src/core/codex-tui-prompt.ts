/**
 * No generic GPT-5.2 prompt is injected by the 0.178 TUI compatibility policy.
 * The installed client selects its developer prompt from model/runtime state;
 * an observed prompt is not a universal instruction template for every model.
 * Source instructions are retained as developer messages by codex-tui.ts.
 */
export const CODEX_TUI_DEFAULT_INSTRUCTIONS = '';
