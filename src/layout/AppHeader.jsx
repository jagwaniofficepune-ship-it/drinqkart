import { ModuleIcon } from './PortalIcons'
import './portal.css'
import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChatStore } from '../store/useChatStore';
import { supabase } from '../lib/supabase';
import { getVisibleSystems, getActiveSystem } from './systemsConfig';
import { LogOut, HelpCircle, Menu, X, ChevronDown, Video, PlayCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import HelpCenterModal from '../components/help-center/HelpCenterModal';
import AddTutorialVideoModal from '../components/AddTutorialVideoModal';
import TutorialVideosModal from '../components/TutorialVideosModal';

const AppHeader = ({ isMobileMenuOpen, onToggleMobileMenu }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isTutorialModalOpen, setIsTutorialModalOpen] = useState(false);
  const [assignedCount, setAssignedCount] = useState(0);

  const tabsContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const visibleSystems = getVisibleSystems(user);
  const activeSystem = getActiveSystem(visibleSystems, location.pathname);

  // Check scroll bounds
  const checkScroll = () => {
    const el = tabsContainerRef.current;
    if (el) {
      setCanScrollLeft(el.scrollLeft > 4);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [visibleSystems]);

  // Scroll active system into view
  useEffect(() => {
    const el = tabsContainerRef.current;
    if (el && activeSystem) {
      const activeBtn = el.querySelector(`[data-system-id="${activeSystem.id}"]`);
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
      setTimeout(checkScroll, 300);
    }
  }, [activeSystem?.id, location.pathname]);

  const scrollTabs = (direction) => {
    const el = tabsContainerRef.current;
    if (el) {
      const scrollAmount = direction === 'left' ? -260 : 260;
      el.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(checkScroll, 300);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleOpenWhatsAppLiveChats = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    useChatStore.getState().setActiveDashboardTab('whatsapp');
    navigate('/systems/whatsapp?tab=whatsapp');
  };

  const userObj = user || {};
  const userName = userObj.user_name || userObj.username || 'User';
  const role = (userObj.role || (typeof localStorage !== 'undefined' ? localStorage.getItem('role') || localStorage.getItem('currentUserRole') : '') || 'User').toLowerCase().trim();
  const isAdmin =
    role === 'admin' ||
    role === 'masteradmin' ||
    role === 'superadmin' ||
    role === 'hod';

  const [profileImage, setProfileImage] = useState(() => {
    return userObj.profile_image || (typeof localStorage !== 'undefined' ? localStorage.getItem('profile_image') : '') || '';
  });
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const syncImage = () => {
      const stored = (typeof localStorage !== 'undefined' ? localStorage.getItem('profile_image') : '') || '';
      if (stored) {
        setProfileImage(stored);
        setImgError(false);
      }
    };
    syncImage();
    window.addEventListener('profile_image_updated', syncImage);
    window.addEventListener('storage', syncImage);
    return () => {
      window.removeEventListener('profile_image_updated', syncImage);
      window.removeEventListener('storage', syncImage);
    };
  }, []);

  useEffect(() => {
    if (userObj.profile_image) {
      setProfileImage(userObj.profile_image);
      setImgError(false);
    } else {
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('profile_image') : '';
      if (stored) {
        setProfileImage(stored);
        setImgError(false);
      } else if (userObj.id || (userName && userName !== 'User')) {
        let q = supabase.from('users').select('profile_image');
        if (userObj.id) q = q.eq('id', userObj.id);
        else q = q.ilike('user_name', userName);
        q.maybeSingle().then(({ data }) => {
          if (data?.profile_image) {
            setProfileImage(data.profile_image);
            setImgError(false);
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem('profile_image', data.profile_image);
            }
          }
        });
      }
    }
  }, [userObj.profile_image, userObj.id, userName]);

  const lastFetchRef = useRef(0);

  // Fetch count of pending/in-progress help tickets assigned to the logged in user
  // With strict 2-minute (120,000 ms) throttle across page navigations to protect Supabase
  const fetchAssignedCount = useCallback(async (force = false) => {
    const candidateNames = [
      user?.user_name,
      user?.username,
      user?.name,
      typeof localStorage !== 'undefined' ? localStorage.getItem('user_name') : null,
      typeof localStorage !== 'undefined' ? localStorage.getItem('username') : null,
    ].filter(Boolean).map(n => String(n).trim().toLowerCase());

    if (candidateNames.length === 0) {
      setAssignedCount(0);
      return;
    }

    // Strict 2-minute throttle: on page switches, only query if >= 2 mins have passed.
    // On page refresh or when explicitly forced (e.g. ticket submission), lastFetchRef is 0 or force=true.
    const now = Date.now();
    if (!force && now - lastFetchRef.current < 120000) {
      return;
    }
    lastFetchRef.current = now;

    try {
      const { data, error } = await supabase
        .from('help_center_records')
        .select('ticket_id, assigned_to, status')
        .not('assigned_to', 'is', null)
        .in('status', ['In Progress', 'Hold', 'Open']);

      if (!error && data) {
        const myCount = data.filter(r => {
          const assigned = String(r.assigned_to || '').trim().toLowerCase();
          return candidateNames.includes(assigned);
        }).length;
        setAssignedCount(myCount);
      }
    } catch (err) {
      console.error('Error fetching assigned help tickets count in AppHeader:', err);
    }
  }, [user?.user_name, user?.username, user?.id]);

  // Fetches on initial page load / refresh and on route change if >= 2 minutes have elapsed
  useEffect(() => {
    fetchAssignedCount();
  }, [location.pathname, fetchAssignedCount]);

  return (
    <header className="dk-header flex flex-col shrink-0 z-30 min-w-0">
      {/* Mobile Top Header (< 768px): Upper left hamburger button opens sidebar drawer */}
      <div className="md:hidden bg-white px-3 py-2 flex items-center justify-between border-b border-gray-200 shadow-xs">
        <div className="flex items-center gap-2.5">
          {/* Upper Left Hamburger Icon */}
          <button
            onClick={onToggleMobileMenu}
            className="p-2 rounded-lg bg-gray-50 border border-gray-200 text-[#334155] hover:bg-[#4353FF]/15 active:scale-95 transition-all cursor-pointer flex items-center justify-center shadow-2xs"
            aria-label="Open Sidebar Menu"
            title="Open Menu"
          >
            {isMobileMenuOpen ? <X size={22} className="text-[#3847DF]" /> : <Menu size={22} className="text-[#334155]" />}
          </button>

          <Link to="/" className="flex items-center gap-2">
            <span className="dk-logo"><img src="/drinqkart.svg" alt="DrinqKart" width="40" height="40" /></span>
            <span className="font-['Times_New_Roman',serif] text-lg font-extrabold tracking-tight leading-none text-[#650e20]">Drinq<span className="text-[#e2b655]">Kart</span></span>
          </Link>
        </div>

        {/* Right Header: Active System Indicator Pill + Help & Profile */}
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              onClick={() => setIsVideoModalOpen(true)}
              className="hidden lg:inline-flex p-1.5 bg-[#334155] text-amber-400 rounded-full transition-transform active:scale-95 cursor-pointer shadow-xs border border-[#4353FF]/40"
              title="Add Page Tutorial Video (Admin Only)"
            >
              <Video size={15} />
            </button>
          )}

          <button
            onClick={() => setIsTutorialModalOpen(true)}
            className="hidden lg:inline-flex p-1.5 bg-slate-900 text-amber-400 rounded-full transition-transform active:scale-95 cursor-pointer shadow-xs border border-amber-400/40"
            title="Watch Page Tutorial Videos"
          >
            <PlayCircle size={16} />
          </button>

          {activeSystem && (
            <div className="hidden lg:block px-2.5 py-1 bg-[#334155] text-[#4353FF] rounded-full text-[11px] font-bold shadow-xs">
              <span className="truncate max-w-25 block">{activeSystem.displayLabel || activeSystem.label}</span>
            </div>
          )}

          <button
            onClick={() => setIsHelpModalOpen(true)}
            className="relative p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full transition-transform active:scale-95 cursor-pointer"
            title={assignedCount > 0 ? `Help Center (${assignedCount} task${assignedCount > 1 ? 's' : ''} assigned to you)` : "Help Center"}
          >
            <HelpCircle size={16} />
            {assignedCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.5 bg-amber-400 text-slate-950 rounded-full text-[9px] font-black leading-none shadow-sm animate-pulse border border-white">
                {assignedCount}
              </span>
            )}
          </button>

          <Link
            to="/systems/profile"
            title="View Profile & Settings"
            className="w-8 h-8 rounded-full bg-transparent flex items-center justify-center font-bold text-[10px] uppercase hover:scale-105 active:scale-95 transition-all cursor-pointer overflow-hidden shrink-0"
          >
            {profileImage && !imgError ? (
              <img 
                src={profileImage} 
                alt={userName} 
                className="w-full h-full object-cover rounded-full" 
                onError={() => setImgError(true)} 
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-[#4353FF] text-white">{userName.slice(0, 2)}</span>
            )}
          </Link>

          <button
            id="mobile-header-logout-btn"
            onClick={handleLogout}
            title="Logout"
            className="p-1.5 rounded-full text-[#3847DF] hover:bg-[#4353FF]/10 transition-colors cursor-pointer flex items-center justify-center"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      {/* Desktop Upper Bar (>= 768px): Unchanged desktop view */}
      <div className="dk-top hidden md:flex px-6 py-2.5 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="dk-logo"><img src="/drinqkart.svg" alt="DrinqKart" width="40" height="40" /></span>
          <div className="flex flex-col">
            <span className="font-['Times_New_Roman',serif] text-lg font-extrabold tracking-tight leading-none text-[#650e20]">Drinq<span className="text-[#e2b655]">Kart</span></span>
            <span className="text-[9px] uppercase tracking-widest text-[#650e20] font-sans">
              Enterprise ERP &amp; Operations
            </span>
          </div>
        </Link>

        {/* Right Header: Help Center Button + Welcome User (Clickable Profile) + Logout */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsHelpModalOpen(true)}
            className="relative flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
            title={assignedCount > 0 ? `Help Center (${assignedCount} task${assignedCount > 1 ? 's' : ''} assigned to you)` : "Open Help Center Support"}
          >
            <HelpCircle size={15} className="text-white" />
            <span>Help Center</span>
            {assignedCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 bg-amber-400 text-slate-950 rounded-full text-[10px] font-black leading-none shadow-sm animate-pulse">
                {assignedCount}
              </span>
            )}
          </button>

          {/* Welcome User (Profile Link) & Clickable Profile Avatar (WhatsApp Live Chats) */}
          <div className="flex items-center gap-2.5 text-xs text-[#334155]">
            <Link 
              to="/systems/profile" 
              title="View Profile & Settings"
              className="flex items-center gap-1 hover:opacity-85 transition-opacity cursor-pointer group"
            >
              <span className="text-gray-500 font-sans group-hover:text-gray-700">Welcome,</span>
              <span className="font-semibold capitalize font-sans group-hover:underline">{userName}</span>
            </Link>

            <Link
              to="/systems/profile"
              title="View Profile & Settings"
              className="w-9 h-9 rounded-full bg-transparent flex items-center justify-center font-bold text-xs uppercase hover:scale-110 active:scale-95 transition-all cursor-pointer overflow-hidden shrink-0 group focus:outline-none"
            >
              {profileImage && !imgError ? (
                <img 
                  src={profileImage} 
                  alt={userName} 
                  className="w-full h-full object-cover rounded-full" 
                  onError={() => setImgError(true)} 
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-[#4353FF] text-white">{userName.slice(0, 2)}</span>
              )}
            </Link>
          </div>

          <div className="h-5 w-px bg-gray-200" />

          <button
            id="app-header-logout-btn"
            onClick={handleLogout}
            title="Logout"
            className="flex items-center justify-center p-2 rounded-full text-[#3847DF] hover:bg-[#4353FF]/10 transition-colors cursor-pointer"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* Help Center Interactive Support Modal */}
      <HelpCenterModal
        isOpen={isHelpModalOpen}
        onClose={() => {
          setIsHelpModalOpen(false);
          fetchAssignedCount(true);
        }}
        onTasksUpdated={() => fetchAssignedCount(true)}
      />

      {/* Add Tutorial Video Modal for Admins */}
      <AddTutorialVideoModal
        isOpen={isVideoModalOpen}
        onClose={() => setIsVideoModalOpen(false)}
        currentLocation={location}
        currentUser={userObj}
      />

      {/* Page Tutorial Videos Sidebar Modal Viewport */}
      <TutorialVideosModal
        isOpen={isTutorialModalOpen}
        onClose={() => setIsTutorialModalOpen(false)}
        currentUser={userObj}
      />

      {/* Desktop Main Top Navigation Tabs Bar (>= 768px) with Horizontal Scroll & Containment */}
      <nav aria-label="ERP Modules" className="dk-dock hidden md:flex relative min-w-0 overflow-hidden">
        {/* Left Scroll Button */}
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollTabs('left')}
            className="absolute left-0 top-0 bottom-0 z-20 px-1.5 bg-linear-to-r from-white via-white to-transparent flex items-center justify-center text-slate-600 hover:text-black hover:scale-110 transition-all cursor-pointer shadow-sm"
            title="Scroll Left"
          >
            <ChevronLeft size={18} className="stroke-[2.5]" />
          </button>
        )}

        {/* System Module Tabs Strip */}
        <div
          ref={tabsContainerRef}
          onScroll={checkScroll}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          className="flex items-center w-full min-w-0 overflow-x-auto [ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden [&::-webkit-scrollbar]:h-0 scroll-smooth px-1"
        >
          {visibleSystems.map((system) => {
            const isActive = activeSystem?.id === system.id && location.pathname !== '/systems/profile';
            const defaultSubtabUrl = system.subtabs.find((s) => s.to)?.to || system.base;

            return (
              <Link
                key={system.id}
                to={defaultSubtabUrl}
                data-system-id={system.id}
                aria-current={isActive ? "page" : undefined}
                className="dk-tab"
              >
                <ModuleIcon id={system.id} active={isActive} />
                <span>{system.displayLabel || system.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Right Scroll Button */}
        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollTabs('right')}
            className="absolute right-0 top-0 bottom-0 z-20 px-1.5 bg-linear-to-l from-white via-white to-transparent flex items-center justify-center text-slate-600 hover:text-black hover:scale-110 transition-all cursor-pointer shadow-sm"
            title="Scroll Right"
          >
            <ChevronRight size={18} className="stroke-[2.5]" />
          </button>
        )}
      </nav>
    </header>
  );
};

export default AppHeader;
