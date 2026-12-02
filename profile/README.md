<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="noldova-wordmark-dark.svg">
    <img src="noldova-wordmark-light.svg" alt="Noldova" width="240">
  </picture>
</p>

<h3 align="center">Apps and tools for getting work done.</h3>

<p align="center">
  <a href="https://noldova.com">noldova.com</a> ·
  <a href="#apps">Apps</a> ·
  <a href="#the-kit-and-framework">Kit and framework</a> ·
  <a href="#repositories">Repositories</a> ·
  <a href="#help-and-security">Help and security</a>
</p>

---

Noldova makes TeamRun, where AI agents work together as one team, Commitline, a Git client for any repository, and the open-source kit and framework they're built from.

## Apps

### <img src="teamrun.svg" alt="" width="32" height="32" align="absmiddle">&nbsp;&nbsp;TeamRun

**Your AI agents, working as one team.** Organize Claude Code, Codex and other agents into teams with leaders. Give work to one teammate or a whole team, let them hand it to each other, and approve what they do.

For Windows and Linux on x64 and ARM64, and for Macs with Apple silicon or Intel.

**[Download](https://teamrun.noldova.com/download/)** · [Website](https://teamrun.noldova.com) · [Docs](https://teamrun.noldova.com/docs) · [Repository](https://github.com/noldova-com/teamrun)

### <img src="commitline.svg" alt="" width="32" height="32" align="absmiddle">&nbsp;&nbsp;Commitline

**Git, with Ctrl+Z.** A Git client for any repository, with GitHub and Azure DevOps built in. Commit, merge and rebase, and take back what you just did with one key.

For Windows and Linux on x64 and ARM64, and for Macs with Apple silicon or Intel.

**[Download](https://commitline.noldova.com/download/)** · [Website](https://commitline.noldova.com) · [Docs](https://commitline.noldova.dev) · [Repository](https://github.com/noldova-com/commitline)

## The kit and framework

Our apps are built from parts you can use too.

- **[Noldova Desktop](https://github.com/noldova-com/desktop)** is the shell our desktop apps are built on, on top of Electron: the window and workspace, the runtime that hosts modules, the command line, and the tooling that builds, tests, packages and releases an app.
- **[Noldova UI Components](https://github.com/noldova-com/ui-components)** is our kit for Angular: design tokens, fonts, icons and components. See it on [its docs site](https://angular.ui.noldova.dev/).
- **[Context](https://github.com/noldova-com/context)** is our own framework: TypeScript libraries for collections, exceptions, text, queries, JSON, data access, testing and parsing, with no third-party runtime dependencies.

All of it is open source under the MIT License, and published to npm from each repository.
It's still early: every package is below 1.0, so its API may change from one version to the next.

## Repositories

| Repository | What it is |
|---|---|
| **Apps** | |
| [teamrun](https://github.com/noldova-com/teamrun) | TeamRun, the app for working with AI agents as a team |
| [commitline](https://github.com/noldova-com/commitline) | Commitline, the Git client |
| [downloads](https://github.com/noldova-com/downloads) | The installers of TeamRun and Commitline, each with its SHA-256 file |
| **Shell and modules** | |
| [desktop](https://github.com/noldova-com/desktop) | Noldova Desktop, the shell our desktop apps are built on |
| [terminal](https://github.com/noldova-com/terminal) | Shells in terminal panes, which the app's agents can use with your approval |
| [browser](https://github.com/noldova-com/browser) | Web pages in a pane of the app, which its agents can drive with your approval |
| [git](https://github.com/noldova-com/git) | Branches, commits, diffs and remotes, with GitHub, which the app's agents can use with your approval |
| [checkpoints](https://github.com/noldova-com/checkpoints) | Keeps a working folder's files at one moment, so an app can show what changed since and put them back when you ask |
| [computer-use](https://github.com/noldova-com/computer-use) | Lets an agent see the screen and use the pointer and keyboard, with your permission |
| [code-editor](https://github.com/noldova-com/code-editor) | A text model with undo, a code view with search and syntax highlighting, diff views and a 3-way merge view |
| **Libraries and tools** | |
| [ui-components](https://github.com/noldova-com/ui-components) | Noldova UI Components, our interface kit for Angular |
| [context](https://github.com/noldova-com/context) | Context, our TypeScript libraries |
| [diff](https://github.com/noldova-com/diff) | Line and character diffs, and a 3-way merge of line sequences, in TypeScript |
| [tools](https://github.com/noldova-com/tools) | The steps of our build and release pipeline |
| [brand](https://github.com/noldova-com/brand) | Our app icons, logos and colours, with the terms for using them |

Each repository's README says how to install it, build it and test it.

## Help and security

- **A question, an idea or a bug?** Open an issue in the repository it belongs to, as the [contributing guide](https://github.com/noldova-com/.github/blob/main/CONTRIBUTING.md) says, where everyone can see the answer.
- **A security problem?** Report it privately, from the repository's **Security** tab, as the [security policy](https://github.com/noldova-com/.github/blob/main/SECURITY.md) says. Never in a public issue.
- **Our news** is on [@noldova on X](https://x.com/noldova).

<p align="center"><sub>The name "Noldova", its logos, and the names and icons of its apps are trademarks of Noldova, and the MIT License doesn't cover them: see <a href="https://github.com/noldova-com/brand/blob/main/TRADEMARKS.md">how to use them</a>. Other product names and trademarks belong to their owners.</sub></p>
