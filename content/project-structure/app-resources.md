---
title: App_Resources
contributors:
  - rigor789
  - NathanWalker
---

The App_Resources folder contains platform-specific resources of the application (icons, configuration files, native code, etc.). An application that supports both Android and iOS would therefore contain a subfolder for each platform. Apps that target Apple TV also have a `tvOS` subfolder, see [App_Resources for tvOS](/guide/tvos#app-resources-for-tvos), and apps that target HarmonyOS have a `HarmonyOS` subfolder, see [HarmonyOS specific resources](#harmonyos-specific-resources).

This page serves as a quick reference to understand how most settings in App_Resources affect the behavior and the look of a NativeScript app.

## Android specific resources

On Android, many aspects of the default styling is controlled through various settings within the `App_Resources` folder.

Here we are showing the default look of a few elements (no custom styling applied) using the default values provided in `App_Resources`:

![Default App_Resources on Android](/assets/images/app-resources/default_app_resources_android.png)

```bash
App_Resources/
├─ Android/
│  └─ src/main/res/
│     ├─ values/      # Default Values
│     ├─ values-v21/  # Values for API 21+
│     └─ values-v29/  # Values for API 29+
└─ ... more
```

Values can be overridden on specific API levels by making the changes in the corresponding directories.

### Android app display name

- `App_Resources/Android/src/main/res/values/strings.xml`

```xml
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<resources>
  <string name="app_name">Your app name</string>
  <string name="title_activity_kimera">Your app name</string>
</resources>
```

### Adding native code to an application

See [Adding Java/Kotlin Code to an application](/guide/native-code/android)

### Setting the default color of the ActionBar

To change the default color fo the ActionBar, edit the `ns_primary` color inside `App_Resources/Android/src/main/res/values/colors.xml`:

```xml
<!-- The default color of the ActionBar -->
<color name="ns_primary">#65adf1</color>
```

![](/assets/images/app-resources/custom_action_bar_color.png)

### Setting the default color of the status bar

To change the default color of the status bar, edit the `ns_primaryDark` color inside `App_Resources/Android/src/main/res/values/colors.xml`:

:::tip Note

The color will be applied on API21+ since lower API levels do not support custom status bar colors\*.

:::

```xml
<!-- (API21+) The color of the status bar and contextual app bars; this is normally a dark version of colorPrimary. -->
<color name="ns_primaryDark">#65adf1</color>
```

![](/assets/images/app-resources/custom_status_bar_color.png)

### Setting the accent color

Various native elements have an accent color, which can be changed by setting the `ns_accent` color inside `App_Resources/Android/src/main/res/values/colors.xml`:

:::tip Note

The color will be applied on API21+ since lower API levels do not support custom accent colors.

:::

```xml
<!-- The color of UI controls such as check boxes, radio buttons, and edit text boxes. -->
<color name="ns_accent">#059669</color>
```

![](/assets/images/app-resources/custom_accent_color.png)

### Showing the app under the status bar

The status bar can be made translucent and let the app flow underneath by uncommenting `android:windowTranslucentStatus` in AppThemeBase21 and `android:paddingTop` in NativeScriptToolBarStyle in `App_Resources/Android/src/main/res/values-v21/styles.xml`:

:::tip Note

We have added `<color name="ns_primary">#65ADF1</color>` to `App_Resources/Android/src/main/res/values-v21/colors.xml` to color the ActionBar.

:::

```xml
<!-- Application theme -->
<style name="AppThemeBase21" parent="AppThemeBase">
  <!-- Uncomment this to make the app show underneath the status bar -->
  <item name="android:windowTranslucentStatus">true</item>
<!-- ... -->
</style>

<!-- ... -->

<style name="NativeScriptToolbarStyle" parent="NativeScriptToolbarStyleBase">
  <item name="android:elevation">4dp</item>

  <!-- Add padding to the ActionBar - useful when android:windowTranslucentStatus is set to true -->
  <item name="android:paddingTop">24dp</item>
</style>
```

![](/assets/images/app-resources/action_bar_under_status_bar.png)

### Changing the DatePicker to calendar mode

To change the mode of the DatePicker from the default `spinner` style, change `android:datePickerMode` in `App_Resources/Android/src/main/res/values-v21/styles.xml`:

```xml
<!-- Default style for DatePicker - in spinner mode -->
<style name="SpinnerDatePicker" parent="android:Widget.Material.Light.DatePicker">
  <!-- set the default mode for the date picker (supported values: spinner, calendar)  -->
  <item name="android:datePickerMode">calendar</item>
</style>
```

![](/assets/images/app-resources/date_picker_calendar_mode.png)

### Changing the TimePicker to clock mode

To change the mode of the TimePicker from the default `spinner` style, change `android:datePickerMode` in `App_Resources/Android/src/main/res/values-v21/styles.xml`:

```xml
<!-- Default style for TimePicker - in spinner mode -->
<style name="SpinnerTimePicker" parent="android:Widget.Material.Light.TimePicker">
  <!-- set the default mode for the time picker (supported values: spinner, clock)  -->
  <item name="android:timePickerMode">clock</item>
</style>
```

![](/assets/images/app-resources/time_picker_clock_mode.png)

### Enabling force Dark Mode

On API29+ apps can opt-in to a default Dark Mode when the system is set to use Dark Mode. This is turned off by default as it can lead to visual issues, since the automatic conversion may not display correctly in all cases.

To opt-in, change the `android:forceDarkAllowed` value to `true` in `App_Resources/Android/src/main/res/values-v29/styles.xml`:

```xml
<!--
  Disable forced dark mode on newer devices.
  Enabling this will make your app appear in dark-mode,
  but the way the app is converted may lead to visual issues
-->
<item name="android:forceDarkAllowed">true</item>
```

:::tip Note

If you enable `android:forceDarkAllowed` make sure you check if all the screens of you app look correct in the forced Dark Mode.

:::

![](/assets/images/app-resources/android_force_dark_mode.png)

## iOS specific resources

Most things on iOS are controlled directly through the app's template code however you can change the status bar style between dark (black text) or light (white text) by adding the following to your app's App_Resources/iOS/ Info.plist:

- Use white text on dark background:

```xml
<key>UIStatusBarStyle</key>
<string>UIStatusBarStyleLightContent</string>
<key>UIViewControllerBasedStatusBarAppearance</key>
<false/>
```

- Use black text on light background:

```xml
<key>UIStatusBarStyle</key>
<string>UIStatusBarStyleDarkContent</string>
<key>UIViewControllerBasedStatusBarAppearance</key>
<false/>
```

### iOS app display name

```xml
<key>CFBundleDisplayName</key>
<string>Your app name</string>
<key>CFBundleName</key>
<string>Your app name</string>
```

### Adding custom entitlements

You can add custom entitlements to the `App_Resources/iOS/app.entitlements`

For a list of available entitlements refer to [Apple's Entitlements documentation](https://developer.apple.com/documentation/bundleresources/entitlements?language=objc)

### Adding ObjectiveC/Swift Code to an application

See [Adding ObjectiveC/Swift Code to an application](/guide/native-code/ios).

## HarmonyOS specific resources

::: warning Experimental
The HarmonyOS platform is experimental. See [Developing for HarmonyOS](/guide/harmonyos/).
:::

```
App_Resources/
├─ HarmonyOS/
│  ├─ AppScope/
│  │  ├─ app.json5               # version, vendor, icon and name of the app
│  │  └─ resources/base/media/icon.png
│  ├─ entry/src/main/
│  │  ├─ module.json5            # device types, permissions, links
│  │  ├─ ets/                    # optional, your own ArkTS code
│  │  └─ resources/base/
│  │     ├─ element/color.json   # color of the launch screen
│  │     └─ media/icon.png       # icon in the launcher and on the launch screen
│  ├─ signing.json5              # optional, signs the app
│  ├─ native-api-usage.json      # optional, metadata filtering rules
│  └─ src/, libs/, native.json, CMakeLists.txt  # optional, C/C++ code
└─ ... more
```

If the project doesn't have an `App_Resources/HarmonyOS` folder, the CLI adds the default one the first time you prepare the app for HarmonyOS.

The files in `AppScope` and `entry` are copied over the DevEco Studio project in `platforms/harmonyos`, so you can also add other files of such a project here. For all their options, see Huawei's documentation of [app.json5](https://developer.huawei.com/consumer/en/doc/harmonyos-guides/app-configuration-file) and [module.json5](https://developer.huawei.com/consumer/en/doc/harmonyos-guides/module-configuration-file).

### HarmonyOS app version

Set `versionCode` and `versionName` in `AppScope/app.json5`. Leave out `bundleName`, the CLI sets it from the app's [`id`](/configuration/nativescript#id) or [`harmonyos.id`](/configuration/nativescript#harmonyos-id).

### HarmonyOS app display name

The app is named after the project. To use another name, create these two files:

::: code-group

```json [AppScope/resources/base/element/string.json]
{
  "string": [{ "name": "app_name", "value": "My App" }]
}
```

```json [entry/src/main/resources/base/element/string.json]
{
  "string": [{ "name": "ability_label", "value": "My App" }]
}
```

:::

`app_name` is the name in the system's settings, `ability_label` is the one in the launcher.

### Permissions

List the permissions your app needs in `requestPermissions` in `entry/src/main/module.json5`. The default file has `ohos.permission.INTERNET`. For example, to use `Connectivity` from `@nativescript/core`:

```jsonc
{
  "module": {
    // ...
    "requestPermissions": [
      { "name": "ohos.permission.INTERNET" },
      { "name": "ohos.permission.GET_NETWORK_INFO" },
    ],
  },
}
```

The system grants [some permissions](https://developer.huawei.com/consumer/en/doc/harmonyos-guides/permissions-for-all) when the app is installed. For others, such as the camera, the app also has to [ask the user](/guide/harmonyos/#permissions), and the declaration needs a `reason` and a `usedScene`. See [Declaring Permissions](https://developer.huawei.com/consumer/en/doc/harmonyos-guides/declare-permissions).

### Images

Images in `entry/src/main/resources/base/media/` can be used with `res://` URLs. For example, `res://logo` shows `logo.png`.

### Adding native code to a HarmonyOS application

See [Adding HarmonyOS native code](/guide/native-code/harmonyos).
