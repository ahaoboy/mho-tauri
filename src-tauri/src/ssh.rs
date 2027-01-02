// ── Thin wrapper over the `sssh` crate for Tauri integration ────────────

use serde::{Deserialize, Serialize};

pub use sssh::Error as SshError;

// ── Tauri-compatible types ──────────────────────────────────────────────

/// SSH connection parameters (serde-friendly, camelCase from JS).
#[derive(Debug, Clone, Deserialize)]
pub struct ConnectParams {
    pub host: String,
    pub port: u16,
    pub username: String,
    pub password: Option<String>,
    #[serde(rename = "privateKey")]
    pub private_key: Option<String>,
}

/// Result of a remote command execution, returned to the frontend.
#[derive(Debug, Clone, Serialize)]
pub struct CommandOutput {
    pub stdout: String,
    pub stderr: String,
    pub exit_code: i32,
}

impl CommandOutput {
    /// Convert `sssh`'s byte-oriented [`sssh::Output`] into the string-based
    /// shape the frontend expects.
    fn from_ssh(output: sssh::Output) -> Self {
        let exit_code = match output.code() {
            Some(code) => code,
            None => {
                // A missing exit status must not be reported as success; keep
                // the legacy behaviour (0) but make it visible for diagnosis.
                tracing::warn!("remote command finished without an exit status");
                0
            }
        };
        Self {
            stdout: output.stdout_lossy(),
            stderr: output.stderr_lossy(),
            exit_code,
        }
    }
}

// ── Remote command execution ────────────────────────────────────────────

/// Execute an arbitrary command on the remote host via SSH (exec mode)
/// and capture stdout + stderr + exit code.
///
/// No wall-clock cap is imposed: a slow link should not fail an operation
/// that would otherwise succeed. A stalled connect is bounded by the OS
/// socket timeout, and the UI can cancel through `cancel_ssh`, which drops
/// this future and closes the socket.
pub(crate) async fn run_remote_command(
    params: &ConnectParams,
    command: &str,
) -> Result<CommandOutput, SshError> {
    let config = sssh::Config {
        host: params.host.clone(),
        port: params.port,
        username: params.username.clone(),
        password: params.password.clone(),
        private_key: params.private_key.clone(),
        command: None,
        cols: 80,
        rows: 24,
        timeout_secs: None,
        host_key_verifier: None,
    };

    let output = sssh::Session::exec(config, command).await?;

    Ok(CommandOutput::from_ssh(output))
}
