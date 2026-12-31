# .github

Noldova's shared GitHub files.
GitHub uses them for every repository of the organization that has no copy of its own.

| File | What it is |
|---|---|
| [profile/README.md](profile/README.md) | The organization's front page |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to report a bug or ask for a change |
| [SECURITY.md](SECURITY.md) | How to report a vulnerability privately |
| [.github/ISSUE_TEMPLATE/](.github/ISSUE_TEMPLATE) | The bug and feature forms |
| [.github/PULL_REQUEST_TEMPLATE.md](.github/PULL_REQUEST_TEMPLATE.md) | The pull request form |
| [standards/](standards/AGENTS.md) | The standards that every repository's code, tests, documents and commits follow |
| [.github/workflows/linked-issue.yml](.github/workflows/linked-issue.yml) | The shared check that every pull request names its issue, which every repository, this one included, runs from its own `require-linked-issue.yml` |
| [.github/workflows/add-to-board.yml](.github/workflows/add-to-board.yml) | The shared workflow that adds a repository's new issues, and a private one's pull requests too, to the organization's board |
| [.github/workflows/add-to-board-test.yml](.github/workflows/add-to-board-test.yml) | This repository's own test of `add-to-board.yml`, of its safety rules and of its step against a stand-in GitHub |
| [.github/workflows/build-and-test.yml](.github/workflows/build-and-test.yml) | The shared workflow that builds and tests a repository on each of its targets, with the checks every repository runs |
| [.github/workflows/release-npm.yml](.github/workflows/release-npm.yml) | The shared workflow that releases a repository's npm packages to the registry its caller names |
| [.github/workflows/update-dependents.yml](.github/workflows/update-dependents.yml) | The shared workflow that proposes a released version to the repositories that pin its packages |
| [.github/workflows/relock-dependent.yml](.github/workflows/relock-dependent.yml) | The shared workflow that relocks a dependent for a release in its own run, which a repository calls from its own `relock.yml` |
| [.github/workflows/flake-proof.yml](.github/workflows/flake-proof.yml) | The shared workflow that runs a repository's tests many times over, to prove a flaky test fixed or to hunt one |
| [.github/workflows/docs-image.yml](.github/workflows/docs-image.yml) | The shared workflow that builds a repository's docs site and pushes it as a container image, with the nginx settings in [.github/docs-image/](.github/docs-image) |
| [.github/workflows/move-image-label.yml](.github/workflows/move-image-label.yml) | The shared workflow that moves a label on an image already in the registry, without building again |
| [.github/workflows/propose-pins.yml](.github/workflows/propose-pins.yml) | This repository's own workflow that proposes each new tag to the repositories that call these workflows |
| [.github/workflows/dev-drive-test.yml](.github/workflows/dev-drive-test.yml) | This repository's own test of the shared dev-drive step's drive cases, on GitHub's Windows arm64 runner |
| [.github/actions/npm-retry/](.github/actions/npm-retry) | The shared action that puts `npm-retry` on the PATH, which runs an npm install again when the registry drops its connection |
| [.github/workflows/npm-retry-test.yml](.github/workflows/npm-retry-test.yml) | This repository's own test of `npm-retry`, against a stand-in npm on Linux, Windows and macOS |
| [.github/actions/node-setup/](.github/actions/node-setup) | The shared action that sets up Node.js and checks that it is there, and sets it up once more when `actions/setup-node` passed without it |
| [.github/workflows/node-setup-test.yml](.github/workflows/node-setup-test.yml) | This repository's own test of `node-setup`, against a stand-in for `actions/setup-node` on Linux, Windows and macOS |
| [.github/actions/keep-artifact/](.github/actions/keep-artifact) | The shared action that keeps files as an artifact, and waits, repairs a hosted Mac's DNS and uploads once more when the machine lost its connection |
| [.github/workflows/keep-artifact-test.yml](.github/workflows/keep-artifact-test.yml) | This repository's own test of `keep-artifact`, on Linux, Windows and both of GitHub's Macs, with DNS and the network really broken |
| [.github/workflows/versions.yml](.github/workflows/versions.yml) | The Node and npm versions and the runners the shared workflows use, in one place |

A repository runs the shared check from its own workflow, `.github/workflows/require-linked-issue.yml`:

```yaml
name: PR

on:
  pull_request:
    branches: [main]
    types: [opened, edited, synchronize, reopened]

permissions:
  issues: read
  pull-requests: read

jobs:
  check:
    name: Check
    uses: noldova-com/.github/.github/workflows/linked-issue.yml@<full commit SHA> # <tag>
```

A pull request's description names its issue on a line of its own that starts, at its first character, with `Issue` or a GitHub closing keyword (`Close`, `Closes`, `Closed`, `Fix`, `Fixes`, `Fixed`, `Resolve`, `Resolves` or `Resolved`), in any letter case, then the number, such as `Closes #123` or `Issue: #123`.
A colon may follow the word directly, and a full stop may follow the number directly, as GitHub accepts it; any other text on the line, or a blank before the word or the full stop, fails the check.
The number names an issue in this repository, not a pull request: GitHub also closes from a reference such as `owner/repo#123`, but the check refuses it.

Keep the workflow named `PR` and the calling job named `Check`: GitHub puts the calling job's name before the shared job's, so the check reports as "Check / Linked issue", the name a required-checks rule must list, and a pull request lists it as "PR / Check / Linked issue".
The check runs as [Shared settings](#shared-settings) explains.

## Adding issues to the board

A repository adds each new, reopened or transferred issue to the organization's board from its own workflow, `.github/workflows/board.yml`:

```yaml
name: Board

on:
  issues:
    types: [opened, reopened, transferred]

permissions: {}

jobs:
  board:
    name: Board
    uses: noldova-com/.github/.github/workflows/add-to-board.yml@<full commit SHA> # <tag>
    secrets:
      board-token: ${{ secrets.ADD_TO_BOARD_TOKEN }}
```

- The token is the organization's, and it can do more than add to the board, so the shared workflow has no permissions, checks nothing out, runs no action, reads only the node id of the issue or pull request and whether the repository is private from the event, never a title or text, and gives the token only to the step that calls GitHub's API.
- In a public repository it runs only for an `issues` event, whose workflow GitHub takes from the default branch. Never use this token there in a workflow with `pull_request_target`.
- Pass the token by its name, and only to `add-to-board.yml`. `secrets: inherit` hands on every secret, this token included, so a job that needs it for another reason, as in [Updating dependents](#updating-dependents), calls only a shared workflow of this repository; none of them but `add-to-board.yml` reads this token.
- A private repository's `board.yml` may add its pull requests too, with `pull_request_target:` and `types: [opened, reopened]` under `on:`; the shared workflow refuses that event in a public repository.
- It always runs on GitHub's own `ubuntu-24.04`, not on the runner [Shared settings](#shared-settings) names, so the token never reaches a machine that other jobs use.
- A failure on GitHub's side is tried again, 3 tries in all; an item that is already on the board stays there once.

## Building and testing

A repository builds and tests every pull request and every push to main from its own workflow, `.github/workflows/build-and-test.yml`, which names its settings only:

```yaml
name: Build and test

on:
  pull_request:
    branches: [main]
    types: [opened, synchronize, reopened]
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  build-and-test:
    name: Build and test
    uses: noldova-com/.github/.github/workflows/build-and-test.yml@<full commit SHA> # <tag>
    permissions:
      contents: read
    with:
      targets: linux-x64 windows-x64
      publishes: true
```

- `targets` names the targets, from `linux-x64`, `linux-arm64`, `windows-x64`, `windows-arm64`, `macos-x64` and `macos-arm64`; each gets a job of its own, named as its runner's system and architecture, such as "Linux x64".
- Set `shapes: true` under `with` in the calling job to require Shapes on pull requests.
  It defaults to `false`. Pushes skip Shapes regardless of the input.
  Shapes runs once on Linux x64 with read-only access to contents.
  It checks out the merge commit at depth two and compares it with its first parent.
  The job installs the checkout’s dependencies with scripts disabled so the tool’s own TypeScript 6.0.3 can read their declarations.
  It reports unnamed shapes on added or replaced lines. A missing parent or syntax error fails the job.
  For a syntax error in a package declaration, the message names the package and the declaration file.
- Each target's job builds with `npm run build`, then checks with the `pipelines` steps of [`@noldova/tools.pipelines.github`](https://www.npmjs.com/package/@noldova/tools.pipelines.github), installed at the exact version `PIPELINES_TOOL` names from npm's registry, where npm retries a request that fails or times out five times, 20 seconds and then up to 2 minutes apart, within the step's 12 minutes: `pipelines toolchain` checks the Node and npm versions [Shared settings](#shared-settings) names; `pipelines line-endings` checks that `.gitattributes` holds `* text=auto eol=lf` and that every tracked text file uses LF line endings and ends with exactly one newline; then `npm run test -- --skip-test-details --skip-coverage-details` runs the tests, and `pipelines unchanged` checks that the build and the tests changed no tracked file and left no untracked file outside the ignored outputs.
- With `publishes: true`, for a repository that releases packages as [Releasing npm packages](#releasing-npm-packages) says, the Linux x64 job runs `pipelines reproducible _packages`, which builds the commit again in another folder and checks that the archives are byte-identical, with Git's `core.longpaths` set for that step, since the folder's longer path can take a deep file past Windows' path limit; it runs on Linux x64 only, where the release builds, since a second build adds minutes to each target. Every target's job runs `pipelines archive`, which checks the archives as the release does, at the version `version.json` holds.
- On GitHub's Windows runners, a step before the checkout, the shared action `.github/actions/dev-drive` pinned by SHA, keeps the files `npm ci` writes off the system disk C:, where writing them makes it take minutes. On Windows x64, whose checkout is already on D:, it moves `TEMP`, `TMP` and npm's cache to the runner's temporary folder there. On Windows arm64, the step makes D: on the runner's local NVMe disk, formatted NTFS, which the runner image's Microsoft Defender exclusion of `D:\` covers, and puts the folders for `TEMP`, `TMP` and npm's cache on it. On a runner without that disk, D: is a Dev Drive in a virtual disk on C:: before it creates the drive, the step sets the system's Dev Drive policy to allow no antivirus filter on Dev Drives, so Microsoft Defender scans nothing on D:, and `fsutil devdrv query D:` prints that no filter is attached, since with Defender's filter attached, tests that read many small files ran about 1.7 times slower there than on C:. That policy is the machine's and lasts across restarts, which is safe only because the step sets it on GitHub-hosted Windows arm64 runners, each made for one job and thrown away after it; no release job calls the step. When D: is already in use, as on GitHub's Windows 11 Arm64 images that now hold the runner's workspace there (actions/runner-images#15314), the step reuses a fixed, writable NTFS or ReFS volume that is empty or holds the runner's workspace, and says in the log which; it moves a CD-ROM there to a free letter and makes D:; anything else fails the step, which then changes no disk and names what holds D:. Its script, `drive.ps1`, is tested under letters of its own by [.github/workflows/dev-drive-test.yml](.github/workflows/dev-drive-test.yml) on every pull request that changes either. In every job that calls it, D: holds `TEMP`, `TMP` and npm's cache, so whatever a later step downloads or writes to a temporary file is unscanned there too, such as Playwright's browser archive when its cache misses. In a target's job, "End-to-end test" and a flake proof, D: also holds the revision, the packages `npm ci` installs from the registry by the lock file, with their install scripts not run, and what the job builds from them. In a target's job and "End-to-end test", the step also clones the revision onto `D:\checkout`, in place of `actions/checkout`, fetching with the job's token, which it keeps in no file, URL or command line; every step of the job runs there, so the `node_modules` it installs go on D: too. "End-to-end test" keeps its report from `D:\checkout` there too. From D:, a Windows arm64 job builds the packages in about a sixth of their time on C: and installs and builds an app for its end-to-end test in about a twelfth, while the end-to-end test itself runs as fast as from C:; in a trial, "End-to-end test" took 17 minutes against 36 to 39 from C:. "Separate test" calls no dev-drive step. The step ends by printing the free space on C: and on the drive that holds `TEMP` and npm's cache. On a self-hosted runner the step does nothing and every job checks out in its workspace: versions.yml's `checkout-windows-arm64` output names `D:\checkout` only when the Windows arm64 runner is one GitHub hosts. A split target's part keeps `shard-outputs` from its own checkout, `D:\checkout` on that runner.
- On GitHub's macOS runners, a step before the checkout in each target's job, "End-to-end test" and a flake proof turns off Spotlight's indexing with `sudo mdutil -a -i off`, since a new runner indexes its disk while the job runs, which takes processors from the build and the tests.
  A Mac that refuses it, or still indexes afterwards, gets a warning in the job's log and goes on.
  The step never runs on a self-hosted Mac, whose indexing stays as it is.
- Every set-up of Node.js in the shared workflows goes through the shared action `.github/actions/node-setup`, pinned by SHA.
  It runs `actions/setup-node` and checks that `node` is the asked version, since setup-node can end as passed when its download broke off, which leaves the machine's own Node.js.
  Then it runs setup-node once more, and fails when the asked version still isn't there; a setup-node that fails ends it at once.
  "Check the toolchain" and "Verify the toolchain" stay as they are, and check npm's version too.
  The action is tested by [.github/workflows/node-setup-test.yml](.github/workflows/node-setup-test.yml) on every pull request that changes either.
- The shared action `.github/actions/keep-artifact` keeps files as an artifact with `actions/upload-artifact`, for a job whose tests have passed and whose result another job needs. Any workflow can use it, pinned by SHA, with `name`, `path`, `retention-days` and `include-hidden-files`.
  When the upload fails, it waits until the artifact service's name resolves and the service takes a connection, since a name can still come from the machine's cache while its network is gone, trying every 5 seconds for at most 10 minutes, and uploads once more; with no files to keep, it fails at once. A hosted runner, mostly GitHub's Intel Macs, can lose its whole network for a minute or more: six measured outages on one Mac lasted 43 to 88 seconds, and another outlasted a wait of 5 minutes and was over about a minute later.
  Until then, the log says every 30 seconds what the machine reaches: another name, its own DNS servers, two other ones, and an address without a name.
  On a GitHub-hosted Mac alone it then does what fits: it clears the DNS cache when a DNS server answers and, when only the Mac's own don't, names 1.1.1.1 and 8.8.8.8; when nothing answers for 30 seconds, it asks once for a new network lease. It leaves DNS alone when another name resolves, and changes nothing on any other machine.
  The action is tested by [.github/workflows/keep-artifact-test.yml](.github/workflows/keep-artifact-test.yml) on every pull request that changes either.
- Every npm install the shared workflows' own steps run goes through `npm-retry`, from the shared action `.github/actions/npm-retry` pinned by SHA: the pipelines tool's install in a target's job, "Separate test" and "End-to-end test", and in propose-pins, release-npm, relock-dependent and update-dependents; the release tool's; and `npm ci` in release-npm's build, relock-dependent and flake-proof.
  docs-image puts `npm-retry` on the PATH for its caller's `build` command, which runs it only where that command says `npm-retry ci`.
  The npm commands the pipelines tool runs itself, such as its relock, update-dependents' lock and its build step's install, don't go through it yet (noldova-com/tools#83).
  When npm fails because the registry dropped its connection or its name couldn't be looked up, `npm-retry` runs the same command again after 5, then 30, then 60 seconds, within 10 minutes.
  It retries only when npm's log holds `error code EIDLETIMEOUT`, or `error code ETIMEDOUT` or `ECONNRESET` together with `error syscall read` or `error network aborted`, a read that stalled after the connection was made, or `error code ENOTFOUND` together with `error syscall getaddrinfo`, a registry name the runner couldn't look up.
  Every other failure, a timeout while connecting among them, ends at once with npm's exit code.
  Before each new try, the log names the last five requests npm made, and each try writes its log to a folder of its own through `npm_config_logs_dir`.
  A job's own `timeout-minutes` still bounds it: release-npm's build and relock-dependent, which each run two installs within 20 minutes, fail at that limit if both keep dropping.
  Its script is tested by [.github/workflows/npm-retry-test.yml](.github/workflows/npm-retry-test.yml) on every pull request that changes either.
- On GitHub's Windows runners, a target's job that fails at any step reports, in its last two steps, the drive that holds `TEMP`: its free space, the folder's number of entries, whether a new file in it can be written and removed, with the error when it can't, free memory, and the System log's 100 newest errors and warnings of the last two hours, newest first. A second step, in PowerShell, reports the volume's file system and health and a write probe's .NET exception with its HResult, which names the Windows error that Node.js reports as `UNKNOWN`. It is [CODE.md](standards/CODE.md#automation)'s named exception to Bash: the volume's health and a failed write's Windows error are operating-system facilities that neither Bash nor Node.js reaches without a native package.
- Before the build, each job that builds, a target's, "Separate test" and "End-to-end test", sets `PLAYWRIGHT_BROWSERS_PATH` to `$RUNNER_TEMP/ms-playwright` and keeps that folder with `actions/cache`, under a key that names Chromium's headless shell, the runner's system and architecture and every `playwright-core` version a tracked `package-lock.json` locks, with no fallback key, so a new Playwright version starts empty. The key names no other browser: one a build installs besides the headless shell is kept only if the run that saved the folder installed it too, so a browser added later is downloaded on every run until the key changes. A repository whose build installs that browser with `playwright install --only-shell chromium` finds it there on a hit and downloads nothing, so a short outage of the browsers' download host doesn't fail the job; a miss downloads the browser and keeps the folder when the job succeeds. A repository that locks no `playwright-core` skips both steps.
- With `test-targets`, such as `linux-x64 windows-x64 macos-arm64`, only the targets it names run `npm run test`; each other target in `targets` still builds and runs every other check, the archive checks included with `publishes: true`, in a job named such as "Windows arm64, build only". A target it leaves out can't be in `shards`, and a name it lists that `targets` doesn't is an error. "Separate test" and "End-to-end test" run on Linux x64 as before. Use it where a build on every chip is worth a run but tests on one chip per system are enough, as for a push to main, with every target tested in a nightly run; coverage stays as the repository's tests set it, on each tested target.
- With `tool-from-source: true`, for the repository that holds the tool, the build jobs install the tool from the archives the build just packed in `_packages/` instead, so a change to a step is checked by the run that tests it. Shapes always uses the pinned release, so a pull request cannot change the check that reviews it.
- With `shards`, such as `macos-x64=2 macos-arm64=2`, each target it names runs its tests as that many jobs side by side, from 2 to 8, named such as "macOS x64 (1 of 2)": each part builds, then runs `npm run test -- --shard=<part>/<parts>`, so the repository's test script takes that option and runs only its share. The build gets the same option in `SHARD`, empty when the target isn't split, so a repository's build can build only what its part's checks need; one that ignores it builds everything in each part. Only part 1 runs the archive check, and on Linux x64 the second build. Use it for a target whose time is in its tests; a target whose time is in its builds gains nothing.
- With `shard-outputs` beside `shards`, such as `_build/coverage`, each part keeps that folder once its tests pass, and a Linux x64 job per split target, such as "Merge the parts of macOS x64", checks out the revision without installing, downloads every part's copy into a folder of its own, `$RUNNER_TEMP/parts`, with one subfolder per part, `part-<target>-<part>`, holding what the part's `shard-outputs` folder held, and runs `npm run test:merge -- "$RUNNER_TEMP/parts" <parts>`, which "All targets" requires. The upload goes through `keep-artifact`, above: a part whose folder is missing or empty fails at once, and one whose runner lost its network waits for it, for at most 10 minutes, and uploads once more. A rerun of a failed part uploads its copy again over the one before. Use it for a check that needs the whole suite, such as a coverage requirement, so a split target still meets it; the script runs with Node alone, since nothing is installed.
- With `separate-test`, such as `docs`, a Linux x64 job of its own, "Separate test", builds and runs `npm run test:docs`, and every target's build and tests get `NOLDOVA_SEPARATE_TEST=docs`, so that the repository's `npm run test` leaves that part out, and its `npm run build` can leave out what only that part needs; the job's own build doesn't get it. Use it for a part, such as a docs site, that is checked once rather than on every target.
  With `separate-test-report` beside it, such as `_build/docs`, the job keeps what it names when the test step fails or is cancelled, such as by the job's time limit, as the artifact `separate-test-report-<attempt>`, for as many days as [Shared settings](#shared-settings) keeps a run's artifacts: a folder or a file relative to the checkout, or several on lines of their own, as `actions/upload-artifact` takes them, hidden files such as a tool's `node_modules/.vite` cache included, and nothing when none of them exists. It keeps nothing when the test passes, then checks that tracked files are unchanged, and nothing when an earlier step fails, since the test never ran. Anyone who can read the run can download the artifact, anyone at all in a public repository, so name only folders that hold no secret, such as an `.env` or `.npmrc` file, hidden ones included. "Plan the parts" refuses it without `separate-test`; without it, the job keeps nothing.
  With `separate-test-elsewhere: true` beside `separate-test`, the repository runs that test in jobs of its own, such as in parts, so the "Separate test" job is skipped, and the targets still get `NOLDOVA_SEPARATE_TEST`. "All targets" here then requires that the job was skipped and says nothing about the test, so the repository's own required check must need its jobs: a repository that forgets it loses the test without a red check. "Plan the parts" refuses it without `separate-test`, and beside `separate-test-report`, whose job it skips.
- All three are off by default. A "Plan the parts" job checks them, refusing `shard-outputs` without `shards`, `separate-test-report` or `separate-test-elsewhere` without `separate-test`, and those two together, and lists the jobs, and runs only when one of them, `separate-test-report`, `separate-test-elsewhere` or `end-to-end-shards` is set, so a caller that sets none runs none of those jobs, and its run and its pull request's checks list "Plan the parts", "Separate test" and "Merge the parts of ${{ matrix.name }}", its name unexpanded, as skipped.
- With `end-to-end`, such as `e2e`, a job of its own, "End-to-end test", Linux x64 unless `end-to-end-targets` says otherwise, runs the repository's end-to-end test of its app: it builds with `npm run build`, runs the command `end-to-end-prepare` names, if any, such as `npm run install:app && npm run build:app`, then runs `npm run test:<name>`, `npm run test:e2e` here, under a virtual display, Xvfb at 1920 by 1080 on a free display it picks itself with `-displayfd`, so jobs sharing a machine don't race for one, open only to clients holding a new `xauth` cookie, which the test finds through `XAUTHORITY`, inside a D-Bus session of its own, a `dbus-daemon --session`, with GNOME Keyring's Secret Service unlocked on an empty login keyring in the runner's temporary folder, so an app that keeps secrets finds one, the bus and the keyring's daemon both in the foreground as the test's children, ended and waited for once the test ends, and killed when either still runs five seconds after it is asked to stop; a bus that doesn't start fails the job with "The session bus did not start"; the test starts only once that keyring owns `org.freedesktop.secrets` on the session bus, which `gdbus wait` waits for, without starting it, for at most 30 seconds, failing the job with an error otherwise. In a trial, each flake-proof run, the keyring's start and this wait included, took under half a second, so 30 seconds only guards against a keyring that never takes the name, with a wide margin. A tray host then takes `org.kde.StatusNotifierWatcher` on the same bus: a short Python script on GObject's Gio, written to the runner's temporary folder, that answers that a StatusNotifier host is registered and takes each item an app registers, so an app that keeps running in the tray when its last window closes, as Linux desktops with a tray host let it, does so in the test too. The same script owns `org.freedesktop.Notifications` and takes each notification without showing it, as a desktop with a tray has a notification server too, so an app's notice that it still runs in the tray is shown rather than refused with libnotify's warnings. It runs in the foreground beside the bus and the keyring and is ended with them; the step logs "The tray host owns org.kde.StatusNotifierWatcher and org.freedesktop.Notifications on the session bus." once `gdbus wait` sees both names, and fails the job when either isn't owned within 30 seconds, the keyring's own limit, since the host's cold `python3` start, which loads GObject's typelibs, is slowest on a loaded runner, and a name it misses fails the job before the test starts. The script is [CODE.md](standards/CODE.md#automation)'s named exception to Bash and the project's language: owning a name on the session bus and serving its interfaces needs a D-Bus binding that neither Bash nor Node.js has built in.
  On GitHub's runners the job first installs `xvfb`, `xauth`, `dbus-daemon`, `dbus-bin`, `gnome-keyring`, `libglib2.0-bin`, for `gdbus`, and `python3-gi`, for the tray host, from Ubuntu's packages, within 10 minutes: from the image's package lists first, and only when that fails after updating the lists, with each of apt's requests given up after 30 seconds and tried 3 more times, so a stalled mirror costs minutes rather than the job; a self-hosted runner must have them, and the job fails naming the one it lacks.
  The test stops three minutes before the job's `timeout-minutes` run out, failing the job, so a test that hangs still leaves its report; the job fails at once when that leaves the test under a minute.
  When the test step fails or is cancelled, the job keeps the folder `end-to-end-report` names, such as `_build/e2e`, as the artifact `end-to-end-report-<attempt>`, and Xvfb's own output, such as `xkbcomp`'s keysym warnings, which stays out of the job's log, as the artifact `virtual-display-log-<attempt>`, and nothing when an earlier step fails, since the test never ran; when it passes, the job checks that tracked files are unchanged, as the targets' jobs do.
  It is off by default and needs no "Plan the parts": a caller that doesn't set it runs no end-to-end job, and "End-to-end test" is listed as skipped.
  With `end-to-end-targets`, such as `linux-x64 windows-x64 macos-arm64`, each of `targets`, the test runs in a job of its own on each, on that target's runner, named after it, such as "End-to-end test (Windows x64)" or, split, "End-to-end test (Windows x64, 1 of 2)", and a failed job keeps its report as `end-to-end-report-<label>-<attempt>`, such as `end-to-end-report-windows-x64-1`.
  On Windows and macOS the runner's own desktop session takes the place of the virtual display, the session bus and the keyring, which the job neither installs nor starts, and the job allows no user namespaces; Node stops the test's whole process tree three minutes before the job's timeout, with `taskkill /T` on Windows and through the process group the test leads on macOS, so a hung test still keeps its report, and a Windows job first moves npm's temporary files and cache off the system disk, as the targets' jobs do.
  "Plan the parts" refuses a target that `targets` doesn't list, one named twice, an empty list, and `end-to-end-targets` without `end-to-end`. Left at `linux-x64`, its default, the jobs keep their names, "End-to-end test" and "End-to-end test (1 of 2)", and their reports' names, so a caller's required checks don't change.
  With `end-to-end-shards` beside it, from 2 to 8, such as `2`, the test runs as that many jobs side by side on each of its targets, named such as "End-to-end test (1 of 2)"; as targets and their parts, such as `macos-x64=2`, only the targets it names are split, each into its own number of parts, such as "End-to-end test (macOS x64, 1 of 2)", and the others run as one job each, for a target whose runner is slower than the rest: each part builds and prepares as above, then runs `npm run test:<name> -- --shard=<part>/<parts>`, so the repository's end-to-end script takes that option and runs only its share, as Playwright's `--shard` does, and a failed part keeps its report as `end-to-end-report-<part>-<attempt>` and Xvfb's output as `virtual-display-log-<part>-<attempt>`. "Plan the parts" refuses it without `end-to-end` or outside 2 to 8, a value of only spaces, a target named twice in it or one `end-to-end-targets` doesn't list, and lists the parts. Use it when the end-to-end test's time is in the test itself, since each part builds the app again. It is off by default, and a caller that leaves it off runs one "End-to-end test" job.
- With `unprivileged-user-namespaces: true`, for a repository whose tests start Chromium, such as through Electron, each Linux job, the separate test's and the end-to-end test's included, allows unprivileged user namespaces before the tests, which Chromium's sandbox needs to start without its setuid helper: on GitHub's runners, whose Ubuntu restricts them through AppArmor, it sets `kernel.apparmor_restrict_unprivileged_userns` to 0, and on every Linux runner it checks with `unshare -Ur true`, failing the job with an error when the runner still refuses them. It is off by default, and a caller that leaves it off runs its Linux jobs without it.
- With `test-times: true`, the Linux x64 job, once its tests pass, fails when the gate, from its build to the end of its tests, took over twice its 5 minutes. A job of its own, Test times, on the Linux x64 runner, builds the packages and runs the repository's `npm run test:timing` with `NOLDOVA_TIMING_LIMIT_FACTOR=2`: the script, which runs after only the build, with no `npm test` before it, builds what its runs need and runs the tests three times without coverage, apart from the target's coverage run, and fails a file whose median time is over twice its budget, as the [testing standard](standards/TESTING.md#the-bar) says, so a commit gets the same verdict on every run. Both run only on GitHub's hosted `ubuntu-24.04` runner, where the budgets are measured, which a public repository's jobs run on; on any other runner, such as a private repository's own, each step says so and passes. It is off by default, and a repository turns it on once its script runs its tests that way and reads the factor. "Plan the parts" refuses `test-times` when `targets` doesn't list `linux-x64`, the runner Test times runs on.
- `timeout-minutes` bounds each target's job, and Test times', the separate test's and the end-to-end test's, 30 by default; the Node, npm and runner overrides are those of [Shared settings](#shared-settings).
- An "All targets" job passes only when every target passed, each part, Shapes on pull requests when enabled, Test times, the separate test and each part of the end-to-end test included. Keep the calling job named `Build and test`: GitHub puts its name before the shared jobs', so a required-checks rule lists "Build and test / All targets", and a pull request lists each target as "Build and test / Build and test / Linux x64".

## Releasing npm packages

A repository releases its npm packages by hand from its own workflow, `.github/workflows/release-npm.yml`.
A public repository publishes to npm's registry by [trusted publishing](https://docs.npmjs.com/trusted-publishers), with no stored token:

```yaml
name: Release npm packages

on:
  workflow_dispatch:
    inputs:
      version:
        description: The version to release, which the commit's version.json holds
        required: true
        type: string
      commit:
        description: The full hash of the commit on main to build and release
        required: true
        type: string

permissions: {}

concurrency:
  group: ${{ github.workflow }}
  cancel-in-progress: false

jobs:
  release:
    uses: noldova-com/.github/.github/workflows/release-npm.yml@<full commit SHA> # <tag>
    permissions:
      contents: write
      id-token: write
    with:
      version: ${{ inputs.version }}
      commit: ${{ inputs.commit }}
      environment: npm
```

- Where a release publishes comes from [Shared settings](#shared-settings): `@noldova` packages to npm's registry with public access; a caller overrides them with `publish-registry-url`, `publish-scope` and `publish-access`.
- A release always builds main's head: one rule for every release, whichever registry it publishes to.
  The jobs first check that the run started on main at `commit`, so `GITHUB_REF` is `refs/heads/main` and `GITHUB_SHA` is the commit released, and fail before anything is tagged otherwise, then tag the commit with the version, after checking that it is on main and holds the version, then build and check the archives, and publish them in the caller's environment.
  The tag comes first, before the publish waits for its approval, because GitHub lets the run's own token tag only a commit whose workflow files match main's, so a workflow change merged during the wait would leave the version untagged; when the tag is refused, nothing is built or published.
  A version whose build or publish then fails keeps its tag: a release of the same version at the same commit can still publish it while main's head is still that commit; once main has moved, a new version is released at the head.
- The build job installs the dependencies from npm's registry with no token, as the flake proof does.
- No package's install scripts run in any job, as [Install scripts](#install-scripts) says, and the publishing token is set only on the publish step.
- The tag, build and publish jobs run the steps of [`@noldova/tools.pipelines.github`](https://www.npmjs.com/package/@noldova/tools.pipelines.github), installed at the exact version `RELEASE_TOOL` names from npm's registry: `pipelines source` checks that the commit is on main and that its `version.json` holds the version; `pipelines archive` checks the built archives; `pipelines publish` publishes them and waits until the registry serves them; `pipelines tag` tags the commit.
- So the repository provides `version.json` at its root, such as `{ "version": "1.4.0" }`; a `package.json` under `src/`, outside a `tests` folder, for every package it releases, and `"private": true` on any other; and a build that packs each of those packages, and nothing else, into `_packages/` at the version, recording the commit it was built from as `gitHead`, with its other packages as dependencies at that same version.
- The build answers `npm run build --silent -- --list-copies`, which builds nothing and prints one line for each file it copies unchanged into a package, with tabs between the source's path from the repository's root, the package's name and the path inside the package, then `end of copies` as the last line, also when it copies nothing; `pipelines archive` checks that each archive holds each copy, byte for byte equal to its source, in the release and in the build with `publishes: true`.
- Each package's archive holds `package/LICENSE`, its manifest has a `license` text, and it holds no file of a kind that holds credentials: `.npmrc`, `.netrc`, `.env` or `.env.<name>`, `id_rsa`, `id_dsa`, `id_ecdsa`, `id_ed25519`, or a name ending in `.pem`, `.key`, `.p12` or `.pfx`; `pipelines archive` and `pipelines publish` fail otherwise.
- Without a `registry-token` or `PUBLISH_TOKEN` secret, npm's registry takes trusted publishing: the package's trusted publisher names the calling repository, its `release-npm.yml` and its environment, and npm records the run as the version's provenance.
- A registry's token that only the publish environment may hold is that environment's `PUBLISH_TOKEN` secret, which the publish job reads however the caller passes secrets, since the job names that environment, and takes over a `registry-token` the caller passes, so a caller that moves its token into the environment but still passes the old secret publishes with the environment's.
  `secrets: registry-token: ${{ secrets.<name> }}` passes a repository or organization secret instead: a job that calls a shared workflow can't name an environment, so the caller's line resolves no environment's secret, and a secret every workflow of the repository can read is guarded by no approval.
  GitHub takes an environment's secret over the repository's, and the repository's over the organization's, so with `secrets: inherit` a repository's or organization's own `PUBLISH_TOKEN` is read, silently, whenever the environment holds none: the token lives only in the environment.
- A new package's first publish to npm's registry can't use trusted publishing, since the package doesn't exist yet: the caller passes `secrets: inherit` and holds a one-time token as the environment's `PUBLISH_TOKEN`, and removes the secret after the first publish, so trusted publishing takes over.
  A public repository's packages on npm's registry get provenance either way, as [Verifying a release](#verifying-a-release) says.
- The caller grants `contents: write` and `id-token: write`, since a called job gets no permission its caller didn't grant.
- The publish job runs in the caller's environment, which an environment that needs approval approves; an environment name that doesn't exist yet is created on first use, with no protection.
- The publish job may take 20 minutes, which `publish-timeout-minutes` raises: `pipelines publish` publishes the packages one at a time and tries a publish again up to three times, after 30, 60 and 90 seconds, when npm couldn't record its provenance in Sigstore's transparency log, so each package may add 3 minutes, and a repository with many packages raises it, such as 50 minutes for 10 packages.
- The release never deletes a version it published.

### Native addons

A package that ships a native addon declares it in its `package.json`, anywhere under `src/` but outside a `tests` folder, and the release builds it for all six targets, so an app never rebuilds one:

```json
{
  "noldova": {
    "windowsAddons": ["windows-process"],
    "posixAddons": ["posix-process"]
  }
}
```

- Each name is kebab-case, and its source is the package's `src/native/<name>.c`, built with Node-API version 8.
- `windowsAddons` are built for `win32-x64` and `win32-arm64` on a Windows runner; `posixAddons` for `linux-x64` and `linux-arm64` on a Linux runner and for `darwin-x64` and `darwin-arm64` in one job on the macOS runner; the ARM64 targets are cross-compiled.
- Both Linux targets are built with clang against a Debian bullseye sysroot for their architecture, so they need only glibc 2.31.
  The organization's own Linux runners hold clang 21 and the two sysroots; on a GitHub-hosted runner the job takes Ubuntu's clang 18, lld 18 and llvm 18, installing them only when the image lacks them, and downloads the same two sysroots, Electron's Debian 11 sysroots, each checked by its SHA-256 before it is unpacked.
- A plan job checks that the commit is on main and lists the systems that build addons or programs.
  If a declaration isn't a list of kebab-case names, the job names the manifest and the key and stops.
  A repository with neither addons nor programs waits for no Windows or macOS runner and gets an empty `RELEASE_ADDONS` folder.
- The build job hands the builds to `npm run build` in `RELEASE_ADDONS`, the absolute path of a folder in the runner's temporary folder, outside the checkout, that holds `<package path in the repository>/<platform>-<arch>/<name>.node`, such as `src/noldova.example.package/linux-arm64/posix-process.node`; the folder's root also holds a `built-on-<platform>.txt` from each runner.
- The repository's build puts each build in its package at `native/<platform>-<arch>/<name>.node`, and fails when a declared target's build is missing; its own code loads `native/${process.platform}-${process.arch}/<name>.node`.
- After the build, the release refuses an archive that lacks any of its addons' builds for any target, naming the package, the addon and the target.
- The addon jobs run on the x64 runners of Linux, macOS and Windows that [Shared settings](#shared-settings) names, as every other job picks its runners: a public repository's on GitHub-hosted runners, and a private repository's on the organization's own, unless `RUNNER_TYPE` is `GITHUB` or it passes others with `runs-on-<system>-x64`.

### Native programs

A package can declare standalone C programs beside its addons in `package.json`.
The first supported system is macOS.

```json
{
  "noldova": {
    "macosPrograms": ["terminal-start"]
  }
}
```

The macOS job compiles each `src/native/<name>.c` with Apple clang for x64 and arm64, even if the package has no addons.
It sets the minimum macOS version to 11.0.
The build job restores mode `0755` after downloading the artifact.
The repository's build copies each program from `$RELEASE_ADDONS/<package path in the repository>/<target>/<name>` into `native/<target>/<name>` in its npm package, preserving that mode.
The package must include both `darwin-x64` and `darwin-arm64` in its published files.

For packages declaring programs, the release checks that every file in the finished archive is under `package/`.
It compares the whole list of native files with the declared programs and addons for each target.
Each program must be a regular file with all three execute bits set and a Mach-O executable header for its target.

### Verifying a release

A public repository's packages on npm's registry carry npm's [provenance](https://docs.npmjs.com/generating-provenance-statements): a statement, signed with Sigstore's public instance and recorded in its public log, of the repository, commit, workflow and run that built and published each version.

- The publish job sets `npm_config_provenance` only when the calling repository is public and the registry is npm's, so `npm publish` makes the statement; npm refuses provenance from a private repository, so a private repository's packages carry none.
- The publish job is the only job with `id-token: write`, which signs the statement and, for trusted publishing, stands in for a token; GitHub grants permissions per job, not per step.
- The statement names the calling repository, the caller's release workflow, its run, and the run's commit, `GITHUB_SHA`, which is `commit`, main's head, the commit the release builds and tags `v<version>`: a run that started on any other branch or at any other commit fails before it tags anything.

Anyone verifies a version:

- On npmjs.com, the version's page shows a provenance badge, linking to the commit and the run that built it.
- `npm audit signatures`, run where the package is installed, checks every installed package's registry signature and, for each one that has provenance, its statement, and fails when one doesn't verify:

```
npm install @noldova/<package>@<version>
npm audit signatures
```

## Updating dependents

After a release, a repository proposes the version to every repository that pins its packages exactly, with a second job in its release workflow:

```yaml
  dependents:
    needs: release
    uses: noldova-com/.github/.github/workflows/update-dependents.yml@<full commit SHA> # <tag>
    permissions:
      contents: read
    with:
      version: ${{ inputs.version }}
      commit: ${{ inputs.commit }}
    secrets: inherit
```

- The job runs `pipelines dependents` from [`@noldova/tools.pipelines.github`](https://www.npmjs.com/package/@noldova/tools.pipelines.github), at the exact version `PIPELINES_TOOL` names, in a checkout of the commit, on the Node [Shared settings](#shared-settings) names, after checking the Node and npm versions with `pipelines toolchain`, as [Building and testing](#building-and-testing) does; its README says what the step changes and proposes.
- Its token is a GitHub App's, made in the job from the organization's `VERSION_UPDATES_CLIENT_ID` variable, the App's client ID, and the `VERSION_UPDATES_APP_KEY` secret of the caller's `environment`, `version-updates` unless the caller names another; that environment deploys from `main` only.
  The caller passes `secrets: inherit`, since a called workflow reads no secret the caller doesn't pass, an environment's included; the job fails first when the key is empty.
- The App needs Actions, contents, issues and pull requests write and metadata read, Actions to start and read the dependents' relock runs; the repositories its installation is given are the ones the step checks, so a repository joins or leaves by the installation's list.
  The installation must include the releasing repository too, since the step reads the release notes there; it is never updated itself.
- A public repository's run proposes only to public repositories, so a private repository's name never shows in its public log; a private repository's run proposes to every repository the installation is given.
  The step reads whether the releasing repository is private with the App's token, and counts it as public when it can't read it.
- The commits are the App's bot account's, as author and committer.
- One releasing repository's runs take turns, so two quick releases never race on the same branches; another repository's run goes on at the same time.
- npm refreshes the lock files from npm's registry, with no token.
- A dependent with its own `.github/workflows/relock.yml` relocks itself, as [Relocking a dependent](#relocking-a-dependent) says: the step starts every such run first and waits at most 20 minutes for all of them together, so the job's time limit is 45 minutes.

### Relocking a dependent

A dependent whose lock files need its own build relocks itself in its own run, which the dependents step starts and reads; it calls the shared workflow from `.github/workflows/relock.yml`, started with `workflow_dispatch` only:

```yaml
name: Relock

on:
  workflow_dispatch:
    inputs:
      commit:
        description: The full hash of the commit to relock
        required: true
        type: string
      request:
        description: The release, as the dependents step sends it
        required: true
        type: string

permissions: {}

jobs:
  relock:
    uses: noldova-com/.github/.github/workflows/relock-dependent.yml@<full commit SHA> # <tag>
    permissions:
      contents: read
    with:
      commit: ${{ inputs.commit }}
      request: ${{ inputs.request }}
      prepare-scripts: build
      lock-scripts: app/package-lock.json=lock:app
```

- The job checks out the commit, checks the Node and npm versions with `pipelines toolchain`, as [Building and testing](#building-and-testing) does, runs `npm ci` unless `install` is `false`, then each npm script `prepare-scripts` names, in order, as the repository's own build does, and runs `pipelines relock` from the same tool, at the version `PIPELINES_TOOL` names; its README says what the step moves and writes.
- `prepare-scripts` and `lock-scripts` take their values separated by spaces or lines, so a YAML `|` block works too.
- `lock-scripts` names each lock file the repository relocks with its own npm script, as `<lock file>=<npm script>` instead of npm's own relock; the other tracked lock files are relocked as the step's README says.
- The result is the run's artifact `relock`, kept one day, which the dependents step reads; the run pushes nothing, and its token only reads the repository's contents.
- The run builds the repository's own code at the commit it is given, as its own checks do, so only those who may start its workflows can start it; the commit must be a full hash.
- The run takes the Node and npm versions and the runner from [Shared settings](#shared-settings), with the same overrides as the other shared workflows.

## Reaching the callers

A repository calls these workflows pinned at a full commit, with the tag as a comment, such as `@<full commit SHA> # v2.5.0`, so a change here reaches it only through a new tag and a pull request there:

- A maintainer tags `main` after each change that merges here, `v<major>.<minor>.<patch>`: a patch for a fix, a minor for a new input or behavior, and a major for a change a caller must make changes for.
- The tag starts this repository's `propose-pins.yml`, which runs `pipelines pins` from [`@noldova/tools.pipelines.github`](https://www.npmjs.com/package/@noldova/tools.pipelines.github), at the exact version `PIPELINES_TOOL` names; its README says which pins move and which stay.
  In each repository that calls these workflows at an older version of the same major, it proposes the new pins in one pull request with its own issue, from the branch `pipelines/pins-.github`, and a later tag updates that same pull request.
- The proposals carry the release notes of the pull request whose merge commit is tagged: its section headed `## Release notes`, or `## Release notes for <version>`, up to the next heading of that level or higher or a line that starts with `Agent:`, a pull request's signature; so a pull request that will be tagged writes its notes there.
- Since this repository is public, the step proposes only to public repositories; a private repository moves its pins itself.
- In a repository with a Dependabot file, Dependabot moves the outside actions, such as `actions/checkout`, once a week, and the step moves only this repository's pins; elsewhere the same pull request also moves the outside actions to the versions these workflows use.
- The job's token is the version-updates App's, as in [Updating dependents](#updating-dependents), with workflows write as well; the job runs in this repository's `version-updates` environment, which deploys from the version tags only and holds `VERSION_UPDATES_APP_KEY`.

## Proving flakes

A repository proves a flaky test fixed, or hunts one, by hand from its own workflow, `.github/workflows/flake-proof.yml`, which a maintainer starts with `workflow_dispatch` only, never a pull request, issue or comment trigger, since the jobs build and run the tested code:

```yaml
name: Flake proof

# The inputs' defaults, which the inputs below take by their anchors, since an input's default can't read env.
env:
  DEFAULT_RUNS: &default-runs '10'
  DEFAULT_PARALLEL_JOBS_PER_TARGET: &default-parallel-jobs-per-target '2'
  DEFAULT_TARGETS: &default-targets linux-x64 windows-x64

on:
  workflow_dispatch:
    inputs:
      ref:
        description: The branch, tag or commit to test; empty tests the branch the run starts on
        type: string
        default: ''
      filter:
        description: The filters the script takes, separated by spaces; empty runs the whole suite
        type: string
        default: ''
      runs:
        description: Runs in total per target, 1 to 200
        type: string
        default: *default-runs
      jobs:
        description: Parallel jobs per target, 1 to 4
        type: string
        default: *default-parallel-jobs-per-target
      targets:
        description: The targets to run on, separated by spaces, from linux-x64, linux-arm64, windows-x64, windows-arm64, macos-x64 and macos-arm64
        type: string
        default: *default-targets

permissions: {}

jobs:
  versions:
    name: Versions
    uses: noldova-com/.github/.github/workflows/versions.yml@<full commit SHA> # <tag>
    permissions: {}

  group:
    name: Concurrency group
    needs: versions
    runs-on: ${{ fromJSON(needs.versions.outputs.runs-on-linux-x64) }}
    timeout-minutes: 2
    permissions: {}
    outputs:
      filter: ${{ steps.filter.outputs.hash }}
    steps:
      - name: Hash the filter
        id: filter
        shell: bash
        env:
          FILTER: ${{ inputs.filter }}
        run: |
          hash=$(printf '%s' "$FILTER" | sha256sum | cut -c1-16)
          if [[ ! "$hash" =~ ^[0-9a-f]{16}$ ]]; then
            echo "::error::The filter's hash is \"$hash\", not 16 hex digits."
            exit 1
          fi
          printf 'hash=%s\n' "$hash" >> "$GITHUB_OUTPUT"

  flake-proof:
    needs: group
    concurrency:
      group: ${{ github.workflow }}-${{ inputs.ref || github.ref_name }}-${{ needs.group.outputs.filter }}
      cancel-in-progress: false
    uses: noldova-com/.github/.github/workflows/flake-proof.yml@<full commit SHA> # <tag>
    permissions:
      contents: read
    with:
      ref: ${{ inputs.ref }}
      filter: ${{ inputs.filter }}
      runs: ${{ inputs.runs }}
      jobs: ${{ inputs.jobs }}
      targets: ${{ inputs.targets }}
```

- The caller's "Concurrency group" job, after versions.yml names its runner, works out the flake-proof job's concurrency group from `ref` and the first 16 hex digits of the filter's SHA-256, since GitHub refuses a run whose group is over 400 characters before it starts, as a filter that names several tests in full makes it. Runs of different filters go side by side; a second run of the same `ref` and `filter` shows its first job done and waits at its flake-proof job until the first run ends.
- A plan job checks the inputs and splits the runs into up to `jobs` parallel jobs per target; each job checks out `ref`, installs the dependencies with `npm ci`, with no package's install scripts, as [Install scripts](#install-scripts) says, builds with `npm run build` and runs the npm script `script`, `test` by default, with the filters, once per run.
- On GitHub's Windows runners, each job keeps its checkout, `TEMP`, `TMP` and npm's cache off the system disk before it checks out, with the same shared action as Build and test: the runner's temporary folder on Windows x64, and on Windows arm64 D:, with `ref` cloned onto `D:\checkout`, where every step of the job runs, so a flake seen only where Build and test's target job runs its tests can be hunted and proven fixed in the same place. An end-to-end script runs from `D:\checkout` too, as Build and test's "End-to-end test" does.
- On GitHub's Linux runners each job sets `kernel.core_pattern` to `core` before the runs, so a crashed process writes its core as a plain file and ends at once, rather than staying while systemd-coredump takes its core: a test that crashes a process, such as a browser's page, sees it gone, and the run's app quits. Without it the crashed process stayed, so the test never saw the crash and the app's quit waited for it.
- Each job writes its runs, passes and failures to the run's summary and fails when any run failed; a failed run's last 60 log lines go to the job's log, and every run's whole log, passed or failed, goes to the job's artifact, `flake-proof-<target>-<job>-<attempt>`, hidden files included, as `run-<n>.log`, kept for the days versions.yml names.
- `targets` takes any of `linux-x64`, `linux-arm64`, `windows-x64`, `windows-arm64`, `macos-x64` and `macos-arm64`, in any number and order, separated by spaces; a target named twice runs once, and the run fails before the test jobs start on a name that isn't a target or a target with no runner.
- The caller may also pass `node-version`, `npm-version`, `retention-days` and `runs-on-<target>`, which [Shared settings](#shared-settings) explains; a caller that passes none takes the defaults.
- A repository proves an end-to-end test with four more inputs, which its caller adds to its own `workflow_dispatch` and passes on:
  - `script`: the npm script each run runs, such as `test:e2e`.
  - `prepare`: npm scripts each job runs once, after `npm run build` and before the runs, separated by spaces, such as an app's install and build. They run with no package's install scripts.
  - `display`: a boolean, off by default. On Linux it starts a new Xvfb for each run, on a 1920×1080 screen, on a free display Xvfb picks itself with `-displayfd`, so jobs sharing a machine don't race for one, open only to clients holding a new `xauth` cookie, which the run finds through `XAUTHORITY`, and runs the run inside a D-Bus session of its own, a `dbus-daemon --session`, for a test that opens windows, with an unlocked `gnome-keyring` secret service on a new empty keyring, for a test whose app keeps a secret, the bus and the keyring's daemon both in the foreground as the run's children, ended and waited for once the run's command ends, and killed when either still runs five seconds after it is asked to stop, so they leave no process behind; each run starts only once that keyring owns `org.freedesktop.secrets` on the session bus, which `gdbus wait` waits for, without starting it, for at most 30 seconds; otherwise the run's test never starts and the job ends with an error, since a runner whose keyring fails is at fault, not the test, and its run isn't counted as failed. Each run's bus then gets the end-to-end job's tray host, which takes `org.kde.StatusNotifierWatcher` and says a StatusNotifier host is registered, so a test of an app's tray runs rather than skips, and takes `org.freedesktop.Notifications`; a tray host that doesn't own either name within 30 seconds, as for the keyring, ends the job with an error in the same way, and the run's log says when it does. The tray host's Python script is [CODE.md](standards/CODE.md#automation)'s named exception to Bash and the project's language: owning a name on the session bus and serving its interfaces needs a D-Bus binding that neither Bash nor Node.js has built in. In a trial, each flake-proof run, the keyring's start and this wait included, took under half a second, so 30 seconds only guards against a keyring that never takes the name, with a wide margin. It installs `xvfb`, `xauth`, `dbus-daemon`, `dbus-bin`, `gnome-keyring`, `libglib2.0-bin` and `python3-gi` on a GitHub-hosted runner, from the image's package lists first and, only when that fails, again after updating them, with three retries and 30-second timeouts for each download, fails on a self-hosted one that lacks Xvfb, `xauth`, `dbus-daemon`, `gdbus`, `gnome-keyring-daemon` or `python3-gi`, fails when the session bus doesn't start, and fails when Xvfb names no display within 30 seconds, printing Xvfb's output after the error: in the trials Xvfb named its display in under a second, so 30 seconds only guards against a hung Xvfb, with a wide margin. Otherwise Xvfb's output, such as `xkbcomp`'s keysym warnings, stays out of the job's log, as `run-<n>-xvfb.log` beside each run's log in the artifact. Windows and macOS runners have a display and a secret store of their own. On GitHub's Windows runners, whose screen is 1024×768 with a 1024×720 work area, `display` sets the screen to 1920×1080 through `ChangeDisplaySettings` before the runs, so a test that sizes its windows has room; the arm64 runner has no `Set-DisplayResolution`. The job fails at that step, naming the size it found and the display's modes, when the screen can't be set, and naming the size when it ends up another size. On GitHub's macOS runner it reads the main screen's size from `NSScreen`, and when it is smaller than 1920×1080, as on the arm64 runner's 1024×768, it switches the main display to its 1920×1080 mode for the session through CoreGraphics, with a short Swift script the runner's own Swift runs. The job fails at that step, naming the display's modes, when there is no such mode, and naming the size when the screen is still smaller afterwards. In the trials the arm64 runner's display offered a 1920×1080 mode and took it, and the x64 runner had 1920×1080 already. Linux needs no step, since each run's Xvfb is 1920×1080. The Windows step's PowerShell and the macOS step's Swift script are [CODE.md](standards/CODE.md#automation)'s named exceptions to Bash and the project's language: each only reaches an operating-system facility, the display's mode, that neither Bash nor Node.js reaches without a native package.
  - `reports`: the folders in the checkout the script writes its report and results to, separated by spaces, such as `_build/ui/report _build/ui/results`. After each run, each folder that exists moves into the artifact as `run-<n>/<folder>`, so every run keeps its own report beside its log; the plan job fails on a folder outside the checkout, inside `_build/flake-proof`, or holding it, such as `_build`.

  For one end-to-end spec, the caller passes the spec and its runner's options in `filter`, which go after `--`: with `script` `test:ui`, `filter` `tests/e2e/window.spec.ts:42 --retries 0` runs `npm run test:ui -- tests/e2e/window.spec.ts:42 --retries 0`, so the runner retries nothing and a flaky run fails.

  Before it installs anything, each job checks that `script` and every `prepare` script are npm scripts in the package's `package.json`, and fails otherwise.
- A test job may take `timeout-minutes`, 120 by default and up to 360, which a caller with a slow suite raises.
  Each run may take an even share of the job's time still left, keeping three minutes for the artifact, so a run that hangs is stopped, named with `::error` as "Run <n> reached its limit of <seconds> seconds" and counted as failed before the job's timeout ends the job without naming it; the job fails at once when a run's share is under a minute. A watchdog in the job's own shell bounds each run on every runner, sending `TERM` at the limit and `KILL` 30 seconds later, since not every runner has GNU coreutils' `timeout`.
  On Linux and macOS each run starts in a process group of its own and carries a marker in its environment, `FLAKE_PROOF_RUN`, which every process it starts inherits, so the watchdog stops everything the run started, such as the test runner and its servers, and also a browser started detached or a daemon that left the group with `setsid`, found by the marker in `/proc/<pid>/environ` on Linux and in `ps -E` on macOS; it can't find a process that clears its environment and leaves the group, or one that runs as another user, such as through `sudo`, which resets the environment, and whose environment it can't read. On Windows a PowerShell launcher puts itself in a job object of its own before it starts the run, so every process the run starts itself is in the job, whatever its parent; a process a service starts for the run, such as a COM server, a scheduled task or one WMI starts, isn't. At the limit the watchdog asks the launcher to stop the run through a file the launcher watches, and kills the launcher only 30 seconds later, which ends every process in its job.
  The launcher is PowerShell with C# inside, an exception to [CODE.md](standards/CODE.md#automation)'s rule that every shell step is Bash, as that rule allows for an operating-system facility: a job object is a Win32 API that neither Bash nor Node reaches without a native package. The Windows screen step, PowerShell with C# too, is the same exception, since `ChangeDisplaySettings` is a Win32 call.
  A process a run leaves behind is stopped before the next run starts: on Linux and macOS with `TERM` and then `KILL` after 30 seconds, and the job fails if one is still running 5 seconds after its `KILL`; on Windows the launcher ends the job's other processes once the run's own has ended, or once it is asked to stop, ending only a process it finds in its own job, and waits, up to 25 seconds, so before the watchdog's kill at 30, until the job holds only itself, as Windows ends a process only some time after it is told to, and then reports how many it found; a run whose own process ended by itself isn't counted as reaching its limit when the limit comes during this wait; the job fails if some are still running then, or if the launcher can't say. A report folder that can't move into the artifact is named with `::warning` and the runs go on.
- The jobs install from npm's registry, handing npm no token, and run on the runners [Shared settings](#shared-settings) names.
- The caller grants `contents: read`, since a called job gets no permission its caller didn't grant.

## Building a docs image

A private repository with a docs site builds it into a container image on each push to main from its own workflow, `.github/workflows/docs.yml`:

```yaml
name: Docs

on:
  push:
    branches: [main]

permissions: {}

jobs:
  docs:
    name: Docs
    uses: noldova-com/.github/.github/workflows/docs-image.yml@<full commit SHA> # <tag>
    permissions:
      contents: read
      packages: write
    with:
      build: npm-retry ci && npm run build && npm run docs:build
      output: _build/docs/browser
      image: <repository>-docs
```

- `build` is the bash command that installs the dependencies and builds the site, run from the repository's root with `-euo pipefail`, with `npm-retry` on the PATH, so `npm-retry ci` installs as `npm ci` does and runs again after a dropped connection; `output` is the folder it writes the site to, which must hold an `index.html`; `image` is the image's name under the organization on `ghcr.io`, lowercase.
  `ref`, empty by default, is the full hash of the calling repository's commit to build, such as the commit a release names, for a site built from a release rather than from the commit its run is on; empty builds the run's own commit, as before.
  `tag` is the tag it is pushed under, the built commit's full hash by default; a branch's trial run passes a tag of its own, and nothing deploys by tag.
  `nginx`, empty by default, is a folder in the repository laid out as `/etc/nginx/`, holding at least `nginx.conf`, for a site that needs its own nginx settings, such as its own redirects or headers; its files and folders go under `/etc/nginx/` in place of the shared `nginx.conf` and `headers.conf`, and the site keeps the rules below only as far as its own settings do.
  `env`, empty by default, is the plain configuration values the image starts with, one `NAME=value` a line, each name once, such as a variable an nginx template reads; never a secret, since anyone who can pull the image can read them.
  With both empty, the image is the same as without them, byte for byte.
- The site job checks out the commit, `ref`'s when it is set, sets up Node and npm as [Shared settings](#shared-settings) says, runs `build` with no package's install scripts, as [Install scripts](#install-scripts) says, and with no token, then keeps the folder as the run's artifact, and the `nginx` folder as another when it is set, after checking that each resolves, links and all, to a folder inside the checkout, and that the `nginx` folder holds `nginx.conf` and only files and folders.
- The image job builds the image without Docker, with [crane](https://github.com/google/go-containerregistry/blob/main/cmd/crane/README.md) `v0.22.1`, which it downloads from its release and checks against the SHA-256 the release's `checksums.txt` gives for `go-containerregistry_Linux_x86_64.tar.gz`; nothing is installed on the runner.
  It appends one layer onto `nginxinc/nginx-unprivileged` `1.30.6-alpine`, pinned by the digest of its multi-platform index, for `linux/amd64`: the site under `/usr/share/nginx/html/`, and [nginx.conf](.github/docs-image/nginx.conf) and [headers.conf](.github/docs-image/headers.conf) from this repository at the workflow's own commit, under `/etc/nginx/`, so a repository keeps no copy of them, or else the files of its `nginx` folder there.
  The layer's files are root's, readable by all, and dated at the commit's time, so a new commit's files never share an older one's validators.
  Before it pushes, it reads every file under the layer's `/etc/nginx/`, the shared ones or the repository's own, and stops the run, naming the file and line, unless `nginx.conf` sets `access_log off` in its `http` block and no file sets any other `access_log`, and `nginx.conf` sets `error_log` at its top level to the `emerg` level, as every other `error_log` must be; so a docs site logs no requests and only the errors that stop nginx.
  With the shared settings, it then serves a small site of its own with them on the base image, through the runner's Docker, and stops the run unless a found hashed file answers 200 with the year-long immutable `Cache-Control`, and 304 with it when revalidated, a missing hashed file and a missing plain path answer 404 with `no-store`, and a page answers 200 with `no-cache`.
- It pushes `ghcr.io/<organization>/<image>:<tag>` with the run's own token, which `packages: write` allows and which goes to `ghcr.io` only, then, when `env` is set, adds its values to the image's configuration under the same tag with `crane mutate`, and writes the image, the tag and the digest to the run's summary and to the workflow's `image` and `digest` outputs; whatever deploys the site takes it by that digest.
- With the shared settings, the image runs nginx as user 101 on port 8080, writing only under `/tmp`, so it runs on a read-only root with a writable `/tmp`, and with one worker process, since `auto` would start one per host CPU, whatever the container's CPU and memory limits.
  It serves each prerendered page at its path, `/a/b` from `/a/b/index.html`, answers 404 for a path with no file, never another page, and 403 for a path ending in `/` whose folder holds no `index.html`, such as `/assets/`, and answers `GET /healthz` with 200 and `ok`.
  Every answer carries the headers in `headers.conf`: `Cache-Control`, a year and immutable for a found file whose name carries an 8-character content hash, such as `main-ABCD1234.js`, answered with 200, or 304 when revalidated, `no-store` for a 404 or any other error, so a CDN or browser never keeps a file as missing that a newer build adds during a rollout, and `no-cache` for the rest; HSTS; a content security policy that limits plugins, the base address, form targets and framing, and leaves scripts and styles alone; `nosniff`; and the referrer policy.
- Both jobs run on the Linux x64 runner [Shared settings](#shared-settings) names, and the image job checks that it is Linux x64.
- The caller grants `contents: read` and `packages: write`, since a called job gets no permission its caller didn't grant; the site job keeps only `contents: read`.
- A new image package is private; the organization's owners choose whether it is public.

## Moving an image label

A repository moves a label, such as `latest`, to an image already in the registry, without building again, from a job of its own workflow:

```yaml
concurrency:
  group: move-latest
  cancel-in-progress: false

jobs:
  label:
    name: Move latest
    needs: docs
    uses: noldova-com/.github/.github/workflows/move-image-label.yml@<full commit SHA> # <tag>
    permissions:
      packages: write
    with:
      image: <repository>-docs
      digest: ${{ needs.docs.outputs.digest }}
      label: latest
```

- `image` is the image's name under the organization on `ghcr.io`, so a run can reach only its own organization's images; `digest` is `sha256:<64 hex digits>`; `label` is a valid image tag, made if it doesn't exist yet.
- The caller grants `packages: write`, the job's only permission, and the package must give the calling repository write access; a package the repository pushed has that already.
  A job that calls a shared workflow can't name an environment, so a caller that needs an approval puts it on a job the call `needs`.
- It checks the three inputs, then downloads [crane](https://github.com/google/go-containerregistry/blob/main/cmd/crane/README.md) `v0.22.1`, checked against its SHA-256 as the docs image's job does, and signs in to `ghcr.io` with the run's own token.
- It fails and moves nothing when an input is malformed, or when that digest can't be read from the image's repository.
  Otherwise `crane tag` moves the label, and a registry that refuses fails the run with the label where it was.
- The run's summary records the image, the digest and the label.
- Two runs on one label move it one at a time, since the job's `concurrency` group is the image and the label; a newer waiting run replaces an older waiting one.
  That can't order builds that finish out of order, so a caller that moves a label on each merge serializes its whole run per label, as the example does, under a group of its own: a group named the same as the called job's would cancel it.
- It runs on GitHub's `ubuntu-24.04`, whichever repository calls it, since it needs nothing but GitHub.

## Install scripts

- The build and test, release and flake proof workflows set `npm_config_ignore_scripts`, so every npm their jobs run, `npm ci` and any npm a repository's own scripts run, runs no package's install scripts.
- `npm ci` then runs none of the repository's own install scripts either, so after it the install step runs the root `package.json`'s `preinstall`, `install`, `postinstall` and `prepare` scripts by name, in that order, each only when the root has it; an npm they run installs with no package's install scripts too.
- Nothing else runs: not `prepublish`, `preprepare` or `postprepare`, not `preinstall` before the dependencies as `npm ci` would run it, and not a workspace's scripts, so an install that needs any other script needs a step of its own in these workflows.
- `npm run` still runs the script it names, such as `npm run build` or `npm test`, but not its `pre` and `post` scripts, so a repository puts what those would run in the script itself.
- A dependency whose install script a repository truly needs is run by name in a step of its own, without a token; none needs one today, since each package with an install script loads a binary it or its platform's optional package ships.

## Shared settings

[versions.yml](.github/workflows/versions.yml) holds the settings every shared workflow uses in one place: the Node and npm versions, the registry to publish to, how long artifacts are kept, and the runners; each shared workflow's first job calls it, and its other jobs take the settings from its outputs, so a caller names none:

- The Node version is `26.14.0`, and the npm version that comes with it, `11.21.3`, is checked after setup.
- Every repository installs every package from npm's registry, with no token.
- A release publishes `@noldova` packages to npm's registry, `https://registry.npmjs.org`, with public access.
- A private repository's artifacts are kept for 1 day, a public repository's for 7, except a release's checked archives, which the publish job takes after its approval: they are kept 35 days, whatever `retention-days` says, since a run ends after 35 days at most and GitHub lets a deployment wait 30 days for its approval, after which the publish job may still wait for a runner and set up before it takes them.
- A public repository's jobs run on GitHub-hosted runners: `ubuntu-24.04` and `ubuntu-24.04-arm` for Linux, `windows-2025` and `windows-11-arm` for Windows, `macos-15-intel` and `macos-15` for macOS, x64 and arm64.
- A private repository's jobs run where the organization's variables say: with `RUNNER_TYPE` set to `GITHUB`, on the same GitHub-hosted runners; otherwise on the organization's own runners, whose `runs-on` value `RUNS_ON_SELF_HOSTED_<system>` holds as JSON for x64 and `RUNS_ON_SELF_HOSTED_<system>_ARM64` for arm64, for the systems `LINUX`, `WINDOWS` and `MACOS`; a target whose variable is empty has no runner.

A caller overrides any of them for its own runs:

- `node-version` takes an exact version, such as `26.14.0`; with it, npm is checked only when `npm-version` names the version too.
- `retention-days` takes 1 to 90.
- A release's `publish-registry-url`, `publish-scope` and `publish-access` take a registry's https address, a scope and `public` or `restricted`.
- A release's registry address has no trailing slash, such as `https://registry.npmjs.org`, since the publish job compares it as written to choose provenance.
- `runs-on-<target>`, such as `runs-on-linux-arm64`, takes the `runs-on` value as JSON, such as `'"ubuntu-24.04-arm"'` or a private repository's runner group and labels.
- A public repository's runner must be one GitHub hosts, named by one label for an exact image such as `"ubuntu-24.04"`, never one containing `-latest`, such as `macos-latest-large`: versions.yml fails the run before the other jobs start when it isn't.

[move-image-label.yml](.github/workflows/move-image-label.yml) alone doesn't call versions.yml: it uses none of these settings, and names its GitHub-hosted runner itself.

The versions job itself runs on Linux x64 by the same rule, written out in its `runs-on`, since GitHub doesn't let `runs-on` read a workflow's `env`.
The organization's own runners serve private repositories only, and its variables are visible to them only.
One more variable, `RUNS_ON_INTERNAL_FEED`, holds as JSON the `runs-on` value of the one runner that writes an app's internal update feed, in a runner group open only to that app's release workflow; no other job runs there.
