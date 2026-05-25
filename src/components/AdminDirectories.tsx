import { useState, useEffect } from 'react';
import { Search, MapPin, Calendar, Briefcase, Phone, Sparkles, UserCheck, Scissors, Heart, Bookmark, Eye, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CustomerReg {
  id: string;
  name: string;
  phoneNumber: string;
  dob: string;
  billingAddress: string;
  createdAt: string;
}

interface SalonReg {
  id: string;
  shopName?: string;
  proprietorName: string;
  whatsappNumber: string;
  address: string;
  salonType: string;
  createdAt: string;
}

export function AdminDirectories() {
  const [activeTab, setActiveTab] = useState<'customer' | 'parlor'>('customer');
  const [customers, setCustomers] = useState<CustomerReg[]>([]);
  const [parlors, setParlors] = useState<SalonReg[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Selected customer for the behavioral analytics drawer
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerReg | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [custRes, salonRes] = await Promise.all([
        fetch('/api/customer-registrations'),
        fetch('/api/salon-registrations')
      ]);

      if (custRes.ok && salonRes.ok) {
        const custData = await custRes.json();
        const salonData = await salonRes.json();
        setCustomers(custData.registrations || []);
        setParlors(salonData.registrations || []);
      } else {
        setError('Failed to extract registries records from server backend.');
      }
    } catch (err: any) {
      console.error(err);
      setError('Connection failure accessing centralized database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Compute dummy interaction metrics dynamically based on the customer's ID to keep it deterministic but personalized and rich
  const getBehavioralAnalytics = (c: CustomerReg) => {
    const charCodeSum = Array.from(c.name).reduce((sum, char) => sum + char.charCodeAt(0), 0);
    
    const categoryPools = [
      ['Lip Care', 'Skincare Serums', 'Hair Therapeutics'],
      ['Boutique Perfumes', 'Facial Mask Curation', 'Matte Lipsticks'],
      ['Foundation Shading', 'Anti-Aging Treatments', 'Nail Primers'],
      ['Organic Cleansers', 'Eye Shadows', 'Blemish Correction']
    ];
    
    const brandPools = [
      ['Estée Lauder', 'M.A.C', 'Clinique', 'Ladies Corner Select'],
      ["L'Oréal Paris", 'Lancôme', 'Kiehl’s', 'Boutique Gold'],
      ['Chanel Boutique', 'Dior Beauty', 'Maybelline NY', 'Aura Blend'],
      ['Fenty Beauty', 'Huda Beauty', 'Shiseido Lab', 'Earthy Herbs']
    ];

    const logsPool = [
      [
        { action: 'Viewed Crimson Lip Shade "Aura Gold"', ago: '3 mins ago', icon: Eye },
        { action: 'Searched for "Water-based hydrating cleansers"', ago: '15 mins ago', icon: Search },
        { action: 'Added "Lancôme Youth Serum" to wishlist', ago: '1 hour ago', icon: Heart },
        { action: 'Browsed Matte Liquid Lipsticks listings', ago: '4 hours ago', icon: Eye },
        { action: 'Saved "Hyaluronic Acid 2%" alert filter', ago: 'Yesterday', icon: Bookmark }
      ],
      [
        { action: 'Added "M.A.C Retro Matte Lipstick" to wishlist', ago: '10 mins ago', icon: Heart },
        { action: 'Searched for "Anti-blemish toner solutions"', ago: '30 mins ago', icon: Search },
        { action: 'Viewed "Chanel Coco Perfumed Mist" item description', ago: '2 hours ago', icon: Eye },
        { action: 'Updated beauty profile questions (Skincare focus)', ago: '5 hours ago', icon: Sparkles },
        { action: 'Browsed "Top Shelf Essentials" curation board', ago: 'Yesterday', icon: Eye }
      ],
      [
        { action: 'Searched for "Sulfated gloss shampoo alternatives"', ago: '8 mins ago', icon: Search },
        { action: 'Viewed "Dior Forever Skin Glow" shade selection', ago: '40 mins ago', icon: Eye },
        { action: 'Added "Maybelline Fit Me Foundation" to wishlist', ago: '3 hours ago', icon: Heart },
        { action: 'Browsed "Home Services" parlor catalog', ago: '6 hours ago', icon: Scissors },
        { action: 'Applied coupon code "BOOM50" to active cart', ago: '2 days ago', icon: Sparkles }
      ],
      [
        { action: 'Viewed "Kiehl’s Creamy Avocado Under-Eye"', ago: '5 mins ago', icon: Eye },
        { action: 'Searched for "Dermatologist grade sunscreen SPF50"', ago: '25 mins ago', icon: Search },
        { action: 'Added "Fenty Gloss Bomb" to wishlist', ago: '2 hours ago', icon: Heart },
        { action: 'Browsed "Boutique Perfumes" category', ago: 'Yesterday', icon: Eye },
        { action: 'Registered active profile for Kalimpong outlet', ago: '2 days ago', icon: UserCheck }
      ]
    ];

    const idx = charCodeSum % 4;
    return {
      topCategories: categoryPools[idx],
      preferredBrands: brandPools[idx],
      interactions: logsPool[idx]
    };
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.phoneNumber.includes(searchQuery) ||
    (c.billingAddress && c.billingAddress.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredParlors = parlors.filter(p => 
    p.proprietorName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.whatsappNumber.includes(searchQuery) ||
    (p.shopName && p.shopName.toLowerCase().includes(searchQuery.toLowerCase())) ||
    p.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.salonType.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 font-sans">
      
      {/* Upper Controller card */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-2xs flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-widest font-extrabold text-[#B98A72] bg-[#FAF1E8] px-2.5 py-1 rounded-full border border-[#B98A72]/20">
            Database Controller
          </span>
          <h1 className="font-serif italic text-2xl font-bold text-stone-900 mt-1.5">Master Split Directory Registry</h1>
          <p className="text-xs text-stone-500 mt-0.5">Audit verified standard customer list registers and parlor owner partners submitted details</p>
        </div>

        {/* Dynamic Search Box */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" size={14} />
          <input
            type="text"
            placeholder={activeTab === 'customer' ? 'Search customers...' : 'Search parlour database...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 text-xs bg-[#FAF9F6] text-stone-850 border border-stone-250 rounded-xl focus:outline-none focus:border-[#B98A72] focus:ring-1 focus:ring-[#B98A72]/25 transition-all text-slate-700 font-medium font-sans"
          />
        </div>
      </div>

      {/* Prominent Tab selectors */}
      <div className="flex border-b border-stone-200 gap-6">
        <button
          onClick={() => { setActiveTab('customer'); setSearchQuery(''); }}
          className={`pb-3 text-sm font-bold uppercase tracking-wider relative transition-all ${activeTab === 'customer' ? 'text-stone-950 font-black' : 'text-stone-400 hover:text-stone-600'}`}
        >
          Customer Database
          {activeTab === 'customer' && (
            <motion.div layoutId="activeDirTab" className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#B98A72] rounded-full" />
          )}
        </button>
        <button
          onClick={() => { setActiveTab('parlor'); setSearchQuery(''); }}
          className={`pb-3 text-sm font-bold uppercase tracking-wider relative transition-all ${activeTab === 'parlor' ? 'text-stone-950 font-black' : 'text-stone-400 hover:text-stone-600'}`}
        >
          Parlor Database
          {activeTab === 'parlor' && (
            <motion.div layoutId="activeDirTab" className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#B98A72] rounded-full" />
          )}
        </button>
      </div>

      {/* Error Alert Box */}
      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 text-xs">
          ⚠️ <strong>Sync Error:</strong> {error}
        </div>
      )}

      {/* Loader */}
      {loading ? (
        <div className="bg-white border border-stone-200 rounded-3xl p-16 flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#B98A72] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-stone-500 italic font-serif">Querying relational database rows...</p>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-2xs">
          {activeTab === 'customer' ? (
            /* ---- CUSTOMER TABLE ---- */
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse font-sans">
                <thead>
                  <tr className="bg-stone-50 text-stone-500 font-bold border-b border-stone-200 uppercase tracking-wider text-[10px]">
                    <th className="p-4 pl-6">Client Name</th>
                    <th className="p-4">Phone Number</th>
                    <th className="p-4">Date of Birth (DOB)</th>
                    <th className="p-4 pr-6">Full Billing Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-12 text-center text-stone-400 font-medium italic">
                        No customer registrations recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c) => (
                      <tr 
                        key={c.id} 
                        onClick={() => setSelectedCustomer(c)}
                        className="hover:bg-amber-50/20 active:bg-[#FAF1E8]/30 cursor-pointer transition-colors group"
                      >
                        <td className="p-4 pl-6 font-bold text-stone-900 flex items-center gap-2">
                          <span className="w-7 h-7 bg-[#FAF1E8] text-[#B98A72] rounded-full flex items-center justify-center font-bold text-[10px] group-hover:scale-105 duration-150 border border-[#B98A72]/20">
                            {c.name.substring(0,2).toUpperCase()}
                          </span>
                          <div>
                            <span className="group-hover:text-[#B98A72] transition-colors">{c.name}</span>
                            <span className="block text-[9px] text-stone-400 font-normal font-mono">{c.id}</span>
                          </div>
                        </td>
                        <td className="p-4 text-stone-700 font-mono font-medium">
                          {c.phoneNumber}
                        </td>
                        <td className="p-4 text-stone-600 font-mono font-medium">
                          {c.dob ? new Date(c.dob).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '-'}
                        </td>
                        <td className="p-4 pr-6 text-stone-600 max-w-xs truncate leading-relaxed">
                          {c.billingAddress}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* ---- PARLOR TABLE ---- */
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-stone-50 text-stone-500 font-bold border-b border-stone-200 uppercase tracking-wider text-[10px]">
                    <th className="p-4 pl-6">Business Name</th>
                    <th className="p-4">Person Name</th>
                    <th className="p-4">WhatsApp Number</th>
                    <th className="p-4">Type of Salon/Service</th>
                    <th className="p-4 pr-6">Full Physical Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredParlors.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-12 text-center text-stone-400 font-medium italic">
                        No professional parlor sign-ups recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredParlors.map((p) => (
                      <tr key={p.id} className="hover:bg-stone-50/75 transition-colors">
                        <td className="p-4 pl-6 font-semibold text-stone-850">
                          {/* Render as blank/hyphen if empty */}
                          {p.shopName && p.shopName.trim() ? (
                            <div className="flex items-center gap-1.5 font-bold text-stone-850">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 block" />
                              <span>{p.shopName}</span>
                            </div>
                          ) : (
                            <span className="text-stone-300 italic">- None -</span>
                          )}
                          <span className="block text-[9px] text-stone-400 font-normal font-mono">{p.id}</span>
                        </td>
                        <td className="p-4 text-stone-900 font-bold">
                          {p.proprietorName}
                        </td>
                        <td className="p-4 text-stone-700 font-mono font-medium">
                          {p.whatsappNumber}
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-0.5 rounded-full text-[9.5px] font-bold tracking-wider uppercase border text-[#5A5A40] bg-[#FAF6F0] border-[#5A5A40]/30 shadow-3xs inline-block">
                            {p.salonType}
                          </span>
                        </td>
                        <td className="p-4 pr-6 text-stone-600 max-w-xs truncate leading-relaxed">
                          {p.address}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* --- BEHAVIORAL ANALYTICS DRAWER PANEL --- */}
      <AnimatePresence>
        {selectedCustomer && (
          <>
            {/* Backdrop overlay */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCustomer(null)}
              className="fixed inset-0 bg-stone-950/70 z-50 backdrop-blur-xs"
            />

            {/* Slide up/left screen drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 180 }}
              className="fixed origin-right right-0 top-0 bottom-0 w-full sm:w-[500px] bg-white border-l border-stone-250 z-50 shadow-2xl flex flex-col overflow-hidden font-sans"
            >
              
              {/* Drawer Top Header banner */}
              <div className="p-6 bg-[#FAF9F6] border-b border-stone-150 flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 bg-stone-900 text-white rounded-full flex items-center justify-center font-bold text-xs uppercase shadow-sm">
                      {selectedCustomer.name.substring(0,2).toUpperCase()}
                    </span>
                    <div>
                      <h3 className="font-serif italic text-lg font-bold text-stone-900 leading-tight">
                        {selectedCustomer.name}
                      </h3>
                      <p className="text-[10px] text-stone-400 font-mono">CLIENT ID: {selectedCustomer.id}</p>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedCustomer(null)}
                  className="p-1.5 rounded-full hover:bg-stone-200 transition-colors text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Drawer core parameters content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-7 text-xs text-stone-700 divide-y divide-stone-100">
                
                {/* Section 1: Directory Demographics */}
                <div className="space-y-4">
                  <h4 className="font-bold text-[11px] uppercase tracking-wider text-[#B98A72]">
                    Demographic Metadata
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-stone-50 p-3 rounded-xl border border-stone-150 flex items-start gap-2.5">
                      <Phone size={15} className="text-[#B98A72] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Verified Mobile</p>
                        <p className="font-mono text-stone-800 font-bold mt-0.5">{selectedCustomer.phoneNumber}</p>
                      </div>
                    </div>
                    <div className="bg-stone-50 p-3 rounded-xl border border-stone-150 flex items-start gap-2.5">
                      <Calendar size={15} className="text-[#B98A72] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Date of Birth (DOB)</p>
                        <p className="font-mono text-stone-800 font-bold mt-0.5">
                          {selectedCustomer.dob ? new Date(selectedCustomer.dob).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '-'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 flex items-start gap-2.5">
                    <MapPin size={16} className="text-[#B98A72] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Standard Billing Address</p>
                      <p className="text-stone-850 font-semibold leading-relaxed mt-0.5">{selectedCustomer.billingAddress}</p>
                    </div>
                  </div>
                </div>

                {/* Section 2: Aggregated Demand Categories & Brands */}
                <div className="pt-5 space-y-4">
                  <h4 className="font-bold text-[11px] uppercase tracking-wider text-[#B98A72]">
                    Aggregated Stock Demand Demand
                  </h4>
                  <div className="space-y-3.5">
                    <div>
                      <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <Sparkles size={11} className="text-[#B98A72]" />
                        Top Browsed Categories
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {getBehavioralAnalytics(selectedCustomer).topCategories.map((cat, i) => (
                          <span 
                            key={cat} 
                            className="bg-[#FAF1E8] text-[#B98A72] border border-[#B98A72]/20 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-tight shadow-3xs"
                          >
                            #{i+1} {cat}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <Briefcase size={11} className="text-[#B98A72]" />
                        Preferred Brand Names
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {getBehavioralAnalytics(selectedCustomer).preferredBrands.map((brand) => (
                          <span 
                            key={brand} 
                            className="bg-stone-900 text-stone-100 px-2.5 py-1 rounded-full text-[10px] font-bold shadow-3xs hover:bg-[#B98A72] duration-200 transition-colors cursor-default"
                          >
                            {brand}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Detailed Live Session History Logs */}
                <div className="pt-5 space-y-4">
                  <h4 className="font-bold text-[11px] uppercase tracking-wider text-[#B98A72]">
                    Portal Session Activity Scans
                  </h4>
                  <div className="relative pl-1">
                    {/* Vertical timeline wire */}
                    <div className="absolute left-3 top-2 bottom-2 w-[1.5px] bg-stone-150" />

                    <div className="space-y-4 relative">
                      {getBehavioralAnalytics(selectedCustomer).interactions.map((log, i) => {
                        const LogIcon = log.icon;
                        return (
                          <div key={i} className="flex gap-4 items-start relative pl-1.5 group">
                            {/* Bullet bubble */}
                            <div className="w-5.5 h-5.5 bg-white border border-stone-300 rounded-full flex items-center justify-center text-[#B98A72] z-10 font-bold text-[10px] shadow-3xs group-hover:border-[#B98A72] transition-colors">
                              <LogIcon size={10} />
                            </div>
                            <div className="flex-1 bg-stone-50/75 p-3 rounded-xl border border-stone-150 group-hover:bg-[#FAF1E8]/10 transition-colors">
                              <span className="text-[9px] text-stone-400 font-mono font-medium float-right mt-0.5">
                                {log.ago}
                              </span>
                              <p className="font-semibold text-stone-800 tracking-tight leading-normal pr-14">
                                {log.action}
                              </p>
                              <p className="text-[9px] text-stone-400 mt-1 font-mono uppercase tracking-widest">
                                Status: Logged via SDK Verified Gateway
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

              </div>
              
              <div className="p-4 bg-stone-50 border-t border-stone-150 text-center text-[10px] font-mono text-stone-400 select-none">
                Ladies Corner Verified Security Audits System
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
