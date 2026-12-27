// A trial: looks the artifact service's name up every 5 seconds; once it fails, tells what still works and tries each remedy in turn.
import { execFile, spawn } from "node:child_process";
import { connect } from "node:net";
import { availableParallelism } from "node:os";
const host = "results-receiver.actions.githubusercontent.com", minutes = Number(process.argv[2]), load = process.argv[3] === "load";
const end = Date.now() + minutes * 60000, t = () => new Date().toISOString().slice(11, 19), say = s => console.log(`${t()} ${s}`);
const run = (cmd, args, ms = 8000) => new Promise(done => { const s = Date.now(); execFile(cmd, args, { timeout: ms }, (e, o, r) => done({ ok: !e, ms: Date.now() - s, out: (o + r).trim() })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
// The system's own lookup in a process of its own, so a hanging one can be ended.
const system = name => run(process.execPath, ["-e", 'require("node:dns").lookup(process.argv[1],(e,a)=>{console.log(e?e.code:a);process.exit(e?1:0)})', name]);
const dig = async (server, name = host, more = []) => { const r = await run("dig", [...(server ? [`@${server}`] : []), "+time=3", "+tries=1", "+short", ...more, name], 5000); return { ...r, ok: r.ok && /\d+\.\d+\.\d+\.\d+/.test(r.out) && !/timed out|refused|unreachable/.test(r.out) }; };
const tcp = (address, port = 443) => new Promise(done => { const s = Date.now(), c = connect({ host: address, port }); const f = (ok, out) => { c.destroy(); done({ ok, ms: Date.now() - s, out }); }; c.setTimeout(5000, () => f(false, "timeout")); c.on("connect", () => f(true, "connected")); c.on("error", e => f(false, e.code)); });
const gateway = (await run("sh", ["-c", "route -n get default | awk '/gateway/{print $2}'"])).out, card = (await run("sh", ["-c", "route -n get default | awk '/interface/{print $2}'"])).out;
const servers = [...new Set((await run("sh", ["-c", "scutil --dns | awk '/nameserver/{print $3}'"])).out.split("\n").filter(Boolean))];
const known = (await dig("", host)).out.split("\n").filter(l => /^\d/.test(l))[0], github = (await dig("", "github.com")).out.split("\n")[0];
const service = (await run("sh", ["-c", `networksetup -listallhardwareports | awk -v d=${card} '/Hardware Port/{sub(/.*: /,"");p=$0} $0=="Device: " d{print p}'`])).out;
say(`gateway ${gateway} card ${card} (${service}) DNS servers ${servers.join(" ")}; ${host} = ${known}, github.com = ${github}`);
if (load) for (let i = 0; i < availableParallelism(); i++) spawn("sh", ["-c", "while :; do :; done"], { stdio: "ignore" }).unref();
const look = async label => {
  const parts = { "system lookup": system(host), "system lookup, github.com": system("github.com"), "system lookup, www.apple.com": system("www.apple.com"),
    ...Object.fromEntries(servers.map(s => [`own DNS ${s}`, dig(s)])), ...Object.fromEntries(servers.map(s => [`own DNS ${s} over TCP`, dig(s, host, ["+tcp"])])),
    "DNS 1.1.1.1": dig("1.1.1.1"), "DNS 8.8.8.8": dig("8.8.8.8"), "DNS 1.1.1.1 over TCP": dig("1.1.1.1", host, ["+tcp"]),
    "ping the gateway": run("ping", ["-c", "2", "-t", "4", gateway]), "TCP 1.1.1.1:443": tcp("1.1.1.1"), "TCP the service's address": tcp(known), "TCP github.com's address": tcp(github) };
  const all = await Promise.all(Object.entries(parts).map(async ([k, p]) => [k, await p])); say(`-- ${label}`);
  for (const [k, r] of all) console.log(`     ${r.ok ? "ok  " : "FAIL"} ${k} (${r.ms} ms)${r.ok ? "" : ": " + r.out.split("\n").slice(-1)[0].slice(0, 120)}`);
  return all[0][1].ok;
};
const remedies = [["waiting 20 s", "sleep 20"], ["clearing the DNS cache", "sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder"], ["restarting mDNSResponder", "sudo killall mDNSResponder"],
  ["other DNS servers", `sudo networksetup -setdnsservers "${service}" 1.1.1.1 8.8.8.8`], ["a new lease", `sudo ipconfig set ${card} DHCP`], ["the card off and on", `sudo ifconfig ${card} down; sleep 2; sudo ifconfig ${card} up`]];
await look("at the start");
let checks = 0, outages = 0;
while (Date.now() < end) {
  checks++; const r = await system(host);
  if (r.ok) { if (r.ms > 2000) say(`slow lookup, ${r.ms} ms`); await sleep(5000); continue; }
  outages++; const began = Date.now() - r.ms; say(`OUTAGE ${outages}: ${r.out || "no answer"} after ${r.ms} ms`); let well = await look("during the outage");
  for (const [name, command] of remedies) { if (well) break; const done = await run("sh", ["-c", command], 30000); await sleep(3000); well = await look(`after ${name}${done.ok ? "" : " (" + done.out.slice(0, 150) + ")"}`); if (well) say(`WELL after ${name}`); }
  while (!well && Date.now() < end) { await sleep(10000); well = await look("still waiting"); }
  say(`OVER after ${Math.round((Date.now() - began) / 1000)} s, well: ${well}`); console.log((await run("sh", ["-c", "log show --last 6m --style compact --predicate 'process == \"configd\" OR (process == \"kernel\" AND eventMessage CONTAINS[c] \"en0\")' | tail -25 | cut -c1-220"], 60000)).out);
  await run("sh", ["-c", `sudo networksetup -setdnsservers "${service}" empty`]);
}
say(`DONE: ${checks} checks, ${outages} outages`); if (outages) console.log(`::warning::${outages} outages`); process.exit(0);
