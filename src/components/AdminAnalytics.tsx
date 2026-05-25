import { useState, useEffect } from 'react';
import { TrendingUp, Users, ShoppingBag, Percent, DollarSign, Calendar, ArrowUpRight, BarChart2, Briefcase } from 'lucide-react';

interface BestSeller {
  productId: string;
  name: string;
  sales: number;
  revenue: number;
}

interface RevenueHistory {
  date: string;
  revenue: number;
}

interface CampaignPerformance {
  name: string;
  sessions: number;
  conversions: number;
  revenue: number;
}

interface AnalyticsData {
  revenue: number;
  ordersCount: number;
  avgOrderValue: number;
  conversionRate: number;
  repeatCustomerRate: number;
  cartAbandonmentRate: number;
  customerLifetimeValue: number;
  bestSellers: BestSeller[];
  revenueHistory: RevenueHistory[];
  campaignPerformance: CampaignPerformance[];
}

export function AdminAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const res = await fetch('/api/admin/analytics/dashboard');
        if (!res.ok) throw new Error('Failed to retrieve scaling data server metrics.');
        const json = await res.json();
        setData(json);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px]">
        <div className="w-8 h-8 border-2 border-natural-primary border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-natural-secondary font-mono">Compiling business dimensions...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 border border-red-100 rounded-xl p-6 text-center">
        <p className="text-sm font-bold text-red-600 mb-2">Analytics Synchronizer Offline</p>
        <p className="text-xs text-red-500">{error || 'Data payload unavailable'}</p>
      </div>
    );
  }

  const maxRevenueHistory = Math.max(...data.revenueHistory.map(h => h.revenue), 100);
  const totalCampaignRevenue = data.campaignPerformance.reduce((acc, c) => acc + c.revenue, 0);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Dynamic Key Performance Indicators Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-natural-bg rounded-xl text-natural-primary">
              <DollarSign size={20} />
            </div>
            <span className="text-[10px] bg-green-50 text-green-600 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              +18.4% <TrendingUp size={10} />
            </span>
          </div>
          <p className="text-[11px] uppercase tracking-wider font-bold text-natural-secondary">Gross Revenue</p>
          <h3 className="text-2xl font-serif font-bold text-natural-primary mt-1">
            ₹{data.revenue.toLocaleString()}
          </h3>
          <p className="text-[10px] text-natural-secondary mt-2">Active store volume value</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-natural-bg rounded-xl text-natural-primary">
              <ShoppingBag size={20} />
            </div>
            <span className="text-[10px] bg-green-50 text-green-600 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              +8.2% <TrendingUp size={10} />
            </span>
          </div>
          <p className="text-[11px] uppercase tracking-wider font-bold text-natural-secondary">Average Order Value</p>
          <h3 className="text-2xl font-serif font-bold text-natural-primary mt-1">
            ₹{data.avgOrderValue.toLocaleString()}
          </h3>
          <p className="text-[10px] text-natural-secondary mt-2">Value size ticket average</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-natural-bg rounded-xl text-natural-primary">
              <Percent size={20} />
            </div>
            <span className="text-[10px] bg-blue-50 text-blue-600 font-bold px-2 py-0.5 rounded-full">
              Stable Optim
            </span>
          </div>
          <p className="text-[11px] uppercase tracking-wider font-bold text-natural-secondary">Conversion Rate</p>
          <h3 className="text-2xl font-serif font-bold text-natural-primary mt-1">
            {data.conversionRate}%
          </h3>
          <p className="text-[10px] text-natural-secondary mt-2">Unique visitor conversion index</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-natural-bg rounded-xl text-natural-primary">
              <Users size={20} />
            </div>
            <span className="text-[10px] bg-green-50 text-green-600 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              +5.4% <TrendingUp size={10} />
            </span>
          </div>
          <p className="text-[11px] uppercase tracking-wider font-bold text-natural-secondary">Customer Lifetime Value</p>
          <h3 className="text-2xl font-serif font-bold text-natural-primary mt-1">
            ₹{Math.round(data.customerLifetimeValue).toLocaleString()}
          </h3>
          <p className="text-[10px] text-natural-secondary mt-2">Average recurring buyer CLV</p>
        </div>
      </div>

      {/* Cohort Behavior Indicators (Repeat Purchases and Cart Abandonments) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm">
          <h3 className="text-sm font-bold text-natural-primary uppercase tracking-wider mb-6 flex items-center gap-2">
            <Users size={16} className="text-[#D6CFCA]" />
            Buyer Retention & Loyalty (Repeat Customers)
          </h3>
          <div className="flex items-center gap-8">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90">
                <circle cx="56" cy="56" r="48" className="stroke-natural-bg fill-none" strokeWidth="8" />
                <circle cx="56" cy="56" r="48" className="stroke-natural-primary fill-none transition-all duration-1000" strokeDasharray={301.6} strokeDashoffset={301.6 - (301.6 * data.repeatCustomerRate) / 100} strokeWidth="8" strokeLinecap="round" />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-bold text-natural-primary">{data.repeatCustomerRate}%</span>
                <span className="text-[8px] uppercase font-bold text-natural-secondary">Repeat Rate</span>
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-natural-primary">E-commerce retention profile is high</h4>
              <p className="text-[11px] text-natural-secondary leading-relaxed">
                Over <strong>{data.repeatCustomerRate}%</strong> of customers make multiple organic purchases. Personalized Routine builder quiz and shade recommendation models successfully boost recurring business value.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm">
          <h3 className="text-sm font-bold text-natural-primary uppercase tracking-wider mb-6 flex items-center gap-2">
            <Percent size={16} className="text-[#D6CFCA]" />
            Cart Abandonment Analytics
          </h3>
          <div className="flex items-center gap-8">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90">
                <circle cx="56" cy="56" r="48" className="stroke-natural-bg fill-none" strokeWidth="8" />
                <circle cx="56" cy="56" r="48" className="stroke-amber-600 fill-none transition-all duration-1000" strokeDasharray={301.6} strokeDashoffset={301.6 - (301.6 * data.cartAbandonmentRate) / 100} strokeWidth="8" strokeLinecap="round" />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-bold text-amber-700">{data.cartAbandonmentRate}%</span>
                <span className="text-[8px] uppercase font-bold text-natural-secondary">Abandoned</span>
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-natural-primary">Friction Reduction Target</h4>
              <p className="text-[11px] text-natural-secondary leading-relaxed">
                Industry benchmark rate is ~69.8%. Ladies Corner holds at <strong>{data.cartAbandonmentRate}%</strong>. Triggering abandoned cart web-hook reminders (SHIPPED free-delivery codes) recaptures lost conversion funnels automatically.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue trend native SVG Chart */}
      <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm">
        <h3 className="text-sm font-bold text-natural-primary uppercase tracking-wider mb-6 flex items-center gap-2">
          <BarChart2 size={16} className="text-[#D6CFCA]" />
          Sales & Revenue Trend (Real-time Analytics Feed)
        </h3>
        <div className="h-64 flex flex-col justify-end">
          <div className="flex-1 w-full flex items-end gap-3 justify-between">
            {data.revenueHistory.length === 0 ? (
              <div className="w-full flex items-center justify-center text-xs text-natural-secondary italic py-12">
                Simulating order transactions historical ledger...
              </div>
            ) : (
              data.revenueHistory.map((h, i) => {
                const ratio = h.revenue / maxRevenueHistory;
                const heightPercent = `${Math.max(ratio * 100, 15)}%`;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer">
                    <div className="w-full bg-natural-primary hover:bg-natural-accent rounded-t-lg transition-all duration-300 relative" style={{ height: heightPercent }}>
                      <div className="opacity-0 group-hover:opacity-100 absolute -top-10 left-1/2 -translate-x-1/2 bg-natural-primary text-white text-[10px] font-bold py-1 px-2.5 rounded-lg whitespace-nowrap shadow-md pointer-events-none transition-all">
                        ₹{h.revenue.toLocaleString()}
                      </div>
                    </div>
                    <span className="text-[9px] font-mono text-natural-secondary tracking-tight">
                      {h.date.split('-')[2] || h.date}
                    </span>
                  </div>
                );
              })
            )}
          </div>
          <div className="border-t border-natural-border pt-3 mt-1 flex justify-between text-[10px] text-natural-secondary font-mono">
            <span>Period Base Data</span>
            <span className="flex items-center gap-1"><Calendar size={12} /> Today: {new Date().toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Campaign Metrics list */}
        <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-natural-primary uppercase tracking-wider mb-4 flex items-center gap-2">
              <Briefcase size={16} className="text-[#D6CFCA]" />
              Promotional Campaign Conversions
            </h3>
            <div className="space-y-4">
              {data.campaignPerformance.map((c, i) => {
                const proportion = (c.revenue / totalCampaignRevenue) * 100;
                return (
                  <div key={i} className="p-4 bg-natural-bg/40 rounded-xl space-y-2 border border-natural-border/40">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-natural-primary">{c.name}</span>
                      <span className="text-xs font-mono font-bold text-natural-primary">₹{c.revenue.toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-natural-bg h-2 rounded-full overflow-hidden">
                      <div className="bg-natural-primary h-full transition-all duration-500" style={{ width: `${proportion}%` }} />
                    </div>
                    <div className="flex justify-between text-[10px] text-natural-secondary">
                      <span>Sessions: {c.sessions}</span>
                      <span>Conv. Rate: {Math.round((c.conversions / c.sessions) * 1000) / 10}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="pt-4 border-t border-natural-border mt-4 flex justify-between text-[11px] text-natural-secondary font-mono">
            <span>Tracking active cookies metrics</span>
            <span>CLV optimized: YES</span>
          </div>
        </div>

        {/* Top-Selling products */}
        <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-natural-primary uppercase tracking-wider mb-4 flex items-center gap-2">
              <ArrowUpRight size={16} className="text-[#D6CFCA]" />
              Best-Selling Boutique Products
            </h3>
            <div className="space-y-3">
              {data.bestSellers.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-natural-bg/20 rounded-xl border border-natural-border/30">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-natural-bg font-serif text-xs font-bold text-natural-primary flex items-center justify-center">
                      #{idx + 1}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-natural-primary truncate max-w-[150px] md:max-w-[200px]">{item.name}</p>
                      <p className="text-[10px] text-natural-secondary">{item.sales} Units sold</p>
                    </div>
                  </div>
                  <p className="text-xs font-bold text-natural-primary">₹{item.revenue.toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="pt-4 border-t border-natural-border mt-4 flex justify-between text-[11px] text-natural-secondary font-mono">
            <span>Automated rank calculations</span>
            <span>Active SKUs mapping logs</span>
          </div>
        </div>
      </div>
    </div>
  );
}
