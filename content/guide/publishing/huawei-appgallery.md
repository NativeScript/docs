---
title: Publishing to Huawei AppGallery
description: Build and sign release packages of NativeScript HarmonyOS apps.
category: Publishing
categoryLink: /guide/publishing/
prev: /guide/publishing/
next: false
contributors:
  - triniwiz
breadcrumbs:
  - name: 'Publishing'
    href: '/guide/publishing/'
  - name: 'Publishing to Huawei AppGallery'
---

::: warning Experimental
The HarmonyOS platform is experimental. See [Developing for HarmonyOS](/guide/harmonyos/).
:::

HarmonyOS apps are published in AppGallery through [AppGallery Connect](https://developer.huawei.com/consumer/en/service/josp/agc/index.html). You need a verified Huawei developer account.

## Preparing the app

### Bundle name

The bundle name identifies the app in AppGallery, and can't be changed after publishing. It's your app [`id`](/configuration/nativescript#id), or [`harmonyos.id`](/configuration/nativescript#harmonyos-id).

### Version

Set the version in `App_Resources/HarmonyOS/AppScope/app.json5`. Every upload needs a higher `versionCode`:

```jsonc
{
  "app": {
    "versionCode": 2,
    "versionName": "1.0.1",
    // ...
  },
}
```

### Icon, name and permissions

Replace the default icons, and check the app's name, device types and permissions. See [App_Resources › HarmonyOS](/project-structure/app-resources#harmonyos-specific-resources).

## Signing

Packages for AppGallery are signed with a release certificate and a release profile, not with the signature that DevEco Studio generates for development:

<StepList>

1. In DevEco Studio, create a key store and a certificate request with **Build › Generate Key and CSR**
2. In AppGallery Connect, create the app with the same bundle name, then use the request to create a release certificate, and create a release profile for the app
3. Open `platforms/harmonyos` in DevEco Studio, and enter the key store, the certificate and the profile in **File › Project Structure › Signing Configs**, with **Automatically generate signature** turned off
4. Copy the entry DevEco Studio added to `signingConfigs` in `platforms/harmonyos/build-profile.json5` to `App_Resources/HarmonyOS/signing.json5`

</StepList>

```jsonc
// App_Resources/HarmonyOS/signing.json5
{
  "name": "default",
  "type": "HarmonyOS",
  "material": {
    "storeFile": "/path/to/release.p12",
    "storePassword": "...",
    "keyAlias": "...",
    "keyPassword": "...",
    "signAlg": "SHA256withECDSA",
    "profile": "/path/to/release.p7b",
    "certpath": "/path/to/release.cer",
  },
}
```

The last step is optional, but the CLI otherwise only knows the signature until the `platforms` folder is removed.

::: warning Note
`signing.json5` is used for debug builds too, and devices don't install packages signed for AppGallery directly. Add the file only for release builds, for example on CI. Don't commit it, or the files it refers to.
:::

## Building the app

```bash
ns build harmonyos --release
```

This writes two packages to `platforms/harmonyos/build/outputs/release`:

- `<ProjectName>.app`, the package to upload to AppGallery Connect
- `<ProjectName>.hap`, the app itself, which can be installed on a device when its signature allows it

The CLI prints a warning when a package isn't signed.

Release builds don't include the debugger. With V8, the app keeps the compiled code of its scripts after the first launch, so later launches are faster.

The package contains the `arm64` libraries, which is what devices use. `--arch x64` makes a package for DevEco Studio's emulator on Intel and AMD computers.

## Uploading the app

The CLI can't upload packages. Upload the `.app` file in [AppGallery Connect](https://developer.huawei.com/consumer/en/service/josp/agc/index.html), and submit it for review there.
