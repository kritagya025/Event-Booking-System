import React from 'react';
import { TicketSticker } from '../CustomStickers';

export default function Footer({
  onExploreClick,
  onOpenTerms,
  onOpenPrivacy,
  onOpenStatus,
  onOpenApiDocs,
  onOpenCookies,
}) {
  return (
    <footer className="w-full bg-toy-black text-buttercream border-t-[3.5px] border-toy-black pt-10 sm:pt-12 pb-12 sm:pb-16 relative z-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sun-yellow border-2 border-toy-black flex items-center justify-center shadow-toy">
            <TicketSticker size={25} />
          </div>
          <div>
            <span className="font-display font-black text-2xl tracking-tight text-white">EventHub</span>
            <p className="font-body font-medium text-xs text-buttercream/60">
              Real-time live event ticketing & seat reservation platform.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 font-display font-bold text-[11px] sm:text-xs uppercase tracking-wider text-buttercream/80 text-center">
          <a
            href="#explore"
            onClick={(e) => {
              e.preventDefault();
              onExploreClick();
            }}
            className="hover:text-sun-yellow transition-colors"
          >
            Explore Events
          </a>
          <a
            href="#creator-box"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('creator-box')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="hover:text-mint-pop transition-colors"
          >
            Box Office Launch
          </a>
          <a
            href="#terms"
            onClick={(e) => {
              e.preventDefault();
              onOpenTerms();
            }}
            className="hover:text-candy-purple transition-colors"
          >
            Terms
          </a>
          <a
            href="#privacy"
            onClick={(e) => {
              e.preventDefault();
              onOpenPrivacy();
            }}
            className="hover:text-bubble-pink transition-colors"
          >
            Privacy
          </a>
          <a
            href="#status"
            onClick={(e) => {
              e.preventDefault();
              onOpenStatus();
            }}
            className="hover:text-mint-pop transition-colors"
          >
            Status
          </a>
          <a
            href="#docs"
            onClick={(e) => {
              e.preventDefault();
              onOpenApiDocs();
            }}
            className="hover:text-sky-azure transition-colors"
          >
            API Docs
          </a>
          <a
            href="#cookies"
            onClick={(e) => {
              e.preventDefault();
              onOpenCookies();
            }}
            className="hover:text-sun-yellow transition-colors"
          >
            Cookies
          </a>
        </div>

        <div className="text-[11px] sm:text-xs font-body font-semibold text-buttercream/60 bg-white/10 px-3.5 py-1.5 rounded-full border border-white/20 text-center">
          © 2026 EventHub Inc. • Keep it joyful.
        </div>
      </div>
    </footer>
  );
}
