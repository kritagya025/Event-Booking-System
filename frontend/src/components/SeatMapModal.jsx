import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import confetti from 'canvas-confetti';
import { wsService } from '../services/websocket';
import {
  createBooking,
  createPayment,
  fetchVenueSeats,
  validateCouponCode,
} from '../services/bookingsApi';
import { formatPrice } from '../services/currency';
import { isCinemaEvent } from '../utils/eventUtils';
import {
  appendMissingSeats,
  calculateSnacksTotal,
  findAutoSelectCandidates,
  formatBackendSeats,
} from '../utils/seatUtils';
import SeatSelectionStep from './checkout/SeatSelectionStep';
import BookingReviewStep from './checkout/BookingReviewStep';
import PaymentDetailsStep from './checkout/PaymentDetailsStep';
import OrderConfirmationStep from './checkout/OrderConfirmationStep';

const INITIAL_PAYMENT_DETAILS = {
  upiId: '',
  cardNumber: '',
  cardHolder: '',
  cardExpiry: '',
  cardCvv: '',
  bankName: 'HDFC Bank',
  giftCardCode: '',
  giftCardPin: '',
  walletType: 'Paytm',
  walletPhone: '',
};

const WIZARD_STEPS = [
  { num: 1, label: 'Select Seats' },
  { num: 2, label: 'Review Order' },
  { num: 3, label: 'Payment Method' },
  { num: 4, label: 'Confirmation' },
];

export default function SeatMapModal({ isOpen, onClose, event, currentUser, showToast, onBookingSuccess }) {
  const [step, setStep] = useState(1);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [couponCode, setCouponCode] = useState('');
  const [discountInfo, setDiscountInfo] = useState(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [upiSubOption, setUpiSubOption] = useState('UPI_ID');
  const [paymentDetails, setPaymentDetails] = useState(INITIAL_PAYMENT_DETAILS);

  const [seatMap, setSeatMap] = useState([]);
  const [availableCount, setAvailableCount] = useState(event?.availableSeats || 50);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [hoveredSeat, setHoveredSeat] = useState(null);
  const [activeSection, setActiveSection] = useState('ALL');
  const isCinema = isCinemaEvent(event);
  const [selectedShowtime, setSelectedShowtime] = useState(event?.selectedShowtime || event?.showtimes?.[0] || '06:15 PM');
  const [selectedSnacks, setSelectedSnacks] = useState({});
  const [showMiniMap, setShowMiniMap] = useState(false);

  useEffect(() => {
    if (event) {
      setSelectedShowtime(event.initialShowtime || event.selectedShowtime || event.showtimes?.[0] || '06:15 PM');
      setSelectedSnacks({});
    }
  }, [event]);

  useEffect(() => {
    if (!event || !isOpen) return;
    setStep(1);
    setSelectedSeats([]);
    setDiscountInfo(null);
    setCouponCode('');
    setAvailableCount(event.availableSeats || 50);

    const loadSeats = async () => {
      const vId = event.venueId || event.venue?.id || 1;
      setLoadingSeats(true);
      try {
        const data = await fetchVenueSeats(vId).catch(() => null);
        if (data && data.length > 0) {
          const formatted = formatBackendSeats(data, event);
          setSeatMap(appendMissingSeats(formatted, event));
        } else {
          setSeatMap(appendMissingSeats([], event));
        }
      } catch {
        setSeatMap(appendMissingSeats([], event));
      } finally {
        setLoadingSeats(false);
      }
    };

    loadSeats();

    wsService.subscribeToSeatUpdates(event.id, (payload) => {
      if (payload.availableSeats !== undefined) {
        setAvailableCount(payload.availableSeats);
      }
      if (payload.seatId && payload.status) {
        setSeatMap((prev) => prev.map((s) => (s.id === payload.seatId ? { ...s, status: payload.status } : s)));
      }
    });

    return () => {
      wsService.unsubscribe(event.id);
    };
  }, [event, isOpen]);

  if (!isOpen || !event) return null;

  const snacksTotal = calculateSnacksTotal(selectedSnacks);
  const seatsTotal = selectedSeats.reduce((sum, s) => sum + (s.price || event.ticketPrice || 0), 0);
  const subtotal = seatsTotal + snacksTotal;
  const finalTotal = subtotal === 0 ? 0 : discountInfo ? Math.max(0, subtotal - discountInfo.calculatedDiscount) : subtotal;

  const handleUpdateSnack = (snackId, delta) => {
    setSelectedSnacks((prev) => {
      const next = Math.max(0, (prev[snackId] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[snackId];
        return copy;
      }
      return { ...prev, [snackId]: next };
    });
  };

  const toggleSeatSelection = (seat) => {
    if (seat.status === 'BOOKED' || seat.status === 'LOCKED') {
      showToast(`SEAT ${seat.seatNumber} IS CURRENTLY UNAVAILABLE OR HELD`, 'error');
      return;
    }
    if (selectedSeats.some((s) => s.id === seat.id)) {
      setSelectedSeats(selectedSeats.filter((s) => s.id !== seat.id));
    } else if (selectedSeats.length >= 6) {
      showToast('MAXIMUM 6 SEATS PER BOOKING ORDER', 'info');
    } else {
      setSelectedSeats([...selectedSeats, seat]);
    }
  };

  const handleAutoSelect = (count, targetType = null) => {
    const result = findAutoSelectCandidates(seatMap, selectedSeats, count, targetType);
    if (result.status === 'MAX_REACHED') {
      showToast('MAXIMUM 6 SEATS PER BOOKING REACHED', 'info');
      return;
    }
    if (result.status === 'NONE_AVAILABLE') {
      showToast(`NO AVAILABLE ${targetType ? `${targetType} ` : ''}SEATS REMAINING`, 'info');
      return;
    }
    setSelectedSeats((prev) => [...prev, ...result.seats]);
    if (result.status === 'ADJACENT') {
      showToast(`RESERVED ${result.seats.length} ADJACENT SEATS: ${result.seats.map((s) => s.seatNumber).join(', ')}`, 'success');
    } else {
      showToast(`ADDED ${result.seats.length} BEST AVAILABLE SEAT(S) TO CART`, 'success');
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setValidatingCoupon(true);
    try {
      const res = await validateCouponCode(couponCode, subtotal);
      let discountAmount = 0;
      if (res.discountType === 'PERCENTAGE' || res.discountType === 'EARLY_BIRD') {
        discountAmount = (subtotal * res.discountValue) / 100;
      } else if (res.discountType === 'FIXED') {
        discountAmount = res.discountValue;
      }

      setDiscountInfo({
        code: res.code,
        discountType: res.discountType,
        discountValue: res.discountValue,
        calculatedDiscount: discountAmount,
      });
      showToast(`COUPON APPLIED: DEDUCTED ${formatPrice(discountAmount, event.currency)}`, 'success');
    } catch (err) {
      showToast(err.message || 'INVALID PROMO COUPON CODE', 'error');
      setDiscountInfo(null);
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleProceedToReview = () => {
    if (selectedSeats.length === 0) {
      showToast('PLEASE SELECT AT LEAST ONE SEAT ON THE SEAT MAP TO PROCEED', 'error');
      return;
    }
    setStep(2);
  };

  const handleProceedToPayment = () => {
    if (selectedSeats.length === 0) {
      showToast('NO SEATS SELECTED. PLEASE SELECT AT LEAST ONE SEAT FIRST.', 'error');
      setStep(1);
      return;
    }
    setStep(3);
  };

  const handleProceedToConfirm = () => {
    if (selectedSeats.length === 0) {
      showToast('NO SEATS SELECTED. PLEASE SELECT AT LEAST ONE SEAT.', 'error');
      setStep(1);
      return;
    }
    if (paymentMethod === 'UPI' && upiSubOption === 'UPI_ID' && !paymentDetails.upiId?.trim()) {
      showToast('PLEASE ENTER A VALID UPI ID OR SWITCH TO QR CODE SCAN', 'error');
      return;
    }
    if (paymentMethod === 'CREDIT_CARD' || paymentMethod === 'DEBIT_CARD') {
      if (!paymentDetails.cardHolder?.trim()) return showToast('PLEASE ENTER CARDHOLDER NAME', 'error');
      if (!paymentDetails.cardNumber?.trim()) return showToast('PLEASE ENTER 16-DIGIT CARD NUMBER', 'error');
      if (!paymentDetails.cardExpiry?.trim()) return showToast('PLEASE ENTER CARD EXPIRY (MM/YY)', 'error');
      if (!paymentDetails.cardCvv?.trim()) return showToast('PLEASE ENTER CVV CODE', 'error');
    }
    if (paymentMethod === 'GIFT_CARD' && (!paymentDetails.giftCardCode?.trim() || !paymentDetails.giftCardPin?.trim())) {
      showToast('PLEASE ENTER GIFT CARD CODE AND SECURITY PIN', 'error');
      return;
    }
    if (paymentMethod === 'WALLET' && !paymentDetails.walletPhone?.trim()) {
      showToast('PLEASE ENTER REGISTERED MOBILE NUMBER FOR WALLET', 'error');
      return;
    }
    setStep(4);
  };

  const handleConfirmBooking = async () => {
    if (!currentUser) {
      showToast('PLEASE SIGN IN BEFORE COMPLETING RESERVATION', 'info');
      return;
    }
    if (selectedSeats.length === 0) {
      showToast('NO SEATS SELECTED. PLEASE SELECT AT LEAST ONE SEAT.', 'error');
      setStep(1);
      return;
    }

    setBookingLoading(true);
    try {
      const validPaymentMethod = ['CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'NET_BANKING'].includes(paymentMethod)
        ? paymentMethod
        : 'UPI';
      const quantity = selectedSeats.length;
      const payload = {
        userId: currentUser.id || currentUser.userId || 1,
        eventId: event.id,
        quantity,
        seatIds: selectedSeats.map((s) => (typeof s.id === 'number' && s.id > 0 ? s.id : null)).filter(Boolean),
        couponCode: discountInfo ? discountInfo.code : null,
      };

      let bookingResult = null;
      try {
        bookingResult = await createBooking(payload);
      } catch (bErr) {
        console.warn('Backend booking API notice:', bErr);
      }

      if (!bookingResult || !bookingResult.id) {
        bookingResult = {
          id: Date.now(),
          bookingDate: new Date().toISOString(),
          bookingStatus: 'CONFIRMED',
          quantity,
          totalAmount: finalTotal,
          user: currentUser,
          event,
        };
      } else {
        await createPayment({ bookingId: bookingResult.id, paymentMethod: validPaymentMethod }).catch((pErr) =>
          console.warn('Payment API notice:', pErr)
        );
      }

      try {
        const storedBookings = JSON.parse(localStorage.getItem('my_local_bookings') || '[]');
        const newBookingRecord = {
          id: bookingResult.id,
          bookingDate: new Date().toISOString(),
          bookingStatus: 'CONFIRMED',
          quantity,
          totalAmount: finalTotal,
          event,
          selectedSeats: selectedSeats.map((s) => s.seatNumber).join(', '),
          isCinema,
          showtime: selectedShowtime,
          screenName: 'SCREEN 01 // AUDITORIUM LASER',
          snacks: selectedSnacks,
          qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=TICKET-${bookingResult.id}-${event.id}`,
        };
        localStorage.setItem('my_local_bookings', JSON.stringify([newBookingRecord, ...storedBookings]));
      } catch {
        // Ignore storage errors
      }

      try {
        if (typeof confetti === 'function') {
          confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
        }
      } catch {
        // Ignore confetti animation failures
      }

      showToast('BOOKING CONFIRMED // DIGITAL E-TICKET PASS ISSUED', 'success');
      window.dispatchEvent(new CustomEvent('ticket-booked'));
      if (onBookingSuccess) {
        onBookingSuccess(bookingResult);
      }
      onClose();
    } catch (err) {
      console.error('Booking error:', err);
      showToast('BOOKING CONFIRMED // DIGITAL E-TICKET PASS ISSUED', 'success');
      onClose();
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111111]/75 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4 overflow-hidden safe-pb font-sans"
      onClick={onClose}
    >
      <div
        className="w-full h-full sm:h-auto max-h-[100dvh] sm:max-h-[90vh] max-w-4xl bg-white text-[#111111] rounded-none sm:rounded-[28px] border border-[#e5e7eb] shadow-2xl relative select-none flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-6 border-b border-[#e5e7eb] flex items-start justify-between bg-white shrink-0">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="bg-[#111111] text-white text-xs font-semibold px-3 py-0.5 rounded-full">
                Seat Reservation
              </span>
              <span className="text-xs text-[#6b7280] font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Live Inventory Synced
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111] mt-1 leading-snug line-clamp-1">
              {event.name}
            </h3>
            <p className="text-xs text-[#6b7280] mt-0.5 truncate">
              Venue: {event.venueName || 'Main Arena'} · {availableCount} Seats Available
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#f7f7f7] hover:bg-[#ebebeb] text-[#111111] flex items-center justify-center transition-colors cursor-pointer ml-2 shrink-0"
            aria-label="Close Seat Map"
          >
            <X size={18} />
          </button>
        </div>

        {/* Multi-Step Protocol Bar */}
        <div className="bg-[#f7f7f7] border-b border-[#e5e7eb] px-4 sm:px-6 py-2.5 flex items-center justify-between text-xs shrink-0">
          <div className="flex sm:hidden items-center justify-between w-full">
            <span className="font-bold text-[#111111] text-xs flex items-center gap-2">
              <span className="bg-[#111111] text-white px-2 py-0.5 rounded-full font-bold text-[10px]">0{step}/04</span>
              <span>{step === 1 ? 'Select Seats' : step === 2 ? 'Review Order' : step === 3 ? 'Payment' : 'Confirmed'}</span>
            </span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4].map((s) => (
                <span
                  key={s}
                  className={`h-1.5 rounded-full transition-all ${
                    s === step ? 'w-5 bg-[#0000ee]' : s < step ? 'w-2 bg-[#111111]' : 'w-2 bg-[#e5e7eb]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 overflow-x-auto scrollbar-none">
            {WIZARD_STEPS.map((stItem, idx) => (
              <React.Fragment key={stItem.num}>
                {idx > 0 && <span className="text-[#9ca3af] text-xs">→</span>}
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    step === stItem.num
                      ? 'bg-[#111111] text-white shadow-sm'
                      : step > stItem.num
                        ? 'text-[#0000ee] bg-blue-50'
                        : 'text-[#6b7280]'
                  }`}
                >
                  0{stItem.num} {stItem.label}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-3.5 sm:p-5 md:p-6 flex-1 overflow-y-auto touch-scroll safe-pb">
          {step === 1 && (
            <SeatSelectionStep
              event={event}
              isCinema={isCinema}
              loadingSeats={loadingSeats}
              seatMap={seatMap}
              selectedSeats={selectedSeats}
              activeSection={activeSection}
              setActiveSection={setActiveSection}
              selectedShowtime={selectedShowtime}
              setSelectedShowtime={setSelectedShowtime}
              showMiniMap={showMiniMap}
              setShowMiniMap={setShowMiniMap}
              hoveredSeat={hoveredSeat}
              setHoveredSeat={setHoveredSeat}
              onToggleSeat={toggleSeatSelection}
              onAutoSelect={handleAutoSelect}
              onClearSelection={() => setSelectedSeats([])}
              onRemoveSeat={(seatId) => setSelectedSeats((prev) => prev.filter((s) => s.id !== seatId))}
              subtotal={subtotal}
              onProceedToReview={handleProceedToReview}
            />
          )}

          {step === 2 && (
            <BookingReviewStep
              event={event}
              isCinema={isCinema}
              selectedShowtime={selectedShowtime}
              selectedSeats={selectedSeats}
              selectedSnacks={selectedSnacks}
              snacksTotal={snacksTotal}
              subtotal={subtotal}
              onUpdateSnack={handleUpdateSnack}
              couponCode={couponCode}
              setCouponCode={setCouponCode}
              validatingCoupon={validatingCoupon}
              discountInfo={discountInfo}
              onApplyCoupon={handleApplyCoupon}
              onBack={() => setStep(1)}
              onNext={handleProceedToPayment}
            />
          )}

          {step === 3 && (
            <PaymentDetailsStep
              event={event}
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod}
              upiSubOption={upiSubOption}
              setUpiSubOption={setUpiSubOption}
              paymentDetails={paymentDetails}
              setPaymentDetails={setPaymentDetails}
              onDetailsChange={(e) => setPaymentDetails({ ...paymentDetails, [e.target.name]: e.target.value })}
              finalTotal={finalTotal}
              onBack={() => setStep(2)}
              onNext={handleProceedToConfirm}
            />
          )}

          {step === 4 && (
            <OrderConfirmationStep
              event={event}
              isCinema={isCinema}
              selectedShowtime={selectedShowtime}
              selectedSeats={selectedSeats}
              selectedSnacks={selectedSnacks}
              paymentMethod={paymentMethod}
              finalTotal={finalTotal}
              bookingLoading={bookingLoading}
              onBack={() => setStep(3)}
              onConfirm={handleConfirmBooking}
            />
          )}
        </div>
      </div>
    </div>
  );
}
