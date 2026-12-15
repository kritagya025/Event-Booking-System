import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { formatPrice } from '../../services/currency';
import { CINEMA_CONCESSIONS } from '../../utils/seatUtils';

export default function OrderConfirmationStep({
  event,
  isCinema,
  selectedShowtime,
  selectedSeats,
  selectedSnacks,
  paymentMethod,
  finalTotal,
  bookingLoading,
  onBack,
  onConfirm,
}) {
  return (
    <div className="space-y-4">
      <div className="bg-[#f7f7f7] border border-[#e5e7eb] rounded-2xl p-6 shadow-sm">
        <div className="flex justify-between items-center border-b border-[#e5e7eb] pb-3 mb-3">
          <span className="bg-[#111111] text-white font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider">
            Order Confirmation & Pass
          </span>
          <span className="text-xs text-[#0000ee] font-semibold uppercase">
            100% Cryptographic Verified
          </span>
        </div>

        <div className="space-y-2 text-xs text-[#111111]">
          <div className="flex justify-between">
            <span className="text-[#6b7280]">Event:</span>
            <strong className="text-[#111111]">{event.name}</strong>
          </div>
          {isCinema && (
            <>
              <div className="flex justify-between text-[#0000ee] font-medium">
                <span>Cinema Screen:</span>
                <strong>Screen 01 · Auditorium Laser</strong>
              </div>
              <div className="flex justify-between text-[#0000ee] font-medium">
                <span>Showtime:</span>
                <strong>{selectedShowtime}</strong>
              </div>
            </>
          )}
          <div className="flex justify-between">
            <span className="text-[#6b7280]">Reserved Seats:</span>
            <strong className="text-[#0000ee] font-bold">
              {selectedSeats.length > 0 ? selectedSeats.map((s) => s.seatNumber).join(', ') : '1 General Admission Ticket'}
            </strong>
          </div>
          {isCinema && Object.keys(selectedSnacks).length > 0 && (
            <div className="flex justify-between">
              <span className="text-[#6b7280]">Concessions:</span>
              <strong className="text-[#111111]">
                {Object.entries(selectedSnacks)
                  .map(([id, qty]) => {
                    const s = CINEMA_CONCESSIONS.find((c) => c.id === id);
                    return s ? `${qty}x ${s.name}` : null;
                  })
                  .filter(Boolean)
                  .join(', ')}
              </strong>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#6b7280]">Payment Method:</span>
            <strong className="text-[#111111]">{paymentMethod.replace('_', ' ')}</strong>
          </div>
          <div className="flex justify-between pt-3 border-t border-[#e5e7eb] text-base font-bold">
            <span className="text-[#111111]">Total Payable:</span>
            <span className="text-[#111111] text-2xl font-extrabold tabular-nums">
              {formatPrice(finalTotal, event.currency)}
            </span>
          </div>
        </div>

        {/* Decorative Barcode */}
        <div className="mt-4 pt-3 border-t border-[#e5e7eb] flex items-center justify-between opacity-40">
          <span className="text-[10px] text-[#6b7280] uppercase tracking-wider font-medium">
            Pass Code #EHB-{event.id}
          </span>
          <svg className="h-5 w-32" viewBox="0 0 128 20" fill="currentColor">
            <rect x="0" y="0" width="3" height="20" />
            <rect x="5" y="0" width="2" height="20" />
            <rect x="9" y="0" width="4" height="20" />
            <rect x="15" y="0" width="2" height="20" />
            <rect x="19" y="0" width="6" height="20" />
            <rect x="28" y="0" width="1" height="20" />
            <rect x="31" y="0" width="4" height="20" />
            <rect x="38" y="0" width="3" height="20" />
            <rect x="44" y="0" width="5" height="20" />
            <rect x="52" y="0" width="2" height="20" />
            <rect x="56" y="0" width="4" height="20" />
            <rect x="63" y="0" width="2" height="20" />
            <rect x="68" y="0" width="5" height="20" />
            <rect x="76" y="0" width="3" height="20" />
            <rect x="82" y="0" width="4" height="20" />
            <rect x="89" y="0" width="2" height="20" />
            <rect x="93" y="0" width="6" height="20" />
            <rect x="102" y="0" width="2" height="20" />
            <rect x="106" y="0" width="4" height="20" />
            <rect x="113" y="0" width="2" height="20" />
            <rect x="117" y="0" width="5" height="20" />
          </svg>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          disabled={bookingLoading || selectedSeats.length === 0}
          className="h-[51px] px-6 rounded-full border border-[#e5e7eb] bg-white hover:bg-[#f7f7f7] text-[#111111] font-semibold text-xs uppercase flex items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <ArrowLeft size={14} /> Edit Payment
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={bookingLoading || selectedSeats.length === 0}
          className="h-[51px] px-8 rounded-full bg-[#0000ee] hover:bg-[#0000cd] text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md hover:scale-[1.01] active:scale-[0.98] cursor-pointer disabled:opacity-50 flex items-center justify-center"
        >
          {bookingLoading ? 'Processing Reservation...' : `Confirm & Pay (${formatPrice(finalTotal, event.currency)})`}
        </button>
      </div>
    </div>
  );
}
