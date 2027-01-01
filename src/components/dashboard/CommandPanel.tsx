// ── Dashboard command controls ───────────────────────────────────────────

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Box,
  Button,
  CircularProgress,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";
import {
  PlayArrow,
  Stop,
  Info,
  Settings,
  CheckCircle,
  Check,
  Clear,
  ContentCopy,
  Error as ErrorIcon,
} from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import {
  type CommandState,
  type MhoCommandDef,
  type MhoCommandId,
  MHO_COMMANDS,
  isUrlCommand,
} from "../../types";
import { formatCommandLines } from "./commandText";

/** Icon per command id (used in Run button). */
const CMD_ICONS: Record<MhoCommandId, ReactNode> = {
  status: <Info />,
  start: <PlayArrow />,
  stop: <Stop />,
  config: <Settings />,
};

function StatusIndicator({ state }: { state: CommandState | undefined }) {
  if (!state || state.status === "idle") return null;
  if (state.status === "running") {
    return <CircularProgress size={16} />;
  }
  if (state.status === "success") {
    return <CheckCircle sx={{ fontSize: 18, color: "success.main" }} />;
  }
  return <ErrorIcon sx={{ fontSize: 18, color: "error.main" }} />;
}

export interface CommandPanelProps {
  selectedCmdId: MhoCommandId;
  selectedCmd: MhoCommandDef<MhoCommandId>;
  selectedState: CommandState | undefined;
  previewCommand: string;
  urlInput: string;
  onSelectCommand: (id: MhoCommandId) => void;
  onRun: () => void;
  onCancel: () => void;
  onUrlChange: (value: string) => void;
  onClearUrl: () => void;
}

export default function CommandPanel({
  selectedCmdId,
  selectedCmd,
  selectedState,
  previewCommand,
  urlInput,
  onSelectCommand,
  onRun,
  onCancel,
  onUrlChange,
  onClearUrl,
}: CommandPanelProps) {
  const { t } = useTranslation();
  const [linkCopied, setLinkCopied] = useState(false);
  const copiedTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current);
      }
    },
    [],
  );

  const handleCopyUrl = useCallback(async () => {
    const url = urlInput.trim();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      if (copiedTimer.current !== null) {
        window.clearTimeout(copiedTimer.current);
      }
      copiedTimer.current = window.setTimeout(() => {
        copiedTimer.current = null;
        setLinkCopied(false);
      }, 1400);
    } catch (e) {
      console.warn("Copy failed:", e);
    }
  }, [urlInput]);

  const running = selectedState?.status === "running";
  const needsUrl = isUrlCommand(selectedCmd.id);

  return (
    <Box sx={{ px: 2, pt: 2, pb: 1 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <FormControl size="small" sx={{ flex: 1, minWidth: 0 }}>
          <InputLabel>{t("dashboard.command")}</InputLabel>
          <Select
            value={selectedCmdId}
            label={t("dashboard.command")}
            onChange={(e) => onSelectCommand(e.target.value as MhoCommandId)}
          >
            {MHO_COMMANDS.map((cmd) => (
              <MenuItem key={cmd.id} value={cmd.id} dense>
                {t(`dashboard.commands.${cmd.id}`)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {running ? (
          <Button
            variant="outlined"
            size="small"
            color="error"
            onClick={onCancel}
            sx={{ textTransform: "none", flexShrink: 0 }}
          >
            {t("dashboard.cancel")}
          </Button>
        ) : (
          <Button
            variant="contained"
            size="small"
            onClick={onRun}
            disabled={needsUrl && !urlInput.trim()}
            startIcon={CMD_ICONS[selectedCmdId] ?? <Settings />}
            sx={{ textTransform: "none", flexShrink: 0 }}
          >
            {t("dashboard.run")}
          </Button>
        )}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 20,
            flexShrink: 0,
          }}
        >
          <StatusIndicator state={selectedState} />
        </Box>
      </Stack>

      {/* URL input for commands that require a URL */}
      {needsUrl && (
        <TextField
          fullWidth
          size="small"
          type="password"
          placeholder="https://example.com"
          value={urlInput}
          onChange={(e) => onUrlChange(e.target.value)}
          sx={{ mt: 1 }}
          slotProps={{
            htmlInput: {
              style: { fontFamily: "monospace", fontSize: 13 },
              autoComplete: "off",
              inputMode: "url",
            },
            input: {
              endAdornment: urlInput ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label={t("dashboard.copyUrl")}
                    title={
                      linkCopied
                        ? t("dashboard.copied")
                        : t("dashboard.copyUrl")
                    }
                    onClick={() => void handleCopyUrl()}
                  >
                    {linkCopied ? (
                      <Check sx={{ fontSize: 18, color: "success.main" }} />
                    ) : (
                      <ContentCopy sx={{ fontSize: 18 }} />
                    )}
                  </IconButton>
                  <IconButton
                    size="small"
                    edge="end"
                    aria-label={t("dashboard.clearUrl")}
                    title={t("dashboard.clearUrl")}
                    onClick={onClearUrl}
                  >
                    <Clear sx={{ fontSize: 18 }} />
                  </IconButton>
                </InputAdornment>
              ) : undefined,
            },
          }}
        />
      )}

      {/* The command gets its own line: args can be long. */}
      <Box
        sx={{
          mt: 1,
          px: 1,
          py: 0.5,
          borderRadius: 1,
          border: 1,
          borderColor: "divider",
          bgcolor: "action.hover",
          fontFamily: "monospace",
          fontSize: 12,
          color: "text.secondary",
          whiteSpace: "pre-wrap",
          wordBreak: "break-all",
        }}
      >
        {formatCommandLines(previewCommand).join("\n")}
      </Box>
    </Box>
  );
}
