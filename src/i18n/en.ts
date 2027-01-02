// ── English translations ────────────────────────────────────────────────

const en = {
  language: {
    label: "Language",
    system: "System",
    english: "English",
    chinese: "中文",
  },
  common: {
    copied: "Copied!",
    copy: "Copy",
    copyUrl: "Copy link",
  },
  login: {
    savedConfigs: "Saved Configurations",
    newConfig: "+ New config",
    noSavedConfigs: "No saved configs",
    autoLogin: "Auto login",
    configName: "Config Name",
    configNamePlaceholder: "my-server",
    host: "Host",
    hostPlaceholder: "192.168.1.1",
    port: "Port",
    username: "Username",
    usernamePlaceholder: "root",
    authentication: "Authentication",
    password: "Password",
    privateKey: "Private Key",
    showSecret: "Show password / private key",
    hideSecret: "Hide password / private key",
    passwordPlaceholder: "••••••••",
    privateKeyPlaceholder: "-----BEGIN OPENSSH PRIVATE KEY-----\n...",
    mhoPath: "Mho Binary Path",
    mhoPathHelper: "Path to the mho binary on the remote host",
    connect: "Connect",
    cancel: "Cancel",
    saveCurrentConfig: "Save current config",
    deleteSelectedConfig: "Delete selected config",
    unrecognizedKey: "Unrecognized private key format: {{path}}",
    failedToReadKey: "Failed to read {{path}}: {{error}}",
    androidPermission:
      'Android 17+: allow the "Nearby devices" (local network) permission for MHO, then retry.',
  },
  workspace: {
    terminal: "Terminal",
    install: "Install",
    installRequired: "Install (required)",
  },
  dashboard: {
    command: "Command",
    run: "Run",
    cancel: "Cancel",
    outputPlaceholder:
      "Click a command above to execute it. Output will appear here.",
    executing: "Executing...",
    exit: "exit",
    error: "Error: {{message}}",
    copyHint: "{{connection}} — {{path}} — click to copy",
    repository: "GitHub repository",
    disconnect: "Disconnect",
    clearUrl: "Clear URL",
    commands: {
      status: "Status",
      start: "Start",
      stop: "Stop",
      config: "Config",
    },
  },
  install: {
    remoteHost: "Remote host",
    notInstalled: "not installed",
    installedFallback: "installed",
    notFoundAt: "not found at {{path}}",
    refresh: "Refresh",
    directory: "Install directory",
    writable: "writable",
    creatable: "can be created",
    notWritable: "not writable",
    freeSpace: "{{state}} · {{size}} free",
    target: "Target",
    source: "Source",
    proxy: "Proxy",
    sourceRepo: "Repo (main)",
    sourceRelease: "Release (nightly)",
    detected: "(detected)",
    unsupportedTarget:
      "No bundle is published for {{target}} — pick another target.",
    releaseProxyHint:
      "Release assets cannot be served by jsDelivr or Statically.",
    downloadUrl: "Download URL",
    install: "Install mho",
    update: "Update mho",
    cancel: "Cancel",
    installed: "Installed",
    details: "Details",
    hideDetails: "Hide",
  },
};

/** Shape of the catalogue; `zh.ts` is typed against it. */
export type Dictionary = typeof en;

export default en;
