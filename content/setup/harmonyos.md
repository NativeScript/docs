---
title: Setting up HarmonyOS development
description: Set up macOS, Windows or Linux to build NativeScript apps for HarmonyOS.
prev: /setup
next: /guide/harmonyos/
contributors:
  - triniwiz
---

::: warning Experimental
The HarmonyOS platform is experimental. APIs, tooling and requirements may change between releases. See [Developing for HarmonyOS](/guide/harmonyos/) for the current status.
:::

You will need:

- macOS, Windows (x64) or Linux (x64)
- Node &mdash; see the setup guide for [macOS](/setup/macos#installing-node), [Windows](/setup/windows#installing-node) or [Linux](/setup/linux)
- [DevEco Studio](https://developer.huawei.com/consumer/en/deveco-studio/), or Huawei's command line tools
- The NativeScript CLI
- A HarmonyOS device or an emulator

::: tip Note
Building for HarmonyOS is tested the most on macOS. On Windows and Linux, the last step of the build (packaging the app with Huawei's tools) hasn't been tested as much.
:::

## Installing DevEco Studio

Install [DevEco Studio](https://developer.huawei.com/consumer/en/deveco-studio/). It includes the HarmonyOS SDK, the C/C++ compiler, the build tools (`hvigor` and `ohpm`) and `hdc`, the tool that connects to devices. You don't need to install any of them separately.

DevEco Studio isn't available for Linux. Use Huawei's **Command Line Tools for HarmonyOS** there, from the same download page.

The CLI looks for DevEco Studio in its default folder:

- macOS: `/Applications/DevEco-Studio.app`
- Windows: `C:\Program Files\Huawei\DevEco Studio` or `C:\Program Files\DevEco Studio`

If it's somewhere else, or if you use the command line tools, set `DEVECO_HOME`. On macOS that is the app's `Contents` folder, otherwise it's the folder that contains `sdk`:

::: code-group

```bash [macOS]
export DEVECO_HOME="/path/to/DevEco-Studio.app/Contents"
```

```bat [Windows]
setx DEVECO_HOME "D:\DevEco Studio"
```

```bash [Linux]
export DEVECO_HOME="$HOME/command-line-tools"
```

:::

## Installing the NativeScript CLI

If you haven't already, install the NativeScript CLI globally:

```bash
npm install -g nativescript
```

## Setting up a device

<StepList>

1. On the device, go to `Settings › About phone` and tap `Software version` 7 times to enable the developer options
2. Go to `Settings › System › Developer options` and enable `USB debugging`
3. Connect the device with a USB cable, and allow USB debugging when the device asks for it

</StepList>

Devices only install signed apps, see [Signing the app](/guide/harmonyos/#signing-the-app).

To connect to a device over the network, use `hdc`. It's in the `sdk/default/openharmony/toolchains` folder of DevEco Studio:

```bash
hdc tconn <ip address>:<port>
```

## Setting up an emulator

Create an emulator in DevEco Studio's **Device Manager**. The CLI starts it when you run an app and no device is connected.

::: warning Note
Huawei only offers the emulator's system images in some regions (mainland China at the time of writing). If you can't download them, use a device or an [OpenHarmony](https://www.openharmony.cn/) emulator, such as [Oniro's](https://docs.oniroproject.org/device-development/developer-boards/emulator/). Once it runs, connect to it with `hdc tconn`.

An OpenHarmony emulator installs unsigned apps, but it doesn't have Huawei's own kits.
:::

## Verifying the environment

`ns doctor` doesn't check the HarmonyOS environment yet. List the connected devices instead:

```bash
ns devices harmonyos
```

Your device or emulator should be in the list. To also list the emulators that aren't running, add `--available-devices`.

If DevEco Studio can't be found, the command prints a warning. Check `DEVECO_HOME` in that case.

You're now ready to [add HarmonyOS to a project](/guide/harmonyos/#adding-harmonyos-to-a-project).
