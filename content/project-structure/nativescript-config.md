---
title: nativescript.config.ts
contributors:
  - rigor789
  - Ombuweb
  - NathanWalker
---

The `nativescript.config.ts` is a central place to configure your project. It allows you to configure your project structure, application id, runtime related flags and more.

::: info Note about the `.ts` extension
You can author the config file as plain `.js` file as well, however we recommend sticking with the `.ts` extension even if your project doesn't use TypeScript, because most editors will provide autocompletion in the `.ts` file.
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

`defineConfig` needs the NativeScript 9.2 CLI. It also takes a function, to vary the config by command, platform or build type. A plain exported object still works. See [defineConfig](/configuration/nativescript#defineconfig).

::: tip Read More

:point_right: [NativeScript Config Reference](/configuration/nativescript)

:::
