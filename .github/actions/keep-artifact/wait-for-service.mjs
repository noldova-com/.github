/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Waits until the artifact service's name resolves and the service takes a connection, trying every 5 seconds: a name can still resolve from the
// machine's cache while its network is gone. Until then, says every 30 seconds what the machine can
// still reach and, on a GitHub-hosted Mac alone, does what fits: when a DNS server answers, it clears the DNS cache, and names other DNS
// servers when only its own don't; when nothing answers for 30 seconds, it asks once for a new network lease. It leaves DNS alone when another
// name resolves, since then the service's own name is what fails, and changes nothing on any other machine.
// ARTIFACT_WAIT_LIMIT, whole seconds, replaces the limit of 600.
import { execFile } from "node:child_process";
import { Resolver, getServers } from "node:dns";
import { connect } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

// The host of ACTIONS_RESULTS_URL, which the runner gives actions alone, not run steps.
const service = "results-receiver.actions.githubusercontent.com";
const otherName = "github.com";
const otherServers = ["1.1.1.1", "8.8.8.8"];
const limit = Number(process.env.ARTIFACT_WAIT_LIMIT ?? 600);
if (!Number.isSafeInteger(limit) || limit < 0) {
  console.log("::error::ARTIFACT_WAIT_LIMIT must be whole seconds.");
  process.exit(2);
}
const repairs = process.env.RUNNER_ENVIRONMENT === "github-hosted" && process.platform === "darwin";

const start = Date.now();
const seconds = () => Math.round((Date.now() - start) / 1000);

// A command that can't start counts as failed, as one that ends with an error does, so the wait goes on.
const run = (command, args, timeout) =>
  new Promise((resolve) => {
    try {
      execFile(command, args, { timeout, killSignal: "SIGKILL" }, (error, stdout, stderr) => resolve({ ok: !error, output: `${stdout}${stderr}`.trim() }));
    } catch (error) {
      resolve({ ok: false, output: error.message });
    }
  });

// The system's own lookup, which the upload uses, in a process of its own: it can hang for 30 seconds, and would keep this one from ending.
const lookup = async (name) => {
  const script = 'require("node:dns").lookup(process.argv[1], (error, address) => { console.log(error?.code ?? address); process.exit(error ? 1 : 0); })';
  const { ok, output } = await run(process.execPath, ["-e", script, name], 10_000);
  return { ok, address: output, answer: ok ? "resolves" : output || "no answer" };
};

const ask = (server) =>
  new Promise((resolve) => {
    const resolver = new Resolver({ timeout: 4000, tries: 1 });
    try {
      resolver.setServers([server]);
    } catch {
      resolve({ ok: false, answer: "not a usable address" });
      return;
    }
    resolver.resolve4(service, (error) => resolve({ ok: !error, answer: error ? error.code : "answers" }));
  });

const reach = (address) =>
  new Promise((resolve) => {
    const socket = connect({ host: address, port: 443, timeout: 5000 });
    const end = (ok, answer) => {
      socket.destroy();
      resolve({ ok, answer });
    };
    socket.once("connect", () => end(true, "connects"));
    socket.once("timeout", () => end(false, "no answer"));
    socket.once("error", (error) => end(false, error.code));
  });

// What keeps the upload from working, or nothing.
const missing = async () => {
  const name = await lookup(service);
  if (!name.ok) return `${service} doesn't resolve (${name.answer})`;
  const connection = await reach(name.address);
  return connection.ok ? undefined : `${service} resolves but takes no connection (${connection.answer})`;
};

const examine = async (problem) => {
  const own = getServers();
  const [other, address, ownAnswers, otherAnswers] = await Promise.all([
    lookup(otherName),
    reach(otherServers[0]),
    Promise.all(own.map(ask)),
    Promise.all(otherServers.map(ask)),
  ]);
  const list = (servers, answers) => servers.map((server, index) => `${server} ${answers[index].answer}`).join(", ") || "none";
  console.log(`After ${seconds()} s, ${problem}. What the machine reaches:`);
  console.log(`  another name, ${otherName}: ${other.answer}`);
  console.log(`  the machine's own DNS servers: ${list(own, ownAnswers)}`);
  console.log(`  other DNS servers: ${list(otherServers, otherAnswers)}`);
  console.log(`  a connection to ${otherServers[0]}, port 443, by its address: ${address.answer}`);
  return { name: other.ok, address: address.ok, own: ownAnswers.some(({ ok }) => ok), others: otherAnswers.some(({ ok }) => ok) };
};

const macNetwork = async () => {
  const card = /interface: (\S+)/.exec((await run("route", ["-n", "get", "default"], 5000)).output)?.[1] ?? "en0";
  const ports = (await run("networksetup", ["-listallhardwareports"], 5000)).output;
  return { card, port: new RegExp(`Hardware Port: (.+)\\nDevice: ${card}\\b`).exec(ports)?.[1] ?? "Ethernet" };
};

const done = new Set();
const repair = async (found) => {
  if (!repairs) return;
  // Another name can resolve from the cache too, so it says nothing about a network where nothing answers.
  const gone = !found.own && !found.others && !found.address;
  if (found.name && !gone) return;
  const { card, port } = await macNetwork();
  const steps = [];
  if (found.own || found.others) steps.push(["cleared the DNS cache", ["dscacheutil", "-flushcache"], ["killall", "-HUP", "mDNSResponder"]]);
  if (!found.own && found.others) steps.push([`named the DNS servers ${otherServers.join(" and ")}`, ["networksetup", "-setdnsservers", port, ...otherServers]]);
  if (gone && seconds() >= 30) steps.push(["asked for a new network lease", ["ipconfig", "set", card, "DHCP"]]);
  for (const [name, ...commands] of steps) {
    if (done.has(name)) continue;
    done.add(name);
    const results = [];
    for (const command of commands) results.push(await run("sudo", ["-n", ...command], 15_000));
    const failed = results.find(({ ok }) => !ok);
    console.log(failed ? `  This Mac couldn't do it: ${name}: ${failed.output.split("\n")[0]}` : `  ${name[0].toUpperCase()}${name.slice(1)}.`);
  }
};

let examined = -Infinity;
for (let problem = await missing(); problem; problem = await missing()) {
  const last = seconds() >= limit;
  if (last || seconds() - examined >= 30) {
    examined = seconds();
    const found = await examine(problem);
    if (last) {
      console.log(`::error::After ${seconds()} seconds, still: ${problem}, so the artifact isn't kept. The lines above say what the machine reaches.`);
      process.exit(1);
    }
    await repair(found);
  }
  await sleep(5000);
}
console.log(`${service} resolves and takes a connection after ${seconds()} s${done.size > 0 ? `; this Mac before that: ${[...done].join(", ")}` : ""}. Uploading once more.`);
