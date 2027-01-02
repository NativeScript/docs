---
title: Troubleshooting
description: Common issues and solutions
contributors:
  - Ombuweb
  - rigor789
  - NathanWalker
---

## Useful tips

### Deleting XCode DerivedData

XCode caches build data inside a folder called `DerivedData` - occasionally it can get corrupted due to a bad build, and subsequent builds can fail until the cached artifacts are cleared.

[Learn more in this guide to delete DerivedData](https://programmingwithswift.com/delete-derived-data-xcode/)

### Stopping the ADB server

<abbr title="Android Debug Bridge">adb</abbr> can sometimes get stuck in an unresponsive state. In these cases, you can force restart the adb server by running:

```bash
adb kill-server
```

## Common issues

### Cocoapods Environment setup: CocoaPods is not installed or is not configured properly

```bash
WARNING: CocoaPods is not installed or is not configured properly. 
 You will not be able to build your projects for iOS if they contain plugin with CocoaPod file.
To be able to build such projects, verify that you have installed CocoaPods (sudo gem install cocoapods).
```

Cocoapods can be installed in system directories or via [homebrew](https://brew.sh/). Depending on which your system may already have them setup can lead to common issues in how Cocoapods are detected.

You can try running the following safely:

```bash
pod cache clean -all
pod deintegrate
rm -rf "${HOME}/Library/Caches/CocoaPods"

brew install cocoapods
```

You can then confirm your Cocoapods installed properly and have the version you expect by running:

```bash
pod --version
```

You could then try running `ns doctor` again.

### XCode 14: xcodebuild failed with exit code 65

```bash
error: Signing for "XXX-YYY" requires a development team.
Select a development team in the Signing & Capabilities editor. (in target 'XXX-YYY' from project 'Pods')

<...>
note: Run script build phase 'NativeScript PreBuild' will be run during every build because the option to
run the script phase "Based on dependency analysis" is unchecked. (in target 'XXX' from project 'XXX')
<...>

** BUILD FAILED **

Unable to apply changes on device: XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXX.
Error is: Command xcodebuild failed with exit code 65.
```

::: warning :orange_circle: Possible Solution

The most likely issue is a missing `DEVELOPMENT_TEAM` for some Pods. The workaround is to put the following in `App_Resources/iOS/Podfile` (create one if your project doesn't have it already):

```ruby
post_install do |installer|
  installer.pods_project.targets.each do |target|
    target.build_configurations.each do |config|
      # either set the DEVELOPMENT_TEAM explicitly
      config.build_settings['DEVELOPMENT_TEAM'] = '<TEAM_ID>'
      # or disable code signing
      config.build_settings['CODE_SIGNING_ALLOWED'] = 'NO'
    end
  end
end
```

Replacing `<TEAM_ID>` with your actual team id.

:::

### CocoaPods could not find compatible versions for pod

```
CocoaPods could not find compatible versions for pod "SDWebImage":
  In Podfile:
    SDWebImage (~> 5.13.2)
```

::: tip :green_circle: Common Solution

CocoaPods are like npm packages but for iOS libraries (it’s their own npm registry if you will). Your local Cocoapods cache (usually located in `~/.cocoapods`) keeps a Spec list reference that can become outdated and needs to be manually updated with the following command:

```bash
pod repo update
```

In case this doesn't resolve the issue, you can often [delete the XCode DerivedData](#delete-xcode-deriveddata).

:::

### CocoaPods could not find compatible versions for pod - higher minimum deployment target

```
[!] CocoaPods could not find compatible versions for pod "FBSDKCoreKit":
  In Podfile:
    FBSDKCoreKit (~> 13.1.0)

Specs satisfying the `FBSDKCoreKit (~> 13.1.0)` dependency were found, but they required a higher minimum deployment target.
```

::: tip :green_circle: Common Solution

<!-- @include: ./parts/troubleshooting-increase-deployment-target.md -->

:::

### dyld: Symbol not found

```
dyld: Symbol not found: __ZNSt3__115basic_stringbufIcNS_11char_traitsIcEENS_9allocatorIcEEE3strERKNS_12basic_stringIcS2_S4_EE
  Referenced from: /path/to/app/platforms/ios/internal/metadata-generator-x86_64/bin/./objc-metadata-generator (which was built for Mac OS X 12.0)
  Expected in: /usr/lib/libc++.1.dylib
```

::: warning :orange_circle: Possible Solution

This can happen when a library uses a symbol not avaialble in the current deployment target.

<!-- @include: ./parts/troubleshooting-increase-deployment-target.md -->

:::

### Unable to apply changes on device

```
Installing on device XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXX...
Unable to apply changes on device: XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXX.
Error is: Failed to install /path/to/appname/platforms/ios/build/Debug-iphoneos/appname.ipa
on device with identifier XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXX. Error is: Could not install application.
```

::: warning :orange_circle: Possible Solution

Open the project in XCode (`platforms/ios/<appname>.xcworkspace`) and then select the project name in the left file tree. You should see **General**, **Signing & Capabilities** and other tabs in the middle. Select your device as the run target in the top bar, then select **Signing & Capabilities** and select an appropriate team, and if necessary press the **Register Device** button in the Profiles list.

Once the device is registered, you can exit XCode, and running the app from the NativeScript CLI should work as expected.

:::

### EMFILE: too many open files 'FILE_PATH'

```
Webpack compilation complete. Watching for file changes.
Watchpack Error (watcher): Error: EMFILE: too many open files 'FILE_PATH'
Watchpack Error (watcher): Error: EMFILE: too many open files 'FILE_PATH'
Watchpack Error (watcher): Error: EMFILE: too many open files 'FILE_PATH' <-- This repeats many times
```

::: warning :orange_circle: Possible Solution

Add the following lines to your shell profile, usually `~/.zshrc`, or if you are using `bash` then `~/.bash_profile` or `~/.bashrc` config file:

```bash
export NODE_OPTIONS="--max-old-space-size=4096"
```

Reload your shell (eg, `source ~/.zshrc`) or open a new terminal window and try running again.

**Note**: you can increase this number further, but keep in mind the maximum value depends on the available system memory.

:::

### error TS2611: 'xxx' is defined as a property in class 'Y', but is overridden here in 'Z' as an accessor

```
ERROR: node_modules/@nativescript/core/ui/proxy-view-container/index.d.ts:10:9
error TS2611: 'ios' is defined as a property in class 'LayoutBase',
but is overridden here in 'ProxyViewContainer' as an accessor.

10 get ios(): any;
~~~

node_modules/@nativescript/core/ui/proxy-view-container/index.d.ts:11:9
error TS2611: 'android' is defined as a property in class 'LayoutBase',
but is overridden here in 'ProxyViewContainer' as an accessor.

11 get android(): any;
```

::: tip :green_circle: Common Solution

The above can be ignored by adding the following to your `tsconfig.json`:

```json
"skipDefaultLibCheck": true,
"skipLibCheck": true,
```

<!--  -->

:::

## Samsung TVs

::: warning Experimental
The Tizen platform is experimental. See [Developing for Samsung TVs](/guide/tizen/).
:::

### Tizen Studio can't be found

Install [Tizen Studio](/setup/tizen#installing-tizen-studio). If it isn't in its default folder, set the `TIZEN_STUDIO` environment variable.

### The TV isn't listed

- The TV only accepts the computer whose IP address was entered when Developer mode was turned on. Check that it's still your computer's address.
- After the TV was off, connect again with `sdb connect <ip address of the TV>`, or set `NS_TIZEN_TV`.
- TVs in standby don't answer.

### The app can't be installed

The TV refuses apps whose certificate doesn't list it, and updates that are signed with another author certificate. Check that the [certificate profile](/setup/tizen#creating-a-certificate) has the TV's DUID. To change the author certificate, remove the app from the TV first. This also deletes its data.

### The TV is too old

The CLI stops when a TV has a Tizen version before 8.0. Such TVs install the app and say that it started, but it never does.

### Permission Denied

The API needs a privilege that isn't in `tizen-manifest.xml`. The error has its name. See [Privileges](/project-structure/app-resources#privileges).

### A C function is not defined

Check that the function's header is in the [`include` folder](/guide/native-code/tizen#using-c-libraries). Tizen's own C API isn't available, use its .NET API instead.

### Dates and numbers are formatted in English

Install `@nativescript/tizen-icu`, see [Languages](/guide/tizen/#languages).
