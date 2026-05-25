import { useEffect, useState } from 'react';
import { Package, TrendingUp, AlertTriangle, Upload, Check, Loader2, Camera } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';

const StatCard = ({ label, value, trend, isAlert }: any) => (
  <motion.div 
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white p-5 rounded-2xl border border-natural-border shadow-sm"
  >
    <p className="text-[10px] uppercase tracking-wider text-natural-secondary mb-1">{label}</p>
    <p className={isAlert ? "text-2xl font-serif text-natural-accent animate-pulse" : "text-2xl font-serif text-natural-primary"}>
      {value}
    </p>
    {trend && (
      <div className="mt-2 flex items-center gap-1 text-[10px] text-natural-success font-bold">
        <TrendingUp size={10} />
        <span>+{trend}% from last month</span>
      </div>
    )}
  </motion.div>
);

export function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Campaign Showcase Banner State
  const [heroForm, setHeroForm] = useState<any>({
    mediaType: 'image',
    imageUrl: '',
    videoUrl: '',
    htmlContent: '',
    title: '',
    subtitle: '',
    primaryBtnText: '',
    primaryBtnLink: '',
    secondaryBtnText: '',
    secondaryBtnLink: ''
  });
  const [savingHero, setSavingHero] = useState(false);
  const [heroMsg, setHeroMsg] = useState<{ text: string; success: boolean } | null>(null);

  // File Uploading & Input states
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [useManualUrl, setUseManualUrl] = useState(false);

  // Automated media slider state variables
  const [newSlideType, setNewSlideType] = useState<'image' | 'video'>('image');
  const [newSlideSource, setNewSlideSource] = useState<'pc' | 'url'>('pc');
  const [newSlideUrl, setNewSlideUrl] = useState('');
  const [slideUploading, setSlideUploading] = useState(false);

  const handleAddSlide = async (file?: File) => {
    if (newSlideSource === 'pc') {
      if (!file) {
        alert("Please select a file to upload.");
        return;
      }
      setSlideUploading(true);
      try {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
          try {
            const base64Data = reader.result as string;
            const res = await fetch('/api/upload-media', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                filename: file.name,
                mimeType: file.type,
                base64Data
              })
            });
            const data = await res.json();
            if (data.success) {
              const upslides = heroForm.slides || [];
              const isVideoInput = file.type.startsWith('video/') || file.name.endsWith('.mp4') || file.name.endsWith('.mov');
              const newSlide = {
                id: 'slide-' + Date.now(),
                type: isVideoInput ? 'video' : 'image',
                url: data.url
              };
              setHeroForm((prev: any) => ({
                ...prev,
                slides: [...upslides, newSlide]
              }));
              alert('PC Slide uploaded and added to the slider list successfully!');
            } else {
              alert('Upload failed: ' + (data.error || 'Server error'));
            }
          } catch (innerErr: any) {
            alert('Processing error: ' + innerErr.message);
          } finally {
            setSlideUploading(false);
          }
        };
      } catch (err: any) {
        alert('File reading error: ' + err.message);
        setSlideUploading(false);
      }
    } else {
      if (!newSlideUrl.trim()) {
        alert('Please enter a valid URL.');
        return;
      }
      const isVideoInput = newSlideUrl.endsWith('.mp4') || newSlideUrl.endsWith('.mov') || newSlideUrl.includes('youtube.com') || newSlideUrl.includes('youtu.be') || newSlideType === 'video';
      const upslides = heroForm.slides || [];
      const newSlide = {
        id: 'slide-' + Date.now(),
        type: isVideoInput ? 'video' : 'image',
        url: newSlideUrl.trim()
      };
      setHeroForm((prev: any) => ({
        ...prev,
        slides: [...upslides, newSlide]
      }));
      setNewSlideUrl('');
      alert('Slide URL added successfully!');
    }
  };

  const handleRemoveSlide = (slideId: string) => {
    const upslides = (heroForm.slides || []).filter((s: any) => s.id !== slideId);
    setHeroForm((prev: any) => ({
      ...prev,
      slides: upslides
    }));
  };

  const handleMediaUpload = async (file: File) => {
    setUploading(true);
    setHeroMsg(null);
    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (err) => reject(err);
      });
      reader.readAsDataURL(file);
      const dataUrl = await base64Promise;

      const response = await fetch('/api/upload-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          base64Data: dataUrl
        })
      });

      if (!response.ok) {
        throw new Error('Upload failed on server');
      }

      const result = await response.json();
      if (result.success && result.url) {
        const isVideo = file.type.startsWith('video/');
        setHeroForm((prev: any) => ({
          ...prev,
          mediaType: isVideo ? 'video' : 'image',
          imageUrl: isVideo ? prev.imageUrl : result.url,
          videoUrl: isVideo ? result.url : prev.videoUrl
        }));
        setHeroMsg({
          text: `✦ Media file successfully uploaded and set! Dynamic [${isVideo ? 'Live Video Player' : 'Standard Image'}] has been configured.`,
          success: true
        });
      } else {
        throw new Error(result.error || 'Invalid URL returned');
      }
    } catch (err: any) {
      console.error('File upload failed:', err);
      setHeroMsg({ text: `Media load aborted: ${err.message || String(err)}`, success: false });
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleMediaUpload(file);
    }
  };

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const statsRes = await fetch('/api/admin/stats');
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData);
        }

        const ordersRes = await fetch('/api/admin/orders?limit=5');
        if (ordersRes.ok) {
          const ordersData = await ordersRes.json();
          setOrders(ordersData.orders || []);
        }

        const alertsRes = await fetch('/api/admin/notifications');
        if (alertsRes.ok) {
          const alertsData = await alertsRes.json();
          setAlerts((alertsData.notifications || []).filter((n: any) => n.type === 'stock_alert' && !n.read));
        }

        try {
          const hRes = await fetch('/api/hero-content');
          if (hRes.ok) {
            const hData = await hRes.json();
            setHeroForm(hData);
          }
        } catch (hErr) {
          console.warn('Failed to load hero configurations inside AdminDashboard:', hErr);
        }
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const handleSaveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHero(true);
    setHeroMsg(null);
    try {
      const res = await fetch('/api/hero-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(heroForm)
      });
      if (res.ok) {
        setHeroMsg({ text: '✦ Brand Showcase banner configuration has been saved! Visit the customer portal to inspect.', success: true });
      } else {
        setHeroMsg({ text: 'Server rejected banner layout updates.', success: false });
      }
    } catch (err: any) {
      setHeroMsg({ text: err.message || 'Error occurred saving settings.', success: false });
    } finally {
      setSavingHero(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center p-20 text-natural-secondary">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-natural-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-xs">Computing real-time store stats...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Total SKU Count" value={stats.totalProducts.toLocaleString()} />
        <StatCard label="Low Stock Alerts" value={`${stats.lowStockItems} Items`} isAlert={stats.lowStockItems > 0} />
        <StatCard label="Monthly Revenue" value={`₹${stats.revenue.toLocaleString()}`} trend={stats.revenue > 0 ? 12 : undefined} />
        <StatCard label="Active Variants" value="342" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-natural-border shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-natural-sidebar border-b border-natural-border flex justify-between items-center">
            <h3 className="text-sm font-serif italic font-bold text-natural-primary">Recent Orders</h3>
            <button className="text-[10px] uppercase tracking-widest text-natural-primary font-bold hover:underline">View All</button>
          </div>
          <div className="p-0">
             <table className="w-full text-left">
               <thead className="bg-natural-sidebar/50 text-natural-secondary text-[10px] uppercase tracking-widest">
                 <tr>
                   <th className="px-6 py-3">Order ID</th>
                   <th className="px-6 py-3">Customer</th>
                   <th className="px-6 py-3">Status</th>
                   <th className="px-6 py-3 text-right">Amount</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-natural-sidebar">
                 {orders.length === 0 ? (
                   <tr>
                     <td colSpan={4} className="px-6 py-10 text-xs text-center text-natural-secondary">
                       No recent orders placed yet.
                     </td>
                   </tr>
                 ) : (
                   orders.map((ord) => (
                     <tr key={ord.id} className="hover:bg-natural-bg transition-colors">
                       <td className="px-6 py-4 text-xs font-semibold text-natural-primary font-serif">{ord.id}</td>
                       <td className="px-6 py-4 text-xs text-natural-secondary">{ord.customerName}</td>
                       <td className="px-6 py-4">
                          <span className={cn(
                            "px-2.5 py-0.5 rounded-full text-[9px] uppercase font-bold border",
                            ord.status === 'Delivered' ? "bg-green-50 text-green-700 border-green-200" :
                            ord.status === 'Cancelled' ? "bg-red-50 text-red-700 border-red-200" :
                            "bg-amber-50 text-amber-700 border-amber-200"
                          )}>{ord.status}</span>
                       </td>
                       <td className="px-6 py-4 text-xs font-bold text-natural-primary text-right font-mono">₹{ord.total?.toFixed(2)}</td>
                     </tr>
                   ))
                 )}
               </tbody>
             </table>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-natural-primary text-white p-8 rounded-2xl shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-xl font-serif italic mb-2">Inventory Health</h3>
              <p className="text-white/70 text-xs mb-6">Stock levels are currently healthy across 85% of categories.</p>
              
              <div className="space-y-4">
                {Object.entries(stats.categoryHealth || { "SKIN": 92, "MAKEUP": 78 }).map(([key, value]: any) => {
                  let displayName = key;
                  if (key === 'SKIN') displayName = 'Skincare';
                  else if (key === 'MAKEUP') displayName = 'Makeup';
                  else if (key === 'HAIR') displayName = 'Hair';
                  else displayName = key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();

                  return (
                    <div key={key}>
                      <div className="flex justify-between text-[10px] uppercase tracking-widest mb-1.5 font-bold">
                        <span>{displayName}</span>
                        <span>{value}%</span>
                      </div>
                      <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full bg-white transition-all duration-500" style={{ width: `${value}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="absolute -bottom-12 -right-12 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
          </div>

          <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm">
             <h3 className="text-xs font-bold uppercase tracking-widest text-natural-secondary mb-4 flex items-center gap-2">
                <AlertTriangle size={14} className="text-natural-accent" />
                Inventory Alerts
             </h3>
             <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
               {alerts.length === 0 ? (
                 <p className="text-xs text-natural-secondary italic p-2 text-center">Boutique catalog is fully stocked!</p>
               ) : (
                 alerts.slice(0, 3).map((alert, idx) => (
                   <div key={idx} className="flex items-center gap-3 p-3 bg-red-50/50 rounded-xl border border-red-100">
                     <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-natural-accent border border-red-100">
                       <Package size={16} />
                     </div>
                     <div className="flex-1 min-w-0">
                       <p className="text-xs font-bold text-natural-primary truncate">{alert.title}</p>
                       <p className="text-[10px] text-natural-secondary truncate">{alert.message}</p>
                     </div>
                   </div>
                 ))
               )}
             </div>
          </div>
        </div>
      </div>

      {/* CUSTOM HOMEPAGE HERO BANNER & MEDIA MANAGER */}
      <div className="bg-white p-8 rounded-3xl border border-stone-200/60 shadow-md space-y-6 mt-8 text-left">
        <div className="flex items-center justify-between border-b border-stone-100 pb-5">
          <div>
            <h3 className="text-lg font-serif font-light text-[#1C1917] tracking-tight">
              ✦ Live Brand Banner & New Launch Media Editor
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Customize the landing page banner with direct media updates, YouTube video embeds, raw image files, or complete custom layouts.
            </p>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-[#B98A72] bg-[#FAF1E8] px-3.5 py-1.5 rounded-full border border-[#B98A72]/20">
            Real-Time Broadcast
          </span>
        </div>

        {heroMsg && (
          <div className={`p-4 rounded-xl text-xs font-medium border ${
            heroMsg.success 
              ? 'bg-[#FAF1E8] border-[#B98A72]/30 text-[#B98A72]' 
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {heroMsg.text}
          </div>
        )}

        <form onSubmit={handleSaveHero} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wider font-extrabold text-stone-600">
                Hero Banner Title
              </label>
              <input
                type="text"
                value={heroForm.title}
                onChange={(e) => setHeroForm({ ...heroForm, title: e.target.value })}
                className="w-full px-4 py-3 text-xs bg-stone-50/50 border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72] focus:border-[#B98A72] outline-[#B98A72] text-stone-800"
                placeholder="Enter premium launch title..."
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wider font-extrabold text-stone-600">
                Media Content Type
              </label>
              <select
                value={heroForm.mediaType}
                onChange={(e) => setHeroForm({ ...heroForm, mediaType: e.target.value })}
                className="w-full px-4 py-3 text-xs bg-[#FAF8F5]/80 text-[#1C1917] border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72] focus:outline-[#B98A72]"
              >
                <option value="image">🖼️ [Standard Image]</option>
                <option value="video">📺 [Live Video Player]</option>
                <option value="html">💻 Custom Raw HTML frame</option>
                <option value="empty">📭 Completely Empty (Left Side Centered Full-Width)</option>
              </select>
            </div>

            <div className="md:col-span-2 space-y-2">
              <label className="block text-xs uppercase tracking-wider font-extrabold text-stone-600">
                Sub-header Description / Editorial Paragraph
              </label>
              <textarea
                value={heroForm.subtitle}
                onChange={(e) => setHeroForm({ ...heroForm, subtitle: e.target.value })}
                rows={3}
                className="w-full px-4 py-3 text-xs bg-stone-50/50 border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72]/30 outline-[#B98A72] resize-none text-stone-800"
                placeholder="Write promotional narrative..."
                required
              />
            </div>

            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs uppercase tracking-wider font-extrabold text-[#B98A72]">
                  ✦ Banner Media Source & Smartphone Capture Selector
                </label>
                <div className="flex bg-stone-100 rounded-lg p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setUseManualUrl(false)}
                    className={`px-3 py-1 rounded-md transition-all cursor-pointer ${!useManualUrl ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'}`}
                  >
                    📲 Direct Mobile Upload & Live Capture
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseManualUrl(true)}
                    className={`px-3 py-1 rounded-md transition-all cursor-pointer ${useManualUrl ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500 hover:text-stone-800'}`}
                  >
                    🔗 Paste Web URL / Link
                  </button>
                </div>
              </div>

              {!useManualUrl ? (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-2xl p-6 transition flex flex-col items-center justify-center text-center cursor-pointer min-h-[220px] bg-stone-50/40 relative group ${
                    dragActive ? 'border-[#B98A72] bg-[#FAF1E8]/20' : 'border-stone-200 hover:border-[#B98A72]/50'
                  }`}
                >
                  {uploading ? (
                    <div className="space-y-3">
                      <Loader2 className="w-8 h-8 animate-spin text-[#B98A72] mx-auto" />
                      <p className="text-xs font-bold text-stone-600">Uploading and processing media live...</p>
                      <p className="text-[10px] text-stone-400">Decoding stream packets... please preserve connection</p>
                    </div>
                  ) : (
                    <div className="space-y-3 w-full max-w-md">
                      {/* Show preview icon/media if we have configured URLs */}
                      <div className="flex justify-center gap-4">
                        {heroForm.mediaType === 'image' && heroForm.imageUrl ? (
                          <div className="relative w-24 h-20 rounded-xl overflow-hidden border border-stone-200">
                            <img src={heroForm.imageUrl} className="w-full h-full object-cover" />
                            <div className="absolute top-1 right-1 bg-[#B98A72] text-white p-0.5 rounded-full"><Check size={8} /></div>
                          </div>
                        ) : heroForm.mediaType === 'video' && heroForm.videoUrl ? (
                          <div className="relative w-24 h-20 rounded-xl overflow-hidden border border-stone-200 bg-black flex items-center justify-center">
                            <video src={heroForm.videoUrl} className="w-full h-full object-cover" muted playsInline />
                            <div className="absolute top-1 right-1 bg-[#B98A72] text-white p-0.5 rounded-full"><Check size={8} /></div>
                          </div>
                        ) : (
                          <div className="w-12 h-12 bg-[#FAF1E8] rounded-full flex items-center justify-center text-[#B98A72]">
                            <Upload size={20} />
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-serif font-medium text-stone-800">
                          Drag & drop hero showcase image or video here, or tap below to upload
                        </p>
                        <p className="text-[10px] text-stone-400 mt-1 font-sans">
                          Supports dynamic live streaming, MP4, JPEG, PNG formats seamlessly
                        </p>
                      </div>

                      {/* Native smartphone camera trigger buttons */}
                      <div className="flex flex-wrap gap-2 justify-center pt-2">
                        <label className="bg-[#1C1917] hover:bg-[#2E2A27] text-white text-[10px] uppercase font-bold tracking-wider px-4 py-2.5 rounded-full shadow-xs cursor-pointer flex items-center gap-1.5 transition">
                          <Upload size={12} />
                          <span>Upload Media</span>
                          <input
                            type="file"
                            accept="image/*,video/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleMediaUpload(file);
                            }}
                            className="hidden"
                          />
                        </label>

                        {/* Smartphone/Tablet specific Instant Camera Capture buttons */}
                        <label className="bg-[#FAF1E8] text-[#B98A72] border border-[#B98A72]/20 hover:bg-[#FAF1E8]/80 text-[10px] uppercase font-bold tracking-wider px-4 py-2.5 rounded-full shadow-xs cursor-pointer flex items-center gap-1.5 transition">
                          <Camera size={12} />
                          <span>Tap to Capture Live</span>
                          <input
                            type="file"
                            accept="image/*,video/*"
                            capture="environment"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleMediaUpload(file);
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4 p-5 bg-stone-50/50 rounded-2xl border border-stone-200/50">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase tracking-wider font-extrabold text-[#B98A72]">
                        Showcase Image URL Link
                      </label>
                      <input
                        type="url"
                        value={heroForm.imageUrl || ''}
                        onChange={(e) => setHeroForm({ ...heroForm, imageUrl: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-xs bg-white border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72] focus:border-[#B98A72] outline-[#B98A72] text-stone-800"
                        placeholder="Paste direct Unsplash or static image link..."
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase tracking-wider font-extrabold text-[#B98A72]">
                        Video URL Link (Direct MP4 or YouTube)
                      </label>
                      <input
                        type="text"
                        value={heroForm.videoUrl || ''}
                        onChange={(e) => setHeroForm({ ...heroForm, videoUrl: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-xs bg-white border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72] focus:border-[#B98A72] outline-[#B98A72] text-stone-800"
                        placeholder="Paste MP4 file link or YouTube stream embed URL..."
                      />
                    </div>
                  </div>
                  <p className="text-[9px] text-stone-400 font-sans mt-1">
                    Note: Standard Image option will render the Custom Showcase Image Link. Live Video option will stream the Video URL Link.
                  </p>
                </div>
              )}
            </div>

            {heroForm.mediaType === 'html' && (
              <div className="md:col-span-2 space-y-2">
                <label className="block text-xs uppercase tracking-wider font-extrabold text-[#B98A72] flex items-center gap-1">
                  <span>Custom In-Browser HTML Canvas</span>
                </label>
                <textarea
                  value={heroForm.htmlContent}
                  onChange={(e) => setHeroForm({ ...heroForm, htmlContent: e.target.value })}
                  rows={4}
                  className="w-full p-4 text-xs font-mono bg-stone-900 text-green-400 rounded-xl focus:ring-1 focus:ring-[#B98A72]/30 outline-[#B98A72]"
                  placeholder="<div style='padding:12px; color: gold;'><h3>Exclusive Deal</h3><p>Code X20</p></div>"
                />
                <p className="text-[10px] text-stone-400 font-sans">Insert custom styling or standard components to broadcast live layouts on the hero block.</p>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wider font-extrabold text-stone-600">
                Primary Action Button String
              </label>
              <input
                type="text"
                value={heroForm.primaryBtnText}
                onChange={(e) => setHeroForm({ ...heroForm, primaryBtnText: e.target.value })}
                className="w-full px-4 py-3 text-xs bg-stone-50/50 border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72]/30 outline-[#B98A72] text-stone-800"
                placeholder="Scan All New Launches"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wider font-extrabold text-stone-600">
                Primary Button Target ID or Category tag
              </label>
              <input
                type="text"
                value={heroForm.primaryBtnLink}
                onChange={(e) => setHeroForm({ ...heroForm, primaryBtnLink: e.target.value })}
                className="w-full px-4 py-3 text-xs bg-stone-50/50 border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72]/30 outline-[#B98A72] text-stone-800"
                placeholder="discover-section or category tag like cosmetics"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wider font-extrabold text-stone-600">
                Secondary Button String
              </label>
              <input
                type="text"
                value={heroForm.secondaryBtnText}
                onChange={(e) => setHeroForm({ ...heroForm, secondaryBtnText: e.target.value })}
                className="w-full px-4 py-3 text-xs bg-stone-50/50 border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72]/30 outline-[#B98A72] text-stone-800"
                placeholder="Parlor Restock Specials"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wider font-extrabold text-stone-600">
                Secondary Button Target ID or Category tag
              </label>
              <input
                type="text"
                value={heroForm.secondaryBtnLink}
                onChange={(e) => setHeroForm({ ...heroForm, secondaryBtnLink: e.target.value })}
                className="w-full px-4 py-3 text-xs bg-stone-50/50 border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72]/30 outline-[#B98A72] text-stone-800"
                placeholder="parlor-products"
              />
            </div>

            {/* DYNAMIC BANNER MEDIA SLIDER (PHOTOS & VIDEOS) MANAGER */}
            <div className="md:col-span-2 space-y-4 pt-6 border-t border-stone-200">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#B98A72]">
                ✦ DYNAMIC SLIDESHOW CAROUSEL MANAGER (PC UPLOADS & STREAMING LINKS)
              </h3>
              
              {/* Existing Slides List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {(heroForm.slides || []).map((slide: any, idx: number) => (
                  <div key={slide.id || idx} className="bg-stone-55 border border-stone-205 p-3 rounded-2xl flex flex-col justify-between space-y-2 relative group shadow-2xs">
                    <div className="aspect-[4/3] rounded-xl overflow-hidden bg-black border border-stone-200/50 flex items-center justify-center relative">
                      {slide.type === 'video' ? (
                        <div className="w-full h-full relative">
                          <video src={slide.url} className="w-full h-full object-cover" muted playsInline />
                          <div className="absolute top-1 right-1 bg-stone-900/80 text-white text-[8px] font-bold px-2 py-0.5 rounded font-mono">
                            VIDEO
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full relative">
                          <img src={slide.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          <div className="absolute top-1 right-1 bg-stone-900/80 text-white text-[8px] font-bold px-2 py-0.5 rounded font-mono">
                            IMAGE
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="text-[10px] text-stone-550 font-mono text-center truncate px-1">
                      {slide.url}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlide(slide.id)}
                      className="w-full bg-red-50 text-red-650 hover:bg-red-100/80 border border-red-200 font-bold py-1.5 rounded-xl uppercase tracking-wider text-[9px] transition-all cursor-pointer"
                    >
                      Remove Slide
                    </button>
                  </div>
                ))}
                {(heroForm.slides || []).length === 0 && (
                  <div className="md:col-span-3 border-2 border-dashed border-stone-200 rounded-2xl p-6 text-center text-zinc-400 text-xs">
                    No custom slides configured. Storefront is displaying high-quality defaults.
                  </div>
                )}
              </div>

              {/* Add Slides Action Block */}
              <div className="bg-[#FAF8F5]/80 border border-stone-200/60 p-5 rounded-2xl space-y-4">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#B98A72]">
                  Add a New Slide to Slideshow
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[9px] uppercase tracking-wider font-extrabold text-[#B98A72]">
                      1. Media Type
                    </label>
                    <select
                      value={newSlideType}
                      onChange={(e) => setNewSlideType(e.target.value as 'image' | 'video')}
                      className="w-full px-3 py-2 text-xs bg-white text-[#1C1917] border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72] focus:outline-[#B98A72]"
                    >
                      <option value="image">🖼️ Image Slide</option>
                      <option value="video">📺 Background Video</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[9px] uppercase tracking-wider font-extrabold text-[#B98A72]">
                      2. Input Preference
                    </label>
                    <div className="flex bg-stone-100 rounded-xl p-0.5 text-[10px] h-[34px] items-center font-bold">
                      <button
                        type="button"
                        onClick={() => setNewSlideSource('pc')}
                        className={`flex-1 py-1.5 rounded-lg transition-all text-center cursor-pointer ${newSlideSource === 'pc' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'}`}
                      >
                        📲 PC Upload Option
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewSlideSource('url')}
                        className={`flex-1 py-1.5 rounded-lg transition-all text-center cursor-pointer ${newSlideSource === 'url' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500 hover:text-stone-800'}`}
                      >
                        🔗 URL Link Option
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1 flex flex-col justify-end">
                    {newSlideSource === 'pc' ? (
                      <label className="w-full h-[34px] bg-[#1C1917] hover:bg-[#2E2A27] text-white text-[10px] uppercase font-bold tracking-wider rounded-xl cursor-pointer flex items-center justify-center gap-1.5 transition shadow-2xs">
                        {slideUploading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Uploading File...</span>
                          </>
                        ) : (
                          <>
                            <Upload size={12} />
                            <span>Pick File & Add</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept=".mp4,.mov,.jpg,.jpeg,.png"
                          disabled={slideUploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleAddSlide(file);
                          }}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newSlideUrl}
                          onChange={(e) => setNewSlideUrl(e.target.value)}
                          className="flex-1 px-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:ring-1 focus:ring-[#B98A72] focus:border-[#B98A72]"
                          placeholder="Paste video MP4/Unsplash URL..."
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSlide()}
                          className="px-4 bg-[#B98A72] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#a37963] transition shadow-2xs cursor-pointer"
                        >
                          Add Slide Url
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
            <button
              type="button"
              onClick={async () => {
                const defaultHero = {
                  mediaType: 'image',
                  imageUrl: 'https://images.unsplash.com/photo-1620801589269-e7efd03f0b2f?auto=format&fit=crop&q=80&w=1200',
                  videoUrl: '',
                  htmlContent: '',
                  title: 'RED - Luxury beauty for every you',
                  subtitle: 'Step into a prestigious collection of high-pigment cosmetics, pristine clinical skin treatments, and botanical hair nectars—meticulously curated to elevate your authentic self.',
                  primaryBtnText: 'What\'s New',
                  primaryBtnLink: 'all',
                  secondaryBtnText: 'Shop Best Sellers',
                  secondaryBtnLink: 'cosmetics'
                };
                setHeroForm(defaultHero);
                setSavingHero(true);
                setHeroMsg(null);
                try {
                  const res = await fetch('/api/hero-content', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(defaultHero)
                  });
                  if (res.ok) {
                    setHeroMsg({ text: '✦ Brand Showcase banner configuration has been reset to defaults and saved successfully! Visit the customer portal to inspect.', success: true });
                  } else {
                    setHeroMsg({ text: 'Server rejected reset layout.', success: false });
                  }
                } catch (err: any) {
                  setHeroMsg({ text: err.message || 'Error occurred during reset.', success: false });
                } finally {
                  setSavingHero(false);
                }
              }}
              className="px-5 py-3 rounded-full text-xs font-semibold uppercase tracking-wider bg-zinc-100 text-zinc-700 hover:bg-zinc-200 transition cursor-pointer"
            >
              Reset to Luxury Default
            </button>
            <button
              type="submit"
              disabled={savingHero}
              className="bg-[#1C1917] text-white px-8 py-3 rounded-full text-xs uppercase tracking-widest font-bold hover:bg-[#2E2A27] transition shadow-md disabled:bg-stone-300 cursor-pointer"
            >
              {savingHero ? 'Saving Custom Banner...' : 'Broadcast Live Changes'}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}
