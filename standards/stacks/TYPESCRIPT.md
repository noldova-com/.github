# TypeScript and Node

**Scope:** How the general standards apply to TypeScript code and Node.js tooling.
It adds to [CODE.md](../CODE.md), [TESTING.md](../TESTING.md) and [SECURITY.md](../SECURITY.md) and never relaxes them.

## Types

- Every project uses one strict compiler profile in a shared base configuration, with `exactOptionalPropertyTypes` on.
- Declare explicit access modifiers and return types.
- Never use `any`, double casts or unchecked assertions to bypass a missing model.
  An external declaration that requires `any` keeps it at that boundary; project code accepts and narrows `unknown`.
- Never bypass typing, visibility, construction, invocation or invariants with `Reflect`, `Object` APIs, casts or call indirection.
- Inside a [boundary](../CODE.md#failures), use no `typeof`, `instanceof`, `Array.isArray` or null guards on declared types, and never a non-null assertion for an invariant.
- Where code checks a value's type or absence, it calls the checks `@noldova/context.core` adds to `Object` and `String`, never `typeof`, `=== undefined`, `=== null` or their negations written out: `Object.isUndefined`, `isNull`, `isNullOrUndefined`, `isObject`, `isPlainObject`, `isFunction`, `isNumber`, `isString`, `isBigInt`, `isBoolean` and `isSymbol`, and `String.isNullOrEmpty` and `isNullOrWhitespace`.
  A package that calls them imports `@noldova/context.core` and depends on it.
  Three places write the checks out: `@noldova/context.core` itself, which defines them; a repository's root scripts, which run before the install and import nothing; and code that runs in one process beside another copy of `@noldova/context.core`, such as a tool's test-run entry points beside the checkout's own copy, since the checks can be defined only once in a process.
  Code that runs beside another copy of `@noldova/context.core` says why at its top.
  A comparison with a sentinel of the code's own, such as a private symbol, stays a comparison.
  Existing code moves to the checks when a file is touched.
- `undefined` means absent; `null` means deliberately set to nothing; nothing is `T | null | undefined`.
  A class field whose value may be absent is `T | undefined` and assigned in the constructor; a compiled field always exists, so `?` on a field would claim an absence the object never has.
  The one exception is a field that implements an interface's optional member: it stays `?`, as the interface declares it, since `exactOptionalPropertyTypes` refuses `T | undefined` there.
  An interface or options member, or a parameter, that may be absent is optional (`?`) and is left out, never set to `undefined`.
  A parameter that must be passed but whose value may be absent is `T | undefined`; `?` is only for trailing arguments that may be left out.
  A wire model leaves out the key of an absent value and writes `null` as `null`; reading keeps the distinction.
- Declare every public interface and type alias in its owning source.
- Express immutability with `readonly`; never freeze objects at runtime.

## Classes

- Declare fields explicitly; never use constructor parameter properties.
- In a constructor, separate the checks (including `super`) from the assignments with one blank line; omit it when there are no checks.
- Declaration merging and prototype additions are confined to the project's foundation packages, in `.extensions.ts` files, each package adding the members of its own subject, such as character tests in the text package.
  An extension works only on `this` and its parameters, adds no fields or hidden state, never uses declaration merging to carry state, and uses the facts its type's owner provides instead of finding them again.
- A public or protected method, a constructor and an exported function name each parameter, also when the function is an arrow function or a public or protected field holds it: `createFrom(response: ServiceResponse<unknown>)`, not `createFrom({ info, status }: ServiceResponse<unknown>)`, so that a caller sees what to pass and its `@param` has a name.
  Elsewhere, such as in a private method or an arrow function passed as an argument, the parameter list may take a value apart.
  Existing code moves to this when a file is touched.
- Each wire model has `toJson()`, returning explicitly typed plain JSON, and `static fromJson(value: unknown)`, which reads through a validating JSON reader.
- In code that ships as minified JavaScript, each concrete exception sets `name` to its own class name, written out, because a minified build renames classes and the name is what a log shows:

```ts
public override readonly name: string = "ArgumentException";
```

  Unbundled scripts may take the name from the class (`this.name = ApiException.name`).
  CONTEXT's packages take it from the class (`new.target.name`), since CONTEXT keeps class names.
- Member order: public static fields first, then the other fields grouped by visibility, private, then protected, then public, statics before instance members within a group; then the constructor; then accessors and public methods; then protected methods; then private methods.
  A public static field that builds itself from its own class stays after the statics it needs, because static fields initialize in declaration order.
  Fields of one group have no blank line between them; one blank line separates groups and every other member.
  Enum members have no blank lines between them, and the last member has no trailing comma.
  Unlike other members, declarations without a body (an interface's members, an abstract class's abstract members) have no blank line between them; one blank line separates logical groups, such as properties from methods, and comes before a member that has a doc comment.
- Product code releases what it holds in a `finally`, with `[Symbol.dispose]()` or an awaited `[Symbol.asyncDispose]()`, not with a `using` or `await using` declaration, while the build's target lacks them.
  The compiler then writes helper functions into the file, and their branches that never run count as the file's own uncovered code.
  Tests may use both.

## Canonical values

- Each package has one `src/resources.ts` holding one `Resources` class with camelCase `static readonly` members.
- A package whose parts apps import separately, such as a components library, may keep a class's own strings, those no other class uses, in `<name>.resources.ts` beside it, one `<Name>Resources` class of the same form, so a bundler drops the strings of every class an app doesn't import; this holds for a component, directive or service as for a model, and the package's own documents say whether it does.
  Only that class and its specs reach the file; a string any other class needs, even one in the same folder, stays in the package's `Resources`.
  Every other package, such as one that runs unbundled or that apps use as a whole, keeps all its strings in its one `Resources`, where per-class files would only spread them out.
- Beyond these, a catalog's class and the scripts' file, below, there are no resource directories or parallel classes.
- Methods that compose a message start with `format` and combine owned text with runtime values.
- Code left out of packaged builds, such as a component catalog, keeps its strings in its own resources class beside it, reached only from that code, because a bundler cannot drop members of a class the packaged build still uses.
- ES module specifiers, declarations and configuration keep their required language and toolchain form.
- A package writes the empty string as context.core's `String.empty`; the scripts' file, below, holds its own.
- A repository's root `scripts/` keep their strings and named numbers in one `scripts/resources.ts`, one `Resources` class of the same form as a package's.
  The scripts run before the install, so the file imports nothing and holds the empty string as `Resources.empty`.
  A package's own build script, beside the package, reads from that package's `Resources`, not from the scripts' file.

## Files and folders

- A repository's packages live under its `src/`, each in a folder named after the package: `noldova.<product>.<name>`, in lowercase segments joined by dots (`noldova.example.shell`).
  A segment of several words joins them lowercase with nothing between them: `FileWatcher` is `filewatcher`.
  A further segment is added only when the responsibility is nested inside a broader one (`noldova.example.shell.windows`), never for folder convenience.
- A package's `package.json` sits at its root, with `src/` and `tests/` beside it, each with its own TypeScript configuration; `resources.ts` sits at the root of `src/`:

```text
src/noldova.example.shell/
  package.json
  src/
    api/index.ts
    api/index.d.ts
    resources.ts
    models/
    services/
  tests/
    services/
```

- Source trees use the concept categories `api`, `decorators`, `enums`, `exceptions`, `extensions`, `interfaces`, `intrinsics`, `models`, `services` and `types`; create only those the package uses.
  A package with public test helpers adds `testing`, which holds them in the same categories, as [Packages](#packages) says.
  Domain subfolders are added only when they make current navigation clearer.
- Models hold state, identities, options and results; services own operations such as tracking, parsing, reading, writing and verifying.
  A service holds no data of its own: it may hold the collaborators it calls, and a service that drives one operation, such as a reader, holds that operation's position.
  Data a caller reads back, and state shared across operations, belong to a model.
  Decorators hold decorators, extensions hold the foundation's additions to existing types, intrinsics hold language-level primitives such as `nameof`.
- Interfaces live beneath `interfaces/`, enums beneath `enums/`, exceptions beneath `exceptions/` and type aliases beneath `types/`, and each of these folders holds only its kind.
  Scripts use domain folders, so only the interfaces rule applies there.
- Every module exports by name, scripts included; never `export default`.
  The only exception is a file that an outside tool loads through its default export, such as a test runner's configuration or a test reporter.
  An import from an outside module follows what that module offers.

## Names

- Classes, enums, type aliases, decorators and other named types use descriptive PascalCase; interfaces use `I` plus PascalCase (`IProviderAdapter`).
  An interface in `declare global` or `declare module` augments an existing type and keeps its name.
- Methods, properties, parameters, locals and fields use camelCase; private fields have no leading underscore.
- Generic parameters use `T` or `T` plus a role (`TKey`, `TValue`).
- Internal constants use UPPER_SNAKE_CASE; `Resources` members and state fields stay camelCase.
- Enum members use PascalCase; enum literals stay out of `Resources`.
  API declarations mirror enum values exactly, and tests keep independent expected literals.
- Concept folders and file names use lowercase kebab-case, and a file name preserves the words of its type's name; an interface's `I` is one of its words (`i-provider-adapter.ts`).
  Product names keep their one-word spelling: `GitHubApi` lives in `github-api.ts`.
- A final role word takes a dot: `node`, `parser`, `lexer`, `reader`, `validator`, `exception` or `service` (`argument.exception.ts`, `source.reader.ts`, `binary-search.service.ts`); a service whose name holds another role word keeps only `service` dotted (`process-lister.service.ts`).
  Other words stay kebab-case (`snapshot-tracker.ts`); a single-word type keeps its name (`exception.ts`); never add `.model`, `.enum` or `.interface`.
- Exception class names end in `Exception` (`ArgumentException`).
- Supporting files use their kind suffix: `.test.ts`, `.extensions.ts`, `.fixture.ts`, `.resources.ts` and `.d.ts`.
  Entry points (`api/index.ts`), `resources.ts`, manifests, TypeScript configuration and the scripts `package.json` runs keep their fixed names.

## Formatting

- Two-space indentation and semicolons.
- Handwritten TypeScript prefers 160 columns as a soft signal, not a gate; an indivisible string, pattern, URL or test input may exceed it.
- A call, a constructor or a signature that fits within 180 columns stays on one line, and only a longer one breaks over its parameters or arguments; a method chain and a logical expression follow their own rules below.
  An argument that spans lines itself, such as an object or an arrow function with a body, keeps its own lines.
  Existing code moves to this when a file is touched.
- Omit braces around a control-flow body of exactly one statement; use them for several, and keep them where leaving them out would attach a following `else` to a nested `if`.
- One blank line comes before a `return` that follows a block or another statement; a `return` that is the only statement of its body or `case` clause has none.
- Name a single untyped arrow parameter `t` and omit its parentheses: `values.filter(t => t.isValid)`.
  Keep parentheses for zero or several parameters, type annotations, destructuring, defaults or rest parameters.
- Multiline parameter and argument lists have no trailing comma; the closing parenthesis follows the last item:

```ts
public constructor(
  organizationName: string,
  connectionTimeoutMilliseconds: number,
  requestTimeoutMilliseconds: number,
  maximumConcurrentRequests: number,
  defaultHeaders: ReadonlyMap<string, string>) {
}
```

- When a value expression breaks across lines, the operator at the break ends the line before the break, and the next line never starts with one.
  This covers the logical operators (`&&`, `||`, `??`), equality and comparison, arithmetic and string `+`, `in`, `instanceof`, and assignment and arrow (`=`, compound assignments, `=>`).
  Three breaks start the next line instead: a broken conditional expression's `?` and `:`, a conditional type's `?` and `:`, and a method chain's `.` or `?.`, as below.
  Type operators (`|`, `&`), `as` and `satisfies` keep the repository's current form.
- A logical expression, a run of `&&` or `||` operands, that would pass 160 columns on one line or that already breaks between its operands puts each operand of its outermost `&&` or `||` on its own line, each operator ending its line.
  This holds wherever the expression stands: an `if` or loop condition, a `return`, an assignment, a fallback such as `items || []`, an argument, an arrow function's body or a ternary's test.
  The first operand stays where the expression starts, and every later operand starts one level deeper than that line.
  In a mixed expression such as `a || b && c || d`, the breaks go at the outer `||` and `b && c` stays on one line; if `b && c` alone would pass 160 columns, it is wrapped in parentheses, and a parenthesized operand that breaks follows the same rule, its operands one level deeper than the line its `(` is on.
  An operand that breaks inside itself, such as a long chain or a multiline last argument, breaks by its own rule; that inner break alone doesn't make the outer expression break.
  When the outer expression does break, the operand's continuation lines go one level deeper than the later operands, the first operand's included.

```ts
if (valueCount !== minimum &&
  valueCount !== maximum &&
  valueCount !== fallback)
  return;

const message = prefix +
  name;
const label = isShort
  ? shortLabel
  : longLabel;
const isShown = isForced ||
  isOpen && hasContent ||
  isPinned;

const hasVisible = isEnabled &&
  Enumerable.from(items)
    .where(t => t.isVisible)
    .any();

return Object.isNumber(timeoutMilliseconds) &&
  Number.isInteger(timeoutMilliseconds) &&
  timeoutMilliseconds > 0 &&
  timeoutMilliseconds + Resources.testWorkerGraceMilliseconds <= Resources.maximumTimeoutMilliseconds;
```

- A method chain that would pass 160 columns on one line breaks before each of its calls, each break starting a line with its `.` or `?.`, one level deeper than the first line, or as the logical expression rule above says when the chain is an operand of one that breaks; every call gets its own line, the last one included.
  The first line holds the value the chain works on: a variable, parameter or property alone (`filters`, `this.classResults`), a parenthesized expression such as `(await readAsync())`, or a call on a class, a module, `this` or `super` that makes the value (`Enumerable.from(data.sources)`, `Object.entries(map)`, `this.readItems()`).
  So `values.filter(...)` breaks after `values`, while `Enumerable.from(...)` stays on the first line.
  A property read between calls stays with the call it leads to (`.parent.toList()`), and a call inside an argument, such as in an arrow function's body, stays with that argument.
  A chain whose calls all fit on its first line, with only its last argument spanning lines, such as an array, object or arrow function body, stays as it is: `expect(rows).toEqual([` with the items below.

```ts
this.sourcePaths = Enumerable.from(data.sources)
  .select(t => resolve(mapDirectory, data.sourceRoot ?? String.empty, t))
  .select(t => t.replaceAll(Resources.windowsDirectorySeparator, Resources.directorySeparator))
  .toList();
```

- Imports are grouped by origin, with one blank line between non-empty groups and none within a group:
  1. host built-in modules, such as `node:fs/promises`;
  2. package imports, scoped and external;
  3. relative imports.
  Type-only, value, namespace and side-effect imports belong to their origin group.
  Within a group, declarations are sorted by their module specifier, and the names in each declaration's braces by the imported name, both compared by UTF-16 code unit, either as written or with both sides lowercased; type-only names sort before, among or after the others.
  A file sorts every group the same way.
  Required side-effect initialization order takes precedence; formatting never changes initialization behavior.

## API declarations

- Each package exposes its API through `src/api/index.ts`, and each further entry, such as the testing entry, through its own file beside it, such as `src/api/testing.ts`.
  Each entry is declared and documented in a handwritten declaration file of the same name, such as `src/api/index.d.ts` and `src/api/testing.d.ts`, the only files with doc comments.
- Every public type, member and overload has JSDoc:
  - `@param name description` for each parameter, without a hyphen: purpose, accepted inputs, constraints, units, defaults and callback obligations, beyond its name and type;
  - `@returns` for non-void results: meaning, ownership, ordering, absence and asynchronous completion; omitted for constructors; a `never` result or an `asserts` signature needs `@throws` and may also have `@returns`;
  - `@throws` for contractual failures: type, trigger, and synchronous throw versus promise rejection;
  - `@example` for normal and boundary use, as a ```` ```ts ```` block that imports the package by name as a consumer does; an expected-error line is marked `// @ts-expect-error`.
  Overloads share their examples; every public callable has one.
- Document generic roles, property meaning, mutation, lifecycle, performance and deprecation; use `@remarks` and `{@link}` where useful.
- Every JSDoc uses the multiline form with separate opening and closing lines.
- Checks refuse an empty JSDoc, an empty tag, an unresolved `{@link}` or `@throws` type, and declarations that differ from the implementation in exports, constructors, types, optionality, generics, overloads, visibility or returns.
- A package's classes can be extended, so it declares their protected members.
- An export that only development builds or generated source use stays out of `src/api/index.ts` and has its own entry.

## Tests

- Code with no UI is tested with `@noldova/context.testing`: libraries, back ends, protocols, scripts, and an Angular package's services, models and other code that needs neither Angular's test bed nor the DOM.
  Specs that need them follow [ANGULAR.md](ANGULAR.md#specs).
- Tests mirror source paths under `tests/`, replacing `.ts` with `.test.ts` and keeping role suffixes:

```text
src/services/snapshot-tracker.service.ts
tests/services/snapshot-tracker.service.test.ts
```

- A test of what a module leaves out of its exports imports the module as a namespace (`import * as api from "…"`) and checks the names it holds.
- Code that a mock clock drives calls `timers.setTimeout` through the default import of `node:timers/promises`, because the mock replaces the module's function, not a named import's binding.

## Scripts and Node

- The company uses one Node version everywhere: every repository's `engines`, every workflow's `node-version`, every test machine and every member's machine.
  Only a maintainer changes it, and then every repository moves together.
- npm is the only package manager.
- Code with no UI is built, tested and its tests timed the way [CONTEXT](../AGENTS.md#the-base-framework)'s scripts do (`scripts/build.ts`, `scripts/test.ts` and `scripts/test-timing.ts`, run as `npm run build`, `npm test` and `npm run test:timing`).
  A repository imports the script files it needs from CONTEXT into its own `scripts/`, as [CODE.md](../CODE.md#licenses) says for code from another repository, and leaves out the rest.
  Beyond them it adds only what these standards and the shared workflows name, such as `test:merge`, an end-to-end test's scripts, and an app's own build steps.
  An Angular package builds with its own build script, as [Packages](#packages) says, and its specs run as [ANGULAR.md](ANGULAR.md#specs) says.
- A repository uses CONTEXT's TypeScript version; one with Angular packages uses the newest version its Angular release supports.
- Standalone automation is TypeScript; npm commands expose TypeScript entry points with arguments, not inline shell.
  Node runs the entry points directly, with no TypeScript runner while it can.
- Scripts have no coverage requirement and no mirrored test files; the packages they build are tested, and a script gets a test of its own only for an outcome no run shows, as [TESTING.md](../TESTING.md#coverage) says.

## Packages

- Each package has its own `package.json` beside its source, with its name, version and entry points.
  Its name is the scope followed by its folder's name after `noldova.`: `noldova.context.text` is `@noldova/context.text`.
  Every package takes the `@noldova/` scope on npm's registry.
- The project's own scripts build the packages: each is built into `_build/node/<folder name>`, packed with `npm pack` into `_packages/`, and installed from there with `npm install --no-save`, so a library's or a test's own packages never enter its manifest or lockfile.
  An app built on Desktop instead pins its own repository's packages in its one lock, as `file:` archives from `_packages/`, so that one lock covers the whole app, and publishes none of them; a library repository and every test keep installing with `--no-save`, outside the lock.
  No third-party build or packaging tool does this.
- A package's public test helpers live in `src/testing/`, beside the concept folders of `src/`, organized in the same concept categories.
  Only the package's testing entry, `src/api/testing.ts`, reaches them, so an app's bundle never takes them, and no other entry imports them or the test runner.
- A package that needs a compiler beyond `tsc`, such as Angular's compiler for components, keeps its own build script beside it, which the shared build calls in place of `tsc`.
- Everything that uses a package, other packages, apps and tests, installs its packed `.tgz`, exactly as an outside user would; never a path alias or a relative import into another package's source.
- `_build/` and `_packages/`, the repository's own packed output, are not committed.
  The lockfile is committed, and it pins every third-party package, so every install gets the same third-party code.
- A repository that uses another repository's packages installs their published versions from the registry they are published to at exact pins, like any external dependency; never committed `.tgz` copies, fetched files or `file:` paths.

## Dependencies

- External dependency versions are exact pins from the registry, never tags, aliases, paths, Git or URL sources, and never ranges but the peer ranges below.
- A published package's peer on another of the organization's packages is a range, `>=<lowest> <first refused>`, both exact versions, so an app takes a new release of one package without every package between them releasing again: the lowest is a version the package has been built and tested with, its exact development pin when the range was written; the first refused is the next minor below 1.0, such as `<0.1.0` for any 0.0.x, and the next major from 1.0.
- A package that plugs into a framework, such as an Angular component library, may name its peers on that framework's packages as `>=<lowest> <next major>` of the framework, the lowest being a version it has been built and tested with.
- No other form is taken in a peer: no caret, tilde, `*`, `x`, `||` or prerelease; every other version, `dependencies`, `devDependencies` and the lockfile included, stays an exact pin.
- A package whose peer on another of the organization's packages is a range is built and tested against the newest published version inside that range at least nightly, and a failure opens or updates an issue.
- Each folder with a lockfile keeps `save-exact=true` in its `.npmrc`.
- A shipped package's third-party runtime dependency is pinned at the same version in the manifest of the folder that installs it, usually the repository's root, and locked at it in that folder's lockfile.
