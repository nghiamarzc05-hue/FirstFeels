import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const isWin = process.platform === "win32";
const npm = isWin ? "npm.cmd" : "npm";

const services = [
  { name: "api", script: "dev:backend" },
  { name: "web", script: "dev:frontend" },
];

const procs = services.map(({ name, script }) => {
  const child = spawn(npm, ["run", script], {
    cwd: root,
    shell: isWin,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const forward = (stream, out) => {
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => {
      for (const line of chunk.split(/\r?\n/)) {
        if (line.trim()) out(`[${name}] ${line}`);
      }
    });
  };
  forward(child.stdout, console.log);
  forward(child.stderr, console.error);
  child.on("exit", (code) => {
    console.log(`[${name}] đã dừng (exit ${code === null ? "?" : code})`);
  });
  return child;
});

console.log("FirstFeels đang chạy:");
console.log("  API  http://localhost:5001/api/health");
console.log("  Web  http://localhost:5173");
console.log("Mở đúng http://localhost:5173 (đừng mở file index.html). Ctrl+C để dừng cả hai.");

const stop = () => {
  for (const child of procs) {
    if (child.exitCode !== null || !child.pid) continue;
    if (isWin) {
      spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
      });
    } else {
      child.kill("SIGTERM");
    }
  }
  process.exit(0);
};

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
