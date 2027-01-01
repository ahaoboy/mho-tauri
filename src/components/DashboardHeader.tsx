// ── Dashboard header bar ────────────────────────────────────────────────

import { useState, useCallback } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { AppBar, Box, IconButton, Toolbar, Typography } from "@mui/material";
import { Terminal, Logout, GitHub } from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import { useTerminalTheme } from "../hooks/useTerminalTheme";
import { useStore } from "../store";

const REPOSITORY_URL = "https://github.com/ahaoboy/mho-tauri";

// ── Component ────────────────────────────────────────────────────────────

export default function DashboardHeader() {
  const { t } = useTranslation();
  const username = useStore((s) => s.username);
  const host = useStore((s) => s.host);
  const port = useStore((s) => s.port);
  const mhoPath = useStore((s) => s.mhoPath);
  const disconnect = useStore((s) => s.disconnect);

  const [copied, setCopied] = useState(false);
  const { chrome } = useTerminalTheme();

  const connectionString = `${username}@${host}:${port}`;

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(connectionString);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }, [connectionString]);

  const handleOpenRepository = useCallback(() => {
    void openUrl(REPOSITORY_URL).catch((e) =>
      console.error("Failed to open repository URL:", e),
    );
  }, []);

  return (
    <AppBar
      position="static"
      color="transparent"
      elevation={0}
      sx={{
        borderBottom: 1,
        borderColor: "divider",
        bgcolor: chrome.bg,
        backdropFilter: "blur(8px)",
      }}
    >
      <Toolbar variant="dense" sx={{ gap: 0.5 }}>
        <Terminal sx={{ fontSize: 18, color: "primary.main" }} />
        <Typography
          variant="body2"
          color="text.secondary"
          noWrap
          onClick={handleCopy}
          title={t("dashboard.copyHint", {
            connection: connectionString,
            path: mhoPath,
          })}
          sx={{
            flex: 1,
            fontFamily: "monospace",
            ml: 0.5,
            cursor: "pointer",
            userSelect: "none",
            "&:hover": { color: "text.primary" },
          }}
        >
          {copied ? (
            t("dashboard.copied")
          ) : (
            <>
              {connectionString}
              <Box
                component="span"
                sx={{ display: { xs: "none", sm: "inline" } }}
              >
                {`  ·  ${mhoPath}`}
              </Box>
            </>
          )}
        </Typography>

        <IconButton
          size="small"
          onClick={handleOpenRepository}
          title={t("dashboard.repository")}
        >
          <GitHub sx={{ fontSize: 18 }} />
        </IconButton>

        <IconButton
          size="small"
          color="error"
          onClick={disconnect}
          title={t("dashboard.disconnect")}
        >
          <Logout sx={{ fontSize: 18 }} />
        </IconButton>
      </Toolbar>
    </AppBar>
  );
}
