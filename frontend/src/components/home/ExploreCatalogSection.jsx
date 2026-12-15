import React from 'react';
import { RotateCcw, Search } from 'lucide-react';
import EventCardSkeleton from '../EventCardSkeleton';
import { BentoSpotlightPass, ModernLandscapeTicketPass } from '../ModernTicketPass';
import { CityLocationSticker, TicketSticker } from '../CustomStickers';
import { INDIA_CITY_HUBS } from '../../data/mockEvents';

export default function ExploreCatalogSection({
  catalogRef,
  filters,
  setFilters,
  categories,
  categoryCounts,
  hasActiveFilters,
  applyLiveFilter,
  onSearchAndFilter,
  onClearSearch,
  loading,
  events,
  currentUser,
  onOpenBookingModal,
  onToggleWishlist,
  onJoinWaitlist,
  onDeleteEvent,
  showToast,
}) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12" id="explore" ref={catalogRef}>
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sun-yellow border-2 border-toy-black text-xs font-display font-black text-toy-black uppercase tracking-wider mb-2 shadow-sm">
          <span>Live Box Office Radar</span>
        </div>
        <h2 className="font-display font-black text-3xl sm:text-5xl text-toy-black tracking-tight">
          Trending Live Events & Screenings
        </h2>
      </div>

      {/* Real Search & Category Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-[28px] border-[3px] border-toy-black shadow-toy mb-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchAndFilter();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center"
        >
          <div className="bg-buttercream border-2 border-toy-black rounded-full px-4 py-2 flex flex-col justify-between">
            <label htmlFor="search-keyword" className="text-[10px] uppercase font-black text-toy-black/70">
              EVENT / ARTIST / MOVIE
            </label>
            <input
              id="search-keyword"
              type="text"
              placeholder="e.g. Cyberpunk, IMAX, Symphony..."
              value={filters.keyword}
              onChange={(e) => {
                const val = e.target.value;
                const nextFilters = { ...filters, keyword: val };
                setFilters(nextFilters);
                applyLiveFilter(nextFilters);
              }}
              className="bg-transparent text-sm font-bold text-toy-black placeholder:text-toy-black/40 focus:outline-none w-full border-none p-0"
            />
          </div>

          <div className="bg-buttercream border-2 border-toy-black rounded-full px-4 py-2 flex flex-col justify-between relative">
            <label htmlFor="search-category" className="text-[10px] uppercase font-black text-toy-black/70">
              CATEGORY
            </label>
            <select
              id="search-category"
              style={{ WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none' }}
              value={filters.category}
              onChange={(e) => {
                const nextFilters = { ...filters, category: e.target.value };
                setFilters(nextFilters);
                onSearchAndFilter(nextFilters);
              }}
              className="no-native-chevron bg-transparent text-sm font-bold text-toy-black focus:outline-none w-full cursor-pointer appearance-none border-none p-0 pr-6"
            >
              <option value="" className="bg-white text-toy-black">ALL EVENTS & SHOWS</option>
              <option value="CINEMA" className="bg-white text-toy-black">CINEMA & IMAX SCREENINGS</option>
              <option value="MUSIC" className="bg-white text-toy-black">LIVE CONCERTS & FESTIVALS</option>
              <option value="THEATER" className="bg-white text-toy-black">THEATER & BROADWAY</option>
              <option value="TECH" className="bg-white text-toy-black">TECH SUMMITS & HACKATHONS</option>
              <option value="SPORTS" className="bg-white text-toy-black">SPORTS & ARENA RACING</option>
            </select>
            <span className="material-symbols-outlined text-toy-black pointer-events-none absolute right-3 bottom-2 text-sm font-black">
              arrow_drop_down
            </span>
          </div>

          <div className="bg-buttercream border-2 border-toy-black rounded-full px-4 py-2 flex flex-col justify-between">
            <label htmlFor="search-city" className="text-[10px] uppercase font-black text-toy-black/70">
              CITY / VENUE
            </label>
            <input
              id="search-city"
              type="text"
              placeholder="e.g. Mumbai, Bengaluru, Delhi NCR, Goa..."
              value={filters.city}
              onChange={(e) => setFilters({ ...filters, city: e.target.value })}
              className="bg-transparent text-sm font-bold text-toy-black placeholder:text-toy-black/40 focus:outline-none w-full border-none p-0"
            />
          </div>

          <div className="col-span-1 sm:col-span-2 lg:col-span-1 flex gap-2">
            <button
              type="submit"
              className="flex-1 h-[48px] bg-sun-yellow hover:bg-[#ffe142] text-toy-black border-2 border-toy-black shadow-toy rounded-full flex items-center justify-center gap-2 text-xs font-display font-black uppercase transition-all cursor-pointer"
            >
              <span>SEARCH EVENTS</span>
              <Search size={15} />
            </button>
            {hasActiveFilters(filters) && (
              <button
                type="button"
                onClick={onClearSearch}
                className="w-[48px] h-[48px] bg-white hover:bg-buttercream text-toy-black border-2 border-toy-black rounded-full flex items-center justify-center cursor-pointer transition-colors shadow-toy"
                title="Clear filters"
              >
                <RotateCcw size={15} />
              </button>
            )}
          </div>
        </form>

        {/* Instant Category Filter Pills Strip */}
        <div className="mt-3.5 pt-3.5 border-t-2 border-dashed border-toy-black/15 flex flex-wrap items-center gap-2">
          <span className="text-[10px] uppercase font-display font-black text-toy-black/60 tracking-wider mr-1">
            CATEGORIES:
          </span>
          {categories.map((cat) => {
            const isActive = (filters.category || '') === cat.id;
            const count = categoryCounts[cat.key] ?? 0;
            const Icon = cat.icon;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  const nextFilters = { ...filters, category: cat.id };
                  setFilters(nextFilters);
                  onSearchAndFilter(nextFilters);
                }}
                className={`px-3 py-1.5 rounded-full font-display font-black text-xs border-2 border-toy-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-candy-purple text-white shadow-toy scale-105'
                    : 'bg-buttercream hover:bg-white text-toy-black hover:-translate-y-0.5 active:translate-y-0.5 shadow-[1.5px_1.5px_0px_#1E1B2E]'
                }`}
              >
                {Icon && <Icon size={13} className={isActive ? 'text-sun-yellow' : 'text-candy-purple'} />}
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full border border-toy-black font-black ${
                    isActive ? 'bg-sun-yellow text-toy-black' : 'bg-white text-toy-black'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Editorial Bento Showcase */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
          {[1, 2, 3, 4].map((i) => (
            <EventCardSkeleton key={i} />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white border-[3px] border-toy-black rounded-[32px] p-6 sm:p-10 text-center text-toy-black shadow-toy-lg">
          <div className="flex justify-center mb-3">
            <TicketSticker size={52} />
          </div>
          <h3 className="font-display font-black text-2xl sm:text-3xl mb-2">No Events Discovered Yet</h3>
          <p className="text-sm font-semibold text-toy-black/70 mb-6 max-w-sm mx-auto">
            No live events matched your criteria. Try adjusting your keyword or city filter!
          </p>
          <button
            type="button"
            onClick={onClearSearch}
            className="px-6 py-2.5 rounded-full bg-sun-yellow text-toy-black border-2 border-toy-black shadow-toy font-display font-black text-xs uppercase hover:bg-[#ffe142] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-6" id="parties-container">
          {events[0] && (
            <BentoSpotlightPass
              event={events[0]}
              currentUser={currentUser}
              onBook={(st) => onOpenBookingModal(events[0], st)}
              onWishlist={(e) => onToggleWishlist(events[0].id, e)}
              onWaitlist={(e) => onJoinWaitlist(events[0].id, e)}
              onDelete={(e) => onDeleteEvent(events[0].id, events[0].name, e)}
            />
          )}

          {events.length > 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
              {events.slice(1).map((event, idx) => (
                <ModernLandscapeTicketPass
                  key={event.id}
                  event={event}
                  index={idx + 1}
                  currentUser={currentUser}
                  onBook={(st) => onOpenBookingModal(event, st)}
                  onWishlist={(e) => onToggleWishlist(event.id, e)}
                  onWaitlist={(e) => onJoinWaitlist(event.id, e)}
                  onDelete={(e) => onDeleteEvent(event.id, event.name, e)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Neo-Memphis Live City Radar & Location Hub */}
      <div className="mt-8 sm:mt-10 bg-lilac-wash rounded-3xl border-[3px] border-toy-black p-4 sm:p-6 md:p-7 shadow-toy flex flex-col gap-4 sm:gap-5 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 min-w-0">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-white border-2 sm:border-[2.5px] border-toy-black shadow-toy flex items-center justify-center shrink-0 p-1.5 hover:rotate-3 transition-transform">
              <CityLocationSticker size={48} className="w-full h-full" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-mint-pop border border-toy-black text-[10px] font-display font-black uppercase text-toy-black shadow-[1.5px_1.5px_0px_#1E1B2E]">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse border border-toy-black"></span>
                  PAN-INDIA RADAR ACTIVE
                </span>
                {filters.city && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sun-yellow border border-toy-black text-[10px] font-display font-black uppercase text-toy-black shadow-[1.5px_1.5px_0px_#1E1B2E]">
                    CITY: {filters.city}
                    <button
                      type="button"
                      onClick={() => {
                        const nextFilters = { ...filters, city: '' };
                        setFilters(nextFilters);
                        onSearchAndFilter(nextFilters);
                        showToast('Showing all cities across India!', 'info');
                      }}
                      className="ml-1 hover:text-bubble-pink cursor-pointer font-black"
                      title="Clear city filter"
                    >
                      ✕
                    </button>
                  </span>
                )}
              </div>
              <h4 className="font-display font-black text-lg sm:text-2xl text-toy-black tracking-tight leading-snug">
                Looking for live shows in your city?
              </h4>
            </div>
          </div>

          {filters.city && (
            <button
              type="button"
              onClick={() => {
                const nextFilters = { ...filters, city: '' };
                setFilters(nextFilters);
                onSearchAndFilter(nextFilters);
                showToast('Showing events across all Indian cities!', 'info');
              }}
              className="self-start sm:self-center px-3.5 py-1.5 rounded-full font-display font-black text-xs uppercase tracking-wider border-2 border-toy-black bg-white hover:bg-buttercream text-toy-black shadow-toy transition-all whitespace-nowrap cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5"
            >
              View All Cities ➔
            </button>
          )}
        </div>

        <p className="font-body font-semibold text-xs sm:text-sm text-toy-black/75 -mt-1 max-w-2xl leading-relaxed">
          From intimate indie concerts to IMAX midnight premieres across India. Tap your city hub to filter instantly:
        </p>

        <div className="pt-3 border-t-2 border-toy-black/15 flex flex-wrap items-center gap-2">
          <span className="text-[10px] sm:text-[11px] font-display font-black uppercase text-toy-black/60 mr-0.5 tracking-wider">
            SELECT CITY:
          </span>
          {INDIA_CITY_HUBS.map((cityItem) => {
            const isSelected =
              (!filters.city && cityItem.value === '') ||
              (filters.city && cityItem.value && filters.city.toLowerCase().includes(cityItem.value.toLowerCase()));

            return (
              <button
                key={cityItem.name}
                type="button"
                onClick={() => {
                  const nextFilters = { ...filters, city: cityItem.value };
                  setFilters(nextFilters);
                  onSearchAndFilter(nextFilters);
                  showToast(
                    cityItem.value
                      ? `Exploring live events in ${cityItem.name}!`
                      : 'Showing events across all Indian cities!',
                    'info'
                  );
                }}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-display font-black uppercase tracking-wide border-2 border-toy-black transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-sun-yellow text-toy-black shadow-toy scale-105'
                    : 'bg-white text-toy-black hover:bg-buttercream hover:-translate-y-0.5 active:translate-y-0.5 shadow-[2px_2px_0px_#1E1B2E]'
                }`}
              >
                {cityItem.name}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
