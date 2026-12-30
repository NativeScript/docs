---
title: Best Practices with iOS and NativeScript
contributors:
  - NathanWalker
  - rigor789
---

## Delegates, delegates, DELEGATES!!

**Always** retain custom delegate implementations that you use in a your own custom iOS classes. Not doing so can cause your delegate to get garbage collected early and functionality not working as expected.

For example:

- **BAD**

```ts
let applePayController: PKPaymentAuthorizationViewController

applePayController =
  PKPaymentAuthorizationViewController.alloc().initWithPaymentRequest(
    paymentRequest,
  )
applePayController.delegate =
  new PKPaymentAuthorizationViewControllerDelegateImpl({
    owner: new WeakRef(this),
  })
```

- **GOOD**

```ts
let applePayController: PKPaymentAuthorizationViewController
let applePayControllerDelegate: PKPaymentAuthorizationViewControllerDelegateImpl

applePayController =
  PKPaymentAuthorizationViewController.alloc().initWithPaymentRequest(
    paymentRequest,
  )
applePayControllerDelegate =
  new PKPaymentAuthorizationViewControllerDelegateImpl({
    owner: new WeakRef(this),
  })
applePayController.delegate = applePayControllerDelegate
```

`delegate` properties are usually weak: Objective-C doesn't retain the delegate, so only your reference keeps it alive. For how to write a delegate class that takes its owner as a constructor option, see [Conforming to Objective-C/Swift protocols](/guide/extending-classes-and-conforming-to-protocols-ios#conforming-to-objective-c-swift-protocols).
