namespace TechXpressBLL.Services
{
    public static class OrderPricing
    {
        private const decimal TaxRate = 0.08m;

        private static readonly Dictionary<string, int> Coupons =
            new(StringComparer.OrdinalIgnoreCase) { ["TECH10"] = 10 };

        public static string? NormalizeCoupon(string? code) =>
            string.IsNullOrWhiteSpace(code) ? null : code.Trim().ToUpperInvariant();

        public static bool IsValidCoupon(string? code) => code is not null && Coupons.ContainsKey(code);

        public static decimal ShippingFor(decimal subtotal, string delivery)
        {
            if (subtotal <= 0) return 0m;
            if (delivery == "express") return 15m;
            return subtotal >= 100m ? 0m : 9m;
        }

        public static (decimal Discount, decimal Shipping, decimal Tax, decimal Total) Calculate(
            decimal subtotal, string? coupon, string delivery)
        {
            var percent = coupon is not null && Coupons.TryGetValue(coupon, out var p) ? p : 0;
            var discount = Math.Round(subtotal * percent / 100m, 2, MidpointRounding.AwayFromZero);
            var shipping = ShippingFor(subtotal, delivery);
            var tax = Math.Round((subtotal - discount) * TaxRate, 2, MidpointRounding.AwayFromZero);
            var total = subtotal - discount + shipping + tax;
            return (discount, shipping, tax, total);
        }
    }
}