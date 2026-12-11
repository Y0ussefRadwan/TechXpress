using TechXpressBLL.Services;
using Xunit;

namespace TechXpressTests
{
    public class OrderPricingTests
    {
        // ---------- NormalizeCoupon ----------
        [Theory]
        [InlineData(null, null)]
        [InlineData("", null)]
        [InlineData("   ", null)]
        [InlineData("TECH10", "TECH10")]
        [InlineData("  tech10  ", "TECH10")]
        public void NormalizeCoupon_TrimsAndUppercases(string? input, string? expected)
            => Assert.Equal(expected, OrderPricing.NormalizeCoupon(input));

        // ---------- IsValidCoupon ----------
        [Theory]
        [InlineData("TECH10", true)]
        [InlineData("tech10", true)]
        [InlineData("BAD", false)]
        [InlineData(null, false)]
        public void IsValidCoupon_OnlyTech10IsValid(string? code, bool expected)
            => Assert.Equal(expected, OrderPricing.IsValidCoupon(code));

        // ---------- ShippingFor ----------
        [Theory]
        [InlineData(0, "standard", 0)]        // سلة فاضية
        [InlineData(50, "standard", 9)]
        [InlineData(99.99, "standard", 9)]    // تحت الحد بقرش
        [InlineData(100, "standard", 0)]      // على الحد بالظبط: مجاني
        [InlineData(500, "standard", 0)]
        [InlineData(50, "express", 15)]
        [InlineData(500, "express", 15)]      // Express عمره ما بيبقى مجاني
        [InlineData(50, "foo", 9)]            // قيمة غير معروفة تتعامل كـ Standard
        public void ShippingFor_FollowsRules(double subtotal, string delivery, double expected)
            => Assert.Equal((decimal)expected, OrderPricing.ShippingFor((decimal)subtotal, delivery));

        // ---------- Calculate ----------
        [Fact]
        public void Calculate_NoCoupon_Standard_Under100()
        {
            var (discount, shipping, tax, total) = OrderPricing.Calculate(50m, null, "standard");
            Assert.Equal(0m, discount);
            Assert.Equal(9m, shipping);
            Assert.Equal(4.00m, tax);
            Assert.Equal(63.00m, total);
        }

        [Fact]
        public void Calculate_NoCoupon_Standard_At100_FreeShipping()
        {
            var (discount, shipping, tax, total) = OrderPricing.Calculate(100m, null, "standard");
            Assert.Equal(0m, discount);
            Assert.Equal(0m, shipping);
            Assert.Equal(8.00m, tax);
            Assert.Equal(108.00m, total);
        }

        [Fact]
        public void Calculate_Tech10_DiscountsBeforeTax_ShippingBasedOnSubtotal()
        {
            // الشحن بيتحسب على الـ subtotal قبل الخصم، والضريبة بعد الخصم
            var (discount, shipping, tax, total) = OrderPricing.Calculate(100m, "TECH10", "standard");
            Assert.Equal(10.00m, discount);
            Assert.Equal(0m, shipping);
            Assert.Equal(7.20m, tax);
            Assert.Equal(97.20m, total);
        }

        [Fact]
        public void Calculate_Express_Under100()
        {
            var (discount, shipping, tax, total) = OrderPricing.Calculate(50m, null, "express");
            Assert.Equal(0m, discount);
            Assert.Equal(15m, shipping);
            Assert.Equal(4.00m, tax);
            Assert.Equal(69.00m, total);
        }

        [Fact]
        public void Calculate_UnknownCoupon_GivesNoDiscount()
        {
            var (discount, _, _, total) = OrderPricing.Calculate(50m, "BAD", "standard");
            Assert.Equal(0m, discount);
            Assert.Equal(63.00m, total);
        }

        [Fact]
        public void Calculate_EmptyCart_IsAllZero()
        {
            var (discount, shipping, tax, total) = OrderPricing.Calculate(0m, null, "standard");
            Assert.Equal(0m, discount);
            Assert.Equal(0m, shipping);
            Assert.Equal(0m, tax);
            Assert.Equal(0m, total);
        }

        [Fact]
        public void Calculate_RoundsHalfAwayFromZero()
        {
            // subtotal 10.05: خصم 1.005 -> 1.01 ، الضريبة (10.05-1.01)*0.08 = 0.7232 -> 0.72
            var (discount, shipping, tax, total) = OrderPricing.Calculate(10.05m, "TECH10", "standard");
            Assert.Equal(1.01m, discount);
            Assert.Equal(9m, shipping);
            Assert.Equal(0.72m, tax);
            Assert.Equal(18.76m, total);
        }
    }
}
