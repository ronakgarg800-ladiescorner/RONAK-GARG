import React from 'react';
import { LayoutDashboard, ShoppingBag, Layers, LogOut, Package, Search, User, TrendingUp, Zap, Tag, Users, Bell, CheckCircle2 } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { cn } from '../lib/utils';
import { auth } from '../lib/firebase';

const sidebarItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/admin' },
  { icon: TrendingUp, label: 'Analytics', path: '/admin/analytics' },
  { icon: Zap, label: 'Automations', path: '/admin/automations' },
  { icon: Users, label: 'Directories', path: '/admin/directories' },
  { icon: ShoppingBag, label: 'Products', path: '/admin/products' },
  { icon: Layers, label: 'Categories', path: '/admin/categories' },
  { icon: Tag, label: 'Brands', path: '/admin/brands' },
  { icon: Package, label: 'Orders', path: '/admin/orders' },
  { icon: User, label: 'Customer Portal', path: '/customer' },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Notification states
  const [notiList, setNotiList] = React.useState<any[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [bellAnimate, setBellAnimate] = React.useState(false);
  const [dropdownOpen, setDropdownOpen] = React.useState(false);

  const seenIdsRef = React.useRef<Set<string>>(new Set());
  const initialLoadRef = React.useRef(true);

  React.useEffect(() => {
    let active = true;

    const pollRegistrations = async () => {
      try {
        const [custRes, salonRes] = await Promise.all([
          fetch('/api/customer-registrations'),
          fetch('/api/salon-registrations')
        ]);

        if (!active) return;

        if (custRes.ok && salonRes.ok) {
          const custData = await custRes.json();
          const salonData = await salonRes.json();

          const customers = custData.registrations || [];
          const salons = salonData.registrations || [];

          const currentNewNotis: any[] = [];

          // Process Standard Customers
          customers.forEach((c: any) => {
            if (!seenIdsRef.current.has(c.id)) {
              seenIdsRef.current.add(c.id);
              if (!initialLoadRef.current) {
                currentNewNotis.push({
                  id: c.id,
                  title: 'New Customer Registered',
                  text: `Customer ${c.name} has registered their account.`,
                  time: new Date(c.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  type: 'customer'
                });
              }
            }
          });

          // Process Salon Owners
          salons.forEach((s: any) => {
            if (!seenIdsRef.current.has(s.id)) {
              seenIdsRef.current.add(s.id);
              if (!initialLoadRef.current) {
                currentNewNotis.push({
                  id: s.id,
                  title: 'New Salon Sign-up',
                  text: `${s.shopName || s.proprietorName} (${s.salonType}) submitted details.`,
                  time: new Date(s.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  type: 'salon'
                });
              }
            }
          });

          if (currentNewNotis.length > 0) {
            setNotiList(prev => [...currentNewNotis, ...prev]);
            setUnreadCount(prev => prev + currentNewNotis.length);
            setBellAnimate(true);
            setTimeout(() => setBellAnimate(false), 2000);
          }

          if (initialLoadRef.current) {
            initialLoadRef.current = false;
            const initialList: any[] = [];
            customers.slice(0, 5).forEach((c: any) => {
              initialList.push({
                id: c.id,
                title: 'Customer Directory Entry',
                text: `${c.name} (Registered Profile)`,
                time: new Date(c.createdAt || Date.now()).toLocaleDateString(),
                type: 'customer',
                read: true
              });
            });
            salons.slice(0, 5).forEach((s: any) => {
              initialList.push({
                id: s.id,
                title: 'Salon Directory Entry',
                text: `${s.shopName || s.proprietorName} (${s.salonType})`,
                time: new Date(s.createdAt || Date.now()).toLocaleDateString(),
                type: 'salon',
                read: true
              });
            });
            setNotiList(initialList.sort((a,b) => b.id.localeCompare(a.id)));
          }
        }
      } catch (err) {
        console.warn('Notification retrieval error:', err);
      }
    };

    pollRegistrations();
    const interval = setInterval(pollRegistrations, 4000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleMarkAllRead = () => {
    setUnreadCount(0);
    setNotiList(prev => prev.map(n => ({ ...n, read: true })));
  };

  const activeHeaderLabel = React.useMemo(() => {
    if (location.pathname === '/admin/brands') return 'Brand Management';
    if (location.pathname === '/admin/directories') return 'Directory Registry';
    return sidebarItems.find(i => i.path === location.pathname)?.label || 'Product Management';
  }, [location.pathname]);

  return (
    <div className="flex h-screen bg-natural-bg">
      {/* Sidebar */}
      <aside className="w-60 bg-natural-sidebar border-r border-natural-border flex flex-col">
        <div className="p-8 pb-4">
          <h1 className="text-xl font-serif italic font-bold tracking-tight text-natural-primary">
            Ladies Corner
          </h1>
          <p className="text-[10px] uppercase tracking-widest text-natural-secondary mt-1">Management Portal</p>
        </div>
        
        <nav className="flex-1 px-4 py-6 space-y-1">
          {sidebarItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center space-x-3 px-4 py-2.5 rounded-lg transition-all duration-200",
                  isActive 
                    ? "bg-white text-natural-primary shadow-sm border border-natural-border" 
                    : "text-natural-secondary hover:bg-natural-hover"
                )}
              >
                <Icon size={18} />
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-6 border-t border-natural-border">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-[#D6CFCA] flex items-center justify-center text-xs font-bold text-natural-primary">AM</div>
            <div>
              <p className="text-xs font-semibold text-natural-primary text-ellipsis overflow-hidden whitespace-nowrap max-w-[120px]">Admin Manager</p>
              <p className="text-[10px] text-natural-secondary">Role: Super Admin</p>
            </div>
          </div>
          <button 
            onClick={() => auth.signOut()}
            className="flex items-center gap-2 text-natural-accent hover:opacity-80 transition-all text-xs font-bold uppercase tracking-wider"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-natural-border flex items-center justify-between px-8 shrink-0 relative">
          <h2 id="admin-page-header-title" className="text-lg font-serif italic text-natural-primary">
            {activeHeaderLabel}
          </h2>
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-natural-secondary" size={14} />
              <input 
                id="global-search-products-input"
                type="text" 
                placeholder="Search products..." 
                value={searchParams.get('search') || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (location.pathname !== '/admin/products') {
                    navigate(`/admin/products?search=${encodeURIComponent(val)}`);
                  } else {
                    const newParams = new URLSearchParams(searchParams);
                    if (val) {
                      newParams.set('search', val);
                    } else {
                      newParams.delete('search');
                    }
                    setSearchParams(newParams);
                  }
                }}
                className="bg-natural-sidebar border border-transparent focus:border-stone-300 rounded-full px-4 pl-9 py-1.5 text-xs w-64 focus:ring-1 focus:ring-natural-primary focus:outline-none text-slate-700 font-medium font-sans" 
              />
            </div>

            {/* Global Live Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className={cn(
                  "p-2 hover:bg-stone-100 rounded-full transition-all relative cursor-pointer outline-none",
                  bellAnimate && "animate-bounce text-[#B98A72]"
                )}
              >
                <Bell size={18} className="text-stone-700" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-600 rounded-full border border-white animate-pulse" />
                )}
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2.5 w-80 bg-white border border-stone-200 rounded-2xl shadow-xl z-50 animate-fadeIn text-left min-h-[220px] max-h-[384px] overflow-hidden flex flex-col font-sans">
                  <div className="p-4 border-b border-stone-100 bg-[#FAF9F6] flex justify-between items-center">
                    <span className="text-xs font-bold text-stone-800 uppercase tracking-wider">Live Registrations</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-[10px] text-[#B98A72] font-semibold hover:opacity-80 flex items-center gap-0.5"
                      >
                        Dismiss ({unreadCount})
                      </button>
                    )}
                  </div>
                  <div className="flex-1 overflow-y-auto divide-y divide-stone-100 text-[11px] font-sans">
                    {notiList.length === 0 ? (
                      <div className="p-8 text-center text-stone-400 font-medium flex flex-col items-center justify-center gap-1.5">
                        <CheckCircle2 size={24} className="text-stone-300" />
                        <span>No new actions detected</span>
                      </div>
                    ) : (
                      notiList.map((n) => (
                        <div 
                          key={n.id} 
                          onClick={() => {
                            setDropdownOpen(false);
                            navigate('/admin/directories');
                          }}
                          className={cn(
                            "p-3.5 hover:bg-stone-50 cursor-pointer transition-colors border-l-2",
                            n.read ? "border-l-transparent text-stone-600" : "border-l-[#B98A72] bg-[#FAF1E8]/20 text-stone-900 font-medium"
                          )}
                        >
                          <div className="flex justify-between items-start">
                            <span className="font-bold text-[11.5px] tracking-tight">{n.title}</span>
                            <span className="text-[9px] text-stone-400 font-mono">{n.time}</span>
                          </div>
                          <p className="text-[10.5px] mt-1 text-stone-500 leading-relaxed">{n.text}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-3 border-t border-stone-100 text-center bg-stone-50/50">
                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        navigate('/admin/directories');
                      }}
                      className="text-[10.5px] font-bold text-stone-700 hover:text-stone-900 outline-none"
                    >
                      View All Directories &rarr;
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button 
              id="global-add-product-btn"
              onClick={() => {
                navigate('/admin/products?addProduct=true');
              }}
              className="bg-natural-primary text-white px-5 py-1.5 rounded-full text-xs font-medium hover:opacity-90 transition-all shadow-sm cursor-pointer"
            >
              + Add Product
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-8 no-scrollbar">
          {children}
        </div>
      </main>
    </div>
  );
}
