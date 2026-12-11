# TechXpress: Manual Test Results (Cart / Orders / Payments)

**Tester:** إسلام  |  **Date:** 2026-12-08  |  **Branch:** feature/admin-orders-and-tests  |  **Last commit:** c343852
**Automated:** 24 xUnit tests for OrderPricing: 24 passed, 0 failed.

Legend: **Pass** = شُوهد الناتج (صورة أو أرقام SQL). **Reported** = اتجرّب لكن الناتج ما اتسجّلش بصورة.

## 1) Transaction Rollback / Stock Failure

المنتجين: 1610 (Monster × 1) و1181 (HP × 2). مخزون كل منهم 50، وبعدين اتخفّض 1181 لـ 1. Orders = 8 وPayments = 8 قبل التجربة.

| # | Step | Expected | Actual | Result |
|---|------|----------|--------|--------|
| 1.1 | ضيف المنتجين للسلة | السلة فيها المنتجين | Subtotal 737.99، Total 797.03 | Pass |
| 1.2 | خفّض مخزون 1181 لـ 1 | تم | 1181 = 1 | Pass |
| 1.3 | `POST /api/orders/checkout` (Cash) | 409 ومفيش Order | 409 "Some items are unavailable or out of stock" | Pass |
| 1.4 | مخزون المنتجين | لم يتغير | 1181 = 1، 1610 = 50 | Pass |
| 1.5 | عدد Orders وPayments | لم يتغير | 8 و8 | Pass |
| 1.6 | السلة بعد الرفض | المنتجين لسه فيها | لسه فيها (Monster × 1، HP × 2) | Pass |

**ملاحظة:** الـ 409 جه من فحص `cart.CanCheckout` اللي بيحصل قبل بداية الـ Transaction. الـ Rollback جوه الـ Transaction نفسه (خصم المنتج الأول ثم فشل التاني) بيحتاج إن المخزون يخلص في الفترة القصيرة بين الفحص والخصم (race condition)، وده ما اتجرّبش يدوي. الكود بيعتمد إن الخروج من الـ Transaction بدون `CommitAsync` يعمل Rollback.
**Cleanup:** مخزون 1181 رجع 50.

## 2) الصلاحيات

| # | Step | Expected | Actual | Result |
|---|------|----------|--------|--------|
| 2.1 | مستخدم يفتح طلب مستخدم تاني `GET /api/orders/6` | 404 | 404 | Pass |
| 2.2 | مستخدم يلغي طلب مستخدم تاني `POST /api/orders/6/cancel` | 404 | 404 | Pass |
| 2.3 | Admin يعمل Checkout | 403 | 403 | Pass |
| 2.4 | Customer يفتح `/api/admin/orders` | 403 | 403 | Pass |
| 2.5 | من غير دخول `/api/admin/orders` | 401 | 401 | Pass |
| 2.6 | من غير دخول `/api/orders` | 401 | 401 | Pass |

## 3) فشل الدفع

| # | Step | Expected | Actual | Result |
|---|------|----------|--------|--------|
| 3.1 | سجّل الأرقام وضيف المنتجين للسلة | Orders 8، Payments 8، مخزون 50 | مطابق | Pass |
| 3.2 | Checkout بكارت 4000000000000002 | رسالة رفض الدفع | "Payment failed. Please check your card or try another one." | Pass |
| 3.3 | مخزون المنتجين | لم يتغير | 50 و50 | Pass |
| 3.4 | عدد Orders وPayments | لم يزد | 8 و8 | Pass |
| 3.5 | السلة | لسه فيها المنتجين | الملخص لسه فيه HP × 2 | Pass |
| 3.6 | كارت 4242 | Order Processing، Payment Paid | اتجرّب في جلسة سابقة، بدون صورة | Reported |
| 3.7 | Cash | Payment Pending | Order 8 كان Cash، الدفع اتحوّل Cancelled بعد الإلغاء | Reported |

**ملاحظة:** رفض الكارت بيحصل في المتصفح، ورقم الكارت ما بيتبعتش للسيرفر. الاختبار بيثبت إن الطلب المرفوض ما بيدخلش الداتابيز.

## 4) Admin Order Status

| # | Step | Expected | Actual | Result |
|---|------|----------|--------|--------|
| 4.1 | Processing -> Delivered مباشرة | 409 | 409 cannot become Delivered | Pass |
| 4.2 | حالة غلط (Foo) | 400 | 400 | Pass |
| 4.3 | Processing -> Shipped | 204 | اتجرّب، بدون صورة | Reported |
| 4.4 | Shipped -> Cancelled | 409 | اتجرّب، بدون صورة | Reported |
| 4.5 | Shipped -> Delivered (Cash) | 204 والدفع Paid | الطلب 6: Delivered والدفع Paid | Pass |
| 4.6 | Cancel من Processing | المخزون يرجع، الدفع Cancelled | الطلب 7: Cancelled ودفعه Cancelled. الطلب 8 (منتج 1181): مخزون 49 رجع 50 | Pass |
| 4.7 | Customer يلغي طلبه | المخزون يرجع | اتجرّب في جلسة سابقة، بدون صورة | Reported |

## Known issues (مش بتكسر حاجة)

- ضغطتين Cancel بسرعة ممكن نظرياً يرجّعوا المخزون مرتين (محتاج Concurrency Token).
- جدول Orders في الـ ERD مفيهوش أعمدة للشحن والضريبة والخصم، فصفحة "طلباتي" بتعرض الإجمالي بس. التفصيلة بتظهر وقت الشراء.
- الدفع بيتكتب جوه `OrderService` في نفس الـ Transaction (مفيش `IPaymentService` منفصل).
- `AdminOrderPageDto` معمول بدل `PagedResult` بتاع زياد.
- صفحة Sign In بتطلّع `jQuery is not defined` (ترتيب السكريبتات، من شغل يوسف).
- `TechXpressPL.csproj.user` اترفع بالغلط.
