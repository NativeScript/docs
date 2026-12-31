---
title: Extending ArkTS classes
description: Extend ArkTS classes from JavaScript, draw custom ArkUI views and use them in NativeScript.
contributors:
  - triniwiz
---

::: warning Experimental
The HarmonyOS platform is experimental. See [Developing for HarmonyOS](/guide/harmonyos/).
:::

On HarmonyOS, a JavaScript class can extend an ArkTS class: one of the system's, or one from [your own ArkTS code](/guide/native-code/harmonyos#adding-arkts-code). It's an ordinary `class`, there is no decorator to add:

```ts
import { util } from '@kit.ArkTS'

class Names extends util.LRUCache {
  constructor() {
    super(4)
  }

  // called by ArkTS when there is no value for the key
  createDefault(key) {
    return `made ${key}`
  }
}

new Names().get('one') // 'made one'
```

- Methods and accessors override those of the ArkTS class, for ArkTS callers too. `super` calls the original.
- Fields, private `#fields` and static members work as usual, and a class can be extended further.
- ArkTS can construct the class itself when you pass it one.
- ArkTS sees all methods of an instance, but only those fields that the ArkTS class declares.

::: tip
Reading and writing a public field of these instances is slower than on ordinary objects, as it may belong to ArkTS. Private `#fields` aren't affected.
:::

ArkTS interfaces need no class. Pass a plain object with the methods.

## Custom views

To draw a view yourself, extend ArkUI's [`FrameNode`](https://developer.huawei.com/consumer/en/doc/harmonyos-references/js-apis-arkui-framenode), and return its native handle from the `createNativeView()` of a NativeScript view:

```ts
import { View } from '@nativescript/core'
import { host, withHandle } from 'ns:arkts'
import { FrameNode } from '@kit.ArkUI'
import { drawing } from '@kit.ArkGraphics2D'

class DotNode extends FrameNode {
  onDraw(context) {
    const { width, height } = context.sizeInPixel
    const brush = new drawing.Brush()
    brush.setColor({ alpha: 255, red: 10, green: 89, blue: 247 })
    context.canvas.attachBrush(brush)
    context.canvas.drawCircle(
      width / 2,
      height / 2,
      Math.min(width, height) / 2,
    )
    context.canvas.detachBrush()
  }
}

export class Dot extends View {
  private node: DotNode

  createNativeView() {
    this.node = new DotNode(host.uiContext)
    const handle = new interop.Reference(interop.types.pointer, null)
    withHandle(this.node, (env, value) =>
      OH_ArkUI_GetNodeHandleFromNapiValue(env, value, handle),
    )
    return handle.value
  }

  disposeNativeView() {
    super.disposeNativeView()
    this.node.dispose()
  }
}
```

`Dot` is then a view like any other, with a size, margins and gestures. Call `this.node.invalidate()` to draw it again.

A `@Component struct` can't be extended or created from JavaScript. Wrap it in a `BuilderNode` in [an ArkTS file](/guide/native-code/harmonyos#adding-arkts-code), and use the `FrameNode` of the builder the same way.

## Lifetime

An instance of such a class lives in two engines, and the garbage collector of one doesn't see the references of the other:

- Until ArkTS is given the instance (as an argument, a return value or a property), it is collected like any other object.
- From then on it is kept, because ArkTS may still hold it.

To let it go, call its `dispose()` method. ArkUI's nodes have one, and `disposeTree()` includes their children. Your own ArkTS classes get the same behavior by having a `dispose()` method. For any other object, use `release()`:

```ts
import { release } from 'ns:arkts'

release(instance)
```

ArkTS shouldn't use the instance after that.

::: warning Note
When ArkTS holds an instance that it was never given, for example because the constructor of the base class stored `this`, the JavaScript part can be collected. ArkTS then gets an error when it calls one of the overrides. Keep a reference to such instances in JavaScript.
:::
