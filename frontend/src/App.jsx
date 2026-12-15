import React, { useState, useEffect, useRef } from 'react';
import Navbar from './components/Navbar';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import SeatMapModal from './components/SeatMapModal';
import CheckInModal from './components/CheckInModal';
import AdminDashboard from './components/AdminDashboard';
import MyBookings from './components/MyBookings';
import Wishlist from './components/Wishlist';
import CreateEventModal from './components/CreateEventModal';
import ProfileDashboard from './components/ProfileDashboard';
import TermsModal from './components/TermsModal';
import PrivacyModal from './components/PrivacyModal';
import SystemStatusModal from './components/SystemStatusModal';
import DatabaseConsoleModal from './components/DatabaseConsoleModal';
import CookiesModal from './components/CookiesModal';
import ApiDocsModal from './components/ApiDocsModal';
import EventHubArcadeRunner from './components/EventHubArcadeRunner';
import WelcomeDiscoveryPortal from './components/WelcomeDiscoveryPortal';
import FastDesignStudio from './components/FastDesignStudio';
import ToastContainer from './components/common/ToastContainer';
import HeroSection from './components/home/HeroSection';
import CreatorArcadeBar from './components/home/CreatorArcadeBar';
import ToyboxFeaturesSection from './components/home/ToyboxFeaturesSection';
import ExploreCatalogSection from './components/home/ExploreCatalogSection';
import Footer from './components/home/Footer';
import { useToasts } from './hooks/useToasts';
import { useEventCatalog } from './hooks/useEventCatalog';
import { getStoredUser, clearAuthSession } from './services/api';
import { deleteEventById } from './services/eventsApi';
import { addToWishlist, joinWaitlist } from './services/bookingsApi';
import { subscribeCurrencyChange } from './services/currency';
import { mockEvents } from './data/mockEvents';

const SHOW_REALTIME_TICKET_COUNTER = false;
const VALID_TABS = ['home', 'explore', 'admin', 'my-bookings', 'wishlist', 'profile', 'login', 'register', 'studio', 'agency'];

function getInitialTab() {
  const hash = window.location.hash.replace('#', '');
  if (hash && VALID_TABS.includes(hash)) return hash;
  const saved = localStorage.getItem('active_nav_tab');
  if (saved && VALID_TABS.includes(saved)) return saved;
  return 'home';
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [activeTab, setActiveTabState] = useState(getInitialTab);
  const [showWelcomePortal, setShowWelcomePortal] = useState(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash && hash !== 'home' && hash !== 'explore' && hash !== 'intro') return false;
    return true;
  });

  const [, setCurrencyState] = useState(Date.now());
  const [isSeatMapOpen, setIsSeatMapOpen] = useState(false);
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [isCreateEventOpen, setIsCreateEventOpen] = useState(false);
  const [createEventInitialName, setCreateEventInitialName] = useState('');

  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isSystemStatusOpen, setIsSystemStatusOpen] = useState(false);
  const [isDatabaseConsoleOpen, setIsDatabaseConsoleOpen] = useState(false);
  const [isCookiesOpen, setIsCookiesOpen] = useState(false);
  const [isApiDocsOpen, setIsApiDocsOpen] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [vibeMode, setVibeMode] = useState({
    title: '140BPM Feral Warehouse Rave! (Maximum Euphoria)',
    color: '#FF4081',
    id: 'feral',
  });

  const catalogRef = useRef(null);
  const { toasts, showToast } = useToasts();
  const {
    events,
    setEvents,
    popularEvents,
    setPopularEvents,
    loading,
    totalTicketsBooked,
    filters,
    setFilters,
    filtersRef,
    categories,
    categoryCounts,
    hasActiveFilters,
    applyLiveFilter,
    handleSearchAndFilter,
    handleClearSearch,
    fetchCatalogData,
    scrollToResults,
  } = useEventCatalog(catalogRef);

  const setActiveTab = (tab) => {
    const target = VALID_TABS.includes(tab) ? tab : 'home';
    setActiveTabState(target);
    localStorage.setItem('active_nav_tab', target);
    window.location.hash = target;
  };

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'intro') {
        setActiveTabState('home');
        setShowWelcomePortal(true);
      } else if (hash && VALID_TABS.includes(hash)) {
        setActiveTabState(hash);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => subscribeCurrencyChange(() => setCurrencyState(Date.now())), []);

  useEffect(() => {
    const onAuthExpired = () => {
      clearAuthSession();
      setCurrentUser(null);
      setActiveTabState('home');
      localStorage.setItem('active_nav_tab', 'home');
      window.location.hash = 'home';
      showToast('Signed out of session', 'info');
    };
    window.addEventListener('auth-expired', onAuthExpired);
    return () => window.removeEventListener('auth-expired', onAuthExpired);
  }, [showToast]);

  const handleLogout = () => {
    clearAuthSession();
    setCurrentUser(null);
    setActiveTab('home');
    showToast('Signed out of session', 'info');
  };

  const handleNavigate = (tab, params = {}) => {
    let targetTab = tab;
    if (currentUser && currentUser.role === 'ORGANIZER' && (targetTab === 'my-bookings' || targetTab === 'wishlist')) {
      showToast('Organizers do not have customer booking pages.', 'info');
      targetTab = 'home';
    }
    const finalTab = targetTab === 'events' || targetTab === 'explore' ? 'home' : targetTab;
    setActiveTabState(finalTab);
    localStorage.setItem('active_nav_tab', finalTab);
    window.location.hash = finalTab;

    if (params.keyword !== undefined) {
      const nextFilters = { ...filtersRef.current, keyword: params.keyword };
      setFilters(nextFilters);
      handleSearchAndFilter(nextFilters);
    }
    if (params.category !== undefined) {
      const nextFilters = { ...filtersRef.current, category: params.category };
      setFilters(nextFilters);
      handleSearchAndFilter(nextFilters);
    }
    if (tab === 'checkin') setIsCheckInOpen(true);
    if (tab === 'create-event') setIsCreateEventOpen(true);

    if (tab === 'events' || tab === 'explore' || tab === 'all-events') {
      setTimeout(() => {
        scrollToResults();
      }, 100);
    }
  };

  const handleToggleWishlist = async (eventId, e) => {
    e.stopPropagation();
    if (!currentUser) {
      handleNavigate('login');
      return;
    }
    try {
      await addToWishlist(eventId);
      showToast('Event added to your wishlist', 'success');
    } catch {
      showToast('Event is already in your wishlist', 'info');
    }
  };

  const handleJoinWaitlist = async (eventId, e) => {
    e.stopPropagation();
    if (!currentUser) {
      handleNavigate('login');
      return;
    }
    try {
      await joinWaitlist(eventId);
      showToast('Enrolled in waitlist! We will notify you when a seat frees up.', 'success');
    } catch (err) {
      showToast(err.message || 'Already enrolled on waitlist for this event', 'info');
    }
  };

  const openBookingModal = (event, preferredShowtime = null) => {
    const targetEvent = event || popularEvents[0] || events[0] || mockEvents[0];
    if (!targetEvent) {
      showToast('No event selected', 'info');
      return;
    }
    if (!currentUser) {
      handleNavigate('login');
      showToast('Please sign in to select seats and book passes', 'info');
      return;
    }
    setSelectedEvent(preferredShowtime ? { ...targetEvent, initialShowtime: preferredShowtime } : targetEvent);
    setIsSeatMapOpen(true);
  };

  const handleDeleteEvent = async (eventId, eventName, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`Are you sure you want to remove event "${eventName || 'this event'}"?`)) return;

    setEvents((prev) => prev.filter((item) => item.id !== eventId));
    setPopularEvents((prev) => prev.filter((item) => item.id !== eventId));

    try {
      await deleteEventById(eventId);
      showToast('Event removed successfully', 'success');
      fetchCatalogData(true);
    } catch (err) {
      showToast(err.message || 'Failed to remove event', 'error');
      fetchCatalogData(true);
    }
  };

  const handleSetVibe = (id, desc, color) => {
    setVibeMode({ id, title: desc, color });
    showToast(`Crowd vibe changed to: ${desc}`, 'info');
  };

  const handleCreatePartyQuick = (e) => {
    e.preventDefault();
    const input = document.getElementById('party-name-input');
    const val = input ? input.value.trim() : '';
    if (!val) return;
    setCreateEventInitialName(val);
    setIsCreateEventOpen(true);
    showToast(`Prepping event: "${val}"! Launching box office...`, 'success');
    input.value = '';
  };

  if (activeTab === 'studio' || activeTab === 'agency') {
    return <FastDesignStudio onBackToEventHub={() => setActiveTab('home')} />;
  }

  if (activeTab === 'login') {
    return (
      <div className="bg-buttercream min-h-screen text-toy-black">
        <LoginPage
          onAuthSuccess={(user) => {
            setCurrentUser(user);
            setActiveTab('home');
          }}
          onNavigate={handleNavigate}
          showToast={showToast}
        />
        <ToastContainer toasts={toasts} />
      </div>
    );
  }

  if (activeTab === 'register') {
    return (
      <div className="bg-buttercream min-h-screen text-toy-black">
        <RegisterPage
          onAuthSuccess={(user) => {
            setCurrentUser(user);
            setActiveTab('home');
          }}
          onNavigate={handleNavigate}
          showToast={showToast}
        />
        <ToastContainer toasts={toasts} />
      </div>
    );
  }

  return (
    <div className="bg-buttercream text-toy-black antialiased relative selection:bg-bubble-pink selection:text-white min-h-screen overflow-x-clip font-body">
      {showWelcomePortal && (activeTab === 'home' || activeTab === 'explore') ? (
        <WelcomeDiscoveryPortal
          onDiscover={() => {
            setShowWelcomePortal(false);
            setActiveTab('home');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
        />
      ) : (
        <div className="w-full min-h-screen flex flex-col flex-1">
          <Navbar
            currentUser={currentUser}
            onNavigate={handleNavigate}
            activeTab={activeTab}
            onLogout={handleLogout}
            onOpenIntro={() => {
              window.scrollTo({ top: 0, behavior: 'instant' });
              setShowWelcomePortal(true);
              window.location.hash = 'intro';
            }}
            searchKeyword={filters.keyword}
            onSearchChange={(kw) => {
              const nextFilters = { ...filtersRef.current, keyword: kw };
              setFilters(nextFilters);
              applyLiveFilter(nextFilters);
            }}
          />

          {activeTab === 'admin' ? (
            <AdminDashboard showToast={showToast} />
          ) : activeTab === 'profile' ? (
            <ProfileDashboard
              currentUser={currentUser}
              onNavigate={handleNavigate}
              showToast={showToast}
              onUpdateUser={(updated) => setCurrentUser(updated)}
              onLogout={handleLogout}
            />
          ) : activeTab === 'my-bookings' ? (
            <MyBookings currentUser={currentUser} showToast={showToast} />
          ) : activeTab === 'wishlist' ? (
            <Wishlist currentUser={currentUser} onSelectEvent={openBookingModal} showToast={showToast} />
          ) : (
            <main className="w-full relative z-10 pt-4 sm:pt-6 pb-32 sm:pb-36 min-w-0">
              <HeroSection
                showRealtimeCounter={SHOW_REALTIME_TICKET_COUNTER}
                totalTicketsBooked={totalTicketsBooked}
                keyword={filters.keyword}
                onKeywordChange={(kw) => {
                  const nextFilters = { ...filters, keyword: kw };
                  setFilters(nextFilters);
                  applyLiveFilter(nextFilters);
                }}
                onSearchSubmit={() => {
                  handleSearchAndFilter();
                  scrollToResults();
                }}
                featuredEvent={popularEvents[0] || events[1] || events[0] || mockEvents[1]}
                onOpenBookingModal={openBookingModal}
              />

              {/* Wavy Neo-Memphis Section Divider 1 */}
              <div className="w-full overflow-hidden leading-none -mb-1">
                <svg className="relative block w-full h-12 sm:h-16 text-white fill-current" preserveAspectRatio="none" viewBox="0 0 1200 120">
                  <path d="M0,0 C150,90 350,-40 500,60 C650,160 900,10 1200,40 L1200,120 L0,120 Z"></path>
                </svg>
              </div>

              <CreatorArcadeBar onQuickCreate={handleCreatePartyQuick} />

              {/* Wavy Neo-Memphis Section Divider 2 */}
              <div className="w-full overflow-hidden leading-none -mt-1 mb-6 rotate-180">
                <svg className="relative block w-full h-10 sm:h-14 text-white fill-current" preserveAspectRatio="none" viewBox="0 0 1200 120">
                  <path d="M0,0 C150,90 350,-40 500,60 C650,160 900,10 1200,40 L1200,120 L0,120 Z"></path>
                </svg>
              </div>

              <ToyboxFeaturesSection vibeMode={vibeMode} onSetVibe={handleSetVibe} />

              <ExploreCatalogSection
                catalogRef={catalogRef}
                filters={filters}
                setFilters={setFilters}
                categories={categories}
                categoryCounts={categoryCounts}
                hasActiveFilters={hasActiveFilters}
                applyLiveFilter={applyLiveFilter}
                onSearchAndFilter={handleSearchAndFilter}
                onClearSearch={handleClearSearch}
                loading={loading}
                events={events}
                currentUser={currentUser}
                onOpenBookingModal={openBookingModal}
                onToggleWishlist={handleToggleWishlist}
                onJoinWaitlist={handleJoinWaitlist}
                onDeleteEvent={handleDeleteEvent}
                showToast={showToast}
              />

              <EventHubArcadeRunner />
            </main>
          )}

          <Footer
            onExploreClick={scrollToResults}
            onOpenTerms={() => setIsTermsOpen(true)}
            onOpenPrivacy={() => setIsPrivacyOpen(true)}
            onOpenStatus={() => setIsSystemStatusOpen(true)}
            onOpenApiDocs={() => setIsApiDocsOpen(true)}
            onOpenCookies={() => setIsCookiesOpen(true)}
          />
        </div>
      )}

      {/* Modals */}
      <SeatMapModal
        isOpen={isSeatMapOpen}
        onClose={() => setIsSeatMapOpen(false)}
        event={selectedEvent}
        currentUser={currentUser}
        showToast={showToast}
        onBookingSuccess={() => {
          setActiveTab('my-bookings');
          fetchCatalogData();
        }}
      />
      <CheckInModal isOpen={isCheckInOpen} onClose={() => setIsCheckInOpen(false)} showToast={showToast} />
      <CreateEventModal
        isOpen={isCreateEventOpen}
        onClose={() => setIsCreateEventOpen(false)}
        showToast={showToast}
        initialName={createEventInitialName}
        onEventCreated={(newEvent) => {
          if (newEvent) {
            setEvents((prev) => [newEvent, ...prev.filter((e) => e.id !== newEvent.id)]);
            setPopularEvents((prev) => [newEvent, ...prev.filter((e) => e.id !== newEvent.id)]);
          }
          fetchCatalogData(true);
        }}
      />
      <TermsModal isOpen={isTermsOpen} onClose={() => setIsTermsOpen(false)} />
      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
      <SystemStatusModal isOpen={isSystemStatusOpen} onClose={() => setIsSystemStatusOpen(false)} />
      <DatabaseConsoleModal isOpen={isDatabaseConsoleOpen} onClose={() => setIsDatabaseConsoleOpen(false)} />
      <CookiesModal isOpen={isCookiesOpen} onClose={() => setIsCookiesOpen(false)} showToast={showToast} />
      <ApiDocsModal isOpen={isApiDocsOpen} onClose={() => setIsApiDocsOpen(false)} />

      <ToastContainer toasts={toasts} />
    </div>
  );
}
