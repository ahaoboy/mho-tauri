// ── Dashboard command formatting helpers ─────────────────────────────────

/** Command text as displayed lines, one `$ ` prompt per command. */
export function formatCommandLines(command: string): string[] {
  return command.split("\n").map((line) => `$ ${line}`);
}
