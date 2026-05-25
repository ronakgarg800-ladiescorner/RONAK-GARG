import { useState, useEffect } from 'react';
import { Play, Clipboard, RefreshCw, Send, Package, AlertTriangle, ShieldCheck, Mail, Database, Cpu, Layers } from 'lucide-react';

interface AutoLog {
  id: string;
  triggerType: string;
  targetEmail: string;
  title: string;
  message: string;
  status: string;
  createdAt: string;
}

interface ActivityLog {
  id: string;
  adminEmail: string;
  action: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

interface SystemLog {
  id: string;
  level: string;
  message: string;
  service: string;
  context: string;
  createdAt: string;
}

interface Store {
  id: string;
  name: string;
  city: string;
  state: string;
  region: string;
  code: string;
  isWarehouse?: boolean;
}

export function AdminAutomations() {
  const [activeTab, setActiveTab] = useState<'automations' | 'systems'>('automations');
  const [triggering, setTriggering] = useState<string | null>(null);
  const [backupActive, setBackupActive] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Lists fetched from DB
  const [autoLogs, setAutoLogs] = useState<AutoLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([]);
  const [stores, setStores] = useState<Store[]>([]);

  const [loadingLogs, setLoadingLogs] = useState(false);

  // Triggering campaigns mock or real
  async function runCampaignTrigger(type: string) {
    setTriggering(type);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/automations/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          triggerType: type,
          adminEmail: 'ronakgarg800@gmail.com'
        })
      });
      if (!res.ok) throw new Error('Security or operational trigger rejected by server.');
      const data = await res.json();
      setMessage(`Automation executed: ${data.logsCount} notifications created and recorded in database.`);
      refreshLogs();
    } catch (err: any) {
      setMessage(`Trigger error: ${err.message}`);
    } finally {
      setTriggering(null);
    }
  }

  // Backup trigger simulation
  async function triggerDatabaseBackup() {
    setBackupActive(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/backup/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminEmail: 'ronakgarg800@gmail.com',
          collectionsToBackup: ['products', 'orders', 'categories', 'analytics', 'automationLogs']
        })
      });
      if (!res.ok) throw new Error('Unable to authenticate database recovery command.');
      const data = await res.json();
      setMessage(`Firestore Recovery Backup Complete! Target path: ${data.storageBucketPath} (${(data.sizeBytes / 1024 / 1024).toFixed(2)} MB stored)`);
      refreshLogs();
    } catch (err: any) {
      setMessage(`Backup error: ${err.message}`);
    } finally {
      setBackupActive(false);
    }
  }

  async function refreshLogs() {
    setLoadingLogs(true);
    try {
      const [autoRes, actRes, sysRes, storeRes] = await Promise.all([
        fetch('/api/admin/automations/logs'),
        fetch('/api/admin/logs/activity'),
        fetch('/api/admin/logs/system'),
        fetch('/api/admin/stores')
      ]);

      if (autoRes.ok) setAutoLogs(await autoRes.json());
      if (actRes.ok) setActivityLogs(await actRes.json());
      if (sysRes.ok) setSystemLogs(await sysRes.json());
      if (storeRes.ok) setStores(await storeRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLogs(false);
    }
  }

  useEffect(() => {
    refreshLogs();
  }, []);

  return (
    <div className="space-y-8 animate-fade-in text-natural-primary">
      {/* Upper notification ribbon */}
      {message && (
        <div className="bg-natural-primary text-white px-6 py-4 rounded-xl border border-natural-border shadow-md flex items-center justify-between text-xs font-mono font-medium animate-slide-in">
          <span>{message}</span>
          <button onClick={() => setMessage(null)} className="text-[#D6CFCA] hover:text-white transition-all uppercase tracking-wider font-bold">dismiss</button>
        </div>
      )}

      {/* Header controls layout */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div>
          <p className="text-xs text-natural-secondary uppercase tracking-widest font-mono">Bespoke Enterprise Portal</p>
          <h2 className="text-xl font-serif italic text-natural-primary font-bold mt-1">Operational Workflows & Telemetry</h2>
        </div>
        <div className="flex gap-2">
          <button 
            type="button"
            onClick={refreshLogs}
            disabled={loadingLogs}
            className="p-3 bg-white text-natural-primary rounded-xl border border-natural-border hover:bg-natural-bg transition-all shadow-sm"
          >
            <RefreshCw size={16} className={loadingLogs ? 'animate-spin' : ''} />
          </button>
          <button 
            type="button"
            onClick={triggerDatabaseBackup}
            disabled={backupActive}
            className="flex items-center gap-2 bg-white text-natural-primary border border-natural-border px-5 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider hover:bg-natural-bg transition-all shadow-sm"
          >
            <Database size={15} className={backupActive ? 'animate-pulse' : ''} />
            <span>{backupActive ? 'Backing Up...' : 'Firestore Backup'}</span>
          </button>
        </div>
      </div>

      {/* Selector tabs */}
      <div className="flex border-b border-natural-border gap-6">
        <button 
          onClick={() => setActiveTab('automations')}
          className={`pb-3 text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'automations' ? 'border-b-2 border-natural-primary text-natural-primary' : 'text-natural-secondary hover:text-natural-primary'}`}
        >
          Workflows & Multi-Store Stock
        </button>
        <button 
          onClick={() => setActiveTab('systems')}
          className={`pb-3 text-xs font-bold uppercase tracking-widest transition-all ${activeTab === 'systems' ? 'border-b-2 border-natural-primary text-natural-primary' : 'text-natural-secondary hover:text-natural-primary'}`}
        >
          Audit Logs & Telemetry
        </button>
      </div>

      {activeTab === 'automations' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Automation list launcher */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm">
              <h3 className="text-xs font-bold text-natural-secondary uppercase tracking-widest mb-4 flex items-center gap-2">
                <Play size={14} className="text-natural-accent" />
                Active Automation Campaigns
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-natural-bg/30 rounded-xl border border-natural-border/30 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-natural-primary flex items-center gap-2">
                      <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                      Low Stock Alerts
                    </h4>
                    <p className="text-[11px] text-natural-secondary mt-1.5 leading-relaxed">
                      Scans the catalog and flags sku segments where available stock is below 10. Automatically triggers admin dashboard notify indicators.
                    </p>
                  </div>
                  <button 
                    onClick={() => runCampaignTrigger('low_stock')}
                    disabled={triggering !== null}
                    className="mt-4 flex items-center justify-center gap-1.5 bg-natural-primary text-white py-2 px-4 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider hover:opacity-95 transition-all"
                  >
                    <Send size={12} />
                    <span>Trigger Scan</span>
                  </button>
                </div>

                <div className="p-4 bg-natural-bg/30 rounded-xl border border-natural-border/30 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-natural-primary flex items-center gap-2">
                      <Mail size={14} className="text-blue-600 shrink-0" />
                      Abandoned Carts Reminder
                    </h4>
                    <p className="text-[11px] text-natural-secondary mt-1.5 leading-relaxed">
                      Locates customers who simulated checkouts but left before final conversion. Sends coupon-enhanced codes automatically.
                    </p>
                  </div>
                  <button 
                    onClick={() => runCampaignTrigger('abandoned_cart')}
                    disabled={triggering !== null}
                    className="mt-4 flex items-center justify-center gap-1.5 bg-natural-primary text-white py-2 px-4 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider hover:opacity-95 transition-all"
                  >
                    <Send size={12} />
                    <span>Dispatch Reminders</span>
                  </button>
                </div>

                <div className="p-4 bg-natural-bg/30 rounded-xl border border-natural-border/30 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-natural-primary flex items-center gap-2">
                      <Cpu size={14} className="text-purple-600 shrink-0" />
                      Wishlist Price Drops
                    </h4>
                    <p className="text-[11px] text-natural-secondary mt-1.5 leading-relaxed">
                      Reminds favorited accounts when items they have saved are selling fast or drop in stock in regional distribution points.
                    </p>
                  </div>
                  <button 
                    onClick={() => runCampaignTrigger('wishlist_reminder')}
                    disabled={triggering !== null}
                    className="mt-4 flex items-center justify-center gap-1.5 bg-natural-primary text-white py-2 px-4 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider hover:opacity-95 transition-all"
                  >
                    <Send size={12} />
                    <span>Run Notification</span>
                  </button>
                </div>

                <div className="p-4 bg-natural-bg/30 rounded-xl border border-natural-border/30 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-natural-primary flex items-center gap-2">
                      <Layers size={14} className="text-emerald-600 shrink-0" />
                      Restock Notifications
                    </h4>
                    <p className="text-[11px] text-natural-secondary mt-1.5 leading-relaxed">
                      Queries waiting queues and automatically updates customers when out-of-stock items become available.
                    </p>
                  </div>
                  <button 
                    onClick={() => runCampaignTrigger('restock_notification')}
                    disabled={triggering !== null}
                    className="mt-4 flex items-center justify-center gap-1.5 bg-natural-primary text-white py-2 px-4 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider hover:opacity-95 transition-all"
                  >
                    <Send size={12} />
                    <span>Notify Subscribers</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Campaign logs view */}
            <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm">
              <h3 className="text-xs font-bold text-natural-secondary uppercase tracking-widest mb-4 flex items-center gap-2">
                <Clipboard size={14} className="text-natural-accent" />
                Latest Processed Campaign Communications
              </h3>
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1 no-scrollbar">
                {autoLogs.length === 0 ? (
                  <p className="text-[11px] text-natural-secondary italic py-6 text-center">No campaign run records yet.</p>
                ) : (
                  autoLogs.map((log) => (
                    <div key={log.id} className="p-3 bg-natural-bg/20 rounded-xl border border-natural-border/30 text-xs">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-mono font-bold text-[9px] px-2 py-0.5 bg-natural-primary text-white rounded uppercase tracking-wider">
                          {log.triggerType}
                        </span>
                        <span className="text-[9px] text-natural-secondary font-mono">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="font-bold text-natural-primary mt-1">{log.title}</p>
                      <p className="text-natural-secondary text-[11px] mt-1 pr-4">{log.message}</p>
                      <div className="flex justify-between items-center mt-2 pt-2 border-t border-natural-border/40 text-[10px]">
                        <span className="text-natural-secondary">Recipient: <strong className="text-natural-primary">{log.targetEmail}</strong></span>
                        <span className="text-green-600 font-bold uppercase tracking-wider">● Sent</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Regional Multi-Store sidepanel */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm">
              <h3 className="text-xs font-bold text-natural-secondary uppercase tracking-widest mb-4 flex items-center gap-2">
                <Package size={14} className="text-natural-accent" />
                Regional Distribution Centers
              </h3>
              <p className="text-[11px] text-natural-secondary leading-relaxed mb-4">
                Enterprise support for regional micro-stock availability. Distributed stocks are cached on slow networks automatically.
              </p>
              
              <div className="space-y-3">
                {stores.map(store => (
                  <div key={store.id} className="p-3.5 bg-natural-bg/40 rounded-xl border border-natural-border/20 flex justify-between items-center">
                    <div>
                      <p className="text-xs font-bold text-natural-primary">{store.name}</p>
                      <p className="text-[10px] text-natural-secondary font-mono mt-0.5">{store.city}, {store.state} ({store.region})</p>
                    </div>
                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider ${store.isWarehouse ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>
                      {store.isWarehouse ? 'Warehouse' : 'Retail'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#FAF9F5] p-6 rounded-2xl border border-natural-accent/20">
              <h4 className="text-xs font-bold text-natural-accent uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <ShieldCheck size={14} />
                Offline-Safe Operation
              </h4>
              <p className="text-[11px] text-natural-accent/90 leading-relaxed font-mono">
                Boutique catalog images and local inventory tables are buffered in Service-Worker caches. If a mobile device switches to a 2G connection, offline syncing safely queuing checkouts and orders ensures zero data loss.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Operations Audit Trails */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-natural-border shadow-sm">
            <h3 className="text-xs font-bold text-natural-secondary uppercase tracking-widest mb-4 flex items-center gap-2">
              <ShieldCheck size={14} className="text-natural-accent" />
              Administrative Audit Logs (adminActivity)
            </h3>
            <p className="text-[11px] text-natural-secondary mb-4 leading-relaxed">
              Maintains secure immutable administrative operations trails. Essential for security audits, access control, and fraud monitoring.
            </p>
            
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1 no-scrollbar">
              {activityLogs.length === 0 ? (
                <p className="text-[11px] text-natural-secondary italic py-6 text-center">No operation audit logs fetched.</p>
              ) : (
                activityLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-red-50/20 rounded-xl border border-red-100/30 text-xs font-mono">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-red-700 text-[10px]">
                        [{log.action}]
                      </span>
                      <span className="text-[9px] text-natural-secondary">
                        {log.createdAt}
                      </span>
                    </div>
                    <p className="text-natural-primary mt-1 text-[11px]">{log.details}</p>
                    <div className="flex justify-between items-center mt-2 text-[9px] text-natural-secondary pt-1 border-t border-red-100/20">
                      <span>Operator: <strong>{log.adminEmail}</strong></span>
                      <span>IP Address: {log.ipAddress}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* System Telemetry Diagnostis */}
          <div className="bg-white p-6 rounded-2xl border border-natural-border shadow-sm">
            <h3 className="text-xs font-bold text-natural-secondary uppercase tracking-widest mb-4 flex items-center gap-2">
              <Cpu size={14} className="text-natural-accent" />
              Infrastructure Monitoring (systemLogs)
            </h3>
            <p className="text-[11px] text-natural-secondary mb-4 leading-relaxed">
              Real-time server telemetry errors, backup loops status, and background integrations health.
            </p>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1 no-scrollbar">
              {systemLogs.length === 0 ? (
                <p className="text-[11px] text-natural-secondary italic py-6 text-center">No system log telemetry signals recorded.</p>
              ) : (
                systemLogs.map((log) => (
                  <div key={log.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs font-mono">
                    <div className="flex justify-between items-center">
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${log.level === 'error' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                        {log.level}
                      </span>
                      <span className="text-[9px] text-natural-secondary">{log.service}</span>
                    </div>
                    <p className="text-natural-primary font-bold text-[11px] mt-1.5">{log.message}</p>
                    <p className="text-[10px] text-natural-secondary mt-1">{log.context}</p>
                    <p className="text-[8px] text-natural-secondary mt-2 text-right">{new Date(log.createdAt).toLocaleTimeString()}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
