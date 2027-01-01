// ── Dashboard command output panel ───────────────────────────────────────

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Box, Paper, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { CommandState, MhoCommandDef, MhoCommandId } from "../../types";
import { formatCommandLines } from "./commandText";

// ── URL detection regex ──────────────────────────────────────────────────
const URL_RE = /https?:\/\/[^\s<>"'{}|\\^`[\])]+/gi;

/** Split text into segments, converting URLs into <a> elements. */
function linkify(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  URL_RE.lastIndex = 0;
  while ((match = URL_RE.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    parts.push(
      <Box
        component="a"
        key={match.index}
        href={match[0]}
        target="_blank"
        rel="noopener noreferrer"
        sx={{ color: "#6ea8fe", textDecoration: "underline" }}
      >
        {match[0]}
      </Box>,
    );
    last = URL_RE.lastIndex;
  }
  if (last < text.length) {
    parts.push(text.slice(last));
  }
  return parts;
}

export interface CommandOutputProps {
  selectedCmd: MhoCommandDef<MhoCommandId>;
  state: CommandState | undefined;
}

export default function CommandOutput({
  selectedCmd,
  state,
}: CommandOutputProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);
  const copiedTimer = useRef<number | null>(null);
  const longPressTimer = useRef<number | null>(null);
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);

  const hasOutput = !!state?.output || !!state?.error;

  const clearLongPress = useCallback(() => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    pressOrigin.current = null;
  }, []);

  useEffect(
    () => () => {
      clearLongPress();
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current);
      }
    },
    [clearLongPress],
  );

  // ── Copy output to clipboard (long press) ────────────────────
  const handleCopyOutput = useCallback(async () => {
    if (!state?.output && !state?.error) return;
    const command = state.command ?? `mho ${selectedCmd.args.join(" ")}`;
    const lines: string[] = [...formatCommandLines(command)];
    if (state.output) {
      if (state.output.stdout) lines.push(state.output.stdout.trimEnd());
      if (state.output.stderr)
        lines.push(`[stderr] ${state.output.stderr.trimEnd()}`);
      lines.push(`[${t("dashboard.exit")}: ${state.output.exit_code}]`);
    }
    if (state.error) lines.push(t("dashboard.error", { message: state.error }));
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current);
      }
      copiedTimer.current = window.setTimeout(() => {
        copiedTimer.current = null;
        setCopied(false);
      }, 1400);
    } catch (e) {
      console.warn("Copy failed:", e);
    }
  }, [selectedCmd, state, t]);

  const startLongPress = useCallback(
    (e: ReactPointerEvent) => {
      if (e.button !== 0 || !hasOutput) return;
      clearLongPress();
      pressOrigin.current = { x: e.clientX, y: e.clientY };
      longPressTimer.current = window.setTimeout(() => {
        longPressTimer.current = null;
        pressOrigin.current = null;
        void handleCopyOutput();
      }, 550);
    },
    [clearLongPress, handleCopyOutput, hasOutput],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent) => {
      const origin = pressOrigin.current;
      if (!origin) return;
      if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 10) {
        clearLongPress();
      }
    },
    [clearLongPress],
  );

  // ── Auto-scroll output ────────────────────────────────────────
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [state]);

  return (
    <Box
      sx={{
        flex: 1,
        display: "flex",
        px: 2,
        pb: 2,
        minHeight: 0,
      }}
    >
      <Box
        sx={{
          position: "relative",
          flex: 1,
          minHeight: 0,
          display: "flex",
        }}
      >
        <Paper
          ref={outputRef}
          elevation={3}
          onPointerDown={startLongPress}
          onPointerMove={handlePointerMove}
          onPointerUp={clearLongPress}
          onPointerLeave={clearLongPress}
          onPointerCancel={clearLongPress}
          sx={{
            flex: 1,
            p: { xs: 1.5, sm: 2 },
            overflow: "auto",
            bgcolor: "#1e1e1e",
            color: "#d4d4d4",
            fontFamily:
              "'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace",
            fontSize: 13,
            lineHeight: 1.6,
            borderRadius: 1,
            userSelect: "none",
            colorScheme: "dark",
            "&::-webkit-scrollbar": { width: 8, height: 8 },
            "&::-webkit-scrollbar-track": { background: "transparent" },
            "&::-webkit-scrollbar-thumb": {
              backgroundColor: "rgba(255, 255, 255, 0.28)",
              borderRadius: 4,
            },
            "&::-webkit-scrollbar-thumb:hover": {
              backgroundColor: "rgba(255, 255, 255, 0.45)",
            },
          }}
        >
          {(() => {
            if (
              !state ||
              (state.status === "idle" && !state.output && !state.error)
            ) {
              return (
                <Typography
                  component="div"
                  sx={{ color: "#808080", fontFamily: "inherit" }}
                >
                  {t("dashboard.outputPlaceholder")}
                </Typography>
              );
            }
            const command =
              state.command ?? `mho ${selectedCmd.args.join(" ")}`;
            return (
              <Box>
                <Box
                  component="div"
                  sx={{
                    color: "#569cd6",
                    fontWeight: 600,
                    fontFamily: "inherit",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-all",
                  }}
                >
                  {formatCommandLines(command).join("\n")}
                </Box>
                {state.status === "running" && (
                  <Box
                    component="div"
                    sx={{
                      color: "#808080",
                      fontStyle: "italic",
                      fontFamily: "inherit",
                    }}
                  >
                    {t("dashboard.executing")}
                  </Box>
                )}
                {state.output && (
                  <>
                    {state.output.stdout && (
                      <Box
                        component="div"
                        sx={{
                          color: "#d4d4d4",
                          fontFamily: "inherit",
                          mt: 0.25,
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-all",
                        }}
                      >
                        {linkify(state.output.stdout.trimEnd())}
                      </Box>
                    )}
                    {state.output.stderr && (
                      <Box
                        component="div"
                        sx={{
                          color: "#f48771",
                          fontFamily: "inherit",
                          mt: 0.25,
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-all",
                        }}
                      >
                        {linkify(state.output.stderr.trimEnd())}
                      </Box>
                    )}
                    <Box
                      component="div"
                      sx={{
                        color:
                          state.output.exit_code === 0 ? "#6a9955" : "#f44747",
                        fontSize: 11,
                        fontFamily: "inherit",
                        mt: 0.25,
                      }}
                    >
                      [{t("dashboard.exit")}: {state.output.exit_code}]
                    </Box>
                  </>
                )}
                {state.error && (
                  <Box
                    component="div"
                    sx={{ color: "#f44747", fontFamily: "inherit", mt: 0.25 }}
                  >
                    {t("dashboard.error", { message: state.error })}
                  </Box>
                )}
              </Box>
            );
          })()}
        </Paper>
        {copied && (
          <Box
            role="status"
            sx={{
              position: "absolute",
              right: 12,
              bottom: 12,
              px: 1.25,
              py: 0.5,
              borderRadius: 1,
              bgcolor: "rgba(0, 0, 0, 0.72)",
              color: "#fff",
              fontSize: 12,
              pointerEvents: "none",
            }}
          >
            {t("dashboard.copied")}
          </Box>
        )}
      </Box>
    </Box>
  );
}
