// ── Mho Tauri dashboard — command execution UI ─────────────────────────
//
// This component only composes the command controls and output panel. The
// command definitions, URL input and execution state live in `useMhoRunner`.

import { Box, Divider } from "@mui/material";
import CommandOutput from "./dashboard/CommandOutput";
import CommandPanel from "./dashboard/CommandPanel";
import { useMhoRunner } from "../hooks/useMhoRunner";

export default function Dashboard() {
  const runner = useMhoRunner();

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minHeight: 0,
      }}
    >
      <CommandPanel
        selectedCmdId={runner.selectedCmdId}
        selectedCmd={runner.selectedCmd}
        selectedState={runner.selectedState}
        previewCommand={runner.previewCommand}
        urlInput={runner.urlInput}
        onSelectCommand={runner.selectCommand}
        onRun={runner.runSelected}
        onCancel={runner.cancel}
        onUrlChange={runner.changeUrl}
        onClearUrl={runner.clearUrl}
      />
      <Divider sx={{ my: 1.5 }} />
      <CommandOutput
        selectedCmd={runner.selectedCmd}
        state={runner.selectedState}
      />
    </Box>
  );
}
