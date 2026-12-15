import React from 'react';
import { Calendar, Clock, Film, MapPin, Search, Ticket } from 'lucide-react';
import { PopcornBucketSticker } from '../CustomStickers';
import { mockEvents } from '../../data/mockEvents';

export default function HeroSection({
  showRealtimeCounter = false,
  totalTicketsBooked,
  keyword,
  onKeywordChange,
  onSearchSubmit,
  featuredEvent,
  onOpenBookingModal,
}) {
  const heroTargetEvent = featuredEvent || mockEvents[1];

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-2 sm:pt-4 pb-8 sm:pb-12 min-w-0">
      {showRealtimeCounter && (
        <div className="flex justify-center mb-6">
          <div
            className="inline-flex items-center gap-2.5 px-4 sm:px-5 py-2 rounded-full bg-sun-yellow border-[2.5px] border-toy-black shadow-toy select-none transition-all hover:scale-105"
            title="Real-time ticket counter synced live with EventHub Box Office"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600 border border-toy-black"></span>
            </span>
            <Ticket className="w-4 h-4 text-toy-black shrink-0" />
            <span className="font-display font-black text-xs sm:text-sm uppercase tracking-wider text-toy-black">
              {totalTicketsBooked !== null
                ? `${Number(totalTicketsBooked).toLocaleString()} ${totalTicketsBooked === 1 ? 'TICKET' : 'TICKETS'} BOOKED THROUGH OUR WEBSITE`
                : 'SYNCING LIVE TICKETS...'}
            </span>
            <span className="bg-bubble-pink text-white text-[10px] font-black px-2.5 py-0.5 rounded-full border border-toy-black uppercase tracking-wider">
              REAL-TIME
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center min-w-0">
        {/* Hero Text & Quick Action */}
        <div className="lg:col-span-7 flex flex-col items-start text-left min-w-0 w-full">
          <h1 className="font-display font-black text-2xl xs:text-3xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.08] tracking-tight text-toy-black mb-6 sm:mb-7">
            YOUR LIVE EVENT <br className="hidden sm:inline" />
            <span className="inline-block relative my-1 sm:my-0">
              <span className="relative z-10 text-white drop-shadow-[2px_2px_0px_#1E1B2E] sm:drop-shadow-[4px_4px_0px_#1E1B2E] px-2 py-0.5 bg-candy-purple rounded-xl sm:rounded-2xl border-2 sm:border-[3px] border-toy-black rotate-[-2deg] inline-block mr-1.5 sm:mr-2 whitespace-nowrap">
                PASS JUST
              </span>
            </span>
            <span className="text-bubble-pink underline decoration-wavy decoration-sun-yellow decoration-[4px] sm:decoration-[6px] whitespace-nowrap">
              LEVELED UP!
            </span>
          </h1>

          <p className="font-body font-semibold text-sm sm:text-xl text-toy-black/80 max-w-xl mb-5 sm:mb-7 leading-relaxed bg-white/70 backdrop-blur-sm p-3.5 sm:p-4 rounded-2xl border-2 border-toy-black/20 shadow-sm">
            The joyful real-time live event & cinema ticketing playground! Reserve favorite seats on interactive auditorium maps, claim instant cryptographic QR passes, and enjoy seamless instant UPI & Rupee checkout.
          </p>

          {/* Interactive Ticket Search Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit();
            }}
            className="w-full max-w-lg bg-white rounded-blob p-2.5 sm:p-3 border-[3px] border-toy-black shadow-toy-lg flex flex-col sm:flex-row items-center gap-2 mb-6 hover:shadow-pop-purple transition-all duration-300"
          >
            <div className="flex items-center gap-2.5 px-3 py-1 flex-1 w-full">
              <Search className="w-5 h-5 text-toy-black/50 shrink-0 stroke-[2.5]" />
              <input
                id="hero-phone-input"
                type="text"
                placeholder="Search concerts, IMAX premieres, tech summits..."
                value={keyword}
                onChange={(e) => onKeywordChange(e.target.value)}
                className="w-full font-body font-bold text-toy-black placeholder:text-toy-black/40 bg-transparent border-none focus:outline-none focus:ring-0 text-base"
              />
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 rounded-full bg-bubble-pink text-white font-display font-black text-base border-2 border-toy-black shadow-toy hover:bg-[#ff2a73] hover:-translate-y-0.5 active:translate-y-0.5 transition-all flex items-center justify-center whitespace-nowrap cursor-pointer"
            >
              <span>Find Tickets</span>
            </button>
          </form>
        </div>

        {/* Hero Right Column: Squishy 3D Neo-Memphis Featured Event Card */}
        <div className="lg:col-span-5 relative w-full flex justify-center min-w-0">
          <div className="relative w-full max-w-sm sm:max-w-md">
            <div className="absolute inset-0 bg-sky-azure rounded-[28px] sm:rounded-[36px] border-[3px] sm:border-[3.5px] border-toy-black transform rotate-1.5 sm:rotate-3 translate-x-1 sm:translate-x-2 translate-y-1.5 sm:translate-y-3 pointer-events-none"></div>

            <div className="relative w-full bg-white rounded-[28px] sm:rounded-[32px] border-[3px] sm:border-[3.5px] border-toy-black p-3.5 sm:p-5 shadow-toy-xl flex flex-col gap-3.5 sm:gap-4">
              <div className="relative w-full h-48 sm:h-56 rounded-2xl border-[2.5px] border-toy-black overflow-hidden bg-candy-purple/10">
                <img
                  src="/images/events/cyberpunk-imax.jpg"
                  alt="Cyberpunk 2099 IMAX Premiere"
                  className="w-full h-full object-cover"
                />

                <div className="absolute top-2.5 sm:top-3 left-2.5 sm:left-3 flex gap-1.5">
                  <span className="bg-sun-yellow text-toy-black text-[10px] sm:text-xs font-display font-black px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full border-2 border-toy-black shadow-[2px_2px_0px_#1E1B2E] flex items-center gap-1.5">
                    <Film size={12} className="text-toy-black" />
                    <span>IMAX 3D PREMIERE</span>
                  </span>
                </div>

                <div className="absolute top-2.5 sm:top-3 right-2.5 sm:right-3 w-10 h-10 sm:w-12 sm:h-12 bg-white/95 backdrop-blur-xs rounded-2xl border-2 border-toy-black shadow-toy flex items-center justify-center rotate-6 select-none p-1 hover:scale-110 transition-transform">
                  <PopcornBucketSticker size={26} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 bg-lilac-wash px-2.5 py-1 rounded-full border border-toy-black min-w-0">
                    <MapPin size={12} className="text-candy-purple shrink-0" />
                    <span className="font-display font-extrabold text-xs text-toy-black truncate max-w-[130px] sm:max-w-[180px]">
                      PVR INOX Laser IMAX Dome
                    </span>
                  </div>
                  <span className="font-display font-black text-xs text-candy-purple uppercase tracking-wider shrink-0">
                    Mumbai, MH
                  </span>
                </div>

                <h2 className="font-display font-black text-lg sm:text-xl leading-snug text-toy-black mt-1">
                  Cyberpunk 2099: Midnight IMAX 3D Premiere
                </h2>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-toy-black/70 font-body font-bold text-xs">
                  <span className="flex items-center gap-1 shrink-0">
                    <Calendar size={12} className="text-toy-black/60 shrink-0" /> Friday, Oct 24
                  </span>
                  <span className="text-toy-black/40 hidden xs:inline">•</span>
                  <span className="flex items-center gap-1 shrink-0">
                    <Clock size={12} className="text-toy-black/60 shrink-0" /> 9:00 PM IST
                  </span>
                  <span className="text-toy-black/40 hidden xs:inline">•</span>
                  <span className="text-bubble-pink font-extrabold shrink-0">162 min</span>
                </div>
              </div>

              <div className="bg-buttercream p-2.5 rounded-2xl border-2 border-toy-black">
                <div className="flex items-center justify-between text-xs font-display font-black text-toy-black mb-2 px-1">
                  <span>SELECT SHOWTIME</span>
                  <span className="text-bubble-pink">90 Seats Available</span>
                </div>
                <div className="grid grid-cols-2 xs:grid-cols-4 gap-1.5">
                  {['11:30 AM', '02:45 PM', '06:15 PM', '09:45 PM'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onOpenBookingModal(heroTargetEvent, st)}
                      className="py-1.5 px-1 rounded-xl font-display font-bold text-xs border-2 border-toy-black bg-white hover:bg-sun-yellow hover:scale-105 active:scale-95 transition-all text-center cursor-pointer shadow-[2px_2px_0px_#1E1B2E]"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenBookingModal(heroTargetEvent)}
                className="w-full py-3 rounded-full bg-sun-yellow hover:bg-[#ffe142] text-toy-black font-display font-black text-sm uppercase tracking-wider border-2 border-toy-black shadow-toy hover:-translate-y-0.5 active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Ticket size={16} />
                <span>SELECT SEATS & BOOK TICKETS</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
