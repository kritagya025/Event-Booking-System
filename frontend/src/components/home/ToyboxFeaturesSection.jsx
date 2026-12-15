import React from 'react';
import {
  CinemaSeatSticker,
  HourglassWaitlistSticker,
  PaymentCardSticker,
  SecurityShieldSticker,
  ThermometerVibeSticker,
} from '../CustomStickers';

const VIBE_PRESETS = [
  { id: 'chill', label: 'Acoustic', desc: 'Low-Fi Acoustic & Unplugged', color: '#00D2FF', activeClass: 'bg-sky-azure text-toy-black shadow-toy' },
  { id: 'dinner', label: 'Jazz & Theater', desc: 'Broadway Musical & Intimate Jazz', color: '#FF7E67', activeClass: 'bg-coral-peach text-white shadow-toy' },
  { id: 'disco', label: 'Indie & Synth', desc: 'Retro Synth & Electric Disco', color: '#8B5CF6', activeClass: 'bg-candy-purple text-white shadow-toy' },
  { id: 'feral', label: 'Stadium Anthem!', desc: '140BPM Sold-Out Arena Rave!', color: '#FF4081', activeClass: 'bg-bubble-pink text-white shadow-toy' },
];

export default function ToyboxFeaturesSection({ vibeMode, onSetVibe }) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 py-8" id="tools">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h2 className="font-display font-black text-3xl sm:text-5xl text-toy-black tracking-tight">
          Everything You Need For Seamless Live Ticketing
        </h2>
        <p className="font-body font-semibold text-toy-black/75 mt-2 text-base sm:text-lg">
          Toss clunky legacy ticketing portals in the bin. Here are your toybox tools for unforgettable concerts, cinema, and live summits.
        </p>
      </div>

      {/* 4 Staggered Bubbly Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="min-w-0 w-full bg-white rounded-[28px] border-[3px] border-toy-black p-5 sm:p-6 shadow-toy flex flex-col hover:shadow-pop-pink hover:-translate-y-1 transition-all duration-300">
          <div className="w-14 h-14 rounded-2xl bg-bubble-pink/20 border-2 border-toy-black flex items-center justify-center mb-4 shadow-[2px_2px_0px_#1E1B2E]">
            <CinemaSeatSticker size={36} />
          </div>
          <h3 className="font-display font-black text-lg sm:text-xl text-toy-black mt-1 mb-2">Live Canvas Seat Map</h3>
          <p className="font-body font-semibold text-xs sm:text-sm text-toy-black/70 leading-relaxed">
            Pick exact VIP front-row, orchestra center, or balcony seats in real-time with an automatic 10-minute cart lock.
          </p>
        </div>

        <div className="min-w-0 w-full bg-white rounded-[28px] border-[3px] border-toy-black p-5 sm:p-6 shadow-toy flex flex-col hover:shadow-pop-purple hover:-translate-y-1 transition-all duration-300">
          <div className="w-14 h-14 rounded-2xl bg-candy-purple/20 border-2 border-toy-black flex items-center justify-center mb-4 shadow-[2px_2px_0px_#1E1B2E]">
            <SecurityShieldSticker size={36} />
          </div>
          <h3 className="font-display font-black text-lg sm:text-xl text-toy-black mt-1 mb-2">Cryptographic QR Passes</h3>
          <p className="font-body font-semibold text-xs sm:text-sm text-toy-black/70 leading-relaxed">
            Tamper-proof digital tickets with instant organizer gate scanner validation. Apple Wallet ready with zero duplicate entries.
          </p>
        </div>

        <div className="min-w-0 w-full bg-white rounded-[28px] border-[3px] border-toy-black p-5 sm:p-6 shadow-toy flex flex-col hover:shadow-pop-mint hover:-translate-y-1 transition-all duration-300">
          <div className="w-14 h-14 rounded-2xl bg-mint-pop/30 border-2 border-toy-black flex items-center justify-center mb-4 shadow-[2px_2px_0px_#1E1B2E]">
            <PaymentCardSticker size={36} />
          </div>
          <h3 className="font-display font-black text-lg sm:text-xl text-toy-black mt-1 mb-2">Instant UPI & Rupee Checkout</h3>
          <p className="font-body font-semibold text-xs sm:text-sm text-toy-black/70 leading-relaxed">
            Seamless domestic settlement in Indian Rupees (₹). Pay with UPI QR, Google Pay, PhonePe, Paytm, Net Banking, or RuPay with zero hidden fees.
          </p>
        </div>

        <div className="min-w-0 w-full bg-white rounded-[28px] border-[3px] border-toy-black p-5 sm:p-6 shadow-toy flex flex-col hover:shadow-pop-azure hover:-translate-y-1 transition-all duration-300" id="photo-booth">
          <div className="w-14 h-14 rounded-2xl bg-sky-azure/30 border-2 border-toy-black flex items-center justify-center mb-4 shadow-[2px_2px_0px_#1E1B2E]">
            <HourglassWaitlistSticker size={36} />
          </div>
          <h3 className="font-display font-black text-lg sm:text-xl text-toy-black mt-1 mb-2">Waitlist Auto-Promotion</h3>
          <p className="font-body font-semibold text-xs sm:text-sm text-toy-black/70 leading-relaxed">
            Sold-out shows? Join the automated waitlist queue. When an attendee cancels, waitlisted fans are automatically promoted into open seats!
          </p>
        </div>
      </div>

      {/* Interactive Event Crowd Vibe Meter */}
      <div className="mt-8 sm:mt-10 bg-white rounded-blob border-[3px] border-toy-black p-5 sm:p-8 shadow-toy-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 sm:gap-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-sun-yellow border-2 border-toy-black shadow-toy flex items-center justify-center shrink-0">
            <ThermometerVibeSticker size={34} />
          </div>
          <div>
            <h4 className="font-display font-black text-xl sm:text-2xl text-toy-black">
              Interactive Crowd Vibe Meter
            </h4>
            <p className="font-body font-semibold text-xs sm:text-sm text-toy-black/70">
              Dial the venue crowd energy from &quot;Acoustic & Cozy&quot; to &quot;Intergalactic Arena Euphoria&quot;!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-start lg:justify-end gap-1.5 sm:gap-2 w-full lg:w-auto">
          {VIBE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSetVibe(preset.id, preset.desc, preset.color)}
              className={`vibe-btn px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border-2 border-toy-black font-display font-black text-[11px] sm:text-xs hover:scale-105 active:scale-95 transition-all cursor-pointer ${
                vibeMode.id === preset.id ? preset.activeClass : 'bg-buttercream'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
