---
title: Error handling
---

Errors in NativeScript are handled differently to how they operate in a web app. Since runtime 9.1, an uncaught JS error doesn't crash the app by default: the runtime reports it and the app keeps running (see [Uncaught errors](#uncaught-errors)). In **development** you may prefer a crash, so errors can't go unnoticed. In **production**, an app crash can seriously hurt an app's credibility and drive away customers. In many cases, you'll want different error handling behavior between development and production (e.g. app freeze, blank screen, failed navigation).

With a `TraceErrorHandler`, NativeScript allows error handling to be set dependent on whether the app is in **Development** or **Production** mode in the following three ways:

## Development Mode

**Allow app crash**: Throw exceptions as soon as an error occurs and crash the app.

```ts
const errorHandler: TraceErrorHandler = {
  handlerError(err) {
    throw err
  },
}
```

**Prevent app crash**: Write the error message to the console and continue the execution of the app.

```ts
const errorHandler: TraceErrorHandler = {
  handlerError(err) {
    Trace.write(err, 'unhandled-error', type.error)
  },
}
```

## Production Mode

**Prevent app crash**: For example, send an error report to an analytics server but continue app execution.

```ts
const errorHandler: TraceErrorHandler = {
  handlerError(err) {
    reportToAnalytics(err)
  },
}
```

For more details about the `TraceErrorHandler`, see the [Tracing in NativeScript](/core/tracing#error-handling) page.

## Uncaught errors

Since runtime 9.1, both runtimes follow the web's error model. An uncaught JS error or unhandled promise rejection fires a cancelable event on `globalThis`, the same `error` and `unhandledrejection` events a browser fires on `window`. Unless a listener handles it, the runtime then reports it and, by default, keeps the app running. Older runtimes crash on uncaught errors.

### Listening for uncaught errors

To send uncaught errors to a crash reporter or analytics service, listen on `globalThis` as early as possible, for example at the top of your app's entry file:

```ts
globalThis.addEventListener('error', (e) => {
  // e is an ErrorEvent; e.error is the thrown value
  reportToAnalytics(e.error)
})

globalThis.addEventListener('unhandledrejection', (e) => {
  // e is a PromiseRejectionEvent; e.reason is the rejection value
  reportToAnalytics(e.reason)
})
```

- `e.error` and `e.reason` are whatever was thrown or rejected, which isn't always an `Error`, so check its shape before you read properties from it.
- When the error comes from a native call that threw, `e.error.nativeException` is the original native exception: an `NSException` on iOS, a `java.lang.Throwable` on Android. A directly thrown native exception arrives as `e.error` itself.
- Object values also carry `stackTrace`, a string that combines the JS stack with the native frames.
- Unhandled rejections are collected and reported once per run loop turn. If a promise gets a handler after its rejection was reported, a non-cancelable `rejectionhandled` event fires with the same `promise` and `reason`.
- The events also fire on the global of each [worker](/guide/multithreading).
- `ErrorEvent` and `PromiseRejectionEvent` come from TypeScript's `dom` lib, which the NativeScript app templates include in `tsconfig.json`.

#### Marking an error as handled

Call `e.preventDefault()` in an `error` or `unhandledrejection` listener to mark that error as handled. The runtime then does nothing else with it: no `Application.uncaughtErrorEvent`, no log, no iOS error display, and no rethrow under `uncaughtErrorPolicy: 'throw'`. Call it only when your code fully owns that error; a crash reporter that only records errors should leave it out.

#### Reporting caught errors

`reportError(error)` sends an error you caught through the same pipeline as an uncaught one, events included:

```ts
try {
  migrateDatabase()
} catch (err) {
  reportError(err)
}
```

#### Native crashes on Android

On Android, a Java exception that nothing catches and that kills a thread fires a cancelable `nativeuncaughterror` event, with the original `Throwable` in `e.error.nativeException`. This includes crashes on threads that have no JS runtime of their own. By the time it fires, the crashed thread is gone and the app is about to exit:

```ts
if (__ANDROID__) {
  globalThis.addEventListener('nativeuncaughterror', (e) => {
    reportToAnalytics((e as ErrorEvent).error)
  })
}
```

`preventDefault()` here skips the debug error screen and the default handler that ends the process. That only helps for crashes on background threads, so don't call it by default.

### What happens to an unhandled error

When no listener calls `preventDefault()`, [`runtimeOptions.uncaughtErrorPolicy`](/configuration/nativescript#runtimeoptions-uncaughterrorpolicy) in [nativescript.config.ts](/project-structure/nativescript-config) decides what happens next:

| Policy               | What happens                                                                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `'report'` (default) | The runtime fires `Application.uncaughtErrorEvent`, logs the error and keeps the app running. On iOS, debug builds also show the error display |
| `'throw'`            | Everything `'report'` does, then the runtime rethrows the error natively. The app terminates only if nothing catches it                        |

For example, to rethrow uncaught errors in debug builds only:

```ts
import { defineConfig } from 'nativescript'

export default defineConfig(({ release }) => ({
  id: 'org.nativescript.app',
  runtimeOptions: {
    uncaughtErrorPolicy: release ? 'report' : 'throw',
  },
}))
```

The policy covers every unhandled error. When a native caller must receive one specific exception, for example a parent `@try`/`@catch` or a Java `catch (IOException e)`, throw it with [`escapeException`](/guide/native-modules#ns-runtime) from `ns:runtime` (`interop.escapeException` on runtime 9.1): `throw escapeException(err)`. That throw skips the events, and the native caller receives the original native exception the error carries, or a native exception built from the JS error when it carries none.

### `Application.uncaughtErrorEvent`

`Application.uncaughtErrorEvent` and `Application.discardedErrorEvent` are how `@nativescript/core` exposes the runtime's legacy `global.__onUncaughtError` and `global.__onDiscardedError` hooks, which are deprecated. Existing listeners keep working, but they run only for errors that no `error` or `unhandledrejection` listener handled with `preventDefault()`, after those listeners. On Android, `Application.uncaughtErrorEvent` also fires for [native crashes](#native-crashes-on-android) that no `nativeuncaughterror` listener prevented. On runtimes older than 9.1, which don't have the `globalThis` events, it is the only way to listen for uncaught errors. Prefer the `globalThis` events in new code; they also give you `preventDefault()`, `rejectionhandled` and the original promise.

## Disabling rethrowing of uncaught JS exceptions to native

::: warning Deprecated
`discardUncaughtJsExceptions` (top-level, `ios.` and `android.`) is deprecated since runtime 9.1: uncaught errors no longer crash the app by default. Remove it, or use [`uncaughtErrorPolicy`](#what-happens-to-an-unhandled-error). To make uncaught errors terminate the app, set `uncaughtErrorPolicy: 'throw'`. To silence specific errors, call `preventDefault()` in an [`error` listener](#listening-for-uncaught-errors).
:::

In apps that still set `discardUncaughtJsExceptions` to `true` in [nativescript.config.ts](/project-structure/nativescript-config), unhandled errors go to `global.__onDiscardedError` instead of `global.__onUncaughtError`, aren't logged, and aren't rethrown even under `uncaughtErrorPolicy: 'throw'`. The `error` and `unhandledrejection` events still fire first, and errors thrown with `escapeException` still reach the native caller. On Android, `discardUncaughtJsExceptions: false` is ignored.

Core exposes `__onDiscardedError` as `Application.discardedErrorEvent`, whose listeners receive a `DiscardedErrorEventData`:

```ts
import { Application, DiscardedErrorEventData } from '@nativescript/core'

Application.on(
  Application.discardedErrorEvent,
  function (args: DiscardedErrorEventData) {
    const error = args.error

    console.log('Received discarded exception: ')
    console.log(error.message)
    console.log(error.name)
    console.log(error.stack)
    console.log(error.nativeException)
    // for example, report the exception to an analytics solution here
  },
)
```
