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

What the runtime does with uncaught JS errors and unhandled promise rejections that no listener handled is set by [`runtimeOptions.uncaughtErrorPolicy`](/configuration/nativescript#runtimeoptions-uncaughterrorpolicy) in [nativescript.config.ts](/project-structure/nativescript-config). It requires runtime 9.1+; older runtimes crash on uncaught errors.

| Policy               | What happens                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| `'report'` (default) | The runtime logs the error, fires `Application.uncaughtErrorEvent` and keeps the app running            |
| `'throw'`            | After reporting, the runtime rethrows the error natively. The app terminates only if nothing catches it |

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

To report uncaught errors, for example to an analytics solution, listen to `Application.uncaughtErrorEvent`:

```ts
import { Application, UnhandledErrorEventData } from '@nativescript/core'

Application.on(
  Application.uncaughtErrorEvent,
  (args: UnhandledErrorEventData) => {
    reportToAnalytics(args.error)
  },
)
```

## Disabling rethrowing of uncaught JS exceptions to native

::: warning Deprecated
`discardUncaughtJsExceptions` (top-level, `ios.` and `android.`) is deprecated since runtime 9.1: uncaught errors no longer crash the app by default. Remove it, or use [`uncaughtErrorPolicy`](#uncaught-errors). To make uncaught errors terminate the app, set `uncaughtErrorPolicy: 'throw'`.
:::

Apps that still set `discardUncaughtJsExceptions` to `true` in [nativescript.config.ts](/project-structure/nativescript-config) have two options to handle discarded exceptions:

- Listening to the `Application.discardedErrorEvent` and using the received `DiscardedErrorEventData` instance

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
    console.log(error.nativeError)
    // for example, report the exception to an analytics solution here
  },
)
```

- Assigning a one-argument function to `global.__onDiscardedError` which will receive the exception as a `NativeScriptError` instance.
