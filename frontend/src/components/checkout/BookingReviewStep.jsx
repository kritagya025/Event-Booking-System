import React from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { formatPrice } from '../../services/currency';
import { CINEMA_CONCESSIONS } from '../../utils/seatUtils';

export default function BookingReviewStep({
  event,
  isCinema,
  selectedShowtime,
  selectedSeats,
  selectedSnacks,
  snacksTotal,
  subtotal,
  onUpdateSnack,
  couponCode,
  setCouponCode,
  validatingCoupon,
  discountInfo,
  onApplyCoupon,
  onBack,
  onNext,
}) {
  const seatsTotal = selectedSeats.reduce((sum, s) => sum + (s.price || event.ticketPrice || 0), 0);

  return (
    <div className="space-y-4">
      <div className="bg-[#f7f7f7] border border-[#e5e7eb] rounded-2xl p-5">
        <span className="text-xs font-bold uppercase tracking-wider text-[#6b7280] block mb-3">
          Ticket Order Summary
        </span>
        <div className="space-y-2 text-xs text-[#111111]">
          <div className="flex justify-between">
            <span className="text-[#6b7280]">Event:</span>
            <strong className="text-[#111111]">{event.name}</strong>
          </div>
          {isCinema && (
            <div className="flex justify-between text-[#0000ee] font-medium">
              <span>Auditorium & Showtime:</span>
              <strong>Screen 01 · {selectedShowtime}</strong>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#6b7280]">Date & Time:</span>
            <span>{event.eventDate} @ {isCinema ? selectedShowtime : event.startTime}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6b7280]">Selected Seats:</span>
            <span className="text-[#0000ee] font-bold">
              {selectedSeats.length > 0 ? selectedSeats.map((s) => s.seatNumber).join(', ') : 'General Admission (1 Ticket)'}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-[#e5e7eb] text-xs">
            <span className="text-[#6b7280]">Seats Subtotal:</span>
            <strong>{formatPrice(seatsTotal, event.currency)}</strong>
          </div>
          {isCinema && snacksTotal > 0 && (
            <div className="flex justify-between text-xs text-[#0000ee]">
              <span>Concessions & Snacks:</span>
              <strong>+{formatPrice(snacksTotal, event.currency)}</strong>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-[#e5e7eb] text-sm font-semibold">
            <span>Order Subtotal:</span>
            <strong className="text-xl font-bold text-[#111111] tabular-nums">{formatPrice(subtotal, event.currency)}</strong>
          </div>
        </div>
      </div>

      {isCinema && (
        <div className="bg-[#f7f7f7] border border-[#e5e7eb] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3 border-b border-[#e5e7eb] pb-2">
            <div className="flex items-center gap-2">
              <span className="bg-[#111111] text-white text-xs font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Cinema Concessions
              </span>
              <span className="text-[11px] text-[#6b7280] font-medium">
                Gourmet Snack Bar · In-Seat Delivery
              </span>
            </div>
            {snacksTotal > 0 && (
              <span className="text-xs text-[#0000ee] font-bold">
                Snacks: +{formatPrice(snacksTotal, event.currency)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CINEMA_CONCESSIONS.map((snack) => {
              const qty = selectedSnacks[snack.id] || 0;
              return (
                <div
                  key={snack.id}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                    qty > 0
                      ? 'bg-white border-[#0000ee] shadow-sm ring-1 ring-[#0000ee]/20'
                      : 'bg-white border-[#e5e7eb] hover:border-neutral-400'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#111111] truncate">
                        {snack.name}
                      </span>
                      <span className="text-[9px] px-1.5 py-0.5 bg-[#f7f7f7] border border-[#e5e7eb] rounded-full text-[#6b7280] shrink-0 font-medium">
                        {snack.tag}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#6b7280] line-clamp-1">{snack.description}</div>
                    <div className="text-xs text-[#111111] font-bold mt-1 tabular-nums">
                      {formatPrice(snack.price, event.currency)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 bg-[#f7f7f7] border border-[#e5e7eb] rounded-full p-1">
                    <button
                      type="button"
                      onClick={() => onUpdateSnack(snack.id, -1)}
                      disabled={qty <= 0}
                      className="w-7 h-7 flex items-center justify-center font-bold text-sm bg-white hover:bg-neutral-200 text-[#111111] rounded-full border border-[#e5e7eb] disabled:opacity-30 cursor-pointer"
                      title="Decrease"
                    >
                      -
                    </button>
                    <span className="w-5 text-center text-xs font-bold text-[#111111]">{qty}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateSnack(snack.id, 1)}
                      disabled={qty >= 10}
                      className="w-7 h-7 flex items-center justify-center font-bold text-sm bg-[#111111] hover:bg-neutral-800 text-white rounded-full cursor-pointer"
                      title="Increase"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Promo Code Input */}
      <div className="bg-[#f7f7f7] border border-[#e5e7eb] rounded-2xl p-5">
        <label className="block text-xs font-semibold text-[#6b7280] uppercase tracking-wider mb-2">
          Promo Code / Discount Coupon
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            placeholder="Enter Coupon Code (e.g. EARLYBIRD)"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            className="flex-1 h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-semibold text-[#111111] uppercase outline-none focus:border-[#0000ee]"
          />
          <button
            type="button"
            onClick={onApplyCoupon}
            disabled={validatingCoupon}
            className="h-[51px] px-6 rounded-full bg-[#111111] hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center shrink-0"
          >
            {validatingCoupon ? 'Verifying...' : 'Apply Code'}
          </button>
        </div>
        {discountInfo && (
          <div className="mt-2 text-xs font-semibold text-[#0000ee] flex items-center gap-1.5 uppercase">
            <Check size={14} /> Coupon [{discountInfo.code}] Applied: -{formatPrice(discountInfo.calculatedDiscount, event.currency)}
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#e5e7eb]">
        <button
          type="button"
          onClick={onBack}
          className="h-[51px] px-6 rounded-full border border-[#e5e7eb] bg-white hover:bg-[#f7f7f7] text-[#111111] font-semibold text-xs uppercase flex items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <ArrowLeft size={14} /> Back to Seats
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={selectedSeats.length === 0}
          className={`h-[51px] px-8 rounded-full font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
            selectedSeats.length > 0
              ? 'bg-[#111111] text-white hover:bg-neutral-800 shadow-sm active:scale-[0.98]'
              : 'bg-neutral-100 text-neutral-400 border border-neutral-200 cursor-not-allowed opacity-50'
          }`}
        >
          Proceed to Payment <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
