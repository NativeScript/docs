---
title: Configuring your Project
contributors:
  - rigor789
  - Ombuweb
  - NathanWalker
  - achou11
---

The `nativescript.config.ts` is a central place to configure your project. It allows you to configure your project structure, application id, runtime related flags and more.

::: info Note about the `.ts` extension
You can author the config file as plain `.js` file as well. We recommend sticking with the `.ts` extension even if your project doesn't use TypeScript, because most editors will provide autocompletion in the `.ts` file.
:::

By default a config looks somewhat like the following

```ts
import { defineConfig } from 'nativescript'

export default defineConfig({
  id: 'org.nativescript.app',
  appPath: 'app',
  appResourcesPath: 'App_Resources',
  runtimeOptions: {
    v8Flags: '--expose_gc',
  },
})
```

## defineConfig

::: tip
`defineConfig` and `mergeConfig` are available in `nativescript@9.2.0` or newer.
:::

The `nativescript` package (the CLI) exports `defineConfig`, which gives your config its types. Pass it an object:

```ts
import { defineConfig } from 'nativescript'

export default defineConfig({
  id: 'org.nativescript.app',
  appPath: 'src',
})
```

Or pass a function, which is called with what the config is being read for:

```ts
import { defineConfig } from 'nativescript'

export default defineConfig(({ command, platform, release, test, env }) => ({
  id: env.staging ? 'org.nativescript.app.staging' : 'org.nativescript.app',
  appPath: 'src',
}))
```

| Argument   | Description                                    |
| ---------- | ---------------------------------------------- |
| `command`  | The `ns` command being run                     |
| `platform` | The platform being built. Can be `undefined`   |
| `release`  | Whether this is a release build                |
| `test`     | Whether this is a test build                   |
| `env`      | The `--env.*` flags, for example `env.staging` |

`platform` is `undefined` for commands that don't target a single platform, such as `ns clean`, or `ns run` for every platform. Only [`runtimeOptions`](#runtime-options-reference) is always evaluated for a specific platform, so that's the one place to branch on `platform`. Put other per-platform values under [`ios`](#ios-configuration-reference) and [`android`](#android-configuration-reference). To see the config a platform gets, run `ns config --platform android`.

`@nativescript/webpack` and `@nativescript/vite` read the config through the CLI, so the function gets the same arguments with either bundler, `--env.*` flags included.

A plain exported object, without `defineConfig`, still works as before.

### Requirements

`defineConfig` needs the 9.2 CLI, and the config imports it from the `nativescript` package, so add `nativescript` to the project's `devDependencies`. `ns update` does that for you, and offers to rewrite a plain config to `defineConfig`. It asks before changing the file.

An older global `ns` fails with `defineConfig is not a function`. A 9.1 global CLI hands over to the project's own CLI once your dependencies are installed; a 9.0 one never does, so update it.

`ns config set` still edits a `defineConfig({ ... })` config. When you pass `defineConfig` a function, `ns config set` can't edit it and tells you to change the value yourself.

### mergeConfig

`mergeConfig` deep-merges two configs. A plugin can export part of a config, and you decide whether to merge it into yours:

```ts
import { defineConfig, mergeConfig } from 'nativescript'
import { pluginConfig } from 'some-plugin/config'

export default defineConfig((args) =>
  mergeConfig(
    { id: 'org.nativescript.app', appPath: 'src' },
    pluginConfig(args),
  ),
)
```

### Typing your own keys

The config types are interfaces, so a plugin or runtime can declare the keys it reads:

```ts
declare module 'nativescript' {
  interface NativeScriptConfig {
    myPlugin?: { apiKey?: string }
  }
  interface RuntimeOptions {
    myRuntimeFlag?: boolean
  }
}
```

## Configuration Reference

### id

```ts
id: string = 'com.mycompany.myapp'
```

Controls the Application ID of your app, this setting can be overridden per platform via [ios.id](#ios-id), [android.id](#android-id) and [tizen.id](#tizen-id).

### main

```ts
main: string = './src/custom-main.ts'
```

Sets the entry point to your app. This value is usually set in [package.json](/project-structure/package-json) in the `main` field.

### appPath

```ts
appPath: string = 'custom-src'
```

Specifies where your app source is located, usually `src` or `app`.

### appResourcesPath

```ts
appResourcesPath: string = '../shared/app_resources'
```

Specifies where your app resources are located, usually `App_Resources`.

<!--
### shared

```ts
shared: boolean = true
```

TODO: document or remove
-->

<!--
### previewAppSchema

```ts
previewAppSchema: string = ""
```

TODO: remove from config - this is old stuff.
-->

<!--
### overridePods

```ts
overridePods: string = ""
```

TODO: document or remove?
-->

### bundler

```ts
bundler: 'webpack' | 'rspack' | 'vite'
```

Sets the bundler to use. Defaults to `webpack`. See [Vite](./vite) and [webpack](./webpack).

### bundlerConfigPath

```ts
bundlerConfigPath: string = 'vite.config.mts'
```

Specifies the bundler config location, such as `vite.config.mts` or `webpack.config.js`. The default is `webpack.config.js` in the root.

### webpackConfigPath

::: warning Deprecated
Use [bundlerConfigPath](#bundlerconfigpath) instead.
:::

```ts
webpackConfigPath: string = 'custom-webpack.config.js'
```

Specifies the [webpack config](./webpack) location. The default is `webpack.config.js` in the root.

### projectName (8.8+)

```ts
projectName: string = 'projectName'
```

Specifies the name of the project. The default is the basename of the project directory.

### profiling

```ts
profiling: 'counters' | 'timeline' | 'lifecycle' = "timeline"
```

Enable profiler logs. In most cases when profiling, you would use `timeline`. Overrides [runtimeOptions.profiling](#runtimeoptions-profiling).

<!-- TODO: document profiling and link to it -->

### cssParser

```ts
cssParser: 'rework' | 'nativescript' | 'css-tree' = "css-tree"
```

Set the default CSS parser that NativeScript will use, by default it uses `css-tree`.

### nativeDependencies

::: tip
`nativeDependencies` is available in `nativescript@9.2.0` or newer.
:::

```ts
nativeDependencies: string[] | ((dependencies: string[]) => string[])
```

The packages whose native code goes into the app, in place of the `dependencies` in the project's `package.json`. Pass a list, or a function that receives the names in `dependencies` and returns the list.

An entry is a package name, resolved from the project directory upwards, or the path of a package relative to the project, such as `../../libs/my-plugin`. The dependencies of each package are still included. A package that can't be found stops the build.

```ts
import { defineConfig } from 'nativescript'

export default defineConfig(({ test }) => ({
  id: 'org.nativescript.app',
  nativeDependencies: (dependencies) => [
    ...dependencies,
    '@nativescript/camera', // installed at the monorepo root
    '../../libs/my-plugin',
    ...(test ? ['@nativescript/unit-test-runner'] : []),
  ],
}))
```

The list replaces `package.json` for native code, so it must include every plugin the app needs at runtime, `@nativescript/core` among them. It doesn't install anything, and it doesn't change what the bundler puts in the app. Which plugins' bundler configs (`nativescript.webpack.js`, `nativescript.vite.mjs`) apply is a separate setting: `webpack.useDependencyConfigs()` in your webpack config, or `dependencyConfigs` in the `baseConfig` of your Vite flavor config.

Without `nativeDependencies`, plugins are picked from the `dependencies` in `package.json` as before.

To check what you left out, run `ns plugin scan`. It lists every installed package with native code or a bundler config, whether the app includes it, and if not, why. It changes nothing, runs no code from those packages, and takes `--json` for use in CI. For bundler configs it shows the default selection, not the one chosen in your webpack or Vite config.

### ignoredNativeDependencies

```ts
ignoredNativeDependencies: string[] = ['@nativescript/imagepicker']
```

A list of npm package names to ignore when attaching native dependencies to the build.

### runtimeOptions

```ts
runtimeOptions: Object = {}
```

Options the runtimes read at launch. See [Runtime Options Reference](#runtime-options-reference)

<!-- textlint-disable -->

### cli

<!-- textlint-enable -->

```ts
cli: Object = {}
```

See [CLI Configuration Reference](#cli-configuration-reference)

### android

```ts
android: Object = {}
```

See [Android Configuration Reference](#android-configuration-reference)

### ios

```ts
ios: Object = {}
```

See [iOS Configuration Reference](#ios-configuration-reference)

### tizen

```ts
tizen: Object = {}
```

See [Tizen Configuration Reference](#tizen-configuration-reference)

### hooks

```ts
hooks: Array = []
```

See [Hooks Configuration Reference](#hooks-configuration-reference)

### security

::: warning Deprecated
Moved to [runtimeOptions.security](#runtimeoptions-security). See [Security Configuration Reference](#security-configuration-reference).
:::

### Other deprecated options

The top-level `showErrorDisplay` and `uncaughtErrorPolicy` moved to [runtimeOptions.showErrorDisplay](#runtimeoptions-showerrordisplay) and [runtimeOptions.uncaughtErrorPolicy](#runtimeoptions-uncaughterrorpolicy). See [Moved options](#moved-options).

`discardUncaughtJsExceptions` (top-level, `ios.` and `android.`) is deprecated since runtime 9.1: uncaught errors no longer crash the app by default. Remove it, or use [runtimeOptions.uncaughtErrorPolicy](#runtimeoptions-uncaughterrorpolicy).

## Runtime Options Reference

::: tip
`runtimeOptions` is available in `nativescript@9.2.0` or newer.
:::

`runtimeOptions` holds the options the runtimes read at launch. The CLI writes them into the app's `package.json` for the platform being built, where that platform's runtime reads them, and leaves out the ones only the other platform's runtime reads. Keys the CLI doesn't know are written to the top level of that file. Keys only the CLI and the bundlers read, such as `appPath`, `bundler`, `hooks` and `cli`, are not written there.

Options marked iOS or Android are read by that platform's runtime only. To give platforms different values, pass [defineConfig](#defineconfig) a function and branch on `platform`:

```ts
import { defineConfig } from 'nativescript'

export default defineConfig(({ platform }) => ({
  id: 'org.nativescript.app',
  runtimeOptions: {
    wrapperLifetime: { mode: platform === 'ios' ? 'rooted' : 'canary' },
    codeCache: true,
  },
}))
```

### Moved options

These options used to live at the top level or under `android`. The old locations still work, but the CLI warns once per option and tells you where it moved, for example `android.codeCache -> runtimeOptions.codeCache`.

| Old location                            | New location                                                                                  |
| --------------------------------------- | --------------------------------------------------------------------------------------------- |
| `security`                              | [runtimeOptions.security](#runtimeoptions-security)                                           |
| `showErrorDisplay`                      | [runtimeOptions.showErrorDisplay](#runtimeoptions-showerrordisplay)                           |
| `uncaughtErrorPolicy`                   | [runtimeOptions.uncaughtErrorPolicy](#runtimeoptions-uncaughterrorpolicy)                     |
| `android.v8Flags`                       | [runtimeOptions.v8Flags](#runtimeoptions-v8flags)                                             |
| `android.codeCache`                     | [runtimeOptions.codeCache](#runtimeoptions-codecache)                                         |
| `android.profilerOutputDir`             | [runtimeOptions.profilerOutputDir](#runtimeoptions-profileroutputdir)                         |
| `android.gcThrottleTime`                | [runtimeOptions.gcThrottleTime](#runtimeoptions-gcthrottletime)                               |
| `android.memoryCheckInterval`           | [runtimeOptions.memoryCheckInterval](#runtimeoptions-memorycheckinterval)                     |
| `android.freeMemoryRatio`               | [runtimeOptions.freeMemoryRatio](#runtimeoptions-freememoryratio)                             |
| `android.handleTimeZoneChanges`         | [runtimeOptions.handleTimeZoneChanges](#runtimeoptions-handletimezonechanges)                 |
| `android.maxLogcatObjectSize`           | [runtimeOptions.maxLogcatObjectSize](#runtimeoptions-maxlogcatobjectsize)                     |
| `android.forceLog`                      | [runtimeOptions.forceLog](#runtimeoptions-forcelog)                                           |
| `android.enableLineBreakpoints`         | [runtimeOptions.enableLineBreakpoints](#runtimeoptions-enablelinebreakpoints)                 |
| `android.enableMultithreadedJavascript` | [runtimeOptions.enableMultithreadedJavascript](#runtimeoptions-enablemultithreadedjavascript) |

### runtimeOptions.profiling

```ts
runtimeOptions.profiling: 'counters' | 'timeline' | 'lifecycle'
```

Enable profiling. In most cases when profiling, you would use `timeline`. The top-level [profiling](#profiling) overrides it.

### runtimeOptions.uncaughtErrorPolicy

```ts
runtimeOptions.uncaughtErrorPolicy: 'report' | 'throw'
```

What the runtime does with uncaught JS errors and unhandled promise rejections after the `error` and `unhandledrejection` events on `globalThis`, when no listener called `preventDefault()`. Requires runtime 9.1+.

- `'report'` (default): fire `Application.uncaughtErrorEvent`, log the error and keep the app running.
- `'throw'`: after reporting, rethrow the error natively. The app terminates only if nothing catches it.

See [Error handling](/guide/error-handling).

### runtimeOptions.security

```ts
runtimeOptions.security: {
  allowRemoteModules?: boolean
  remoteModuleAllowlist?: string[]
}
```

Controls remote ES module loading. See [Security Configuration Reference](#security-configuration-reference).

### runtimeOptions.wrapperLifetime

```ts
runtimeOptions.wrapperLifetime: {
  mode?: 'resurrecting' | 'canary' | 'rooted'
  scope?: 'extended' | 'all'
  warnings?: boolean
  allowShadowingNativeMembers?: boolean
  leakProbe?: boolean
}
```

How long the JS wrappers of native objects live. See [Object Lifetime and Finding Leaks](/guide/object-lifetime).

`mode`:

- `'resurrecting'` (default): a wrapper whose object native code still retains is resurrected when JS drops it, keeping its JS properties.
- `'canary'`: no resurrection. A wrapper dies with its JS references. The JS properties of wrappers in `scope` live on until the native object is deallocated, and come back on the next wrapper for it.
- `'rooted'` (iOS only; Android falls back to `'resurrecting'`): no resurrection. A wrapper in `scope` is a strong root while native code retains its object, and weak otherwise.

`scope`: which wrappers keep their JS properties in `'canary'` mode (on iOS, also which wrappers `'rooted'` applies to). `'extended'` (default) for instances of JS-extended native classes, `'all'` for every wrapper.

`warnings` (iOS): warn when a resurrected wrapper lost JS state. Defaults to `true` in debug builds.

`allowShadowingNativeMembers` (iOS): in debug builds, when `mode` isn't `'resurrecting'`, assigning a native instance method's name on a native object throws instead of creating an own property native code never calls. Set to `true` to allow it.

`leakProbe` (iOS): enable the LeakProbe triggers. Defaults to `true` in debug builds. See [Finding leaks](/guide/object-lifetime#finding-leaks).

::: warning Canary mode is experimental
[Canary mode](/guide/object-lifetime#canary-mode) is opt-in in NativeScript 9.2, and `resurrecting` is still the default on both runtimes. We recommend trying it in development builds:

```ts
import { defineConfig } from 'nativescript'

export default defineConfig({
  id: 'org.nativescript.app',
  runtimeOptions: {
    wrapperLifetime: { mode: 'canary' },
  },
})
```

:::

### runtimeOptions.moduleHttpCache

```ts
runtimeOptions.moduleHttpCache: boolean
```

Start with the HTTP module cache enabled. Defaults to `true`.

### runtimeOptions.appSchemeOrigins

```ts
runtimeOptions.appSchemeOrigins: boolean
```

Give modules `app:///<path>` origins, and set `import.meta.url`, `import.meta.filename` and `import.meta.dirname` from the module's real path. Defaults to `false`: modules keep `file://` origins.

### runtimeOptions.disableSourceMapURLRewrite

```ts
runtimeOptions.disableSourceMapURLRewrite: boolean
```

Leave `sourceMappingURL` comments as they are instead of rewriting them for DevTools.

### runtimeOptions.showErrorDisplay

```ts
runtimeOptions.showErrorDisplay: boolean
```

iOS only. Show a visual error display when an uncaught JS exception occurs.

### runtimeOptions.jit

```ts
runtimeOptions.jit: boolean
```

iOS only. Set to `false` to force the V8 interpreter (Mac Catalyst). The JIT needs the `com.apple.security.cs.allow-jit` entitlement.

### runtimeOptions.heapGrowth

```ts
runtimeOptions.heapGrowth: boolean | {
  reserveFraction?: number
  maxOldGenerationSizeMb?: number
}
```

iOS only. Raise the V8 heap limit as the app nears it, while the process has memory to spare. Enabled by default.

- `reserveFraction`: share of the process's memory budget kept free for native memory when raising the heap limit, at least `0` and below `1`. Defaults to `0.25`.
- `maxOldGenerationSizeMb`: upper bound in MB for a raised old generation limit. `0` means none.

### runtimeOptions.enforceImportAttributes

```ts
runtimeOptions.enforceImportAttributes: boolean
```

Android only. Reject imports whose attributes don't match the module instead of warning. Defaults to `false`.

### runtimeOptions.v8Flags

```ts
runtimeOptions.v8Flags: string
```

Android only. Flags passed to the V8 runtime, for example `'--expose_gc --trace=true'`. `--expose_gc` is **required**: the runtime uses it.

For a list of [available v8 flags see this Gist](https://gist.github.com/cevek/ef1c9761a67d80d642f98cc75885bf31).

### runtimeOptions.codeCache

```ts
runtimeOptions.codeCache: boolean
```

Android only. Enables the V8 code cache.

<!-- TODO: document more about code cache in general and link to it here. -->

### runtimeOptions.profilerOutputDir

```ts
runtimeOptions.profilerOutputDir: string
```

Android only. Sets the directory for profiler output files.

### runtimeOptions.gcThrottleTime

```ts
runtimeOptions.gcThrottleTime: number
```

Android only. Trigger a GC periodically (in `ms`). Defaults to `0` (disabled).

### runtimeOptions.memoryCheckInterval

```ts
runtimeOptions.memoryCheckInterval: number // in ms
```

Android only. Sets the frequency of the [freeMemoryRatio](#runtimeoptions-freememoryratio) check.

### runtimeOptions.freeMemoryRatio

```ts
runtimeOptions.freeMemoryRatio: number
```

Android only. Fraction of memory (`0.0` to `1.0`) in use that forces a GC. Defaults to `0` (disabled).

When set, it also requires [memoryCheckInterval](#runtimeoptions-memorycheckinterval) to be set.

### runtimeOptions.handleTimeZoneChanges

```ts
runtimeOptions.handleTimeZoneChanges: boolean
```

Android only. Notify the app when the time zone changes. Defaults to `false`.

### runtimeOptions.maxLogcatObjectSize

```ts
runtimeOptions.maxLogcatObjectSize: number
```

Android only. Sets the max length of a single logged string. Defaults to `1024`.

### runtimeOptions.forceLog

```ts
runtimeOptions.forceLog: boolean
```

Android only. Enable logging in release builds. Defaults to `false`.

### runtimeOptions.enableLineBreakpoints

```ts
runtimeOptions.enableLineBreakpoints: boolean
```

Android only. Used for advanced debugging.

<!-- TODO: remove or document "advanced debugging" whatever that means... -->

### runtimeOptions.enableMultithreadedJavascript

```ts
runtimeOptions.enableMultithreadedJavascript: boolean
```

Android only. Enable the multithreaded JavaScript engine. Defaults to `false`.

### runtimeOptions.interfaceProxies

```ts
runtimeOptions.interfaceProxies: boolean
```

Android only. Implement an interface that has no class in the APK through a `java.lang.reflect.Proxy`, instead of generating a dex for it. Defaults to `false`.

### runtimeOptions.warnRuntimeGeneratedClasses

```ts
runtimeOptions.warnRuntimeGeneratedClasses: boolean
```

Android only. In debuggable apps, warn for each class the runtime generates because the APK has no usable prebuilt one. Defaults to `false`.

### runtimeOptions.moduleFetchConcurrency

```ts
runtimeOptions.moduleFetchConcurrency: {
  loopback?: number
  remote?: number
}
```

Android only. Limits on concurrent HTTP module fetches.

- `loopback`: concurrent fetches from the dev server on loopback. Up to `64`.
- `remote`: concurrent fetches from remote hosts. Up to `64`.

## CLI Configuration Reference

### cli.packageManager

::: tip Note
`yarn2` is experimental and available in `nativescript@8.5.0` or newer.
:::

```ts
cli.packageManager: 'npm' | 'yarn' | 'pnpm' | 'yarn2' = 'yarn';
```

Sets the package manager to use for this project.

Defaults to the package manager set with the CLI (`ns package-manager set yarn`), or `npm` if not set.

### cli.pathsToClean

```ts
pathsToClean?: string[];
```

**Overrides** the files or paths to clean when running the `ns clean` command.

### cli.additionalPathsToClean

```ts
additionalPathsToClean?: string[];
```

Additional files or paths to clean when running the `ns clean` command, the paths are appended to the default list of paths.

## Android Configuration Reference

The runtime options that used to live under `android` moved to [runtimeOptions](#runtime-options-reference). See [Moved options](#moved-options).

### <span>android.id</span>

```ts
android.id: string = 'com.mycompany.myapp.android';
```

Controls the Application ID of your Android app, this setting overrides the value set in [id](#id).

See also [ios.id](#ios-id).

### android.discardUncaughtJsExceptions

::: warning Deprecated
Deprecated since runtime 9.1: uncaught errors no longer crash the app by default. Remove it, or use [runtimeOptions.uncaughtErrorPolicy](#runtimeoptions-uncaughterrorpolicy). See [Error handling](/guide/error-handling).
:::

### android.v8Flags

::: warning Deprecated
Moved to [runtimeOptions.v8Flags](#runtimeoptions-v8flags).
:::

### android.codeCache

::: warning Deprecated
Moved to [runtimeOptions.codeCache](#runtimeoptions-codecache).
:::

### android.profilerOutputDir

::: warning Deprecated
Moved to [runtimeOptions.profilerOutputDir](#runtimeoptions-profileroutputdir).
:::

### android.gcThrottleTime

::: warning Deprecated
Moved to [runtimeOptions.gcThrottleTime](#runtimeoptions-gcthrottletime).
:::

### android.markingMode

::: warning Deprecated
Android runtime 9.1.2+ only supports `'none'`, the default since 7.0.0-rc.5, and warns for any other value. Remove it from your config.
:::

### android.handleTimeZoneChanges

::: warning Deprecated
Moved to [runtimeOptions.handleTimeZoneChanges](#runtimeoptions-handletimezonechanges).
:::

### android.maxLogcatObjectSize

::: warning Deprecated
Moved to [runtimeOptions.maxLogcatObjectSize](#runtimeoptions-maxlogcatobjectsize).
:::

### android.forceLog

::: warning Deprecated
Moved to [runtimeOptions.forceLog](#runtimeoptions-forcelog).
:::

### android.memoryCheckInterval

::: warning Deprecated
Moved to [runtimeOptions.memoryCheckInterval](#runtimeoptions-memorycheckinterval).
:::

### android.freeMemoryRatio

::: warning Deprecated
Moved to [runtimeOptions.freeMemoryRatio](#runtimeoptions-freememoryratio).
:::

### android.enableLineBreakpoints

::: warning Deprecated
Moved to [runtimeOptions.enableLineBreakpoints](#runtimeoptions-enablelinebreakpoints).
:::

### android.enableMultithreadedJavascript

::: warning Deprecated
Moved to [runtimeOptions.enableMultithreadedJavascript](#runtimeoptions-enablemultithreadedjavascript).
:::

## iOS Configuration Reference

### <span>ios.id</span>

```ts
ios.id: string = 'com.mycompany.myapp.ios';
```

Controls the Bundle Identifier of your iOS app, this setting overrides the value set in [id](#id).

See also [android.id](#android-id).

### ios.discardUncaughtJsExceptions

::: warning Deprecated
Deprecated since runtime 9.1: uncaught errors no longer crash the app by default. Remove it, or use [runtimeOptions.uncaughtErrorPolicy](#runtimeoptions-uncaughterrorpolicy). See [Error handling](/guide/error-handling).
:::

### ios.SPMPackages

::: tip

SPM packages are available in `nativescript@8.5.0` or newer.

:::

```ts
ios.SPMPackages: Array<{
  name: string;
  libs: Array<string>;
  repositoryURL: string;
  version: string;
  /**
   * (8.9+) If you have more targets (like widgets for example),
   * you can list their names here to include the Swift Package with them.
   */
  targets?: string[];
}>
```

Allows defining Swift Package Manager dependencies that should be installed into the project. Any dependencies listed here, similar to Cocoapods dependencies will be built with the project. This means you can generate typings for them via `ns typings ios` for TypeScript usage.

#### Example

```ts
// ...
ios: {
  SPMPackages: [
    {
      name: 'swift-numerics',
      libs: ['Numerics'],
      repositoryURL: 'https://github.com/apple/swift-numerics.git',
      version: '1.0.0',
    },
  ]
}
```

### ios.NativeSource

::: tip

NativeSource config option is available in `nativescript@8.9.0` or newer.

:::

```ts
ios.NativeSource: Array<{
  name: string;
  path: string;
}>
```

Include any native source code from anywhere in the project (or workspace). Glob patterns are fully supported.

#### Example

- Include any `.swift` files anywhere within the project `src` directory:

```ts
// ...
ios: {
  NativeSource: [
    {
      name: 'ProjectPlatformSrc',
      path: './src/**/*.swift'
    }
  ],
}
```

This will create a file reference folder named `ProjectPlatformSrc` within the generated Xcode project containing any .swift files found anywhere within the project `src` directory.

- Include any `.swift` files anywhere within the project `src` directory, including any (Swift, Obj-C impl/headers, as well as any module.modulemap files) within a workspace `packages` or `libs` dir:

```ts
// ...
ios: {
  NativeSource: [
    {
      name: 'ProjectPlatformSrc',
      path: './src/**/*.swift'
    },
    {
      name: 'Auth',
      path: '../../packages/**/*.{swift,m,h,modulemap}'
    },
    {
      name: 'Purchasing',
      path: '../../libs/**/*.{swift,m,h,modulemap}'
    }
  ],
}
```

## Tizen Configuration Reference

::: warning Experimental
The Tizen platform is experimental. See [Developing for Samsung TVs](/guide/tizen/).
:::

### <span>tizen.id</span>

```ts
tizen.id: string = 'com.mycompany.myapp'
```

Controls the package id of the app on Samsung TVs, this setting overrides the value set in [id](#id). It can have letters, digits, underscores and dashes, in parts separated by dots.

### tizen.certificateProfile

```ts
tizen.certificateProfile: string
```

The certificate profile of Tizen Studio that signs the app. By default, it's the one that is active in the Certificate Manager. See [Creating a certificate](/setup/tizen#creating-a-certificate).

Other settings, such as the version, the icon and the privileges, are in [App_Resources](/project-structure/app-resources#tizen-specific-resources).

## Hooks Configuration Reference

```ts
hooks: [
  {
    type: 'before-<hookName>' | 'after-<hookName>',
    script: './path/to/script.js',
  },
]
```

Allows defining project-persistent hooks.

Available hooks (prefix with `before-` or `after-`):

- `buildAndroidPlugin` - Builds aar file for Android plugin, runs during `prepareNativeApp`
- `buildAndroid` - Builds Android app
- `buildIOS` - Builds iOS app
- `checkEnvironment` - Validate project env, runs during `ns doctor`, `ns clean`, and most build commands
- `checkForChanges` - Changes occurred during `watch`
- `install` - Application installed to device/emulator
- `prepare` - Compiles webpack and prepares native app in platforms folder
- `prepareNativeApp` - Preparing the actual native app, runs during `prepare`/`watch` hook
- `resolveCommand` - Resolves command and arguments, runs before all CLI commands
- `watch` - Set up watchers for live sync, runs during `prepare` hook
- `watchPatterns` - Set up watch patterns, runs during `watch` hook

<!-- TODO: check if we are missing some hooks here, ie. before-gradleArgs? -->

## Security Configuration Reference

NativeScript provides security configuration options to control sensitive runtime behaviors, particularly around remote code execution via ES module imports. They go under `runtimeOptions.security`.

::: tip
For comprehensive security guidance and best practices, see the [Security Guide](/guide/security).
:::

### security.allowRemoteModules

```ts
runtimeOptions.security.allowRemoteModules: boolean
```

Enable remote ES module loading in production builds.

| Mode                            | Remote Modules        |
| ------------------------------- | --------------------- |
| **Debug** (local development)   | ✅ Always allowed     |
| **Production** (Release builds) | ❌ Blocked by default |

When `false` (the default), any attempt to `import("https://...")` in production will throw an error. This is a security measure because NativeScript code has **direct access to native platform APIs** (file system, keychain, network, camera, etc.).

```ts
export default defineConfig({
  // ...
  runtimeOptions: {
    security: {
      allowRemoteModules: true,
    },
  },
})
```

::: warning Security Implications
Remote modules bypass App Store/Play Store code review and can access any native API your app has access to. Only enable this if you have a specific, justified need and understand the implications.
:::

### security.remoteModuleAllowlist

```ts
runtimeOptions.security.remoteModuleAllowlist: string[]
```

Restrict remote modules to specific URL prefixes. Only used when `allowRemoteModules` is `true`.

The allowlist uses **prefix matching** — a URL is allowed if it starts with any entry in the list.

```ts
export default defineConfig({
  // ...
  runtimeOptions: {
    security: {
      allowRemoteModules: true,
      remoteModuleAllowlist: [
        'https://cdn.yourcompany.com/modules/',
        'https://esm.sh/@yourorg/',
      ],
    },
  },
})
```

#### Allowlist Examples

| Allowlist Entry            | Allowed URLs                     | Blocked URLs                             |
| -------------------------- | -------------------------------- | ---------------------------------------- |
| `https://cdn.example.com/` | `https://cdn.example.com/mod.js` | `https://other.com/mod.js`               |
| `https://esm.sh/@myorg/`   | `https://esm.sh/@myorg/pkg`      | `https://esm.sh/@other/pkg`              |
| `https://unpkg.com/`       | `https://unpkg.com/lodash`       | `http://unpkg.com/lodash` (http blocked) |

If the allowlist is empty or not provided (and `allowRemoteModules` is `true`), all HTTPS URLs are allowed — this is **not recommended** for production.

### Error Messages

When remote module loading is blocked, you'll see clear error messages:

```
// Remote modules disabled
Remote ES modules are not allowed in production. URL: https://example.com/mod.js.
Enable via security.allowRemoteModules in nativescript.config.ts

// URL not in allowlist
Remote URL not in security.remoteModuleAllowlist: https://untrusted.com/mod.js
```

### Best Practices

1. **Keep production secure by default** — Don't enable `allowRemoteModules` unless necessary
2. **Use narrow allowlists** — Specific paths, not broad domains
3. **Pin versions in URLs** — Use immutable, versioned URLs over mutable endpoints
4. **Never use user-controlled URLs** — Avoid injection vulnerabilities

For more details on security implications and additional best practices, see the [Security Guide](/guide/security).
