import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Sparkles, 
  AlertCircle, 
  X, 
  ShoppingBag as BagIcon, 
  Trash2, 
  MapPin, 
  Check, 
  CreditCard, 
  ShieldCheck, 
  Clock, 
  Minus, 
  Plus 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function BrandPage() {
  const { brandName } = useParams<{ brandName: string }>();
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const normalizedBrandName = (brandName || '').trim().toUpperCase();

  // Simulated active customer user sync
  const [activeUser] = useState<any>(() => {
    try {
      const stored = localStorage.getItem('active-simulated-user');
      if (stored) return JSON.parse(stored);
    } catch {}
    // Fallback default Maya Sharma
    return { uid: 'user-maya-sharma', name: 'Maya Sharma', email: 'maya.sharma@gmail.com' };
  });

  // Local cart state synced with active customer user ID
  const [cart, setCart] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem(`cart-${activeUser.uid}`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(`cart-${activeUser.uid}`, JSON.stringify(cart));
    } catch (err) {
      console.error('Failed to storage cart state:', err);
    }
  }, [cart, activeUser.uid]);

  // Drawer states
  const [isBagOpen, setIsBagOpen] = useState<boolean>(false);
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'checkout'>('cart');
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'Razorpay'>('COD');
  const [orderNotes, setOrderNotes] = useState<string>('');
  
  // Checkout API states
  const [isSubmitLoading, setIsSubmitLoading] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [orderFinalSuccess, setOrderFinalSuccess] = useState<string | null>(null);
  const [pendingRazorpayResponse, setPendingRazorpayResponse] = useState<any>(null);

  // Load products on mount or brandName alteration
  useEffect(() => {
    if (!brandName) return;

    const fetchBrandProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/products/brand/${encodeURIComponent(brandName)}`);
        if (!response.ok) {
          throw new Error('Failed to retrieve brand-specific boutique collections.');
        }
        const data = await response.json();
        // Automatically default everyone to active
        setProducts(data || []);
      } catch (err: any) {
        console.error('Error fetching brand products:', err);
        setError(err.message || 'Error occurred while loading collection.');
      } finally {
        setLoading(false);
      }
    };

    fetchBrandProducts();
  }, [brandName]);

  // Load address locations list for the active customer user
  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        const res = await fetch(`/api/addresses?userId=${activeUser.uid}`);
        if (res.ok) {
          const d = await res.json();
          const list = d.addresses || [];
          setAddresses(list);
          setSelectedAddress(list.find((a: any) => a.isDefault) || list[0] || null);
        }
      } catch (err) {
        console.error('Failed to load user addresses inside BrandPage:', err);
      }
    };
    fetchAddresses();
  }, [activeUser.uid]);

  const updateCartQty = (idx: number, delta: number) => {
    const item = cart[idx];
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
      setCart(cart.filter((_, i) => i !== idx));
    } else {
      const nextCart = [...cart];
      nextCart[idx].quantity = newQty;
      setCart(nextCart);
    }
  };

  const removeFromCart = (idx: number) => {
    setCart(cart.filter((_, i) => i !== idx));
  };

  const handleReturnToMain = () => {
    if (brandName) {
      navigate(`/?brand=${encodeURIComponent(brandName)}`);
    } else {
      navigate('/');
    }
  };

  // Submit order checkout
  const submitUnifiedCheckout = async () => {
    if (cart.length === 0) return;
    setIsSubmitLoading(true);
    setCheckoutError(null);

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shippingFee = subtotal >= 500 ? 0 : 100;
    const finalTotal = subtotal + shippingFee;

    const payload = {
      userId: activeUser.uid,
      userName: activeUser.name,
      userEmail: activeUser.email,
      items: cart,
      subtotal: subtotal,
      shippingFee: shippingFee,
      discount: 0,
      tax: Math.round(subtotal * 0.05),
      total: finalTotal,
      coupon: null,
      pointsRedeemed: 0,
      shippingAddress: selectedAddress ? `${selectedAddress.title}: ${selectedAddress.addressLine}, ${selectedAddress.city}, PIN: ${selectedAddress.postalCode}` : 'Default Address',
      notes: orderNotes
    };

    try {
      if (paymentMethod === 'COD') {
        const res = await fetch('/api/checkout/cod', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const d = await res.json();
        if (res.ok) {
          setOrderFinalSuccess(`🎉 Hurrah! Your order ${d.orderId} have been registered securely using cash collection dispatch. Keeping you exactly where you are!`);
          setCart([]);
          setOrderNotes('');
        } else {
          setCheckoutError(d.error || 'Failed to file Cash on Delivery order.');
        }
      } else {
        // Razorpay simulation
        const res = await fetch('/api/checkout/create-razorpay-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const d = await res.json();
        if (res.ok) {
          setPendingRazorpayResponse(d);
        } else {
          setCheckoutError(d.error || 'Pre-authorized checkout token failed. Try choosing COD.');
        }
      }
    } catch {
      setCheckoutError('Unexpected transit failure on checkout server.');
    } finally {
      setIsSubmitLoading(false);
    }
  };

  // Terminate QR Scanner flow
  const completeSimulatedPayment = async (success: boolean) => {
    if (!pendingRazorpayResponse) return;
    setIsSubmitLoading(true);
    setCheckoutError(null);

    try {
      if (!success) {
        setCheckoutError('Payment cancelled or rejected by secure gateway. Order pending transaction.');
        setPendingRazorpayResponse(null);
        return;
      }

      const res = await fetch('/api/checkout/verify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: pendingRazorpayResponse.orderId,
          razorpayPaymentId: 'pay_cust_' + Math.random().toString(36).substr(2, 9),
          razorpayOrderId: pendingRazorpayResponse.razorpayOrderId,
          razorpaySignature: 'sig_cust_' + Math.random().toString(36).substr(2, 12)
        })
      });
      const d = await res.json();
      if (res.ok) {
        setOrderFinalSuccess(`🏆 Payment Secured! Order ${pendingRazorpayResponse.orderId} is confirmed and sent to warehouse packing lines. Tracking generated!`);
        setCart([]);
        setOrderNotes('');
      } else {
        setCheckoutError(d.error || 'Verification of token signature declined by gateway auth.');
      }
    } catch {
      setCheckoutError('Exception validating token secure verify.');
    } finally {
      setPendingRazorpayResponse(null);
      setIsSubmitLoading(false);
    }
  };

  const subtotalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const deliveryCharges = subtotalPrice >= 500 ? 0 : 100;
  const finalTotalAmount = subtotalPrice + deliveryCharges;

  return (
    <div className="min-h-screen bg-[#FCF9F6] text-stone-900 font-sans selection:bg-[#FAF1E8] selection:text-stone-900 overflow-x-hidden relative">
      
      {/* Premium Minimal Heritage Top Navigation */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-stone-200/80 transition-all duration-300 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            id="brand-page-back-button"
            onClick={handleReturnToMain}
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-650 hover:text-[#B98A72] transition-colors group cursor-pointer"
          >
            <ArrowLeft size={16} className="transform transition-transform duration-200 group-hover:-translate-x-1" />
            <span>Return to Boutique</span>
          </button>

          <div 
            onClick={() => navigate('/')} 
            className="text-center font-serif italic text-base tracking-widest text-[#B98A72] cursor-pointer hover:opacity-85"
          >
            LADIES CORNER
          </div>

          <div className="flex items-center gap-4">
            {/* Direct access button for Shopping Bag */}
            <button
              onClick={() => {
                setCheckoutStep('cart');
                setIsBagOpen(true);
              }}
              className="relative p-2 rounded-full hover:bg-stone-100 transition duration-200 shrink-0 text-stone-850 cursor-pointer"
            >
              <BagIcon size={19} />
              {cart.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#B98A72] text-white text-[9px] font-sans font-bold w-4 h-4 rounded-full flex items-center justify-center animate-bounce shadow-3xs">
                  {cart.reduce((sum, i) => sum + i.quantity, 0)}
                </span>
              )}
            </button>

            <div className="hidden sm:block text-right">
              <span className="text-[9px] uppercase font-extrabold tracking-widest px-2.5 py-1 rounded-full border border-stone-200/80 bg-stone-50 text-stone-500 font-mono">
                OFFICIAL PARTNER
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-6 py-12 md:py-16">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
            <div className="w-8 h-8 rounded-full border-2 border-stone-200 border-t-[#B98A72] animate-spin" />
            <p className="text-xs font-mono text-stone-550 uppercase tracking-widest">
              Fetching luxury archives...
            </p>
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto text-center py-20 bg-white border border-stone-150 rounded-3xl shadow-xs p-8 space-y-4">
            <AlertCircle className="mx-auto text-amber-600" size={32} />
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-800">Connection Interrupted</h3>
            <p className="text-xs text-stone-550 leading-relaxed font-mono">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-stone-900 border border-stone-900 text-white text-[10px] uppercase font-bold tracking-widest rounded-xl hover:opacity-90 active:scale-95 transition-all text-center cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : products.length === 0 ? (
          /* Premium Fallback Design */
          <div className="max-w-2xl mx-auto py-24 text-center space-y-8 animate-fade-in">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#FAF1E8] text-[#B98A72] border border-[#B98A72]/20 shadow-inner">
              <Sparkles size={24} className="animate-pulse" />
            </div>

            <div className="space-y-3">
              <h1 className="font-serif italic text-3xl md:text-4xl text-[#B98A72] tracking-wide leading-tight">
                THE {normalizedBrandName} COLLECTION <br />
                <span className="font-sans not-italic text-xs font-black uppercase tracking-[0.25em] text-stone-800">
                  Is Arriving Soon
                </span>
              </h1>
              <p className="text-xs text-stone-550 leading-relaxed font-mono max-w-md mx-auto">
                We are currently curating and cataloging pristine reserves for this label to meet our strict quality and authenticity standards.
              </p>
            </div>

            <div className="pt-4">
              <button
                id="brand-page-fallback-shop-button"
                onClick={handleReturnToMain}
                className="bg-stone-900 text-white text-[10px] font-bold uppercase tracking-[0.2em] px-8 py-3.5 rounded-full hover:bg-stone-850 transition duration-200 cursor-pointer shadow-lg shadow-stone-950/20"
              >
                Explore Main Shop
              </button>
            </div>
          </div>
        ) : (
          /* Premium Brand Products Grid Showcase */
          <div className="space-y-12 animate-fade-in">
            {/* Minimalist Header Typography */}
            <div className="text-center pb-8 border-b border-stone-200/80 space-y-3">
              <p className="text-[#B98A72] text-[10px] font-black uppercase tracking-[0.3em] font-sans">
                Curated Exhibition
              </p>
              <h1 id="brand-header-title" className="font-sans font-black text-3xl md:text-5xl text-stone-950 tracking-[0.15em] uppercase leading-tight">
                {normalizedBrandName} COLLECTION
              </h1>
              <p className="text-xs text-stone-550 max-w-lg mx-auto leading-relaxed italic font-serif">
                Direct authorized dispatch guarantees immaculate formulation standards, optimal temperature-controlled preservation, and pristine beauty rituals.
              </p>
            </div>

            {/* Product Cards Grid Layout */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
              {products.map((p) => {
                const primaryVariant = p.variants?.[0] || {};
                const originalPrice = parseFloat(primaryVariant.originalPrice) || 0;
                const activePrice = parseFloat(primaryVariant.price) || 0;
                const hasDiscount = originalPrice > activePrice;
                const totalStock = (p.variants || []).reduce((sum: number, v: any) => sum + (Number(v.stock) || 0), 0);
                const isOutOfStock = totalStock === 0;

                return (
                  <div
                    key={p.id}
                    onClick={() => navigate('/?productId=' + p.id)}
                    className="group bg-white border border-stone-200/80 rounded-2xl overflow-hidden hover:shadow-xl hover:border-stone-300/40 transition-all duration-300 flex flex-col justify-between cursor-pointer"
                  >
                    {/* Image Header with Badge details */}
                    <div className="relative aspect-square w-full overflow-hidden bg-stone-50 border-b border-stone-100 flex items-center justify-center p-4">
                      {(() => {
                        const productImg = p.images?.[0] || p.imageUrl || p.image || 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=600';
                        return (
                          <img
                            src={productImg}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="object-contain h-full w-full transform transition-transform duration-500 group-hover:scale-105"
                          />
                        );
                      })()}

                      {/* Out of stock tag */}
                      {isOutOfStock && (
                        <span className="absolute top-3 left-3 bg-amber-500/90 text-white font-mono text-[9px] font-extrabold uppercase px-2.5 py-1 rounded-md tracking-wider">
                          PRE-ORDER DEPOSIT ONLY
                        </span>
                      )}

                      {/* Discount badge */}
                      {hasDiscount && !isOutOfStock && (
                        <span className="absolute top-3 right-3 bg-rose-700 text-white font-mono text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-sm tracking-wider">
                          SAVE {Math.round(((originalPrice - activePrice) / originalPrice) * 100)}%
                        </span>
                      )}
                    </div>

                    {/* Content Section */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        {/* Title details */}
                        <div className="space-y-1 text-left">
                          <div className="text-[10px] text-stone-400 font-extrabold uppercase tracking-wider font-mono">
                            {p.brand || 'GENERIC'}
                          </div>
                          <h3 className="text-xs font-serif italic font-bold text-stone-850 tracking-wide line-clamp-1">
                            {p.name}
                          </h3>
                        </div>

                        {/* Shade Selection information */}
                        {primaryVariant.shade && (
                          <div className="flex items-center gap-1.5 py-0.5">
                            {primaryVariant.shadeColor && (
                              <span
                                className="w-3 h-3 rounded-full border border-stone-300 shadow-3xs shrink-0"
                                style={{ backgroundColor: primaryVariant.shadeColor }}
                              />
                            )}
                            <span className="text-[9px] text-stone-500 font-mono uppercase">
                              SHADE: <strong className="text-stone-800 font-bold">{primaryVariant.shade}</strong>
                            </span>
                          </div>
                        )}

                        <p className="text-[10px] text-stone-450 leading-relaxed line-clamp-2 bg-stone-50/60 p-2 rounded">
                          {p.description || "Premium formula curated for salon-grade skin, hair, and cosmetic treatments. Authentically sourced."}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-stone-150 flex items-center justify-between">
                        {/* Currency Section with Rupees (₹) */}
                        <div className="text-left font-sans">
                          {hasDiscount ? (
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-[10px] font-mono text-stone-400 line-through">
                                ₹{originalPrice.toFixed(0)}
                              </span>
                              <span className="text-xs font-extrabold text-stone-900">
                                ₹{activePrice.toFixed(0)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs font-extrabold text-stone-900">
                              ₹{activePrice.toFixed(0)}
                            </span>
                          )}
                        </div>

                        {/* Explore - Redirect back to home page with active product parameter */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate('/?productId=' + p.id);
                          }}
                          className="text-[9px] font-extrabold uppercase tracking-widest px-3 py-2 rounded-xl bg-stone-900 text-white hover:bg-stone-800 transition duration-200 cursor-pointer text-center shrink-0 border border-[#1b1b1b]"
                        >
                          Explore Details ➔
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Slide-over Shopping Bag & Minimalist 2-Way Payment Drawer */}
      <AnimatePresence>
        {isBagOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsBagOpen(false)}
              className="absolute inset-0 bg-stone-950/65 backdrop-blur-xs transition-opacity"
            />

            {/* Panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.35 }}
              className="relative w-full max-w-md h-full bg-[#FCFAF7] shadow-2xl flex flex-col z-10 border-l border-stone-200"
            >
              {/* Header */}
              <div className="bg-white border-b border-stone-200/80 px-6 py-5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 text-[#B98A72]">
                  <BagIcon size={18} />
                  <span className="font-serif italic text-base font-bold text-stone-950 select-none">
                    {checkoutStep === 'cart' ? 'Your Shopping Bag' : 'Instant Checkout'}
                  </span>
                </div>
                <button
                  onClick={() => setIsBagOpen(false)}
                  className="rounded-full w-8 h-8 bg-stone-50 hover:bg-stone-100 border border-stone-250 text-stone-650 flex items-center justify-center transition duration-150 cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Error and Success notifications */}
              {orderFinalSuccess && (
                <div className="m-4 p-4.5 bg-emerald-50 border border-emerald-250 rounded-2xl text-xs text-stone-950 font-sans space-y-3 shrink-0">
                  <div className="font-bold text-emerald-800 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                    <Check size={14} /> Congratulations!
                  </div>
                  <p className="leading-relaxed">{orderFinalSuccess}</p>
                  <button
                    onClick={() => {
                      setOrderFinalSuccess(null);
                      setIsBagOpen(false);
                    }}
                    className="w-full bg-stone-900 border border-stone-900 text-white text-[9.5px] uppercase font-bold py-2 rounded-xl hover:opacity-90 transition cursor-pointer"
                  >
                    Done & Return to Shopping
                  </button>
                </div>
              )}

              {checkoutError && !orderFinalSuccess && (
                <div className="m-4 p-4 bg-rose-50 border border-rose-250 rounded-2xl text-xs text-rose-850 shrink-0 font-semibold">
                  {checkoutError}
                </div>
              )}

              {/* QR scanner gateway simulation */}
              {pendingRazorpayResponse && !orderFinalSuccess && (
                <div className="m-4 bg-white border border-stone-250 rounded-2xl p-5 shadow-sm shrink-0 space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-stone-100">
                    <span className="text-[10px] uppercase font-mono bg-[#FAF1E8] text-[#B98A72] border border-[#B98A72]/20 px-2 py-0.5 rounded-sm font-semibold">
                      SIMULATOR GATEWAY
                    </span>
                    <span className="text-[9px] text-stone-400 font-mono">ID: {pendingRazorpayResponse.orderId}</span>
                  </div>

                  <div className="space-y-4">
                    <p className="font-serif italic font-semibold text-[#B98A72] text-sm text-left">
                      ✨ Unified UPI QR Payment Scanner Code
                    </p>

                    <div className="bg-emerald-50/50 border border-emerald-200/60 p-4 rounded-3xl text-center space-y-3 font-sans">
                      {(() => {
                        const upiData = `upi://pay?pa=ladiescorner@ybl&pn=LadiesCorner&am=${pendingRazorpayResponse.amount / 100}&cu=INR`;
                        return (
                          <>
                            <div className="relative mx-auto w-32 h-32 bg-white border border-stone-200 p-2 rounded-2xl flex items-center justify-center overflow-hidden">
                              <img 
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(upiData)}`}
                                alt="UPI Billing QR Code"
                                className="w-full h-full object-contain"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <div className="text-[10.5px] text-stone-700 font-medium leading-relaxed">
                              <p>Amount Authorized: <span className="font-bold text-stone-905">₹{(pendingRazorpayResponse.amount / 100).toLocaleString()}</span></p>
                              <span className="text-[8px] uppercase tracking-wider text-emerald-600 font-extrabold block mt-1 animate-pulse">
                                🟢 Live gateway terminal active / Scan to deposit
                              </span>
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    <div className="flex gap-2.5 pt-2">
                      <button
                        onClick={() => completeSimulatedPayment(false)}
                        className="flex-1 border border-stone-300 text-stone-600 text-[10px] font-bold uppercase py-2.5 rounded-xl hover:bg-stone-55 transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => completeSimulatedPayment(true)}
                        className="flex-1 bg-stone-900 text-white text-[10px] font-bold uppercase py-2.5 rounded-xl hover:opacity-90 transition cursor-pointer shadow-sm"
                      >
                        Simulate Payment SUCCESS
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Core Dynamic Body Content */}
              {!orderFinalSuccess && !pendingRazorpayResponse && (
                <>
                  {cart.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4">
                      <BagIcon size={36} className="text-stone-300" />
                      <p className="text-xs text-stone-400 font-mono uppercase tracking-widest text-center">Your bag is currently empty</p>
                      <button
                        onClick={() => setIsBagOpen(false)}
                        className="bg-stone-900 text-white text-[10px] font-bold uppercase tracking-wider px-6 py-2.5 rounded-full hover:opacity-90 cursor-pointer"
                      >
                        Back to Shop
                      </button>
                    </div>
                  ) : checkoutStep === 'cart' ? (
                    /* Dynamic List of items inside cart */
                    <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                      {cart.map((item, idx) => (
                        <div key={idx} className="bg-white border border-stone-200/80 p-3 rounded-2xl flex gap-3 shadow-3xs items-center justify-between">
                          <div className="w-12 h-12 rounded-xl bg-stone-50 border border-stone-150 overflow-hidden shrink-0 flex items-center justify-center p-1.5">
                            <img src={item.imageUrl} alt="" className="object-contain w-full h-full" referrerPolicy="no-referrer" />
                          </div>
                          <div className="flex-1 text-left min-w-0 space-y-0.5">
                            <span className="text-[8.5px] uppercase font-extrabold tracking-widest text-stone-400 block font-mono">{item.brand}</span>
                            <span className="text-xs font-bold text-stone-850 line-clamp-1 leading-snug">{item.productName}</span>
                            {item.variantShade && (
                              <span className="text-[9px] text-[#B98A72] font-mono block">SHADE: {item.variantShade}</span>
                            )}
                            <span className="text-[11px] font-mono font-bold text-stone-900 block pt-0.5">₹{item.price.toLocaleString()}</span>
                          </div>

                          <div className="flex items-center gap-1.5 border border-stone-250 p-1 rounded-lg bg-stone-50 shrink-0">
                            <button
                              onClick={() => updateCartQty(idx, -1)}
                              className="w-5 h-5 text-stone-500 rounded flex items-center justify-center hover:bg-stone-150 transition cursor-pointer"
                            >
                              <Minus size={10} />
                            </button>
                            <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                            <button
                              onClick={() => updateCartQty(idx, 1)}
                              className="w-5 h-5 text-stone-500 rounded flex items-center justify-center hover:bg-stone-150 transition cursor-pointer"
                            >
                              <Plus size={10} />
                            </button>
                          </div>

                          <button
                            onClick={() => removeFromCart(idx)}
                            className="bg-stone-50 hover:bg-stone-100/80 hover:text-rose-600 text-stone-440 w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer border border-stone-200 shrink-0"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    /* Minimalist 2-way Checkout Panel */
                    <div className="flex-1 overflow-y-auto p-5 space-y-5">
                      
                      {/* Delivery Address selection area */}
                      <div className="space-y-2 text-left">
                        <label className="text-[10px] uppercase font-bold tracking-wider text-stone-700 font-mono block">
                          1️⃣ Selecting Shipping Address Selection
                        </label>

                        {addresses.length === 0 ? (
                          <div className="bg-amber-50/50 border border-amber-200/70 rounded-xl p-3 text-[11px] text-amber-800 leading-normal">
                            No digital delivery address found on simulated profile. Shipping to Kalimpong branch headquarters by default.
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {addresses.map((addr) => {
                              const isSelected = selectedAddress?.id === addr.id;
                              return (
                                <div
                                  key={addr.id}
                                  onClick={() => setSelectedAddress(addr)}
                                  className={`p-3 rounded-xl border text-xs cursor-pointer text-left transition duration-150 relative bg-white ${
                                    isSelected 
                                      ? 'border-[#B98A72] ring-1 ring-[#B98A72]/20 shadow-xs' 
                                      : 'border-stone-200 hover:border-stone-300'
                                  }`}
                                >
                                  <div className="flex justify-between font-bold text-stone-900 pb-0.5 items-center">
                                    <span className="flex items-center gap-1.5"><MapPin size={13} className="text-[#B98A72]" /> {addr.title}</span>
                                    {isSelected && <span className="text-[#B98A72] text-[10px]">● Selected</span>}
                                  </div>
                                  <p className="text-stone-550 leading-relaxed font-mono text-[10.5px]">
                                    {addr.addressLine}, {addr.city}, PIN: {addr.postalCode}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* 2-Way payment selection area */}
                      <div className="space-y-2.5 text-left">
                        <label className="text-[10px] uppercase font-bold tracking-wider text-stone-700 font-mono block">
                          2️⃣ Choosing 2-Way Payment Method
                        </label>
                        
                        <div className="grid grid-cols-2 gap-3.5">
                          {/* Option 1: Cash on Delivery */}
                          <div
                            onClick={() => setPaymentMethod('COD')}
                            className={`p-4 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition text-center select-none bg-white ${
                              paymentMethod === 'COD'
                                ? 'border-[#B98A72] ring-1 ring-[#B98A72]/20 bg-[#FAF1E8]/10'
                                : 'border-stone-200 hover:border-stone-300'
                            }`}
                          >
                            <Clock size={18} className={paymentMethod === 'COD' ? 'text-[#B98A72]' : 'text-stone-400'} />
                            <div className="space-y-0.5">
                              <span className="text-xs font-extrabold text-stone-900 block">Cash Handover</span>
                              <span className="text-[9px] text-stone-500 font-mono uppercase block">COD Collection</span>
                            </div>
                          </div>

                          {/* Option 2: UPI / QR Razorpay */}
                          <div
                            onClick={() => setPaymentMethod('Razorpay')}
                            className={`p-4 rounded-xl border flex flex-col items-center gap-2 cursor-pointer transition text-center select-none bg-white ${
                              paymentMethod === 'Razorpay'
                                ? 'border-[#B98A72] ring-1 ring-[#B98A72]/30 bg-[#FAF1E8]/10'
                                : 'border-stone-200 hover:border-stone-300'
                            }`}
                          >
                            <CreditCard size={18} className={paymentMethod === 'Razorpay' ? 'text-[#B98A72]' : 'text-stone-400'} />
                            <div className="space-y-0.5">
                              <span className="text-xs font-extrabold text-stone-900 block">UPI QR Scanner</span>
                              <span className="text-[9px] text-stone-500 font-mono uppercase block">Simulated Razorpay</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Shipments remarks notes input */}
                      <div className="space-y-1.5 text-left">
                        <label className="text-[9.5px] uppercase font-bold tracking-wider text-stone-500 font-mono block">
                          Delivery Note / Instructions
                        </label>
                        <input
                          type="text"
                          value={orderNotes}
                          onChange={(e) => setOrderNotes(e.target.value)}
                          placeholder="E.g., leave package with receptionist..."
                          className="w-full text-xs border border-stone-250 p-2.5 rounded-xl bg-white outline-none focus:border-[#B98A72] font-mono"
                        />
                      </div>
                    </div>
                  )}

                  {/* Pricing and Footer trigger */}
                  <div className="bg-white border-t border-stone-200/80 p-5 shrink-0 space-y-4">
                    <div className="space-y-1.5 text-xs text-stone-550">
                      <div className="flex justify-between font-semibold">
                        <span>Boutique Subtotal</span>
                        <span className="font-mono text-stone-900">₹{subtotalPrice.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between font-semibold">
                        <span>Shipment Dispatch</span>
                        <span className="font-mono text-stone-900">{deliveryCharges === 0 ? 'FREE' : `₹${deliveryCharges}`}</span>
                      </div>
                      <div className="flex justify-between border-t border-stone-150 pt-2.5">
                        <span className="text-stone-950 font-bold uppercase tracking-wider text-[10px]">Grand Authorized Total</span>
                        <span className="font-serif text-[#B98A72] font-semibold text-sm">₹{finalTotalAmount.toLocaleString()}</span>
                      </div>
                    </div>

                    {checkoutStep === 'cart' ? (
                      <button
                        onClick={() => setCheckoutStep('checkout')}
                        className="w-full bg-stone-900 text-white text-xs font-bold uppercase py-3.5 rounded-xl hover:bg-stone-850 duration-200 cursor-pointer shadow-sm text-center tracking-wider block border border-[#171717]"
                      >
                        Proceed to Checkout
                      </button>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={() => setCheckoutStep('cart')}
                          className="px-4 border border-stone-300 text-stone-605 text-xs font-semibold rounded-xl hover:bg-stone-50 duration-150 cursor-pointer text-center"
                        >
                          Back
                        </button>
                        <button
                          onClick={submitUnifiedCheckout}
                          disabled={isSubmitLoading}
                          className="flex-1 bg-[#1C1917] hover:bg-stone-900 text-white text-xs font-serif italic font-bold uppercase py-3.5 rounded-xl transition duration-200 cursor-pointer shadow flex items-center justify-center gap-2 border border-black/10 disabled:opacity-40"
                        >
                          {isSubmitLoading ? 'Transiting...' : 'File Secure Order Now'}
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-1 text-[9px] uppercase tracking-widest text-stone-400 font-bold font-mono">
                      <ShieldCheck size={11} className="text-[#B98A72]" /> <span>Secure SSL Encrypted Dispatch</span>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
