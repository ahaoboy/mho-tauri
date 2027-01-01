// ── Mho command runner hook ──────────────────────────────────────────────
//
// Owns the dashboard's selected command, URL input (seeded from the remote
// host) and execution state. UI components stay presentational and only
// receive the values and callbacks returned here.

import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  type CommandOutput,
  type CommandState,
  type MhoCommandDef,
  type MhoCommandId,
  type MhoCommandStep,
  CONFIG_URL_ARGS,
  DEFAULT_COMMAND_ID,
  MHO_COMMANDS,
  configUpdateSteps,
  isUrlCommand,
} from "../types";
import { useStore } from "../store";

export interface MhoRunner {
  selectedCmdId: MhoCommandId;
  selectedCmd: MhoCommandDef<MhoCommandId>;
  selectedState: CommandState | undefined;
  urlInput: string;
  previewCommand: string;
  selectCommand: (id: MhoCommandId) => void;
  changeUrl: (value: string) => void;
  clearUrl: () => void;
  runSelected: () => void;
  cancel: () => void;
}

export function useMhoRunner(): MhoRunner {
  const mhoPath = useStore((s) => s.mhoPath);
  const sshConfig = useStore((s) => s.sshConfig);

  const [selectedCmdId, setSelectedCmdId] =
    useState<MhoCommandId>(DEFAULT_COMMAND_ID);
  const [urlInput, setUrlInput] = useState("");
  const [commandStates, setCommandStates] = useState<
    Record<string, CommandState>
  >({});
  const urlTouchedRef = useRef(false);

  const selectedCmd =
    MHO_COMMANDS.find((c) => c.id === selectedCmdId) ?? MHO_COMMANDS[0];
  const selectedState = commandStates[selectedCmdId];

  const previewCommand = isUrlCommand(selectedCmd.id)
    ? configUpdateSteps(urlInput.trim())
        .map((step) => step.line)
        .join("\n")
    : `mho ${selectedCmd.args.join(" ")}`;

  // ── Run one or more mho commands in sequence ─────────────────
  const runSteps = useCallback(
    async (cmdId: MhoCommandId, steps: MhoCommandStep[]) => {
      const command = steps.map((step) => step.line).join("\n");
      const secrets = steps
        .map((step) => step.redact)
        .filter((secret): secret is string => !!secret);
      const redact = (text: string) =>
        secrets.reduce((out, secret) => out.split(secret).join("<url>"), text);

      setCommandStates((prev) => ({
        ...prev,
        [cmdId]: { status: "running", output: null, error: null, command },
      }));

      const stdout: string[] = [];
      const stderr: string[] = [];
      try {
        for (const step of steps) {
          const output: CommandOutput = await invoke("execute_mho", {
            sshConfig,
            mhoPath,
            args: step.args,
            timeoutSecs: 120,
          });
          if (output.stdout.trim())
            stdout.push(redact(output.stdout.trimEnd()));
          if (output.stderr.trim())
            stderr.push(redact(output.stderr.trimEnd()));
          if (output.exit_code !== 0) {
            setCommandStates((prev) => ({
              ...prev,
              [cmdId]: {
                status: "error",
                output: {
                  stdout: stdout.join("\n"),
                  stderr: stderr.join("\n"),
                  exit_code: output.exit_code,
                },
                error: null,
                command,
              },
            }));
            return;
          }
        }
        setCommandStates((prev) => ({
          ...prev,
          [cmdId]: {
            status: "success",
            output: {
              stdout: stdout.join("\n"),
              stderr: stderr.join("\n"),
              exit_code: 0,
            },
            error: null,
            command,
          },
        }));
      } catch (e) {
        const errMsg = redact(String(e));
        if (/cancelled/i.test(errMsg)) {
          setCommandStates((prev) => ({
            ...prev,
            [cmdId]: { status: "idle", output: null, error: null },
          }));
          return;
        }
        setCommandStates((prev) => ({
          ...prev,
          [cmdId]: { status: "error", output: null, error: errMsg, command },
        }));
      }
    },
    [mhoPath, sshConfig],
  );

  // ── Config: overwrite the stored URL, then apply it ──────────
  const runSelected = useCallback(() => {
    if (isUrlCommand(selectedCmd.id)) {
      const url = urlInput.trim();
      if (url) void runSteps("config", configUpdateSteps(url));
      return;
    }
    const args = [...selectedCmd.args];
    void runSteps(selectedCmd.id, [{ args, line: `mho ${args.join(" ")}` }]);
  }, [runSteps, selectedCmd, urlInput]);

  // Seed the input with the URL `mho config url` reports on the host.
  useEffect(() => {
    if (!isUrlCommand(selectedCmdId)) return;
    urlTouchedRef.current = false;
    let stale = false;
    const load = async () => {
      try {
        const output: CommandOutput = await invoke("execute_mho", {
          sshConfig,
          mhoPath,
          args: [...CONFIG_URL_ARGS],
          timeoutSecs: 30,
        });
        if (stale || urlTouchedRef.current || output.exit_code !== 0) return;
        const url = output.stdout.trim();
        if (url) setUrlInput((current) => (current.trim() ? current : url));
      } catch (e) {
        console.warn("Failed to read config URL:", e);
      }
    };
    void load();
    return () => {
      stale = true;
    };
  }, [selectedCmdId, mhoPath, sshConfig]);

  const selectCommand = useCallback((id: MhoCommandId) => {
    setSelectedCmdId(id);
  }, []);

  const changeUrl = useCallback((value: string) => {
    urlTouchedRef.current = true;
    setUrlInput(value);
  }, []);

  const clearUrl = useCallback(() => {
    urlTouchedRef.current = true;
    setUrlInput("");
  }, []);

  const cancel = useCallback(() => {
    void invoke("cancel_ssh").catch((e) => {
      console.error("Cancel failed:", e);
    });
  }, []);

  return {
    selectedCmdId,
    selectedCmd,
    selectedState,
    urlInput,
    previewCommand,
    selectCommand,
    changeUrl,
    clearUrl,
    runSelected,
    cancel,
  };
}
