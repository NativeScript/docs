---
title: Publishing to Samsung TVs
description: Build release packages of NativeScript apps for Samsung TVs and submit them to Samsung's TV Seller Office.
category: Publishing
categoryLink: /guide/publishing/
prev: /guide/publishing/
next: false
contributors:
  - triniwiz
breadcrumbs:
  - name: 'Publishing'
    href: '/guide/publishing/'
  - name: 'Publishing to Samsung TVs'
---

::: warning Experimental
The Tizen platform is experimental. See [Developing for Samsung TVs](/guide/tizen/).
:::

Apps for Samsung TVs are published through the [TV Seller Office](https://seller.samsungapps.com/tv). You need a Samsung account that is registered as a seller there. Public sellers can only publish in the United States, other countries need a partnership with Samsung.

## Preparing the app

### Package id

The package id identifies the app, and has to stay the same for updates. It's your app [`id`](/configuration/nativescript#id), or [`tizen.id`](/configuration/nativescript#tizen-id).

### Version

Set the version in `App_Resources/Tizen/tizen-manifest.xml`. Every upload needs a new one. Samsung accepts three numbers, the first two up to 255 and the last up to 65535:

```xml
<manifest package="__PACKAGE__" version="1.0.1" api-version="6.0" xmlns="http://tizen.org/ns/packages">
```

### Icon and privileges

Replace the default icon, and remove the privileges that the app doesn't need. See [App_Resources › Tizen](/project-structure/app-resources#tizen-specific-resources).

## Signing

Apps are signed with the certificate profile of Tizen Studio, as during [development](/setup/tizen#creating-a-certificate). Use the same author certificate for all versions of the app, otherwise TVs refuse the update.

To use another profile for a project, set [`tizen.certificateProfile`](/configuration/nativescript#tizen-certificateprofile).

## Building the app

```bash
ns build tizen --release
```

This writes a signed package to `platforms/tizen/build/outputs/release/<ProjectName>.tpk`. Release builds can't be debugged or changed by the CLI, and don't send their console output to it. Try the package on your TV before you upload it:

```bash
ns run tizen --release
```

## Uploading the app

The CLI can't upload packages. In the [TV Seller Office](https://seller.samsungapps.com/tv):

<StepList>

1. Create the app, with .NET as its type
2. Upload the `.tpk` file. An automatic test checks it first
3. Enter the app's information. Samsung asks for icons, four screenshots of 1920x1080 pixels, and a document that describes how the app is used
4. Select the TV models and countries, and submit the app for certification

</StepList>

Only select models with Tizen 8.0 or later (2024 on), as the app doesn't start on older ones.

See Samsung's guides on [registering an app](https://developer.samsung.com/tv-seller-office/guides/applications/registering-application.html) and [entering its information](https://developer.samsung.com/tv-seller-office/guides/applications/entering-application-information.html) for all requirements.

::: warning Note
We haven't taken a NativeScript app through Samsung's certification yet. If you do, tell us how it went on [GitHub](https://github.com/NativeScript/NativeScript/issues) or [Discord](https://nativescript.org/discord).
:::
