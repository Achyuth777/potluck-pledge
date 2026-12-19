#!/usr/bin/env node
// PreToolUse guard for Claude Code. Deny rules in settings.json catch the usual
// command spellings; this script covers option order, Windows launchers, git -C,
// and a bare `git push` while HEAD is main.

import { execFileSync } from "node:child_process";

const SAM_BLOCKED = new Set(["deploy", "delete", "sync"]);
const PROTECTED_BRANCHES = new Set(["main", "master"]);
const WRAPPERS = new Set([
  "command",
  "builtin",
  "noglob",
  "nocorrect",
  "time",
  "nohup",
  "exec",
]);
const SHELLS = new Set([
  "sh",
  "bash",
  "zsh",
  "dash",
  "ksh",
  "cmd",
  "cmd.exe",
  "powershell",
  "powershell.exe",
  "pwsh",
  "pwsh.exe",
]);

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    }),
  );
}

function readStdin() {
  return new Promise((resolve, reject) => {
    const chunks = [];
    process.stdin.on("data", (chunk) => chunks.push(chunk));
    process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    process.stdin.on("error", reject);
  });
}

function basename(token) {
  const cleaned = token.replace(/^['"]|['"]$/g, "").replace(/\\/g, "/");
  const base = cleaned.slice(cleaned.lastIndexOf("/") + 1).toLowerCase();
  return base.replace(/\.(exe|cmd|bat|com)$/i, "");
}

function tokenize(command) {
  const tokens = [];
  let current = "";
  let quote = null;
  for (let i = 0; i < command.length; i += 1) {
    const ch = command[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else if (ch === "\\" && quote === '"' && i + 1 < command.length) {
        current += command[i + 1];
        i += 1;
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = "";
      }
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

function splitCompound(command) {
  const parts = [];
  let current = "";
  let quote = null;
  for (let i = 0; i < command.length; i += 1) {
    const ch = command[i];
    const next = command[i + 1];
    if (quote) {
      current += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
      continue;
    }
    if (
      ch === "\n" ||
      ch === ";" ||
      ch === "|" ||
      (ch === "&" && next === "&") ||
      (ch === "|" && next === "|")
    ) {
      if (current.trim()) parts.push(current.trim());
      current = "";
      if ((ch === "&" && next === "&") || (ch === "|" && next === "|")) i += 1;
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts.length > 0 ? parts : [command];
}

function stripAssignmentsAndWrappers(tokens) {
  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(token)) {
      i += 1;
      continue;
    }
    const name = basename(token);
    if (name === "timeout" || name === "nice" || name === "stdbuf") {
      i += 1;
      while (i < tokens.length && tokens[i].startsWith("-")) i += 1;
      if (name === "timeout" && i < tokens.length && !tokens[i].startsWith("-")) {
        i += 1;
      }
      continue;
    }
    if (WRAPPERS.has(name)) {
      i += 1;
      continue;
    }
    break;
  }
  return tokens.slice(i);
}

function skipFlags(tokens, start, flagsWithValue) {
  let i = start;
  while (i < tokens.length) {
    const token = tokens[i];
    if (token === "--") {
      i += 1;
      break;
    }
    if (!token.startsWith("-") || token === "-") break;
    const flag = token.split("=")[0];
    i += 1;
    if (!token.includes("=") && flagsWithValue.has(flag) && i < tokens.length) {
      i += 1;
    }
  }
  return i;
}

function currentBranch() {
  try {
    return execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function destinationOf(refspec) {
  let spec = refspec;
  if (spec.startsWith("+")) spec = spec.slice(1);
  const dest = spec.includes(":") ? spec.slice(spec.indexOf(":") + 1) : spec;
  return dest.replace(/^refs\/heads\//, "");
}

function inspectGitPush(tokens) {
  const gitFlagsWithValue = new Set([
    "-C",
    "-c",
    "--git-dir",
    "--work-tree",
    "--namespace",
    "--config-env",
  ]);
  let i = skipFlags(tokens, 1, gitFlagsWithValue);
  if (i >= tokens.length || tokens[i].toLowerCase() !== "push") return null;

  const pushFlagsWithValue = new Set([
    "--repo",
    "--receive-pack",
    "--exec",
    "--push-option",
    "-o",
  ]);
  i += 1;
  const positionals = [];
  let force = false;
  let broad = false;
  while (i < tokens.length) {
    const token = tokens[i];
    if (token === "--") {
      positionals.push(...tokens.slice(i + 1));
      break;
    }
    if (token.startsWith("-") && token !== "-") {
      const flag = token.split("=")[0];
      if (
        flag === "--force" ||
        flag === "-f" ||
        flag === "--force-with-lease" ||
        flag === "--force-if-includes" ||
        /^-[^-]*f/.test(token)
      ) {
        force = true;
      }
      if (flag === "--all" || flag === "--mirror" || flag === "--tags") {
        broad = true;
      }
      i += 1;
      if (!token.includes("=") && pushFlagsWithValue.has(flag) && i < tokens.length) {
        i += 1;
      }
      continue;
    }
    positionals.push(token);
    i += 1;
  }

  if (force) {
    return "Force-push is blocked. Push the feature branch without --force or -f.";
  }
  if (broad) {
    return "Pushing every branch, tag, or a mirror is blocked because it can update main.";
  }

  const refspecs = positionals.slice(1);
  if (refspecs.length === 0) {
    const branch = currentBranch();
    if (!branch || branch === "HEAD" || PROTECTED_BRANCHES.has(branch)) {
      return "Pushing main is blocked. Check out a feature branch and push that branch by name.";
    }
    return null;
  }

  for (const refspec of refspecs) {
    let dest = destinationOf(refspec);
    if (dest === "HEAD") dest = currentBranch();
    if (!dest || dest === "HEAD" || PROTECTED_BRANCHES.has(dest)) {
      return "Pushing main is blocked. Push a feature branch such as feat/<id>-<slug>.";
    }
  }
  return null;
}

function inspectSam(tokens) {
  const flagsWithValue = new Set([
    "--region",
    "--profile",
    "--config-file",
    "--config-env",
    "--metadata",
  ]);
  const i = skipFlags(tokens, 1, flagsWithValue);
  const sub = tokens[i]?.toLowerCase();
  if (sub && SAM_BLOCKED.has(sub)) {
    return `sam ${sub} is blocked. A human runs deploy, delete, and sync. sam build and sam validate are allowed.`;
  }
  return null;
}

function inspectTokens(tokens) {
  const cleaned = stripAssignmentsAndWrappers(tokens);
  if (cleaned.length === 0) return null;
  const name = basename(cleaned[0]);

  if (SHELLS.has(name) || SHELLS.has(cleaned[0].toLowerCase())) {
    const flagIndex = cleaned.findIndex((token) =>
      ["-c", "/c", "-command", "-Command", "-encodedcommand"].includes(token),
    );
    if (flagIndex >= 0 && cleaned[flagIndex + 1]) {
      return inspectCommand(cleaned.slice(flagIndex + 1).join(" "));
    }
  }

  if (name === "sam") return inspectSam(cleaned);
  if (name === "aws") {
    return "aws commands are blocked. A human runs the AWS CLI.";
  }
  if (name === "git") return inspectGitPush(cleaned);
  return null;
}

function inspectCommand(command) {
  for (const part of splitCompound(command)) {
    const reason = inspectTokens(tokenize(part));
    if (reason) return reason;
    const nested = part.match(/\$\((.*)\)|`([^`]*)`/);
    if (nested) {
      const inner = inspectCommand(nested[1] || nested[2] || "");
      if (inner) return inner;
    }
  }
  return null;
}

const raw = await readStdin();
let payload;
try {
  payload = JSON.parse(raw);
} catch {
  deny("Guard hook could not read its input.");
  process.exit(0);
}

const tool = payload?.tool_name;
if (tool !== "Bash" && tool !== "PowerShell" && tool !== "Monitor") {
  process.exit(0);
}

const command = payload?.tool_input?.command;
if (typeof command !== "string" || command.trim() === "") {
  process.exit(0);
}

const reason = inspectCommand(command);
if (reason) deny(reason);
