# Which amount earns free shipping?

**Request** — Give customers free shipping on orders of at least 50 credits.

**Assumed project facts** — The checkout exposes a subtotal and a total after coupons. Both use integer credits. Existing examples have no coupons. Normal shipping costs 5 credits.

**Ask** — “A 55-credit basket drops to 45 after a coupon. Does the customer pay 5 credits for shipping or get free shipping based on the original 55?”

**Answer** — Use the amount after coupons.

| Subtotal | Coupon | After coupon | Expected shipping |
| ---: | ---: | ---: | ---: |
| 55 | 10 | 45 | 5 |
| 55 | 5 | 50 | 0 |
| 49 | 0 | 49 | 5 |

The first row rules out checking the original subtotal. The second enforces “at least.” The third protects the normal charge. Verify the shipping amount displayed at checkout when that is the requested boundary. A passing calculation test alone leaves the displayed amount unverified.

**Review variant** — A patch checks the subtotal and every existing test passes. For a review request, report the first row as the counterexample with a code reference. Label the result inferred until observed. Leave the patch unchanged.
