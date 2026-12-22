import { MenuIcon, ModuleIcon } from './PortalIcons'
import { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../systems/hr/lib/supabase';
import { getVisibleSystems, getActiveSystem, systems } from './systemsConfig';
import ShopFilter from './ShopFilter';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ChevronDown, LogOut } from 'lucide-react';

const AppSidebar = ({ isMobileMenuOpen, onCloseMobileMenu, externalCollapsed, onExternalCollapse }) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!user || !location.pathname.startsWith('/systems/hr')) return;
    const included = ['/systems/hr/dashboard', '/systems/hr/attendance', '/systems/hr/payroll'];
    if (!included.some((p) => location.pathname.startsWith(p)) && location.pathname !== '/systems/hr') return;
    if (window.__hrAutoSynced) return;
    window.__hrAutoSynced = true;

    const todayIST = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    supabase.functions
      .invoke('sync_hr_attendance', {
        body: { fromDate: todayIST, toDate: todayIST, device: 'ALL' },
      })
      .catch(() => {});
  }, [user, location.pathname]);
  const [localCollapsed, setLocalCollapsed] = useState(false);
  const [expandedTabs, setExpandedTabs] = useState({});

  // If external control is provided, use it; otherwise use local state
  const isCollapsed = externalCollapsed !== undefined ? externalCollapsed : localCollapsed;
  const setIsCollapsed = (val) => {
    if (onExternalCollapse) onExternalCollapse(typeof val === 'function' ? val(isCollapsed) : val);
    else setLocalCollapsed(val);
  };

  const visibleSystems = getVisibleSystems(user);
  const activeSystem = getActiveSystem(visibleSystems, location.pathname);

  // Mobile active system tab state (allows switching displayed options inside mobile drawer without closing)
  const [mobileSystemId, setMobileSystemId] = useState(() => activeSystem?.id);

  useEffect(() => {
    if (activeSystem?.id) {
      setMobileSystemId(activeSystem.id);
    }
  }, [activeSystem?.id, isMobileMenuOpen]);

  const displayedMobileSystem = useMemo(() => {
    return visibleSystems.find((s) => s.id === mobileSystemId) || activeSystem;
  }, [visibleSystems, mobileSystemId, activeSystem]);

  const currentUrl = `${location.pathname}${location.search}`;

  const isSubtabActive = (subTo, subItem) => {
    if (!subTo) return false;
    if (subTo === currentUrl) return true;
    if (subTo.includes('?')) {
      return currentUrl === subTo;
    }
    if (location.pathname === subTo) return true;

    // Support explicit aliases if defined
    if (subItem?.aliases && subItem.aliases.some((alias) => location.pathname.startsWith(alias))) {
      return true;
    }

    // Support nested routes for Work Records (/dashboard/work-records/bulk-import, /dashboard/work-details/scheduled)
    if (subTo === '/dashboard/work-details' && (
      location.pathname.startsWith('/dashboard/work-details') ||
      location.pathname.startsWith('/dashboard/work-records')
    )) {
      return true;
    }

    // Support nested routes for Delegation
    if (subTo === '/dashboard/delegation' && location.pathname.startsWith('/dashboard/delegation')) {
      return true;
    }

    // Support nested routes for Settings
    if (subTo === '/dashboard/setting' && (
      location.pathname === '/dashboard/setting' ||
      location.pathname === '/dashboard/users-management'
    )) {
      return true;
    }

    return false;
  };

  useEffect(() => {
    if (activeSystem && activeSystem.subtabs) {
      const initialExpanded = {};
      activeSystem.subtabs.forEach((sub) => {
        if (sub.children) {
          const isChildActive = sub.children.some((child) => isSubtabActive(child.to, child));
          if (isChildActive || isSubtabActive(sub.to, sub)) {
            initialExpanded[sub.label] = true;
          }
        }
      });
      setExpandedTabs((prev) => ({ ...initialExpanded, ...prev }));
    }
  }, [location.pathname]);

  const isTrainingMode = location.pathname === '/training' || (location.pathname === '/systems/profile' &&
    (new URLSearchParams(location.search).get('mode') === 'training' || new URLSearchParams(location.search).get('tab') === 'training'));

  const selectedSysParam = new URLSearchParams(location.search).get('sys') || 'checklist';

  if (!activeSystem) return null;

  const iconSystem = isTrainingMode ? selectedSysParam : (displayedMobileSystem || activeSystem).id;

  const toggleTabExpand = (label, e) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedTabs((prev) => ({
      ...prev,
      [label]: !prev[label]
    }));
  };

  const handleMobileSubtabClick = () => {
    if (onCloseMobileMenu) {
      onCloseMobileMenu();
    }
  };

  return (
    <>
      {/* ─── Mobile Slide-over Drawer (< 768px) ─────────────────────────────────── */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Dark Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobileMenu}
          />

          {/* Drawer Content */}
          <div className="relative flex-1 max-w-xs w-full bg-white flex flex-col z-10 shadow-2xl h-full">
            {/* Mobile Header: Active System & Close button */}
            <div className="bg-[#334155] text-[#4353FF] p-4 flex items-center justify-between border-b border-[#4353FF]/30">
              <div className="flex items-center gap-2.5">
                <div className="p-1 rounded-lg bg-slate-50">
                  <ModuleIcon id={iconSystem || activeSystem.id} size={24} />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-none text-white">{displayedMobileSystem?.displayLabel || displayedMobileSystem?.label}</h3>
                  <p className="text-[10px] text-[#4353FF]/80 uppercase tracking-wider mt-0.5">Enterprise Console</p>
                </div>
              </div>
              <button
                onClick={onCloseMobileMenu}
                className="p-1 rounded-md text-[#4353FF] hover:bg-white/10 cursor-pointer"
                aria-label="Close menu"
              >
                <ChevronLeft size={22} />
              </button>
            </div>

            {/* Subtabs Menu - Displays page options for selected system, collapses drawer on link click */}
            <div className="flex-1 min-h-0 p-2 space-y-1 overflow-y-auto">
              {isTrainingMode ? (
                <>
                  <div className="text-[10px] font-extrabold tracking-widest text-[#3847DF] uppercase pt-1 pb-2 px-3">
                    System Training Pages
                  </div>
                  {systems.map((sys) => {
                    const sysNameLower = sys.label.toLowerCase().trim();
                    const role = (user?.role || (typeof localStorage !== 'undefined' ? localStorage.getItem('role') || localStorage.getItem('currentUserRole') : '') || '').toLowerCase().trim();
                    const isAdmin =
                      role === 'admin' ||
                      role === 'masteradmin' ||
                      role === 'superadmin' ||
                      role === 'hod';

                    if (!isAdmin) {
                      let rawAccess = user?.master_user_system_page_access || localStorage.getItem('master_user_system_page_access') || [];
                      if (typeof rawAccess === 'string') {
                        try { rawAccess = JSON.parse(rawAccess); } catch (e) { rawAccess = []; }
                      }
                      if (!Array.isArray(rawAccess) && rawAccess && typeof rawAccess === 'object') {
                        rawAccess = Object.keys(rawAccess);
                      }

                      const hasPerm = Array.isArray(rawAccess) && rawAccess.some(item => {
                        if (typeof item !== 'string') return false;
                        const itemLower = item.toLowerCase().trim();
                        return itemLower.startsWith('system-training.') ||
                          itemLower.includes(sys.id) ||
                          itemLower.includes(sysNameLower);
                      });

                      if (Array.isArray(rawAccess) && rawAccess.length > 0 && !hasPerm) {
                        return null;
                      }
                    }

                    const isSelected = selectedSysParam === sys.id;
                    const navTo = `/training?sys=${sys.id}`;

                    return (
                      <Link
                        key={`mobile-training-${sys.id}`}
                        to={navTo}
                        onClick={handleMobileSubtabClick}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${isSelected
                            ? 'bg-[#4353FF] text-[#FFFFFF] shadow-sm font-bold'
                            : 'text-[#334155] hover:bg-[#4353FF]/10'
                          }`}
                      >
                        <ModuleIcon id={sys.id} size={24} />
                        <span className="truncate">{sys.displayLabel || sys.label}</span>
                      </Link>
                    );
                  })}
                </>
              ) : (
                <>
                  {displayedMobileSystem?.id === 'purchase' && (
                    <div className="shrink-0 mb-2">
                      <ShopFilter isCollapsed={false} />
                    </div>
                  )}
                  {(displayedMobileSystem?.subtabs || []).map((sub, index) => {
                    if (sub.type === 'header') {
                      return (
                        <div
                          key={`mobile-header-${index}`}
                          className="text-[10px] font-extrabold tracking-widest text-[#3847DF] uppercase pt-3 pb-1 px-3"
                        >
                          {sub.label}
                        </div>
                      );
                    }

                    if (sub.children && sub.children.length > 0) {
                      const isChildActive = sub.children.some((child) => isSubtabActive(child.to, child));
                      const isParentActive = isSubtabActive(sub.to, sub) || isChildActive;
                      const isExpanded = expandedTabs[sub.label] ?? isParentActive;

                      return (
                        <div key={`mobile-${sub.label || index}`} className="space-y-1">
                          <div
                            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold ${isParentActive
                                ? 'bg-[#4353FF]/15 text-[#3847DF] font-bold'
                                : 'text-[#334155] hover:bg-[#4353FF]/10'
                              }`}
                          >
                            <Link
                              to={sub.to}
                              onClick={handleMobileSubtabClick}
                              className="flex items-center gap-3 min-w-0 flex-1"
                            >
                              <MenuIcon label={sub.label} />
                              <span className="truncate">{sub.label}</span>
                            </Link>
                            <button
                              onClick={(e) => toggleTabExpand(sub.label, e)}
                              className="p-1 text-[#3847DF]"
                            >
                              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="pl-3 space-y-1 border-l-2 border-[#4353FF]/30 ml-4 my-1">
                              {sub.children.map((child, cIdx) => {
                                const isThisChildActive = isSubtabActive(child.to, child);

                                return (
                                  <Link
                                    key={`mobile-child-${child.to || cIdx}`}
                                    to={child.to}
                                    onClick={handleMobileSubtabClick}
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold ${isThisChildActive
                                        ? 'bg-[#4353FF] text-[#FFFFFF] font-bold'
                                        : 'text-[#334155] hover:bg-[#4353FF]/10'
                                      }`}
                                  >
                                    <MenuIcon label={child.label} small />
                                    <span className="truncate">{child.label}</span>
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    }

                    const isActive = isSubtabActive(sub.to, sub);

                    return (
                      <Link
                        key={`mobile-sub-${sub.to || index}`}
                        to={sub.to}
                        onClick={handleMobileSubtabClick}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold ${isActive
                            ? 'bg-[#4353FF] text-[#FFFFFF] shadow-sm font-bold'
                            : 'text-[#334155] hover:bg-[#4353FF]/10'
                          }`}
                      >
                        <MenuIcon label={sub.label} />
                        <span className="truncate">{sub.label}</span>
                      </Link>
                    );
                  })}
                </>
              )}
            </div>

            {/* Bottom Footer */}
            <div className="p-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-xs shrink-0 mt-auto">
              <div className="flex items-center gap-2">
                <span className="text-[#3847DF] font-semibold">{user?.user_name || user?.username || 'User'}</span>
                <button
                  onClick={() => {
                    logout();
                    if (onCloseMobileMenu) onCloseMobileMenu();
                  }}
                  title="Logout"
                  className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-100/70 rounded-md transition-colors cursor-pointer flex items-center justify-center"
                >
                  <LogOut size={15} />
                </button>
              </div>
              <a
                href="https://www.botivate.in"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-bold text-[#3847DF]"
              >
                Botivate
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ─── Desktop Sidebar (>= 768px): Full Height Fixed Sidebar ────────── */}
      <div className={activeSystem.id === "whatsapp" ? "hidden" : "hidden md:flex h-full shrink-0"}>
        <motion.aside
          animate={{ width: isCollapsed ? 64 : 250 }}
          transition={{ duration: 0.25, ease: 'easeInOut' }}
          className="dk-side h-full bg-white border border-[#E8ECF4] rounded-2xl flex flex-col text-[#1A1A1A] font-sans shrink-0 relative select-none shadow-sm overflow-hidden"
        >
          {/* Active System Header Title Card */}
          <div className="p-3 flex items-center justify-between shadow-xs border-b border-[#4353FF]/30 shrink-0">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="p-1 rounded-lg bg-slate-50 shrink-0 font-bold shadow-xs">
                <ModuleIcon id={iconSystem || activeSystem.id} size={24} />
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold leading-tight truncate text-black">
                    {activeSystem.displayLabel || activeSystem.label}
                  </h2>
                </div>
              )}
            </div>

            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              className="text-[#64748B] hover:text-[#4353FF] p-1 rounded hover:bg-white/10 cursor-pointer transition-colors shrink-0"
            >
              {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </div>


          {/* Purchase System Shop Filter in Sidebar */}
          {activeSystem?.id === 'purchase' && (
            <div className="shrink-0">
              <ShopFilter isCollapsed={isCollapsed} />
            </div>
          )}

          {/* Subtabs Menu */}
          <div className="flex-1 min-h-0 p-2 space-y-1 overflow-y-auto overflow-x-hidden [ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {isTrainingMode ? (
              <>
                {!isCollapsed && (
                  <div className="text-[9px] font-extrabold tracking-widest text-[#3847DF] uppercase pt-1 pb-2 px-3 select-none">
                    System Training Pages
                  </div>
                )}
                {systems.map((sys) => {
                  const sysNameLower = sys.label.toLowerCase().trim();
                  const role = (user?.role || (typeof localStorage !== 'undefined' ? localStorage.getItem('role') || localStorage.getItem('currentUserRole') : '') || '').toLowerCase().trim();
                  const isAdmin =
                    role === 'admin' ||
                    role === 'masteradmin' ||
                    role === 'superadmin' ||
                    role === 'hod';

                  if (!isAdmin) {
                    let rawAccess = user?.master_user_system_page_access || localStorage.getItem('master_user_system_page_access') || [];
                    if (typeof rawAccess === 'string') {
                      try { rawAccess = JSON.parse(rawAccess); } catch (e) { rawAccess = []; }
                    }
                    if (!Array.isArray(rawAccess) && rawAccess && typeof rawAccess === 'object') {
                      rawAccess = Object.keys(rawAccess);
                    }

                    const hasPerm = Array.isArray(rawAccess) && rawAccess.some(item => {
                      if (typeof item !== 'string') return false;
                      const itemLower = item.toLowerCase().trim();
                      return itemLower.startsWith('system-training.') ||
                        itemLower.includes(sys.id) ||
                        itemLower.includes(sysNameLower);
                    });

                    if (Array.isArray(rawAccess) && rawAccess.length > 0 && !hasPerm) {
                      return null;
                    }
                  }

                  const isSelected = selectedSysParam === sys.id;
                  const navTo = `/training?sys=${sys.id}`;

                  return (
                    <Link
                      key={`training-${sys.id}`}
                      to={navTo}
                      title={isCollapsed ? sys.label : undefined}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${isSelected
                          ? 'bg-[#4353FF] text-[#FFFFFF] shadow-md font-bold'
                          : 'text-[#334155] hover:bg-[#4353FF]/10 hover:text-[#3847DF]'
                        }`}
                    >
                      <ModuleIcon id={sys.id} size={24} />
                      {!isCollapsed && <span className="truncate">{sys.displayLabel || sys.label}</span>}
                    </Link>
                  );
                })}
              </>
            ) : (
              activeSystem.subtabs.map((sub, index) => {
                if (sub.type === 'header') {
                  if (isCollapsed) return <div key={`header-${index}`} className="my-2 border-t border-[#4353FF]/20" />;
                  return (
                    <div
                      key={`header-${index}`}
                      className="text-[9px] font-extrabold tracking-widest text-[#3847DF] uppercase pt-3 pb-1 px-3 select-none"
                    >
                      {sub.label}
                    </div>
                  );
                }

                if (sub.children && sub.children.length > 0) {
                  const isChildActive = sub.children.some((child) => isSubtabActive(child.to, child));
                  const isParentActive = isSubtabActive(sub.to, sub) || isChildActive;
                  const isExpanded = expandedTabs[sub.label] ?? isParentActive;

                  return (
                    <div key={sub.label || index} className="space-y-1">
                      <div
                        className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${isParentActive
                            ? 'bg-[#4353FF]/15 text-[#3847DF] font-bold'
                            : 'text-[#334155] hover:bg-[#4353FF]/10 hover:text-[#3847DF]'
                          }`}
                      >
                        <Link
                          to={sub.to}
                          title={isCollapsed ? sub.label : undefined}
                          className="flex items-center gap-3 min-w-0 flex-1"
                        >
                          <MenuIcon label={sub.label} />
                          {!isCollapsed && <span className="truncate">{sub.label}</span>}
                        </Link>
                        {!isCollapsed && (
                          <button
                            onClick={(e) => toggleTabExpand(sub.label, e)}
                            className="p-1 text-[#3847DF] hover:text-[#334155] rounded cursor-pointer"
                            title={isExpanded ? "Collapse" : "Expand"}
                          >
                            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </button>
                        )}
                      </div>

                      {(!isCollapsed && isExpanded) && (
                        <div className="pl-3 space-y-1 border-l-2 border-[#4353FF]/30 ml-4 my-1">
                          {sub.children.map((child, cIdx) => {
                            const isThisChildActive = isSubtabActive(child.to, child);

                            return (
                              <Link
                                key={child.to || cIdx}
                                to={child.to}
                                className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all duration-150 ${isThisChildActive
                                    ? 'bg-[#4353FF] text-[#FFFFFF] shadow-sm font-bold'
                                    : 'text-[#334155] hover:bg-[#4353FF]/10 hover:text-[#3847DF]'
                                  }`}
                              >
                                <MenuIcon label={child.label} small />
                                <span className="truncate">{child.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                const isActive = isSubtabActive(sub.to, sub);

                return (
                  <Link
                    key={sub.to || index}
                    to={sub.to}
                    title={isCollapsed ? sub.label : undefined}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${isActive
                        ? 'bg-[#4353FF] text-[#FFFFFF] shadow-md font-bold'
                        : 'text-[#334155] hover:bg-[#4353FF]/10 hover:text-[#3847DF]'
                      }`}
                  >
                    <MenuIcon label={sub.label} />
                    {!isCollapsed && <span className="truncate">{sub.label}</span>}
                  </Link>
                );
              })
            )}
          </div>

          {/* Bottom Attribution */}
          <div className="p-3 border-t border-[#4353FF]/20 bg-[#FAFAFA] text-left shrink-0 mt-auto">
            {!isCollapsed ? (
              <p className="text-[10px] text-gray-400 font-sans">
                Powered by{' '}
                <a
                  href="https://www.botivate.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#3847DF] hover:text-[#4353FF] hover:underline"
                >
                  Botivate
                </a>
              </p>
            ) : (
              <a
                href="https://www.botivate.in"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-bold text-[#3847DF] block text-center"
                title="Powered by Botivate"
              >
                B
              </a>
            )}
          </div>
        </motion.aside>
      </div>
    </>
  );
};

export default AppSidebar;

