---
title: Object Lifetime and Finding Leaks
description: How the JS wrappers of native objects live and die, how canary mode makes object lifetimes predictable, and how to find the leaks it exposes.
contributors:
  - edusperoni
---

Every native object your JavaScript touches gets a JS wrapper. When you write `const view = UIView.new()`, there are two objects: a `UIView` on the native side and a JS object that stands in for it. They live in two heaps with two collectors: V8 on one side, and Objective-C reference counting or the Java garbage collector on the other.

Neither collector can see the other's heap, so a cycle that crosses between them is invisible to both. How the runtime handles that is its **wrapper lifetime mode**.

| mode                     | platforms    | what it does                                                                                                     |
| ------------------------ | ------------ | ---------------------------------------------------------------------------------------------------------------- |
| `resurrecting` (default) | iOS, Android | Brings a collected wrapper back while native code still holds its object, and breaks cycles from the native side |
| `canary`                 | iOS, Android | No resurrection. A wrapper dies with its JS references, and your JS properties live as long as the native object |
| `rooted`                 | iOS          | No resurrection. A wrapper is held strongly while native code retains its object, and weakly otherwise           |

## Resurrection

`resurrecting` is the default on both runtimes. When V8 decides a wrapper is garbage but its native object is still alive, the runtime brings the wrapper back, so the JS properties you put on it survive. To keep cross-heap cycles from leaking, it guesses where they are and breaks them from the native side, by weakening or releasing native references.

That avoids leaks, but objects can disappear while you're still using them:

- **A native object is released while JS still uses it.** On Android, the Java objects a resurrected wrapper's properties reference are made weak, and Java may collect them under the wrapper. The next call fails with `Attempt to use cleared object reference`. On iOS, the native object is released while JS still holds its wrapper.
- **A callback loses its implementation.** The JS side of a delegate or callback is collected while native code still holds the native object, and the next native call can't find the JS object with the implementation.

These bugs depend on when the garbage collector runs, so they rarely show up on your machine, and then show up on someone else's device under memory pressure.

## Canary mode

Canary mode is **experimental** and opt-in in NativeScript 9.2, and we recommend turning it on in development. It is the same resurrection-free model the Node-API runtimes use.

Turn it on in your app config:

```ts
// nativescript.config.ts
import { defineConfig } from 'nativescript'

export default defineConfig({
  id: 'org.example.app',
  runtimeOptions: {
    wrapperLifetime: { mode: 'canary' },
  },
})
```

The mode is read when the app starts, so rebuild and restart after you change it. To check that it's on, `getConfig('wrapperLifetimeMode')` from `ns:runtime` returns `'canary'`.

A wrapper has two jobs: it's how JS reaches the native object, and it's where your JS properties live. Canary mode gives those jobs to two objects:

- **The wrapper is the canary.** It's a plain JS object that dies when nothing in JS references it anymore, and the runtime watches for that death. While it's alive, the runtime holds the native object strongly. Once it's gone, the runtime drops its hold, and native code alone decides when the object goes. **Nothing JS can reach is ever released.**
- **The state holds your properties.** What you write on a wrapper is mirrored into a separate state object, which lives exactly as long as the native object. When native code hands the same object back later, the runtime makes a new canary for it with the old state behind it.

So your properties survive while native code owns an object that JS let go of:

```ts
import { NativeClass } from 'ns:interop'

@NativeClass()
class Badge extends UIView {
  count = 0
}

function showBadge(parent: UIView) {
  const badge = new Badge()
  badge.count = 3
  parent.addSubview(badge)
}

function readBadge(parent: UIView) {
  const badge = parent.subviews.objectAtIndex(0) as Badge
  console.log(badge.count) // 3
}
```

Once `showBadge` returns, nothing in JS references the badge. Its canary dies, but the badge stays because `parent` retains it, and its state stays with it. `readBadge` gets a new canary over the same state.

### Which wrappers keep state

The `scope` option decides which wrappers keep their JS properties:

| mode / scope                          | instances of your native subclasses | other wrappers |
| ------------------------------------- | ----------------------------------- | -------------- |
| `resurrecting`                        | resurrected                         | resurrected    |
| `canary` / `extended` (default scope) | state kept                          | no state       |
| `canary` / `all`                      | state kept                          | state kept     |

Instances of your own native subclasses always keep their state, because native code may call back into them after their wrapper died. Under `extended`, a plain native object's wrapper keeps no state: if you set `label.myData = 'x'` on a `UILabel` and drop every JS reference to it, the next wrapper for that label won't have `myData`. Keep that kind of data in a `WeakMap` keyed by the native object, or use the `all` scope:

```ts
runtimeOptions: {
  wrapperLifetime: { mode: 'canary', scope: 'all' },
},
```

### Weak collections follow the native object

In canary mode, the next wrapper for a native object is a different JS object, so a standard `WeakMap` keyed by the old wrapper would lose its entry. The runtime replaces `WeakMap`, `WeakSet`, `WeakRef` and `FinalizationRegistry` with subclasses that key a native object by its lifetime instead of by its current wrapper:

- Entries survive a wrapper change.
- `weakRef.deref()` returns the live wrapper, a new one, or `undefined` once the native object is gone.
- Every other value, including plain JS objects, is keyed exactly as in the standard collections.

That makes a `WeakMap` the right place for side data on native objects: its entries live exactly as long as the native object.

`deref()` builds a new wrapper when the old one died, and that wrapper holds the native object until it dies in turn. A `WeakRef` you dereference on every frame or event may keep its object from ever being released.

### What to change in your code

- **No `#private` fields in native subclasses.** An instance's wrapper can be replaced while native code keeps the object, and private names can't be carried over to the new one. Use ordinary properties, or a `WeakMap` keyed by the instance.
- **Break back references with `WeakRef`.** See [The trade-off: real cycles leak](#the-trade-off-real-cycles-leak).
- **Don't override native methods by assignment.** On iOS, native code never calls a JS property you set on an instance: it sends the message, which runs the class's implementation. In debug builds, under `canary` and `rooted`, assigning a native method's name on an instance (`view.layoutSubviews = fn`) throws a `TypeError` that names the method and the class. On Android, Java still calls such a property on an instance of your subclass, but the runtime warns that this may stop working in a future version. Override the method in the subclass instead.

## The trade-off: real cycles leak

Resurrection broke cross-heap cycles by force, which is why objects disappeared. Canary mode doesn't break them, so a real cycle now leaks. The classic one is a state that references its own object:

```ts
import { NativeClass, type Args } from 'ns:interop'

@NativeClass()
class Controller extends UIViewController {
  constructor(options: Args<{}>) {
    super(options)
    // The state keeps the bound function, the bound function keeps `this`,
    // and `this` keeps the controller alive.
    this.onTap = this.onTap.bind(this)
  }

  onTap() {}
}
```

A closure over `this`, a bound method, or a `WeakMap` value that references its own key all close the loop. The fix is the one Swift developers know as `[weak self]`: break the back reference with a `WeakRef`.

```ts
import { NativeClass, type Args } from 'ns:interop'

@NativeClass()
class Controller extends UIViewController {
  tapHandler: () => void

  constructor(options: Args<{}>) {
    super(options)
    const self = new WeakRef(this)
    this.tapHandler = () => self.deref()?.onTap()
  }

  onTap() {}
}
```

An app that ran fine under resurrection may leak under canary mode. A leak is something you can find and fix on your own machine, though, and a crash that depends on GC timing isn't.

## Finding leaks

Two functions in `ns:runtime` cover it:

```ts
import { getWrapperClassCounts, findLeakCycles } from 'ns:runtime'

const before = getWrapperClassCounts()
// open and close the screen you suspect a few times
const after = getWrapperClassCounts()

const { cycles } = findLeakCycles()
```

**`getWrapperClassCounts()`** returns, per native class, how many wrappers are alive and how many states the runtime keeps. It's cheap, so the workflow is simple: take counts, repeat a journey a few times (open a screen and close it, scroll a list), take counts again, and look for classes that keep growing.

**`findLeakCycles()`** is the thorough one. It runs full collections first, so dead wrappers don't read as owners, then takes a heap snapshot and joins it with the native side to find the JS ↔ native cycles that keep native objects alive. Each cycle comes back with its `path` through both heaps, the native classes on it (`members`), and a stable `signature` without addresses and ids, so you can compare runs, builds and modes.

### On iOS

The iOS leak probe is `NativeScriptLeakProbe.framework`, which app templates embed in debug builds only. Without it, `getWrapperClassCounts()`, `findLeakCycles()` and `prepareHeapSnapshot()` throw an error that names the framework.

While the framework is embedded, in debug builds or with `leakProbe: true`, it also:

- adds the wrapped native objects and the references between the two heaps to every heap snapshot, including the ones you take in DevTools;
- logs which classes grew each time the app gets a memory warning;
- answers Darwin notifications, so you can trigger a report without touching your code. Each one writes a JSON report to the app's temporary directory and logs its path:

```bash
xcrun simctl spawn booted notifyutil -p org.nativescript.wrapperLifetime.counts
xcrun simctl spawn booted notifyutil -p org.nativescript.wrapperLifetime.findLeakCycles
```

Two options help when a report doesn't show what you expect:

- `findLeakCycles({ strict: true })` also reports cycles through references the probe can't prove are owning, marked `uncertain` with reasons.
- `findLeakCycles({ inspect: ['MyPrefix'] })` adds the retain accounting and the path that reached each native object whose class name starts with a prefix.

The probe reads ivars and collection and block storage. References it can't see, such as manual retain bookkeeping, C++ members and associated objects, count as owners outside the graph, so those cycles are missed rather than misreported.

### On Android

On Android, `findLeakCycles()` is experimental, slow and available in debug builds only; release builds throw. It takes a V8 heap snapshot and a Java heap dump, joins them with the runtime's own references between the two, and reports each Java object that only a live wrapper keeps alive, with the path from that object back to its wrapper.

In `resurrecting` mode the report is empty, because resurrection breaks these cycles. Run it in canary mode to see what you'd need to fix before switching.

### In DevTools

[NativeScript DevTools](https://github.com/NativeScript/devtools) has a **Native Leaks** panel built on the same two functions. It lists live wrappers per class and how they changed since a baseline, so the workflow becomes: set a baseline, repeat the journey, refresh. It also runs `findLeakCycles()` and shows the cycles it finds.

```bash
npx @nativescript/devtools
```

In debug builds, its Memory panel calls `prepareHeapSnapshot()` from `ns:runtime` before taking a snapshot, so the snapshot includes the native side too: how native objects reference each other, how big they are, and which of them something outside the graph holds. You can call `prepareHeapSnapshot()` yourself before taking a heap snapshot from any other DevTools client.

## Switching to canary mode

1. Set `wrapperLifetime: { mode: 'canary' }` under `runtimeOptions` in a development build.
2. Repeat the journeys you care about a few times and compare `getWrapperClassCounts()`.
3. Run `findLeakCycles()` and fix what it finds, usually by replacing a strong back reference with a `WeakRef`.
4. Replace `#private` fields in native subclasses, and move data you put on plain native objects into a `WeakMap`, or use the `all` scope.

## Debugging aids

These work alongside every mode.

**Released objects (iOS).** `releasedObjectPolicy` in `ns:runtime` decides what happens when JS uses a wrapper whose native object was already released. By default it's reported: a released object passed to native code becomes `nil`, and a `releasednativeaccess` event fires on `globalThis` with an error whose stack points at the call site. (Calling a method on a released wrapper always throws a `ReferenceError`.) You can forward it to a crash reporter:

```ts
addEventListener('releasednativeaccess', (event) => {
  myCrashReporter.record(event.error, { operation: event.operation })
  event.preventDefault()
})
```

While you hunt a lifetime bug, make JavaScript that passes a released object to native code throw a `ReferenceError` right where it happens:

```ts
import { setConfig } from 'ns:runtime'

setConfig('releasedObjectPolicy', 'throw')
```

**Counters.** `getWrapperLifetimeStats()` from `ns:runtime` returns the runtime's lifetime counters, such as resurrections, collections, released-object accesses and canary states. They're kept in every build at almost no cost.

## `rooted` mode (iOS)

iOS has a third mode, `rooted`, that uses Objective-C retain counts: a wrapper is held weakly while only JS needs its object, and strongly while native code retains it. Java has no retain counts, so `rooted` is iOS-only, and Android falls back to `resurrecting`. Canary is the mode both runtimes share. To use `rooted` on iOS and `canary` on Android, pass `defineConfig` a function:

```ts
import { defineConfig } from 'nativescript'

export default defineConfig(({ platform }) => ({
  id: 'org.example.app',
  runtimeOptions: {
    wrapperLifetime: { mode: platform === 'ios' ? 'rooted' : 'canary' },
  },
}))
```

## Options

The `wrapperLifetime` options go under `runtimeOptions` in [`nativescript.config.ts`](/configuration/nativescript):

| option                        | values                                             | description                                                                                                |
| ----------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `mode`                        | `'resurrecting'` (default), `'canary'`, `'rooted'` | The wrapper lifetime mode. `'rooted'` is iOS only                                                          |
| `scope`                       | `'extended'` (default), `'all'`                    | Which wrappers keep their JS properties in `canary` mode (on iOS, also which wrappers `rooted` applies to) |
| `warnings`                    | `boolean`                                          | iOS: warn when a resurrected wrapper lost its JS state. On by default in debug builds                      |
| `allowShadowingNativeMembers` | `boolean`                                          | iOS: allow assigning a native method's name on an instance in debug builds, instead of throwing            |
| `leakProbe`                   | `boolean`                                          | iOS: turn on the leak probe's memory-warning log and Darwin notifications. On by default in debug builds   |
