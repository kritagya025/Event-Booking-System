package com.kritagya.event_booking_system.mapper;

import com.kritagya.event_booking_system.dto.CouponRequestDTO;
import com.kritagya.event_booking_system.dto.CouponResponseDTO;
import com.kritagya.event_booking_system.entity.Coupon;
import com.kritagya.event_booking_system.enums.DiscountType;

public final class CouponMapper {

    private CouponMapper() {
    }

    public static Coupon toEntity(final CouponRequestDTO request, final DiscountType discountType) {
        return new Coupon(
                request.getCode().toUpperCase(),
                discountType,
                request.getDiscountValue(),
                request.getExpiryDate(),
                request.getUsageLimit(),
                request.getMinBookingAmount()
        );
    }

    public static CouponResponseDTO toDTO(final Coupon coupon) {
        return new CouponResponseDTO(
                coupon.getId(),
                coupon.getCode(),
                coupon.getDiscountType().name(),
                coupon.getDiscountValue(),
                coupon.getExpiryDate(),
                coupon.getUsageLimit(),
                coupon.getUsedCount(),
                coupon.getMinBookingAmount(),
                coupon.isActive()
        );
    }
}
