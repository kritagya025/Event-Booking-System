import React from 'react';
import { CircusTentSticker } from '../CustomStickers';

export default function CreatorArcadeBar({ onQuickCreate }) {
  return (
    <section className="w-full bg-white py-10 border-y-[3.5px] border-toy-black relative" id="creator-box">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="bg-buttercream rounded-[30px] border-[3px] border-toy-black p-6 sm:p-8 shadow-toy-lg flex flex-col lg:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute -right-8 -bottom-8 w-36 h-36 rounded-full bg-sun-yellow/40 border-2 border-toy-black -z-0 pointer-events-none"></div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 relative z-10">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-bubble-pink text-white border-[2.5px] border-toy-black shadow-toy flex items-center justify-center shrink-0 rotate-[-4deg] p-1">
              <CircusTentSticker size={40} />
            </div>
            <div>
              <h3 className="font-display font-black text-xl sm:text-3xl text-toy-black">
                Host an Event or Screening?
              </h3>
              <p className="font-body font-semibold text-xs sm:text-base text-toy-black/75 mt-0.5">
                Launch ticket sales, auditorium seat maps, and instant QR check-in in seconds.
              </p>
            </div>
          </div>

          <form
            onSubmit={onQuickCreate}
            className="w-full lg:w-auto flex-1 max-w-lg flex flex-col sm:flex-row items-stretch gap-2.5 relative z-10"
          >
            <div className="relative flex-1 bg-white rounded-full border-2 border-toy-black px-4 sm:px-5 py-2.5 sm:py-3 flex items-center shadow-inner">
              <input
                id="party-name-input"
                type="text"
                placeholder="e.g. Electric Symphony World Tour 2026..."
                required
                className="w-full font-body font-bold text-toy-black placeholder:text-toy-black/40 bg-transparent border-none focus:outline-none focus:ring-0 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-6 sm:px-7 py-2.5 sm:py-3 rounded-full bg-sun-yellow hover:bg-[#ffe142] text-toy-black font-display font-black text-sm uppercase tracking-wide border-2 border-toy-black shadow-toy hover:-translate-y-0.5 active:translate-y-0.5 transition-all whitespace-nowrap flex items-center justify-center cursor-pointer"
            >
              <span>Create Event</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
