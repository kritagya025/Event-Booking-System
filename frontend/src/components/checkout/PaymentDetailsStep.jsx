import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  Gift,
  Landmark,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { formatPrice } from '../../services/currency';

const PAYMENT_OPTIONS = [
  { id: 'UPI', label: 'UPI Instant', icon: Smartphone },
  { id: 'CREDIT_CARD', label: 'Credit Card', icon: CreditCard },
  { id: 'DEBIT_CARD', label: 'Debit Card', icon: CreditCard },
  { id: 'NET_BANKING', label: 'Net Banking', icon: Landmark },
  { id: 'GIFT_CARD', label: 'Gift Card', icon: Gift },
  { id: 'WALLET', label: 'Digital Wallet', icon: Wallet },
];

export default function PaymentDetailsStep({
  event,
  paymentMethod,
  setPaymentMethod,
  upiSubOption,
  setUpiSubOption,
  paymentDetails,
  setPaymentDetails,
  onDetailsChange,
  finalTotal,
  onBack,
  onNext,
}) {
  return (
    <div className="space-y-4">
      <span className="text-xs font-bold tracking-wider text-[#6b7280] uppercase block">
        Select Payment Method
      </span>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {PAYMENT_OPTIONS.map((item) => {
          const IconComp = item.icon;
          const isSel = paymentMethod === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setPaymentMethod(item.id)}
              className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer font-semibold text-xs tracking-wider uppercase ${
                isSel
                  ? 'bg-[#111111] text-white border-[#111111] shadow-sm'
                  : 'bg-[#f7f7f7] text-[#111111] border-[#e5e7eb] hover:bg-[#ebebeb]'
              }`}
            >
              <IconComp size={16} className={isSel ? 'text-white' : 'text-[#6b7280]'} />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="bg-[#f7f7f7] border border-[#e5e7eb] rounded-2xl p-5">
        {paymentMethod === 'UPI' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 bg-white p-1 rounded-full border border-[#e5e7eb]">
              <button
                type="button"
                onClick={() => setUpiSubOption('UPI_ID')}
                className={`py-2 text-xs font-semibold uppercase rounded-full transition-all ${
                  upiSubOption === 'UPI_ID'
                    ? 'bg-[#111111] text-white shadow-xs'
                    : 'text-[#6b7280] hover:text-[#111111]'
                }`}
              >
                Enter UPI ID
              </button>
              <button
                type="button"
                onClick={() => {
                  setUpiSubOption('UPI_QR');
                  if (!paymentDetails.upiId) {
                    setPaymentDetails((prev) => ({ ...prev, upiId: 'eventhub.qr@upi' }));
                  }
                }}
                className={`py-2 text-xs font-semibold uppercase rounded-full transition-all ${
                  upiSubOption === 'UPI_QR'
                    ? 'bg-[#111111] text-white shadow-xs'
                    : 'text-[#6b7280] hover:text-[#111111]'
                }`}
              >
                Scan UPI QR Code
              </button>
            </div>

            {upiSubOption === 'UPI_ID' ? (
              <div>
                <label className="block text-xs font-semibold text-[#6b7280] uppercase tracking-wider mb-1.5">
                  Virtual Payment Address (VPA / Phone) <span className="text-[#0000ee]">*</span>
                </label>
                <input
                  type="text"
                  name="upiId"
                  required
                  placeholder="username@okaxis / 9876543210@paytm"
                  value={paymentDetails.upiId}
                  onChange={onDetailsChange}
                  className="w-full h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111111] outline-none focus:border-[#0000ee]"
                />
              </div>
            ) : (
              <div className="text-center py-4 bg-white border border-[#e5e7eb] rounded-2xl p-4">
                <span className="text-xs text-[#6b7280] uppercase block mb-3 font-medium">
                  Scan with GPay / PhonePe / Paytm / BHIM to pay instantly
                </span>
                <div className="inline-block p-3 bg-white border border-[#e5e7eb] rounded-2xl shadow-xs">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=eventhub@upi%26pn=EventHub%26am=${finalTotal.toFixed(2)}%26cu=${event?.currency || 'INR'}`}
                    alt="UPI QR"
                    className="w-36 h-36 block rounded-lg"
                  />
                </div>
                <span className="text-xs text-[#0000ee] block mt-3 font-bold">
                  Total Amount: {formatPrice(finalTotal, event?.currency)}
                </span>
              </div>
            )}
          </div>
        )}

        {(paymentMethod === 'CREDIT_CARD' || paymentMethod === 'DEBIT_CARD') && (
          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-[#6b7280] font-semibold uppercase mb-1">Cardholder Name</label>
              <input
                type="text"
                name="cardHolder"
                required
                placeholder="John Doe"
                value={paymentDetails.cardHolder}
                onChange={onDetailsChange}
                className="w-full h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111111] outline-none focus:border-[#0000ee]"
              />
            </div>
            <div>
              <label className="block text-[#6b7280] font-semibold uppercase mb-1">Card Number</label>
              <input
                type="text"
                name="cardNumber"
                required
                placeholder="4532 •••• •••• 8921"
                value={paymentDetails.cardNumber}
                onChange={onDetailsChange}
                className="w-full h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111111] outline-none focus:border-[#0000ee]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[#6b7280] font-semibold uppercase mb-1">Expiry (MM/YY)</label>
                <input
                  type="text"
                  name="cardExpiry"
                  required
                  placeholder="12/28"
                  value={paymentDetails.cardExpiry}
                  onChange={onDetailsChange}
                  className="w-full h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111111] outline-none focus:border-[#0000ee]"
                />
              </div>
              <div>
                <label className="block text-[#6b7280] font-semibold uppercase mb-1">CVV Code</label>
                <input
                  type="password"
                  name="cardCvv"
                  required
                  maxLength="4"
                  placeholder="•••"
                  value={paymentDetails.cardCvv}
                  onChange={onDetailsChange}
                  className="w-full h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111111] outline-none focus:border-[#0000ee]"
                />
              </div>
            </div>
          </div>
        )}

        {paymentMethod === 'NET_BANKING' && (
          <div>
            <label className="block text-xs font-semibold text-[#6b7280] uppercase tracking-wider mb-1.5">
              Select Bank
            </label>
            <select
              name="bankName"
              value={paymentDetails.bankName}
              onChange={onDetailsChange}
              className="w-full h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-semibold text-[#111111] outline-none focus:border-[#0000ee]"
            >
              <option value="HDFC Bank">HDFC Bank</option>
              <option value="State Bank of India">State Bank of India (SBI)</option>
              <option value="ICICI Bank">ICICI Bank</option>
              <option value="Axis Bank">Axis Bank</option>
            </select>
          </div>
        )}

        {paymentMethod === 'GIFT_CARD' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[#6b7280] font-semibold uppercase mb-1">Gift Card Voucher</label>
              <input
                type="text"
                name="giftCardCode"
                required
                placeholder="GIFT-2026-XXXX"
                value={paymentDetails.giftCardCode}
                onChange={onDetailsChange}
                className="w-full h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111111] outline-none focus:border-[#0000ee]"
              />
            </div>
            <div>
              <label className="block text-[#6b7280] font-semibold uppercase mb-1">Security PIN</label>
              <input
                type="password"
                name="giftCardPin"
                required
                placeholder="••••"
                value={paymentDetails.giftCardPin}
                onChange={onDetailsChange}
                className="w-full h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111111] outline-none focus:border-[#0000ee]"
              />
            </div>
          </div>
        )}

        {paymentMethod === 'WALLET' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[#6b7280] font-semibold uppercase mb-1">Wallet Provider</label>
              <select
                name="walletType"
                value={paymentDetails.walletType}
                onChange={onDetailsChange}
                className="w-full h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-semibold text-[#111111] outline-none focus:border-[#0000ee]"
              >
                <option value="Paytm">Paytm Wallet</option>
                <option value="PhonePe">PhonePe</option>
                <option value="Amazon Pay">Amazon Pay</option>
              </select>
            </div>
            <div>
              <label className="block text-[#6b7280] font-semibold uppercase mb-1">Registered Mobile Number</label>
              <input
                type="tel"
                name="walletPhone"
                required
                placeholder="+91 9876543210"
                value={paymentDetails.walletPhone}
                onChange={onDetailsChange}
                className="w-full h-[51px] rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111111] outline-none focus:border-[#0000ee]"
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#e5e7eb]">
        <button
          type="button"
          onClick={onBack}
          className="h-[51px] px-6 rounded-full border border-[#e5e7eb] bg-white hover:bg-[#f7f7f7] text-[#111111] font-semibold text-xs uppercase flex items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <ArrowLeft size={14} /> Back
        </button>
        <button
          type="button"
          onClick={onNext}
          className="h-[51px] px-8 rounded-full bg-[#111111] text-white hover:bg-neutral-800 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.98]"
        >
          Review Order <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
