---
title: Setting up Samsung TV development
description: Set up macOS, Windows or Linux to build NativeScript apps for Samsung TVs (Tizen).
prev: /setup
next: /guide/tizen/
contributors:
  - triniwiz
---

::: warning Experimental
The Tizen platform is experimental. APIs, tooling and requirements may change between releases. See [Developing for Samsung TVs](/guide/tizen/) for the current status.
:::

You will need:

- macOS, Windows (x64) or Linux (x64)
- Node, see the setup guide for [macOS](/setup/macos#installing-node), [Windows](/setup/windows#installing-node) or [Linux](/setup/linux)
- [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html) with the Samsung Certificate Extension
- The NativeScript CLI
- A Samsung TV with Tizen 8.0 or later: models from 2024 on, and older ones that were updated to it

::: tip Note
So far, building for Samsung TVs has been tested on macOS with a Tizen 9.0 TV.
:::

You don't need Visual Studio or the .NET SDK. The NativeScript runtime comes with the compiled .NET part of the app.

## Installing Tizen Studio

Install [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html). Then open its **Package Manager** and install the **Samsung Certificate Extension** from the **Extension SDK** tab.

The CLI looks for Tizen Studio in `tizen-studio` in your home folder, and on Windows also in `C:\tizen-studio`. If it's somewhere else, set `TIZEN_STUDIO` to its folder:

::: code-group

```bash [macOS / Linux]
export TIZEN_STUDIO="/path/to/tizen-studio"
```

```bat [Windows]
setx TIZEN_STUDIO "D:\tizen-studio"
```

:::

## Installing the NativeScript CLI

If you haven't already, install the NativeScript CLI globally:

```bash
npm install -g nativescript
```

## Setting up a TV

The TV and your computer have to be on the same network.

<StepList>

1. On the TV, open **Apps** and press `1` `2` `3` `4` `5` on the remote. If the remote has no number keys, use the on-screen number pad
2. Turn **Developer mode** on, and enter the IP address of your computer
3. Turn the TV off and on again by holding its power button, until it restarts
4. Connect to the TV with its own IP address, which is in the TV's network settings

</StepList>

```bash
~/tizen-studio/tools/sdb connect <ip address of the TV>
```

Instead of connecting by hand, you can set `NS_TIZEN_TV`, and the CLI connects to that TV when it needs to:

::: code-group

```bash [macOS / Linux]
export NS_TIZEN_TV="<ip address of the TV>"
```

```bat [Windows]
setx NS_TIZEN_TV "<ip address of the TV>"
```

:::

::: warning Note
A TV in Developer mode only accepts the computer whose address you entered. If your computer gets a new address, enter it on the TV again. A fixed address in your router's settings avoids this.
:::

## Creating a certificate

TVs only install signed apps, and only when the certificate lists the TV. You need a Samsung account for it.

<StepList>

1. Connect to the TV, as described above
2. Open **Tools › Certificate Manager** in Tizen Studio, and click **+**
3. Choose **Samsung**, then **TV**, and enter a name for the profile
4. Create a new author certificate, and sign in with your Samsung account
5. Create a new distributor certificate, and click **+** next to the connected TV to add its DUID

</StepList>

See [Creating Certificates](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html) in Samsung's documentation for the details. To use another TV later, create a new distributor certificate that lists both TVs.

The CLI signs apps with the profile that is active in the Certificate Manager. To use a certain one for a project, set [`tizen.certificateProfile`](/configuration/nativescript#tizen-certificateprofile).

::: danger Keep the author certificate
Make a backup of the author certificate and its password. Updates of a published app have to be signed with the same one.
:::

## Verifying the environment

`ns doctor` doesn't check the Tizen environment yet. List the connected TVs instead:

```bash
ns devices tizen
```

Your TV should be in the list. If Tizen Studio can't be found, the command prints a warning. Check `TIZEN_STUDIO` in that case.

You're now ready to [add Tizen to a project](/guide/tizen/#adding-tizen-to-a-project).
