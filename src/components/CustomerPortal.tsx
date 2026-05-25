import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Heart, 
  Search,
  MapPin, 
  ShoppingBag, 
  LifeBuoy, 
  Send, 
  Truck, 
  CornerDownLeft, 
  CheckCircle, 
  Clock, 
  ChevronRight, 
  Plus, 
  Trash2,
  AlertCircle,
  FileText,
  Bell,
  Sparkles,
  Award,
  Users,
  Gift,
  Copy
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { BoutiqueShop } from './BoutiqueShop';
import { BeautyLounge } from './BeautyLounge';

interface SimulationUser {
  uid: string;
  name: string;
  email: string;
  avatar: string;
  phone?: string;
  dob?: string;
  billingAddress?: string;
}

const simulationUsers: SimulationUser[] = [
  { uid: 'user-maya-sharma', name: 'Maya Sharma', email: 'maya.sharma@gmail.com', avatar: 'MS', phone: '+919876543210' },
  { uid: 'user-anita-patel', name: 'Anita Patel', email: 'anita.patel@gmail.com', avatar: 'AP', phone: '+918765432111' },
  { uid: 'user-priya-nair', name: 'Priya Nair', email: 'priya.nair@ladiescorner.com', avatar: 'PN', phone: '+917654321222' }
];

const getPhoneDigits = (phone: string): string => {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

export function CustomerPortal() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'store' | 'orders' | 'addresses' | 'wishlist' | 'tickets' | 'returns' | 'notifications' | 'loyalty' | 'invites' | 'beauty'>('store');
  const [userList, setUserList] = useState<SimulationUser[]>(simulationUsers);
  const [selectedUser, setSelectedUser] = useState<SimulationUser>(simulationUsers[0]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [outerSearch, setOuterSearch] = useState<string>('');
  const [outerSortBy, setOuterSortBy] = useState<string>('featured');
  const [outerBrand, setOuterBrand] = useState<string>('all');
  const [brandDropdownOpen, setBrandDropdownOpen] = useState(false);
  const [brands, setBrands] = useState<string[]>([]);

  useEffect(() => {
    localStorage.setItem('active-simulated-user', JSON.stringify(selectedUser));
  }, [selectedUser]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const bParam = params.get('brand');
    if (bParam) {
      setOuterBrand(bParam);
      setSelectedCategory('all');
      setTimeout(() => {
        const el = document.getElementById('discover-section');
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 300);
    }
  }, []);

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        const res = await fetch('/api/brands');
        if (res.ok) {
          const brandList = await res.json();
          if (Array.isArray(brandList)) {
            const uniqueBrandNames = brandList
              .map((b: any) => b.name)
              .filter((n: any) => n && typeof n === 'string' && n.trim().length > 0);
            setBrands(uniqueBrandNames);
          }
        }
      } catch (e) {
        console.warn('Failed to load dynamic brands:', e);
      }
    };
    fetchBrands();
  }, []);

  // Phone Login Simulator states
  const [showPhoneLogin, setShowPhoneLogin] = useState(false);
  const [phoneNumberInput, setPhoneNumberInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [loginStep, setLoginStep] = useState<'phone' | 'otp' | 'signup'>('phone');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [phoneLoginError, setPhoneLoginError] = useState('');
  const [phoneLoginSuccess, setPhoneLoginSuccess] = useState('');

  // Signup states for standard customers
  const [signupName, setSignupName] = useState('');
  const [signupDob, setSignupDob] = useState('');
  const [signupAddress, setSignupAddress] = useState('');

  const handleSendOtp = () => {
    if (phoneNumberInput.length < 10) {
      setPhoneLoginError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setPhoneLoginError('');
    // Generate simulated 6-digit PIN
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setLoginStep('otp');
    setPhoneLoginSuccess(`[OTP Sent] Debug mobile channel: Verification PIN is ${code}`);
  };

  const handleVerifyOtp = () => {
    if (otpInput !== generatedOtp) {
      setPhoneLoginError('Invalid verification code. Please check your SMS and try again.');
      return;
    }

    setPhoneLoginError('');
    const cleanPhone = `+91${phoneNumberInput}`;
    const existingUser = userList.find(u => u.phone === cleanPhone);

    if (existingUser) {
      setPhoneLoginSuccess('Successfully authenticated! Logging you in...');
      setTimeout(() => {
        setSelectedUser(existingUser);
        setShowPhoneLogin(false);
        setPhoneNumberInput('');
        setOtpInput('');
        setLoginStep('phone');
        setPhoneLoginSuccess('');
      }, 1200);
    } else {
      setPhoneLoginSuccess('SMS PIN verified! Please finalize your standard customer profile to register.');
      setTimeout(() => {
        setLoginStep('signup');
        setPhoneLoginSuccess('');
      }, 1000);
    }
  };

  const handleCompleteSignup = async () => {
    if (!signupName.trim() || !signupDob.trim() || !signupAddress.trim()) {
      setPhoneLoginError('All registration fields (Full Name, DOB, and Billing Address) are mandatory.');
      return;
    }

    setPhoneLoginError('');
    setPhoneLoginSuccess('Verifying unique mobile identifier...');

    const cleanPhone = `+91${phoneNumberInput}`;
    
    // Client-side quick standard check before calling POST API
    try {
      const [cRes, sRes] = await Promise.all([
        fetch('/api/customer-registrations'),
        fetch('/api/salon-registrations')
      ]);
      if (cRes.ok && sRes.ok) {
        const cData = await cRes.json();
        const sData = await sRes.json();
        const normalizedInput = getPhoneDigits(cleanPhone);
        
        const hasCustDup = (cData.registrations || []).some((r: any) => getPhoneDigits(r.phoneNumber) === normalizedInput);
        const hasSalonDup = (sData.registrations || []).some((r: any) => getPhoneDigits(r.whatsappNumber) === normalizedInput);
        
        if (hasCustDup || hasSalonDup) {
          setPhoneLoginError('This mobile number is already registered to an account.');
          setPhoneLoginSuccess('');
          return;
        }
      }
    } catch (checkErr) {
      console.warn("Pre-submission phone duplicate check warning/bypass:", checkErr);
    }

    setPhoneLoginSuccess('Storing new customer profile into Ladies Corner database...');

    try {
      const res = await fetch('/api/customer-registrations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: signupName.trim(),
          phoneNumber: cleanPhone,
          dob: signupDob.trim(),
          billingAddress: signupAddress.trim(),
          createdAt: new Date().toISOString()
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Database response failed');
      }

      const data = await res.json();
      console.log('Customer Database Register Saved:', data);

      const newPhoneUser: SimulationUser = {
        uid: `user-phone-${phoneNumberInput}`,
        name: signupName.trim(),
        email: `customer-${phoneNumberInput}@ladiescorner.com`,
        avatar: signupName.substring(0, 2).toUpperCase(),
        phone: cleanPhone,
        dob: signupDob.trim(),
        billingAddress: signupAddress.trim()
      };

      setUserList(prev => [...prev, newPhoneUser]);
      setSelectedUser(newPhoneUser);
      setPhoneLoginSuccess('Standard Customer account successfully created and verified!');

      setTimeout(() => {
        setShowPhoneLogin(false);
        setPhoneNumberInput('');
        setOtpInput('');
        setSignupName('');
        setSignupDob('');
        setSignupAddress('');
        setLoginStep('phone');
        setPhoneLoginSuccess('');
      }, 1500);
    } catch (e: any) {
      console.error(e);
      setPhoneLoginError(e.message || 'Failed to persist customer register in live database.');
      setPhoneLoginSuccess('');
    }
  };

  // States
  const [orders, setOrders] = useState<any[]>([]);
  const [wishlistProductIds, setWishlistProductIds] = useState<string[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<any[]>([]);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [returnRequests, setReturnRequests] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Loyalty & Social virality states
  const [loyaltyData, setLoyaltyData] = useState<{ pointsBalance: number; lifetimePoints: number; tier: string; history: any[] } | null>(null);
  const [isPartnerMode, setIsPartnerMode] = useState<boolean>(false);
  
  // Salon registration modal and form states
  const [isSalonModalOpen, setIsSalonModalOpen] = useState<boolean>(false);
  const [salonShopName, setSalonShopName] = useState<string>('');
  const [salonProprietor, setSalonProprietor] = useState<string>('');
  const [salonWhatsapp, setSalonWhatsapp] = useState<string>('');
  const [salonAddress, setSalonAddress] = useState<string>('');
  const [salonType, setSalonType] = useState<string>("Men's Parlor");
  const [salonSubmitting, setSalonSubmitting] = useState<boolean>(false);
  const [salonSuccessMessage, setSalonSuccessMessage] = useState<string | null>(null);
  const [salonErrorMessage, setSalonErrorMessage] = useState<string | null>(null);

  const [referralCode, setReferralCode] = useState<string>('');
  const [referralHistory, setReferralHistory] = useState<{ invites: any[]; referredBy: any } | null>(null);
  const [referralInput, setReferralInput] = useState<string>('');
  const [referralMessage, setReferralMessage] = useState<{ text: string; error: boolean } | null>(null);
  
  // Alert settings states
  const [alertPrefs, setAlertPrefs] = useState({ backInStockAlert: true, priceDropAlert: true, reminders: true });
  const [alertSaving, setAlertSaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Loading and forms
  const [loading, setLoading] = useState(false);
  const [activeTrackingOrder, setActiveTrackingOrder] = useState<any | null>(null);
  const [activeTrackingTimeline, setActiveTrackingTimeline] = useState<any[]>([]);
  const [isTimelineLoading, setIsTimelineLoading] = useState(false);

  // Address Form States
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPincode, setAddrPincode] = useState('');
  const [addrNotes, setAddrNotes] = useState('');
  const [addrDefault, setAddrDefault] = useState(false);
  const [addrError, setAddrError] = useState<string | null>(null);
  const [addrSuccess, setAddrSuccess] = useState<string | null>(null);

  // Ticket Form States
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDept, setTicketDept] = useState<'Delivery' | 'Order Issue' | 'Product Quality' | 'Other'>('Delivery');
  const [ticketMessage, setTicketMessage] = useState('');
  const [activeTicket, setActiveTicket] = useState<any | null>(null);
  const [ticketReply, setTicketReply] = useState('');

  // Return Form States
  const [returnOrder, setReturnOrder] = useState<any | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [returnError, setReturnError] = useState<string | null>(null);
  const [returnSuccess, setReturnSuccess] = useState<string | null>(null);

  // Load active notifications
  const loadNotifications = async () => {
    try {
      const res = await fetch('/api/admin/notifications');
      if (res.ok) {
        const d = await res.json();
        setNotifications(d.notifications || []);
      }
    } catch (err) {
      console.warn("Could not query notifications");
    }
  };

  // Synchronous loading
  useEffect(() => {
    loadCustomerData();
    loadNotifications();
  }, [selectedUser]);

  const loadCustomerData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Orders
      const ordRes = await fetch(`/api/admin/orders`);
      if (ordRes.ok) {
        const d = await ordRes.json();
        // Filter specifically for the selected simulated user
        const customerOrders = (d.orders || []).filter((o: any) => o.userId === selectedUser.uid);
        setOrders(customerOrders);
      }

      // 2. Fetch Saved Addresses
      const addrRes = await fetch(`/api/addresses?userId=${selectedUser.uid}`);
      if (addrRes.ok) {
        const d = await addrRes.json();
        setAddresses(d.addresses || []);
      }

      // 3. Fetch Wishlist keys
      const wishRes = await fetch(`/api/users/${selectedUser.uid}/wishlist`);
      if (wishRes.ok) {
        const d = await wishRes.json();
        setWishlistProductIds(d.productIds || []);
        
        // Load actual products safely from client-side Firestore or REST API fallback
        let allProds: any[] = [];
        try {
          if (isFirebaseConfigured && db) {
            const productsSnap = await getDocs(collection(db, 'products'));
            allProds = productsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          } else {
            const pRes = await fetch('/api/products');
            if (pRes.ok) {
              allProds = await pRes.json();
            }
          }
        } catch (dbErr) {
          console.warn("Could not load products client-side, fetching via API:", dbErr);
          const pRes = await fetch('/api/products');
          if (pRes.ok) {
            allProds = await pRes.json();
          }
        }
        
        const favorited = allProds.filter((p: any) => (d.productIds || []).includes(p.id));
        setWishlistProducts(favorited);
      }

      // 4. Fetch Support Tickets
      const tckRes = await fetch(`/api/users/${selectedUser.uid}/tickets`);
      if (tckRes.ok) {
        const d = await tckRes.json();
        setTickets(d.tickets || []);
      }

      // 5. Fetch Return Requests
      const retRes = await fetch(`/api/users/${selectedUser.uid}/returns`);
      if (retRes.ok) {
        const d = await retRes.json();
        setReturnRequests(d.returns || []);
      }

      // 6. Fetch Loyalty Reward Metrics
      const loyRes = await fetch(`/api/loyalty/${selectedUser.uid}`);
      if (loyRes.ok) {
        const d = await loyRes.json();
        setLoyaltyData(d);
      }

      // 7. Fetch Referral Info
      const refCodeRes = await fetch(`/api/referrals/code/${selectedUser.uid}`);
      if (refCodeRes.ok) {
        const d = await refCodeRes.json();
        setReferralCode(d.referralCode);
      }

      const refHistRes = await fetch(`/api/referrals/history/${selectedUser.uid}`);
      if (refHistRes.ok) {
        const d = await refHistRes.json();
        setReferralHistory(d);
      }

      // 8. Fetch Wishlist alerts preferences
      const alertRes = await fetch(`/api/wishlist/alerts/${selectedUser.uid}`);
      if (alertRes.ok) {
        const d = await alertRes.json();
        setAlertPrefs({
          backInStockAlert: d.backInStockAlert !== false,
          priceDropAlert: d.priceDropAlert !== false,
          reminders: d.reminders !== false
        });
      }

    } catch (err) {
      console.error('Error fetching customer workspace data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadLiveTimeline = async (orderId: string) => {
    setIsTimelineLoading(true);
    setSelectedOrderForReturns(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/shipment`);
      if (res.ok) {
        const d = await res.json();
        setActiveTrackingOrder(d);
        setActiveTrackingTimeline(d.timeline || []);
      } else {
        setActiveTrackingOrder(null);
        setActiveTrackingTimeline([]);
      }
    } catch (err) {
      console.error('Failed to load ship timeline:', err);
    } finally {
      setIsTimelineLoading(false);
    }
  };

  const handleSalonRegistrationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalonErrorMessage(null);
    setSalonSuccessMessage(null);

    const proprietorTrimmed = (salonProprietor || '').trim();
    const whatsappTrimmed = (salonWhatsapp || '').trim();
    const addressTrimmed = (salonAddress || '').trim();
    const businessNameTrimmed = (salonShopName || '').trim();

    if (!proprietorTrimmed || !whatsappTrimmed || !addressTrimmed || !salonType) {
      setSalonErrorMessage('All fields except Business Name are mandatory. Please fill them in.');
      return;
    }

    setSalonSubmitting(true);
    try {
      // 1. Unique constraint Check
      try {
        const [cRes, sRes] = await Promise.all([
          fetch('/api/customer-registrations'),
          fetch('/api/salon-registrations')
        ]);
        if (cRes.ok && sRes.ok) {
          const cData = await cRes.json();
          const sData = await sRes.json();
          const normalizedInput = getPhoneDigits(whatsappTrimmed);
          
          const hasCustDup = (cData.registrations || []).some((r: any) => getPhoneDigits(r.phoneNumber) === normalizedInput);
          const hasSalonDup = (sData.registrations || []).some((r: any) => getPhoneDigits(r.whatsappNumber) === normalizedInput);
          
          if (hasCustDup || hasSalonDup) {
            setSalonErrorMessage('This mobile number is already registered to an account.');
            setSalonSubmitting(false);
            return;
          }
        }
      } catch (checkErr) {
        console.warn("Pre-submission phone duplicate check warning/bypass:", checkErr);
      }

      // 2. Main write
      const restResult = await fetch('/api/salon-registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: businessNameTrimmed,
          personName: proprietorTrimmed,
          whatsappNumber: whatsappTrimmed,
          physicalAddress: addressTrimmed,
          salonType: salonType,
          createdAt: new Date().toISOString()
        })
      });

      if (!restResult.ok) {
        const errData = await restResult.json().catch(() => ({}));
        throw new Error(errData.error || 'Server backend failure recording salon partner record.');
      }

      // Success actions: clear all inputs, close modal, and reset submitting flag
      setSalonShopName('');
      setSalonProprietor('');
      setSalonWhatsapp('');
      setSalonAddress('');
      setSalonErrorMessage(null);
      setSalonSuccessMessage('Salon Owner registration submitted successfully!');
      
      // Close modal completely
      setIsSalonModalOpen(false);
      
      // Prompt user with native alert or visual feedback
      alert('Your professional Salon Owner submission has been successfully received!');
    } catch (error: any) {
      console.error('Registration submission error:', error);
      setSalonErrorMessage(error?.message || 'Failed to submit Salon Registration. Please try again.');
    } finally {
      setSalonSubmitting(false);
    }
  };

  const handleAddNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrError(null);
    setAddrSuccess(null);

    if (!addrName || !addrPhone || !addrLine || !addrCity || !addrState || !addrPincode) {
      setAddrError('All address inputs are mandatory');
      return;
    }

    try {
      // Validate pincode on server before saving
      const pinRes = await fetch('/api/pincodes');
      if (pinRes.ok) {
        const d = await pinRes.json();
        const matches = (d.pincodes || []).find((p: any) => p.id === addrPincode);
        if (!matches || !matches.deliverable) {
          setAddrError(`We are sorry! Pincode ${addrPincode} is not currently serviceable for deliveries.`);
          return;
        }
      }

      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.uid,
          address: {
            name: addrName,
            phone: addrPhone,
            addressLine: addrLine,
            city: addrCity,
            state: addrState,
            pincode: addrPincode,
            deliveryNotes: addrNotes,
            isDefault: addrDefault
          }
        })
      });

      if (res.ok) {
        const d = await res.json();
        setAddrSuccess('Address saved successfully!');
        setAddrName('');
        setAddrPhone('');
        setAddrLine('');
        setAddrCity('');
        setAddrState('');
        setAddrPincode('');
        setAddrNotes('');
        setAddrDefault(false);
        setShowAddressForm(false);
        setAddresses([d.address, ...addresses.filter(a => !addrDefault || !a.isDefault)]);
      } else {
        setAddrError('Failed to record address on server');
      }
    } catch (err) {
      setAddrError('Address insertion exception');
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    try {
      const res = await fetch(`/api/addresses/${addressId}?userId=${selectedUser.uid}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setAddresses(addresses.filter(a => a.id !== addressId));
      }
    } catch (err) {
      console.error('Failed to delet address:', err);
    }
  };

  const toggleWishlistItem = async (productId: string) => {
    try {
      const res = await fetch('/api/wishlist/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: selectedUser.uid, productId })
      });
      if (res.ok) {
        const d = await res.json();
        setWishlistProductIds(d.productIds || []);
        setWishlistProducts(wishlistProducts.filter(p => p.id !== productId));
      }
    } catch (err) {
      console.warn('Toggle wishlist failure:', err);
    }
  };

  const handleRaiseTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject || !ticketMessage) return;

    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.uid,
          userName: selectedUser.name,
          userEmail: selectedUser.email,
          subject: ticketSubject,
          department: ticketDept,
          message: ticketMessage
        })
      });

      if (res.ok) {
        const d = await res.json();
        setTickets([d.ticket, ...tickets]);
        setTicketSubject('');
        setTicketMessage('');
        setShowTicketForm(false);
      }
    } catch (err) {
      console.error('Ticketing error:', err);
    }
  };

  const handleReplyTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketReply || !activeTicket) return;

    try {
      const res = await fetch(`/api/support/tickets/${activeTicket.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender: 'customer',
          senderName: selectedUser.name,
          body: ticketReply
        })
      });

      if (res.ok) {
        const d = await res.json();
        const updatedTicket = { ...activeTicket, messages: d.messages, updatedAt: new Date().toISOString() };
        setActiveTicket(updatedTicket);
        setTickets(tickets.map(t => t.id === activeTicket.id ? updatedTicket : t));
        setTicketReply('');
      }
    } catch (err) {
      console.error('Ticketing reply integration failed:', err);
    }
  };

  const handleApplyReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setReturnError(null);
    setReturnSuccess(null);

    if (!returnOrder || !returnReason) {
      setReturnError('Reason for returning is mandatory');
      return;
    }

    try {
      const res = await fetch(`/api/orders/${returnOrder.id}/returns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.uid,
          reason: returnReason,
          items: returnOrder.items || [],
          refundAmount: returnOrder.total
        })
      });

      if (res.ok) {
        const d = await res.json();
        setReturnRequests([d.returnRequest, ...returnRequests]);
        setReturnSuccess('Return request filed successfully with tracking AWB assigned!');
        setReturnReason('');
        
        // Reload parent orders to reflect Returned status
        loadCustomerData();
      } else {
        const errObj = await res.json();
        setReturnError(errObj.error || 'Server rejected return request');
      }
    } catch (err) {
      setReturnError('Return request submission failure exception');
    }
  };

  const setSelectedOrderForReturns = (order: any) => {
    setReturnOrder(order);
    setReturnReason('');
    setReturnError(null);
    setReturnSuccess(null);
  };

  return (
    <div className="min-h-screen bg-natural-bg font-sans pb-16">
      {/* 1. Subtle greeting top bar with branch info */}
      <div className="bg-stone-900 text-stone-200 text-[10px] md:text-[11px] font-mono tracking-wider py-2 px-4 shadow-sm flex items-center justify-between border-b border-stone-800 flex-wrap gap-2">
        <div className="hidden md:block text-stone-400">✦ Estd. 1949 — Authorized Boutique Dealer</div>
        <div className="text-center mx-auto md:mx-0 font-medium tracking-[0.05em] uppercase flex items-center gap-2 flex-wrap justify-center">
          <span>Welcome, {selectedUser?.name || 'User'} | Logged into Kalimpong Branch.</span>
          {selectedUser?.uid === 'guest-anonymous' ? (
            <button 
              type="button"
              onClick={() => {
                setShowPhoneLogin(true);
                setLoginStep('phone');
              }}
              className="bg-[#B98A72] text-[9.5px] text-white px-2 py-0.5 rounded-sm hover:opacity-90 font-bold tracking-wider cursor-pointer transition-all active:scale-95"
            >
              🔑 Log In to Unlock Discounts
            </button>
          ) : (
            <button 
              type="button"
              onClick={() => {
                setSelectedUser({
                  uid: 'guest-anonymous',
                  name: 'Anonymous Visitor',
                  email: 'visitor@ladiescorner.com',
                  avatar: '❓',
                  phone: ''
                });
              }}
              className="bg-stone-700 hover:bg-stone-600 text-[9px] text-stone-200 px-2.5 py-0.5 rounded-sm font-semibold cursor-pointer ml-1 transition-all active:scale-95"
            >
              Ø Sign Out (Browse Anonymously)
            </button>
          )}
        </div>
        <div className="hidden md:flex items-center gap-1.5 text-[9.5px] font-bold text-[#B98A72]">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block animate-pulse"></span>
          <span>BRANCH GATEWAY OPERATIONAL</span>
        </div>
      </div>

      {/* 2. Modern Luxury Brand Header */}
      <header className="bg-white border-b border-stone-150 sticky top-0 z-40 shadow-xs backdrop-blur-md bg-white/95">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-20 flex items-center justify-between gap-6">
          
          {/* Logo Section */}
          <div className="flex flex-col items-start select-none cursor-pointer shrink-0 text-left" onClick={() => { setSelectedCategory('all'); setOuterBrand('all'); setOuterSearch(''); setActiveTab('store'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <h1 className="font-serif text-[18px] md:text-[22px] font-extrabold tracking-[0.14em] text-stone-900 uppercase leading-none">
              LADIES CORNER
            </h1>
            <span className="font-mono text-[9px] uppercase tracking-[0.3em] text-stone-400 font-bold mt-1 block">
              est. 1949
            </span>
          </div>

          {/* Top Navigation standard links & integrated search bar */}
          <div className="hidden lg:flex items-center justify-center flex-1 max-w-2xl gap-8 font-sans">
            <div className="flex items-center space-x-6 text-[11.5px] font-extrabold uppercase tracking-widest">
              <div className="relative">
                <button 
                  onClick={() => {
                    setBrandDropdownOpen(!brandDropdownOpen);
                  }}
                  className={`text-stone-700 hover:text-[#B98A72] transition-all cursor-pointer flex items-center gap-1 uppercase tracking-widest ${brandDropdownOpen ? 'text-[#B98A72] scale-102 font-black' : ''}`}
                >
                  <span>Brands</span>
                  <span className={`text-[8px] transform transition-transform duration-200 ${brandDropdownOpen ? 'rotate-180 text-[#B98A72]' : 'rotate-0 text-stone-400'}`}>▼</span>
                </button>
                {brandDropdownOpen && (
                  <div className="absolute top-10 left-5/10 -translate-x-1/2 w-64 bg-white border border-stone-250 rounded-2xl shadow-xl p-4.5 z-50 animate-fadeIn space-y-3 font-sans text-left normal-case tracking-normal">
                    <div className="flex justify-end items-center pb-2 border-b border-stone-100">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setOuterBrand('all');
                          setBrandDropdownOpen(false);
                          setActiveTab('store');
                          const el = document.getElementById('discover-section');
                          el?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="text-[9.5px] font-bold text-[#B98A72] hover:opacity-80 transition"
                      >
                        Reset Filter
                      </button>
                    </div>
                    <div className="flex flex-col gap-1 max-h-64 overflow-y-auto pr-1">
                      {brands.map((b) => {
                        const isSelected = outerBrand.toLowerCase() === b.toLowerCase();
                        return (
                          <button
                            key={b}
                            onClick={(e) => {
                              e.stopPropagation();
                              setBrandDropdownOpen(false);
                              navigate(`/brand/${encodeURIComponent(b)}`);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-xl text-[11px] font-semibold flex items-center justify-between transition-all ${
                              isSelected 
                                ? 'bg-[#FAF1E8] text-stone-900 border border-[#B98A72]/30 font-bold' 
                                : 'text-stone-700 hover:bg-stone-50'
                            }`}
                          >
                            <span>{b}</span>
                            {isSelected && <span className="text-[10px] text-[#B98A72]">✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              
              <button 
                onClick={() => {
                  setActiveTab('store');
                  setSelectedCategory('offers');
                  setOuterSearch('');
                  setTimeout(() => {
                    const el = document.getElementById('discover-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                className={`text-stone-700 hover:text-[#B98A72] transition-colors cursor-pointer ${selectedCategory === 'offers' ? 'text-[#B98A72] font-black' : ''}`}
              >
                Offers
              </button>

              <button 
                onClick={() => {
                  setActiveTab('store');
                  setSelectedCategory('top-shelf');
                  setOuterSearch('');
                  setTimeout(() => {
                    const el = document.getElementById('discover-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                className={`text-stone-700 hover:text-[#B98A72] transition-colors cursor-pointer ${selectedCategory === 'top-shelf' ? 'text-[#B98A72] font-black' : ''}`}
              >
                Top Shelf
              </button>

              <button 
                onClick={() => {
                  setActiveTab('store');
                  setSelectedCategory('for-you');
                  setOuterSearch('');
                  setTimeout(() => {
                    const el = document.getElementById('discover-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                className={`text-stone-700 hover:text-[#B98A72] transition-colors cursor-pointer ${selectedCategory === 'for-you' ? 'text-[#B98A72] font-black' : ''}`}
              >
                For You
              </button>
            </div>

            {/* Header search bar */}
            <div className="relative w-48 xl:w-64 shadow-2xs">
              <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <Search size={13} className="text-stone-400" />
              </span>
              <input
                type="text"
                placeholder="Search collection..."
                value={outerSearch}
                onChange={(e) => {
                  setOuterSearch(e.target.value);
                  if (activeTab !== 'store') {
                    setActiveTab('store');
                  }
                }}
                className="w-full pl-8 pr-3 py-1.5 text-[10.5px] bg-[#FAF9F6] text-stone-850 border border-stone-200 rounded-full focus:outline-none focus:border-[#B98A72] focus:ring-1 focus:ring-[#B98A72]/20 transition-all font-sans"
              />
              {outerSearch && (
                <button 
                  onClick={() => setOuterSearch('')}
                  className="absolute inset-y-0 right-3 flex items-center text-stone-400 hover:text-stone-600 text-xs cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Account Portal switchers (Far Right) */}
          <div className="flex items-center space-x-3 shrink-0">
            <div className="flex items-center bg-[#FAF6F0] p-1 rounded-full border border-stone-200/80 shadow-3xs scale-90 sm:scale-100 font-sans">
              <button
                onClick={() => setIsPartnerMode(false)}
                className={`px-3 py-1.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest transition-all cursor-pointer ${
                  !isPartnerMode
                    ? 'bg-[#1C1917] text-white shadow-xs'
                    : 'text-[#5A5A40] hover:text-stone-950'
                }`}
              >
                Customer
              </button>
              <button
                onClick={() => {
                  setIsPartnerMode(true);
                  setIsSalonModalOpen(true);
                }}
                className={`px-3 py-1.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest transition-all cursor-pointer ${
                  isPartnerMode
                    ? 'bg-[#5A5A40] text-white shadow-xs'
                    : 'text-[#5E5E5E] hover:text-[#5A5A40]'
                }`}
              >
                Salon Owner
              </button>
            </div>

            {/* Quick access Admin View */}
            <Link 
              to="/admin" 
              className="bg-[#312a25] hover:bg-[#4d423b] text-white text-[9px] uppercase tracking-widest font-bold px-3.5 py-2 rounded-full transition-all flex items-center gap-1 shadow-sm active:scale-95 shrink-0"
            >
              <span>Admin Suite ⚙</span>
            </Link>
          </div>

        </div>
      </header>

      {/* 3. Luxurious Sub-Header Category Menu */}
      <div className="bg-[#FAF9F5]/90 border-b border-stone-200 sticky top-20 z-30 shadow-3xs backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-9 flex items-center justify-center">
          <div className="flex items-center space-x-4 md:space-x-8 overflow-x-auto scrollbar-none whitespace-nowrap py-0.5">
            {[
              { id: 'makeup', label: 'Makeup' },
              { id: 'skin', label: 'Skin' },
              { id: 'hair', label: 'Hair' },
              { id: 'fragrance', label: 'Fragrance' },
              { id: 'man', label: 'Man' },
              { id: 'bath & body', label: 'Bath & Body' },
              { id: 'tools & appliances', label: 'Tools & Appliances' },
              { id: 'mom & baby', label: 'Mom & Baby' }
            ].map((cat) => {
              const active = activeTab === 'store' && selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setOuterBrand('all'); // Clear brand filter when a main category is clicked
                    setActiveTab('store');
                    setTimeout(() => {
                      const el = document.getElementById('discover-section');
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth' });
                      } else {
                        window.scrollTo({ top: 350, behavior: 'smooth' });
                      }
                    }, 100);
                  }}
                  className={`text-[9.5px] font-black uppercase tracking-[0.14em] py-1 transition-all cursor-pointer relative ${
                    active 
                      ? 'text-[#B98A72]' 
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <span>{cat.label}</span>
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#B98A72] rounded-full animate-fadeIn" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Phone Login Simulator Drawer/Modal */}
      {showPhoneLogin && (
        <div className="bg-stone-50 border-b border-natural-border p-6 shadow-inner transition-all animate-fadeIn">
          <div className="max-w-md mx-auto bg-white p-6 rounded-2xl border border-[#B98A72]/30 shadow-sm relative">
            <h3 className="font-serif italic text-lg font-bold text-natural-primary mb-2 text-center">
              Customer Phone Login Simulator
            </h3>
            <p className="text-xs text-natural-secondary text-center mb-6 leading-relaxed">
              Enter any 10-digit mobile number below. This maps to the real authentication provider logic where credentials act as the secure Customer ID in Firebase.
            </p>

            {phoneLoginError && (
              <div className="bg-red-50 text-red-600 text-xs p-3 rounded-lg flex items-center gap-2 mb-4">
                <AlertCircle size={14} />
                <span>{phoneLoginError}</span>
              </div>
            )}

            {phoneLoginSuccess && (
              <div className="bg-emerald-50 text-emerald-700 text-xs p-3 rounded-lg flex items-center gap-2 mb-4 font-mono">
                <CheckCircle size={14} />
                <span>{phoneLoginSuccess}</span>
              </div>
            )}

            {loginStep === 'phone' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-natural-primary mb-1">
                    Mobile Number
                  </label>
                  <div className="flex gap-2">
                    <span className="inline-flex items-center px-3 bg-natural-sidebar text-xs text-natural-primary font-medium border border-natural-border rounded-lg">
                      +91
                    </span>
                    <input
                      type="tel"
                      placeholder="9876543210"
                      value={phoneNumberInput}
                      onChange={(e) => setPhoneNumberInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="flex-1 bg-white border border-natural-border rounded-lg px-3 py-2 text-xs text-natural-primary focus:outline-none focus:border-[#B98A72]"
                    />
                  </div>
                </div>

                <div className="flex justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPhoneLogin(false)}
                    className="flex-1 bg-gray-50 border border-natural-border text-xs px-4 py-2 rounded-lg font-medium text-natural-secondary hover:bg-natural-sidebar active:scale-95 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className="flex-1 bg-natural-primary text-white text-xs px-4 py-2 rounded-lg font-semibold hover:opacity-90 active:scale-95 transition-all shadow-xs"
                  >
                    Send One-Time PIN
                  </button>
                </div>
              </div>
            )}

            {loginStep === 'otp' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-natural-primary">
                      6-Digit SMS Verification Code
                    </label>
                    <span className="text-[10px] bg-amber-50 text-amber-800 px-2 py-0.5 rounded font-mono font-medium">
                      Code: {generatedOtp}
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="Enter PIN"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full text-center tracking-[0.5em] font-mono text-base bg-white border border-natural-border rounded-lg px-3 py-2 text-natural-primary focus:outline-none focus:border-[#B98A72]"
                  />
                  <p className="text-[10px] text-stone-500 mt-2 text-center">
                    SMS has been dispatched to +91 {phoneNumberInput} inside our localized test gateway.
                  </p>
                </div>

                <div className="flex justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginStep('phone');
                      setOtpInput('');
                      setPhoneLoginError('');
                    }}
                    className="flex-1 bg-gray-50 border border-natural-border text-xs px-4 py-2 rounded-lg font-medium text-natural-secondary hover:bg-natural-sidebar transition-all"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    className="flex-1 bg-natural-primary text-white text-xs px-4 py-2 rounded-lg font-semibold hover:opacity-90 active:scale-95 transition-all shadow-xs"
                  >
                    Verify & Access Profile
                  </button>
                </div>
              </div>
            )}

            {loginStep === 'signup' && (
              <div className="space-y-4 text-left">
                <div className="bg-[#FAF1E8]/60 p-3 rounded-xl border border-[#B98A72]/20 mb-1">
                  <p className="text-[10.5px] text-[#B98A72] font-semibold">
                    📋 Profile Registration Required
                  </p>
                  <p className="text-[9.5px] text-stone-500 mt-0.5 leading-relaxed">
                    Set your personalized profile identifiers to synchronize your security register.
                  </p>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#B98A72] mb-1">
                    Person Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Priyandhini Sen"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-xs text-natural-primary focus:outline-none focus:border-[#B98A72]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#B98A72] mb-1">
                    Date Of Birth (DOB) *
                  </label>
                  <input
                    type="date"
                    required
                    value={signupDob}
                    onChange={(e) => setSignupDob(e.target.value)}
                    className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-xs text-natural-primary focus:outline-none focus:border-[#B98A72]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#B98A72] mb-1">
                    Full Billing Address *
                  </label>
                  <textarea
                    required
                    rows={2}
                    placeholder="e.g. Building 4B, Hill View Road, Kalimpong, WB"
                    value={signupAddress}
                    onChange={(e) => setSignupAddress(e.target.value)}
                    className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-xs text-natural-primary focus:outline-none focus:border-[#B98A72] resize-none"
                  />
                </div>

                <div className="flex justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginStep('phone');
                      setSignupName('');
                      setSignupDob('');
                      setSignupAddress('');
                      setPhoneLoginError('');
                    }}
                    className="flex-1 bg-gray-50 border border-natural-border text-xs px-4 py-2 rounded-lg font-medium text-natural-secondary hover:bg-natural-sidebar transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleCompleteSignup}
                    className="flex-1 bg-stone-900 hover:bg-stone-800 text-white text-xs px-4 py-2 rounded-lg font-semibold active:scale-95 transition-all shadow-xs"
                  >
                    Register Account
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'store' ? (
        <BoutiqueShop 
          userId={selectedUser.uid}
          userName={selectedUser.name}
          userEmail={selectedUser.email}
          isAnonymous={selectedUser?.uid === 'guest-anonymous'}
          addresses={addresses}
          wishlistProductIds={wishlistProductIds}
          onToggleWishlist={toggleWishlistItem}
          onOrderPlaced={loadCustomerData}
          onGoToOrders={() => {
            setActiveTab('orders');
            setActiveTicket(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          isPartnerMode={isPartnerMode}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          searchQuery={outerSearch}
          setSearchQuery={setOuterSearch}
          sortBy={outerSortBy}
          setSortBy={setOuterSortBy}
          selectedBrand={outerBrand}
          setSelectedBrand={setOuterBrand}
        />
      ) : (
        <div className="max-w-6xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-4 gap-8 pb-24">
        
        {/* Customer sidebar profile and tab indices */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white border border-natural-border p-6 rounded-2xl flex flex-col items-center text-center shadow-xs">
            <div className="w-16 h-16 rounded-full bg-natural-primary text-white flex items-center justify-center font-serif text-2xl font-bold tracking-tight mb-4 shadow-inner">
              {selectedUser.avatar}
            </div>
            <h3 className="font-serif italic text-lg font-bold text-natural-primary">{selectedUser.name}</h3>
            <p className="text-xs text-natural-secondary mt-1">{selectedUser.email}</p>
            {selectedUser.phone && (
              <p className="text-xs text-[#B98A72] font-mono mt-2 bg-[#B98A72]/10 px-3 py-1 rounded-full border border-[#B98A72]/20 font-semibold inline-flex items-center gap-1 shadow-2xs">
                📞 {selectedUser.phone}
              </p>
            )}
            <div className="text-[10px] mt-4 px-3 py-1 bg-natural-sidebar rounded-full uppercase font-bold text-[#B98A72] tracking-wider border border-[#B98A72]/20 flex items-center gap-1">
              <Award size={12} className="text-[#B98A72]" strokeWidth={2.5} />
              <span>{loyaltyData?.tier || 'Silver'} Member</span>
            </div>
          </div>

          <nav className="bg-white border border-natural-border p-4 rounded-2xl space-y-1 shadow-xs">
            {[
              { id: 'store', label: 'Boutique Store', icon: Sparkles },
              { id: 'beauty', label: 'Beauty Lounge ✦', icon: Sparkles },
              { id: 'orders', label: 'Order History', icon: ShoppingBag },
              { id: 'loyalty', label: 'Loyalty Rewards', icon: Award },
              { id: 'invites', label: 'Refer & Earn', icon: Users },
              { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
              { id: 'wishlist', label: 'My Wishlist', icon: Heart },
              { id: 'tickets', label: 'Help & FAQ Tickets', icon: LifeBuoy },
              { id: 'returns', label: 'Baggage Returns', icon: CornerDownLeft },
              { id: 'notifications', label: 'Alerts & Prefs', icon: Bell }
            ].map(tab => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setActiveTicket(null);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    active 
                      ? 'bg-natural-sidebar text-natural-primary border border-natural-border font-bold' 
                      : 'text-natural-secondary hover:bg-natural-hover'
                  }`}
                >
                  <Icon size={16} className={active ? 'text-natural-primary' : 'text-natural-secondary'} />
                  <span>{tab.label}</span>
                  {tab.id === 'wishlist' && wishlistProductIds.length > 0 && (
                    <span className="ml-slate-auto ml-auto bg-natural-primary text-white font-mono text-[9px] px-1.5 py-0.5 rounded-full">
                      {wishlistProductIds.length}
                    </span>
                  )}
                  {tab.id === 'notifications' && notifications.filter(n => !n.read).length > 0 && (
                    <span className="ml-slate-auto ml-auto bg-natural-accent text-white font-mono text-[9px] px-1.5 py-0.5 rounded-full">
                      {notifications.filter(n => !n.read).length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content Board */}
        <div className="lg:col-span-3 space-y-6">
          {loading && (
            <div className="bg-white border border-natural-border rounded-3xl p-16 flex flex-col items-center justify-center space-y-4">
              <div className="w-10 h-10 border-2 border-natural-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-natural-secondary font-medium font-serif italic">Accessing database files...</p>
            </div>
          )}

          {!loading && activeTab === 'orders' && (
            <div className="space-y-6">
              {/* Timeline tracker overlay */}
              {isTimelineLoading && (
                <div className="p-4 bg-natural-sidebar border border-natural-border text-xs rounded-xl italic animate-pulse text-center text-natural-primary">
                  Querying shipping carrier registers and loading waybill transactions...
                </div>
              )}

              {activeTrackingOrder && (
                <div className="bg-[#FAF9F5] border-2 border-natural-secondary/20 p-6 rounded-2xl space-y-4 shadow-sm animate-fade-in relative">
                  <button 
                    onClick={() => setActiveTrackingOrder(null)} 
                    className="absolute right-4 top-4 hover:opacity-80 text-xs font-bold text-natural-accent uppercase tracking-wider"
                  >
                    Close Track
                  </button>
                  <h4 className="font-serif italic text-base font-bold text-natural-primary flex items-center gap-2">
                    <Truck size={18} />
                    Live Shipping Track: Order {activeTrackingOrder.shipment?.orderId}
                  </h4>
                  <div className="text-xs grid grid-cols-2 lg:grid-cols-3 gap-4 border-b border-natural-border pb-4 mt-2">
                    <div>
                      <p className="text-natural-secondary font-semibold">Logistic Carrier:</p>
                      <p className="font-bold text-natural-primary">{activeTrackingOrder.shipment?.carrier || 'Delhivery'}</p>
                    </div>
                    <div>
                      <p className="text-natural-secondary font-semibold">AWB Tracking ID:</p>
                      <p className="font-mono text-natural-accent font-bold uppercase">{activeTrackingOrder.shipment?.awbNumber || 'MOCK-AWB'}</p>
                    </div>
                    <div>
                      <p className="text-natural-secondary font-semibold">Est Delivery Date:</p>
                      <p className="font-bold text-natural-primary">
                        {activeTrackingOrder.shipment?.estimatedDeliveryDate 
                          ? new Date(activeTrackingOrder.shipment.estimatedDeliveryDate).toLocaleDateString()
                          : 'Within 4 business days'}
                      </p>
                    </div>
                  </div>

                  {/* Delivery Timeline Progress Tracker */}
                  <div className="mt-4">
                    <p className="text-xs font-bold text-natural-primary tracking-wide uppercase mb-3 text-slate-500">Shipping Progress Timeline</p>
                    <div className="relative border-l-2 border-[#D6CFCA] pl-5 ml-2 space-y-6 py-2">
                      {activeTrackingTimeline && activeTrackingTimeline.length > 0 ? (
                        activeTrackingTimeline.map((step, idx) => (
                          <div key={idx} className="relative">
                            {/* Bullet circle indicator */}
                            <div className="absolute -left-[27px] top-1 w-3 h-3 rounded-full bg-natural-primary border-2 border-white ring-4 ring-natural-sidebar shadow" />
                            <div className="flex justify-between items-start gap-4">
                              <div className="text-xs">
                                <p className="font-bold text-natural-primary">{step.status} <span className="font-normal text-natural-secondary">({step.location})</span></p>
                                <p className="text-natural-secondary mt-1 max-w-md">{step.description}</p>
                              </div>
                              <span className="text-[10px] text-natural-secondary font-mono whitespace-nowrap">
                                {new Date(step.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-xs text-natural-secondary py-2 flex items-center gap-2">
                          <Clock size={14} />
                          <span>No scanning transactions uploaded yet. Order is under dispatch preparation.</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Order history table cards */}
              <div className="bg-white border border-natural-border rounded-2xl p-6 shadow-xs">
                <div className="border-b border-natural-border pb-4 flex justify-between items-center">
                  <h3 className="font-serif italic text-base font-bold text-natural-primary">Order History and Dispatches</h3>
                  <span className="text-xs font-medium text-natural-secondary">{orders.length} orders total</span>
                </div>

                <div className="divide-y divide-natural-border">
                  {orders.length === 0 ? (
                    <div className="text-center py-12 text-xs text-natural-secondary space-y-2">
                      <ShoppingBag className="mx-auto text-natural-secondary/40" size={32} />
                      <p>You haven't placed any online or retail simulator orders yet!</p>
                    </div>
                  ) : (
                    orders.map(order => (
                      <div key={order.id} className="py-5 first:pt-4 last:pb-0 space-y-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="font-serif italic font-bold text-natural-primary text-sm mr-2">{order.id}</span>
                            <span className="font-mono text-natural-secondary text-[10px] bg-natural-sidebar rounded-full border border-natural-border px-2.5 py-0.5">{new Date(order.createdAt).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              order.status === 'Delivered' ? 'bg-green-100 text-green-800' :
                              order.status === 'Cancelled' ? 'bg-red-100 text-red-800' :
                              order.status === 'Returned' ? 'bg-amber-100 text-amber-800' :
                              order.status === 'Refunded' ? 'bg-indigo-100 text-indigo-800' :
                              'bg-natural-sidebar text-natural-primary border border-natural-border'
                            }`}>
                              {order.status}
                            </span>
                            <span className="font-serif text-sm font-bold text-natural-primary">₹{order.total}</span>
                          </div>
                        </div>

                        {/* Order action controllers */}
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          {/* Track button if not cancelled/pending */}
                          {['Shipped', 'Out for delivery', 'Delivered', 'Ready to ship', 'Failed delivery', 'Returned', 'Refunded'].includes(order.status) && (
                            <button
                              onClick={() => loadLiveTimeline(order.id)}
                              className="bg-natural-primary text-white border border-natural-primary px-4 py-1.5 rounded-full text-xs font-semibold hover:opacity-95 transition-all text-ellipsis cursor-pointer"
                            >
                              Track Shipment
                            </button>
                          )}

                          {/* Print Invoice button */}
                          <button
                            onClick={() => window.print()}
                            className="bg-white border border-natural-border text-natural-secondary px-4 py-1.5 rounded-full text-xs font-medium hover:bg-natural-hover transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <FileText size={13} />
                            <span>Invoice</span>
                          </button>

                          {/* File return if state is Delivered */}
                          {order.status === 'Delivered' && (
                            <button
                              onClick={() => {
                                setSelectedOrderForReturns(order);
                                setActiveTab('returns');
                              }}
                              className="bg-white border border-natural-accent text-natural-accent px-4 py-1.5 rounded-full text-xs font-semibold hover:bg-red-50/50 transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                              <CornerDownLeft size={13} />
                              <span>Request Return</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {!loading && activeTab === 'addresses' && (
            <div className="space-y-6">
              <div className="bg-white border border-natural-border rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex justify-between items-center border-b border-natural-border pb-4">
                  <h3 className="font-serif italic text-base font-bold text-natural-primary flex items-center gap-2">
                    <MapPin size={18} className="text-natural-primary" />
                    Delivery Address Book
                  </h3>
                  <button
                    onClick={() => {
                      setShowAddressForm(!showAddressForm);
                      setAddrError(null);
                      setAddrSuccess(null);
                    }}
                    className="bg-natural-sidebar text-natural-primary border border-natural-border px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 hover:bg-natural-hover transition-all cursor-pointer"
                  >
                    <Plus size={14} />
                    <span> {showAddressForm ? 'Close' : 'Add New'}</span>
                  </button>
                </div>

                {/* Add Address Form */}
                {showAddressForm && (
                  <form onSubmit={handleAddNewAddress} className="bg-natural-sidebar p-5 rounded-xl border border-natural-border space-y-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-natural-secondary">Create address profile</p>
                    
                    {addrError && (
                      <div className="p-3 bg-red-100 text-red-800 text-xs rounded-lg flex items-center gap-2">
                        <AlertCircle size={14} />
                        <span>{addrError}</span>
                      </div>
                    )}
                    {addrSuccess && (
                      <div className="p-3 bg-green-100 text-green-800 text-xs rounded-lg flex items-center gap-2">
                        <CheckCircle size={14} />
                        <span>{addrSuccess}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1">
                        <label className="font-medium text-natural-secondary">Recipient Name *</label>
                        <input
                          type="text"
                          value={addrName}
                          onChange={e => setAddrName(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 focus:ring-1 focus:ring-natural-primary"
                          placeholder="Maya Sharma"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-medium text-natural-secondary">Contact Phone *</label>
                        <input
                          type="text"
                          value={addrPhone}
                          onChange={e => setAddrPhone(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-slate-700"
                          placeholder="9876543210"
                        />
                      </div>
                      <div className="md:col-span-2 space-y-1">
                        <label className="font-medium text-natural-secondary">Street Address *</label>
                        <input
                          type="text"
                          value={addrLine}
                          onChange={e => setAddrLine(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-slate-700"
                          placeholder="A-402, Sunset Heights, Link Road"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-medium text-natural-secondary">City *</label>
                        <input
                          type="text"
                          value={addrCity}
                          onChange={e => setAddrCity(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-slate-700"
                          placeholder="Mumbai"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-medium text-natural-secondary">State *</label>
                        <input
                          type="text"
                          value={addrState}
                          onChange={e => setAddrState(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-slate-700"
                          placeholder="Maharashtra"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-medium text-natural-secondary">Pincode *</label>
                        <input
                          type="text"
                          value={addrPincode}
                          onChange={e => setAddrPincode(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-slate-700 font-mono font-bold"
                          placeholder="400001"
                        />
                      </div>
                      <div className="space-y-1 flex items-center pt-5">
                        <input
                          type="checkbox"
                          id="addrDefault"
                          checked={addrDefault}
                          onChange={e => setAddrDefault(e.target.checked)}
                          className="w-4 h-4 rounded text-natural-primary border-natural-border"
                        />
                        <label htmlFor="addrDefault" className="ml-2 font-medium text-natural-primary selection:bg-transparent">
                          Define as primary shipping address
                        </label>
                      </div>
                      <div className="md:col-span-2 space-y-1">
                        <label className="font-medium text-natural-secondary">Delivery Notes / Landmark</label>
                        <input
                          type="text"
                          value={addrNotes}
                          onChange={e => setAddrNotes(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-slate-700"
                          placeholder="Ring bell twice / Near SBI bank ATM"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="bg-natural-primary text-white border border-natural-primary px-6 py-2 rounded-lg text-xs font-serif italic font-bold hover:opacity-90 transition-all cursor-pointer"
                    >
                      Save Address Target
                    </button>
                  </form>
                )}

                {/* Addresses Grid list */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addresses.length === 0 ? (
                    <div className="col-span-2 text-center py-8 text-xs text-natural-secondary">
                      No saved addresses. Add a service location to calculate courier tariffs fast.
                    </div>
                  ) : (
                    addresses.map(addr => (
                      <div key={addr.id} className={`p-4 border rounded-xl space-y-3 relative ${addr.isDefault ? 'border-natural-primary bg-natural-sidebar' : 'border-natural-border bg-white'}`}>
                        {addr.isDefault && (
                          <span className="absolute top-3 right-3 text-[9px] font-bold bg-natural-primary text-white px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Primary
                          </span>
                        )}
                        <div className="text-xs space-y-1">
                          <p className="font-bold text-natural-primary">{addr.name}</p>
                          <p className="text-natural-secondary font-mono">{addr.phone}</p>
                          <p className="text-natural-secondary mt-1">{addr.addressLine}, {addr.city}, {addr.state} - <strong className="text-natural-primary font-mono">{addr.pincode}</strong></p>
                          {addr.deliveryNotes && (
                            <p className="text-[10px] text-natural-secondary/80 italic mt-1 bg-natural-sidebar p-1 px-2 rounded border border-natural-border max-w-fit">Note: {addr.deliveryNotes}</p>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="text-red-500 hover:text-red-800 transition-all flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider pt-2 border-t border-natural-border w-fit cursor-pointer"
                        >
                          <Trash2 size={12} />
                          <span>Delete</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {!loading && activeTab === 'wishlist' && (
            <div className="space-y-6">
              <div className="bg-white border border-natural-border rounded-2xl p-6 shadow-xs">
                <h3 className="font-serif italic text-base font-bold text-natural-primary border-b border-natural-border pb-4 flex items-center gap-2 mb-6">
                  <Heart size={18} className="text-red-500 fill-red-500" />
                  My Boutique Wishlist
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {wishlistProducts.length === 0 ? (
                    <div className="col-span-2 text-center py-12 text-xs text-natural-secondary space-y-2">
                      <Heart className="mx-auto text-red-500/20" size={32} />
                      <p>Your wishlist is empty. Tap any apparel products in the catalog to save favorites.</p>
                    </div>
                  ) : (
                    wishlistProducts.map(prod => (
                      <div key={prod.id} className="border border-natural-border rounded-xl p-4 bg-white flex justify-between gap-4 items-center hover:shadow-xs transition-all">
                        <div className="text-xs space-y-1">
                          <h4 className="font-semibold text-natural-primary text-sm limit-text-1">{prod.name}</h4>
                          <p className="text-natural-secondary limit-text-2">{prod.description || 'Premium boutique design'}</p>
                          <div className="text-[10px] uppercase font-bold text-natural-primary bg-natural-sidebar px-2.5 py-0.5 rounded border border-natural-border w-fit mt-2">
                            Active SKU
                          </div>
                        </div>

                        <button
                          onClick={() => toggleWishlistItem(prod.id)}
                          className="w-8 h-8 rounded-full bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 transition-all hover:scale-105 shrink-0 cursor-pointer"
                        >
                          <Heart size={15} className="fill-red-500" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {!loading && activeTab === 'tickets' && (
            <div className="space-y-6">
              {/* Converation Messages Detail Modal view */}
              {activeTicket ? (
                <div className="bg-white border-2 border-natural-primary/20 rounded-2xl p-6 shadow-md space-y-4">
                  <div className="flex justify-between items-center border-b border-natural-border pb-4">
                    <div>
                      <span className="text-[9px] font-bold uppercase tracking-widest text-natural-secondary bg-natural-sidebar border border-natural-border px-2 py-0.5 rounded-full mr-2">{activeTicket.department}</span>
                      <h4 className="font-serif italic text-base font-bold text-natural-primary inline-block">{activeTicket.subject}</h4>
                    </div>
                    <button
                      onClick={() => setActiveTicket(null)}
                      className="bg-white border border-natural-border text-natural-secondary px-3 py-1 rounded-full text-xs font-bold hover:opacity-85 uppercase tracking-wider cursor-pointer"
                    >
                      Back Queue
                    </button>
                  </div>

                  {/* Messaging Board Scroll container */}
                  <div className="space-y-4 max-h-80 overflow-y-auto bg-natural-bg/40 border border-natural-border rounded-xl p-4">
                    {activeTicket.messages?.map((msg: any) => {
                      const isMe = msg.sender === 'customer';
                      return (
                        <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                          <div className={`p-3 max-w-md rounded-2xl text-xs space-y-1 shadow-xs ${
                            isMe ? 'bg-natural-primary text-white rounded-br-none' : 'bg-white text-natural-primary border border-natural-border rounded-bl-none'
                          }`}>
                            <p className="font-bold text-[10px] opacity-80">{msg.senderName}</p>
                            <p className="leading-relaxed">{msg.body}</p>
                            <span className="block text-[8px] opacity-60 text-right mt-1">
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Reply Form */}
                  <form onSubmit={handleReplyTicket} className="flex gap-2 text-xs pt-2">
                    <input
                      type="text"
                      value={ticketReply}
                      onChange={e => setTicketReply(e.target.value)}
                      placeholder="Type follow-up response here..."
                      className="flex-1 bg-white border border-natural-border rounded-xl px-4 py-2 text-slate-700"
                    />
                    <button
                      type="submit"
                      className="bg-natural-primary text-white px-5 rounded-xl flex items-center justify-center hover:opacity-95 transition-all text-sm cursor-pointer"
                    >
                      <Send size={15} />
                    </button>
                  </form>
                </div>
              ) : (
                <div className="bg-white border border-natural-border rounded-2xl p-6 shadow-xs space-y-6">
                  <div className="flex justify-between items-center border-b border-natural-border pb-4">
                    <h3 className="font-serif italic text-base font-bold text-natural-primary flex items-center gap-2">
                      <LifeBuoy size={18} className="text-natural-primary" />
                      Helpdesk & Dispute Tickets
                    </h3>
                    <button
                      onClick={() => setShowTicketForm(!showTicketForm)}
                      className="bg-natural-primary text-white px-4 py-1.5 rounded-full text-xs font-serif italic font-bold tracking-tight flex items-center gap-1 hover:opacity-95 cursor-pointer"
                    >
                      <Plus size={14} />
                      <span> Raise New Ticket</span>
                    </button>
                  </div>

                  {/* Raise Ticket Form */}
                  {showTicketForm && (
                    <form onSubmit={handleRaiseTicket} className="bg-natural-sidebar border border-natural-border rounded-xl p-5 space-y-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-natural-secondary">Raise support request</p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="md:col-span-2 space-y-1">
                          <label className="font-medium text-natural-secondary">Dispute Topic / Subject *</label>
                          <input
                            type="text"
                            value={ticketSubject}
                            onChange={e => setTicketSubject(e.target.value)}
                            placeholder="My Delhivery order is stuck in transit"
                            className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-slate-700"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-medium text-natural-secondary">Department Desk *</label>
                          <select
                            value={ticketDept}
                            onChange={e => setTicketDept(e.target.value as any)}
                            className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 text-slate-700 font-medium"
                          >
                            <option value="Delivery">Delivery & Logistics</option>
                            <option value="Order Issue">Order Billing & POS Errors</option>
                            <option value="Product Quality">Fabric/Product Quality issue</option>
                            <option value="Other">Other Enquiry</option>
                          </select>
                        </div>
                        <div className="md:col-span-3 space-y-1">
                          <label className="font-medium text-natural-secondary">Detailed Message Query *</label>
                          <textarea
                            value={ticketMessage}
                            onChange={e => setTicketMessage(e.target.value)}
                            placeholder="Type details about this ticket query. Our administrative managers will reply back immediately."
                            className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 h-24 text-slate-700"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="bg-natural-primary text-white px-5 py-2 rounded-lg text-xs font-serif italic font-bold cursor-pointer"
                      >
                        Submit Ticket Inquiry
                      </button>
                    </form>
                  )}

                  {/* Tickets Queue list */}
                  <div className="space-y-4">
                    {tickets.length === 0 ? (
                      <div className="text-center py-8 text-xs text-natural-secondary">
                        No support tickets opened currently. Need assistance? Reach our desk above.
                      </div>
                    ) : (
                      tickets.map(t => (
                        <div key={t.id} className="border border-natural-border rounded-xl p-4 hover:bg-natural-sidebar transition-all flex items-center justify-between gap-4">
                          <div className="text-xs space-y-1 max-w-lg">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-natural-primary text-sm font-serif italic">{t.id}</span>
                              <span className="text-[10px] text-natural-secondary uppercase font-bold tracking-widest bg-white border border-natural-border px-2 py-0.5 rounded-full">{t.department}</span>
                            </div>
                            <h4 className="font-semibold text-[#111] text-sm limit-text-1 mt-1">{t.subject}</h4>
                            <p className="text-[10px] text-natural-secondary">Updated: {new Date(t.updatedAt || t.createdAt).toLocaleDateString()} - Messages: <strong>{t.messages?.length || 1}</strong></p>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                              t.status === 'Open' ? 'bg-green-100 text-green-800' :
                              t.status === 'In Progress' ? 'bg-amber-100 text-amber-800' :
                              'bg-neutral-sidebar text-natural-primary border border-natural-border'
                            }`}>
                              {t.status}
                            </span>
                            <button
                              onClick={() => setActiveTicket(t)}
                              className="text-natural-primary hover:text-natural-secondary transition-all text-xs font-semibold flex items-center gap-0.5 uppercase cursor-pointer"
                            >
                              <span>Chat</span>
                              <ChevronRight size={14} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {!loading && activeTab === 'returns' && (
            <div className="space-y-6">
              {/* Apply return request view */}
              {returnOrder ? (
                <form onSubmit={handleApplyReturn} className="bg-white border-2 border-natural-primary/20 rounded-2xl p-6 shadow-md space-y-4 animate-fade-in">
                  <div className="flex justify-between items-center border-b border-natural-border pb-4">
                    <h3 className="font-serif italic text-base font-bold text-natural-primary">Filing Order Return Profile: {returnOrder.id}</h3>
                    <button
                      type="button"
                      onClick={() => setReturnOrder(null)}
                      className="text-xs font-bold text-natural-secondary uppercase tracking-wider"
                    >
                      Close Request
                    </button>
                  </div>

                  {returnError && (
                    <div className="p-3 bg-red-100 text-red-800 text-xs rounded-lg flex items-center gap-2">
                      <AlertCircle size={14} />
                      <span>{returnError}</span>
                    </div>
                  )}
                  {returnSuccess && (
                    <div className="p-3 bg-green-100 text-green-800 text-xs rounded-lg flex items-center gap-2">
                      <CheckCircle size={14} />
                      <span>{returnSuccess}</span>
                    </div>
                  )}

                  <div className="text-xs space-y-4">
                    <div className="bg-natural-sidebar p-4 rounded-xl space-y-2 border border-natural-border">
                      <p className="font-bold text-natural-primary uppercase tracking-wide text-[10px]">Return details specs:</p>
                      <p className="text-natural-secondary leading-relaxed">By submitting, you represent that items are unworn and tags remain intact. The system will auto-allocate a printable reverse return waybill / return collection AWB.</p>
                      <p className="font-semibold text-natural-primary mt-2">Expected Refund total: ₹{returnOrder.total} credited back to {returnOrder.paymentMethod || 'Prepaid'}</p>
                    </div>

                    <div className="space-y-1">
                      <label className="font-serif italic font-bold text-sm text-natural-primary">Why are you returning this order? (Return Reason) *</label>
                      <textarea
                        value={returnReason}
                        onChange={e => setReturnReason(e.target.value)}
                        placeholder="Size was small / Fabric is not what I expected / Received wrong colors"
                        className="w-full bg-white border border-natural-border rounded-lg px-3 py-2 h-20 text-slate-700"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="bg-natural-accent text-white px-6 py-2 rounded-lg text-xs font-serif italic font-bold tracking-tight hover:opacity-90 cursor-pointer"
                    >
                      File Return Request & AWB Waybill
                    </button>
                  </div>
                </form>
              ) : null}

              {/* Returns List */}
              <div className="bg-white border border-natural-border rounded-2xl p-6 shadow-xs">
                <h3 className="font-serif italic text-base font-bold text-natural-primary border-b border-natural-border pb-4 flex items-center gap-2 mb-6">
                  <CornerDownLeft size={18} className="text-natural-primary" />
                  Your Return / Refund Invoices
                </h3>

                <div className="space-y-4">
                  {returnRequests.length === 0 ? (
                    <div className="text-center py-8 text-xs text-natural-secondary">
                      No returned / refunded items found currently. Click 'Request Return' on any 'Delivered' order to file one.
                    </div>
                  ) : (
                    returnRequests.map(re => (
                      <div key={re.id} className="border border-natural-border rounded-xl p-4 bg-[#FAF9F5]/40 flex items-center justify-between gap-4">
                        <div className="text-xs space-y-1">
                          <p className="font-serif italic font-bold text-natural-primary text-sm">{re.id} <span className="font-sans font-normal text-natural-secondary text-[10px]">({re.orderId})</span></p>
                          <p className="text-natural-primary font-medium limit-text-1">Reason: "{re.reason}"</p>
                          <p className="text-[10px] text-natural-secondary">Reverse AWB Waybill: <strong className="font-mono text-natural-accent">{re.trackingAwb}</strong> - Refund: <strong>₹{re.refundAmount}</strong></p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            re.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                            re.status === 'Approved' ? 'bg-green-100 text-green-800' :
                            re.status === 'Refunded' ? 'bg-indigo-100 text-indigo-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {re.status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {!loading && activeTab === 'notifications' && (
            <div className="space-y-6 animate-fade-inText">
              {/* Notifications Preferences management */}
              <div className="bg-white border border-natural-border rounded-2xl p-6 shadow-xs space-y-4">
                <h3 className="font-serif italic text-base font-bold text-natural-primary border-b border-natural-border pb-3 flex items-center gap-2">
                  <Bell size={18} className="text-[#B98A72]" />
                  Smart Notification & Stock Preferences
                </h3>
                <p className="text-xs text-natural-secondary">Select which automated event streams triggers browser notification payloads for your account:</p>
                
                <div className="space-y-3 pt-2 text-xs">
                  <label className="flex items-center gap-3 p-3 bg-natural-sidebar/50 rounded-xl hover:bg-natural-sidebar transition cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="rounded border-natural-border text-natural-primary focus:ring-natural-primary"
                      checked={alertPrefs.backInStockAlert} 
                      onChange={e => setAlertPrefs({ ...alertPrefs, backInStockAlert: e.target.checked })}
                    />
                    <div>
                      <p className="font-bold text-natural-primary">Back-In-Stock Alerts 📦</p>
                      <p className="text-[10px] text-natural-secondary mt-0.5">Alert me automatically when products in my wishlist are back in stock.</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-natural-sidebar/50 rounded-xl hover:bg-natural-sidebar transition cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="rounded border-natural-border text-natural-primary focus:ring-natural-primary"
                      checked={alertPrefs.priceDropAlert} 
                      onChange={e => setAlertPrefs({ ...alertPrefs, priceDropAlert: e.target.checked })}
                    />
                    <div>
                      <p className="font-bold text-natural-primary">Price Drop Discounts 🏷️</p>
                      <p className="text-[10px] text-natural-secondary mt-0.5">Send a notification when any favorited product dips in pricing.</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-natural-sidebar/50 rounded-xl hover:bg-natural-sidebar transition cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="rounded border-natural-border text-natural-primary focus:ring-natural-primary"
                      checked={alertPrefs.reminders} 
                      onChange={e => setAlertPrefs({ ...alertPrefs, reminders: e.target.checked })}
                    />
                    <div>
                      <p className="font-bold text-natural-primary">Weekly Campaigns & Flash Sales Reminders 📣</p>
                      <p className="text-[10px] text-natural-secondary mt-0.5">Receive reminders on active Saffron Sales or Loyalty Multipliers.</p>
                    </div>
                  </label>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={async () => {
                      setAlertSaving(true);
                      try {
                        const r = await fetch('/api/wishlist/alerts', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ userId: selectedUser.uid, ...alertPrefs })
                        });
                        if (r.ok) {
                          alert('Preferences saved successfully!');
                        }
                      } catch(e) {
                        console.warn(e);
                      } finally {
                        setAlertSaving(false);
                      }
                    }}
                    disabled={alertSaving}
                    className="bg-natural-primary text-white text-xs px-5 py-2 rounded-xl font-semibold shadow-xs hover:opacity-95"
                  >
                    {alertSaving ? 'Saving...' : 'Save Preferences'}
                  </button>
                </div>
              </div>

              {/* Message History inbox */}
              <div className="bg-white border border-natural-border rounded-2xl p-6 shadow-xs">
                <h3 className="font-serif italic text-base font-bold text-natural-primary border-b border-natural-border pb-4 flex items-center gap-2 mb-6">
                  <Bell size={18} className="text-natural-primary" />
                  Your Inbox Broadcaster Messages
                </h3>

                <div className="divide-y divide-natural-border">
                  {notifications.length === 0 ? (
                    <div className="text-center py-8 text-xs text-natural-secondary">
                      Your alerts mailbox is clean!
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div key={notif.id} className="py-4 first:pt-0 last:pb-0 font-sans text-xs flex gap-3 items-center">
                        <div className="w-8 h-8 rounded-full bg-natural-sidebar flex items-center justify-center text-natural-primary shrink-0 border border-natural-border font-serif text-sm">
                          ✨
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-natural-primary">{notif.title}</p>
                          <p className="text-natural-secondary mt-1">{notif.message}</p>
                          <span className="text-[9px] text-[#A69C95] font-mono block mt-1">{new Date(notif.createdAt).toLocaleDateString()} at {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* LOYALTY & REWARDS TAB */}
          {!loading && activeTab === 'loyalty' && (
            <div className="space-y-6 animate-fade-inText">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Balance Card */}
                <div className="bg-gradient-to-br from-[#1e1b18] to-stone-800 text-white rounded-3xl p-6 shadow-md border border-stone-700 relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 opacity-10 translate-x-4 translate-y-4">
                    <Award size={180} />
                  </div>
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <p className="text-[10px] text-stone-300 font-bold uppercase tracking-widest font-sans">Points Balance Balance</p>
                      <h4 className="font-serif text-4xl font-bold tracking-tight text-[#FAF9F5] flex items-baseline gap-1.5 mt-2">
                        {loyaltyData?.pointsBalance ?? 0}
                        <span className="text-xs font-sans text-[#B98A72] font-semibold">pts</span>
                      </h4>
                    </div>
                    <span className="px-3 py-1 bg-[#B98A72]/20 border border-[#B98A72]/40 rounded-full text-[10px] text-[#FAF9F5] font-semibold uppercase tracking-wider">
                      1 Point = ₹1
                    </span>
                  </div>
                  <div className="mt-8 text-xs text-stone-300 flex justify-between items-center bg-stone-900/40 p-3 rounded-xl border border-stone-700/50">
                    <span className="font-medium">Redeem at checkout instantly:</span>
                    <strong className="text-[#FAF9F5] font-serif italic text-sm">Worth ₹{loyaltyData?.pointsBalance ?? 0}</strong>
                  </div>
                </div>

                {/* Tier Level Progression Card */}
                <div className="bg-white border border-natural-border rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <p className="text-[10px] text-natural-secondary font-bold uppercase tracking-widest">Rewards Club Tier Progress</p>
                    <div className="flex items-center gap-2 mt-2">
                      <h4 className="font-serif italic text-2xl font-bold text-natural-primary">{loyaltyData?.tier ?? 'Silver'}</h4>
                      <span className="text-[10px] font-sans px-2 py-0.5 bg-natural-sidebar rounded-full font-bold uppercase tracking-wide text-[#B98A72]">
                        {loyaltyData?.lifetimePoints ?? 0} Lifetime Pts
                      </span>
                    </div>
                  </div>

                  {/* Level up meter */}
                  <div className="mt-4 pt-2 space-y-2">
                    {(() => {
                      const lp = loyaltyData?.lifetimePoints ?? 0;
                      let tierCap = 1000;
                      let nextTier = 'Gold';
                      let desc = '';

                      if (lp >= 5000) {
                        return (
                          <div className="space-y-1">
                            <div className="w-full bg-natural-sidebar h-2.5 rounded-full overflow-hidden border border-natural-border">
                              <div className="bg-[#B98A72] h-full" style={{ width: '100%' }} />
                            </div>
                            <p className="text-[10px] text-natural-secondary mt-1 font-semibold text-right">🔥 You are at Platinum tier level (Maximum Elite Rewards Enabled)</p>
                          </div>
                        );
                      } else if (lp >= 1000) {
                        tierCap = 5000;
                        nextTier = 'Platinum';
                        desc = `${5000 - lp} more points to unlock Platinum Tier details (15% earn booster)`;
                      } else {
                        tierCap = 1000;
                        nextTier = 'Gold';
                        desc = `${1000 - lp} more points to lock in Gold Tier benefits (Free delivery & priority support)`;
                      }

                      const pct = Math.min(100, (lp / tierCap) * 100);
                      return (
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-[10px] text-natural-secondary font-semibold">
                            <span>Progression to {nextTier} tier</span>
                            <span>{pct.toFixed(0)}%</span>
                          </div>
                          <div className="w-full bg-natural-sidebar h-2.5 rounded-full overflow-hidden border border-natural-border">
                            <div className="bg-[#B98A72] h-full rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                          <p className="text-[10px] text-natural-secondary italic">{desc}</p>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Reward Rules details banner */}
              <div className="bg-[#FAF9F5] border border-natural-border rounded-2xl p-5 text-xs text-natural-primary space-y-3 leading-relaxed">
                <h5 className="font-serif italic font-bold text-sm text-[#B98A72] flex items-center gap-1">
                  <Gift size={15} />
                  Tier Benefits & Program Secrets
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  <div className="space-y-1 bg-white p-3.5 rounded-xl border border-natural-border/60">
                    <p className="font-bold text-natural-primary">🥈 Silver Member</p>
                    <p className="text-[10px] text-natural-secondary">Default registration tier. Earn 10% instant checkout Cashback points on every single purchase.</p>
                  </div>
                  <div className="space-y-1 bg-white p-3.5 rounded-xl border border-[#B98A72]/20">
                    <p className="font-bold text-natural-primary text-[#B98A72]">🥇 Gold Member (1,000 pts)</p>
                    <p className="text-[10px] text-[#A69C95]">Unlock completely free delivery thresholds lowered to ₹500, and premium points multiplier.</p>
                  </div>
                  <div className="space-y-1 bg-white p-3.5 rounded-xl border border-stone-800">
                    <p className="font-bold text-stone-900">👑 Platinum Member (5,000 pts)</p>
                    <p className="text-[10px] text-natural-secondary">VIP Priority Support, early-bird flash campaign allocations, and 15% cashback points returns.</p>
                  </div>
                </div>
              </div>

              {/* Rewards History detailed ledger table */}
              <div className="bg-white border border-natural-border rounded-2xl p-6 shadow-xs">
                <h3 className="font-serif italic text-base font-bold text-natural-primary border-b border-natural-border pb-4 flex items-center gap-2 mb-4">
                  <Award size={18} className="text-[#B98A72]" />
                  Your Rewards Ledger History
                </h3>

                <div className="divide-y divide-natural-border">
                  {(!loyaltyData?.history || loyaltyData.history.length === 0) ? (
                    <div className="text-center py-8 text-xs text-natural-secondary">
                      No points transactions registered yet. Complete checking out to earn points!
                    </div>
                  ) : (
                    loyaltyData.history.map((hist: any, index: number) => {
                      const earn = hist.pointsOption === 'earned';
                      return (
                        <div key={hist.id || index} className="py-3.5 first:pt-0 last:pb-0 flex justify-between items-center text-xs">
                          <div className="space-y-1 pr-4">
                            <p className="font-bold text-natural-primary leading-normal">{hist.description || 'Campaign Reward'}</p>
                            <span className="text-[9px] text-natural-secondary font-mono block">Transaction ID: {hist.id || 'MOCK'} • {new Date(hist.createdAt).toLocaleDateString()}</span>
                          </div>
                          <div className="text-right shrink-0">
                            <p className={`font-serif italic font-bold text-sm ${earn ? 'text-green-600' : 'text-[#CE3C3C]'}`}>
                              {earn ? '+' : '-'}{hist.amountPoints} PTS
                            </p>
                            <p className="text-[9px] text-[#A69C95] font-mono mt-0.5">Bal: {hist.balanceAfter ?? hist.amountPoints} pts</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* REFER & EARN TAB */}
          {!loading && activeTab === 'invites' && (
            <div className="space-y-6 animate-fade-inText">
              <div className="bg-gradient-to-tr from-[#FAF9F5] to-white border border-natural-border rounded-3xl p-6 shadow-xs grid grid-cols-1 md:grid-cols-5 gap-6 items-center">
                <div className="md:col-span-3 space-y-4">
                  <span className="px-3 py-1 bg-[#B98A72]/10 border border-[#B98A72]/20 rounded-full text-[10px] font-bold text-[#B98A72] uppercase tracking-wider">
                    Ladies Virality Social Program
                  </span>
                  <h3 className="font-serif italic text-2xl font-bold text-natural-primary leading-normal">
                    Share Beautiful Experiences. Earn Together!
                  </h3>
                  <p className="text-xs text-natural-secondary leading-relaxed">
                    Refer your close squad or followers! Friends who register with your code immediately unlock <strong>100 loyalty points (₹100 value)</strong>. Once they complete their initial boutique purchase, we instantly crediting <strong>200 loyalty points (₹200 value)</strong> straight onto your account!
                  </p>
                </div>
                <div className="md:col-span-2 bg-white border border-natural-border p-5 rounded-2xl shadow-xs text-center flex flex-col justify-center items-center space-y-3 relative overflow-hidden">
                  <p className="text-[10px] font-bold text-natural-secondary uppercase tracking-widest font-sans">Your Invitation Code</p>
                  <p className="font-mono text-xl font-bold tracking-widest text-[#B98A72] bg-[#FAF9F5] border border-stone-200/60 rounded-xl px-4 py-2.5">
                    {referralCode || 'GENERATING...'}
                  </p>
                  
                  <button
                    onClick={() => {
                      if (referralCode) {
                        navigator.clipboard.writeText(referralCode);
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 2000);
                      }
                    }}
                    className={`w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold shadow-xs transition-all ${
                      copiedCode ? 'bg-green-600 text-white' : 'bg-[#1e1b18] text-white hover:opacity-90'
                    }`}
                  >
                    {copiedCode ? (
                      <>
                        <CheckCircle size={14} />
                        Successfully Copied!
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        Copy Share Code
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Claim friend's referral */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Apply Code Card */}
                <div className="bg-white border border-natural-border rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                  <div className="space-y-2">
                    <h4 className="font-serif italic text-base font-bold text-natural-primary">Claim Referral Code</h4>
                    <p className="text-xs text-natural-secondary">Were you invited by a friend? Insert their specific code here to receive 100 registration point credits instantly onto your account:</p>
                  </div>
                  
                  <div className="pt-4 space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="E.g. LADIES-7H9X"
                        value={referralInput}
                        onChange={e => setReferralInput(e.target.value)}
                        className="flex-1 bg-white border border-natural-border rounded-xl px-3.5 py-2 text-xs font-mono uppercase text-slate-700 focus:outline-[#B98A72]"
                        disabled={!!referralHistory?.referredBy}
                      />
                      <button
                        onClick={async () => {
                          if (!referralInput) return;
                          setReferralMessage(null);
                          try {
                            const res = await fetch('/api/referrals/apply', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ refereeUserId: selectedUser.uid, referrerCode: referralInput })
                            });
                            
                            const d = await res.json();
                            if (res.ok) {
                              setReferralMessage({ text: d.message || 'Points credited successfully!', error: false });
                              setReferralInput('');
                              loadCustomerData(); // reload
                            } else {
                              setReferralMessage({ text: d.error || 'Apply failed', error: true });
                            }
                          } catch(err) {
                            setReferralMessage({ text: 'Interrupted referral claim process', error: true });
                          }
                        }}
                        disabled={!!referralHistory?.referredBy || !referralInput}
                        className="bg-[#B98A72] text-white px-5 py-2 rounded-xl text-xs font-bold hover:opacity-95 disabled:bg-stone-200 disabled:text-stone-400"
                      >
                        Submit Code
                      </button>
                    </div>

                    {referralMessage && (
                      <p className={`text-[11px] font-semibold mt-1 flex items-center gap-1 ${referralMessage.error ? 'text-[#CE3C3C]' : 'text-green-600'}`}>
                        {referralMessage.error ? <AlertCircle size={12} /> : <CheckCircle size={12} />}
                        {referralMessage.text}
                      </p>
                    )}

                    {referralHistory?.referredBy && (
                      <div className="p-3 bg-natural-sidebar text-natural-primary text-xs rounded-xl flex items-center gap-1.5 border border-natural-border">
                        <Gift size={15} className="text-[#B98A72]" />
                        <span>Invited by Friend: <strong className="font-mono text-[#B98A72] font-extrabold">{referralHistory.referredBy.referrerUserId}</strong></span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Referrals Status History */}
                <div className="bg-white border border-natural-border rounded-2xl p-6 shadow-xs">
                  <h4 className="font-serif italic text-base font-bold text-natural-primary border-b border-natural-border pb-3 flex items-center gap-1 w-full">
                    <Users size={18} className="text-[#B98A72]" />
                    Your Referrals Status Historics
                  </h4>

                  <div className="divide-y divide-natural-border max-h-[190px] overflow-y-auto pt-1">
                    {(!referralHistory?.invites || referralHistory.invites.length === 0) ? (
                      <div className="text-center py-8 text-xs text-natural-secondary italic">
                        No invitations claimed under your code yet. Share code with your friends to unlock rewards!
                      </div>
                    ) : (
                      referralHistory.invites.map((invite: any) => (
                        <div key={invite.id} className="py-2.5 flex justify-between items-center text-xs">
                          <div className="space-y-0.5">
                            <p className="font-bold text-natural-primary">User: {invite.refereeUserId}</p>
                            <p className="text-[9px] text-natural-secondary font-mono">Referred {new Date(invite.createdAt).toLocaleDateString()}</p>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            invite.status === 'completed' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {invite.status === 'completed' ? 'Purchase Complete (+200 pts)' : 'Pending Purchase'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* BEAUTY EXPERIENCE LOUNGE TAB CONTENT */}
          {!loading && activeTab === 'beauty' && (
            <BeautyLounge 
              userId={selectedUser.uid}
              userName={selectedUser.name}
              userEmail={selectedUser.email}
            />
          )}
        </div>
      </div>
      )}

      {/* Sticky Premium Mobile Bottom Navigation bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-200/80 shadow-lg md:hidden">
        <div className="grid grid-cols-4 py-2 text-center text-[#1e1b18]">
          {[
            { id: 'store', label: 'Shop', icon: Sparkles },
            { id: 'wishlist', label: 'Wishlist', icon: Heart },
            { id: 'orders', label: 'Orders', icon: ShoppingBag },
            { id: 'addresses', label: 'Addresses', icon: MapPin }
          ].map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setActiveTicket(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center gap-1 transition cursor-pointer py-1 ${
                  active ? 'text-[#B98A72] font-semibold' : 'text-stone-400'
                }`}
              >
                <Icon size={17} className={active ? 'text-[#B98A72]' : 'text-stone-400'} />
                <span className="text-[10px] tracking-wide uppercase font-semibold text-stone-500">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Salon Registration Modal Popup */}
      <AnimatePresence>
        {isSalonModalOpen && (
          <div key="salon-register-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSalonModalOpen(false)}
              className="absolute inset-0 bg-stone-900/60 backdrop-blur-xs"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="relative w-full max-w-lg bg-white border border-stone-200 shadow-2xl rounded-2xl overflow-hidden z-10 flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="bg-[#FAF6F0] border-b border-stone-200/80 px-6 py-4 flex items-center justify-between">
                <div>
                  <h3 className="font-serif italic text-lg font-bold text-[#2D2926]">Salon Owner Partner Program</h3>
                  <p className="text-[10.5px] text-[#A69785] tracking-wide uppercase font-semibold mt-0.5">Register & Unlock B2B Status</p>
                </div>
                <button
                  onClick={() => setIsSalonModalOpen(false)}
                  className="w-8 h-8 rounded-full border border-stone-200/80 bg-white shadow-3xs flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-50 transition cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Scrollable Form Body */}
              <div className="p-6 overflow-y-auto space-y-4">
                {salonSuccessMessage ? (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-4 rounded-xl space-y-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="text-emerald-500 text-base mt-0.5">✓</span>
                      <div className="space-y-1">
                        <p className="font-bold">Application Record Created!</p>
                        <p className="leading-relaxed text-[11px] text-emerald-750">{salonSuccessMessage}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsSalonModalOpen(false)}
                      className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2 px-3 rounded-lg text-[11px] uppercase tracking-wider transition active:scale-98"
                    >
                      Close & Explore
                    </button>
                  </motion.div>
                ) : (
                  <form onSubmit={handleSalonRegistrationSubmit} className="space-y-4 font-sans text-left">
                    {salonErrorMessage && (
                      <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3.5 rounded-xl flex items-center gap-2">
                        <span className="text-rose-500 font-bold block shrink-0">⚠️</span>
                        <p className="font-medium text-[11.5px]">{salonErrorMessage}</p>
                      </div>
                    )}

                    <div className="space-y-3.5">
                      {/* Shop Name */}
                      <div>
                        <label className="block text-[11.5px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                          Business Name
                        </label>
                        <input
                          type="text"
                          value={salonShopName}
                          onChange={(e) => setSalonShopName(e.target.value)}
                          placeholder="e.g. Royal Beauty Glimmer Hub (Optional)"
                          className="w-full border border-stone-200 bg-stone-50/50 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-[#B98A72]"
                        />
                      </div>

                      {/* Proprietor / Person Name */}
                      <div>
                        <label className="block text-[11.5px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                          Person Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={salonProprietor}
                          onChange={(e) => setSalonProprietor(e.target.value)}
                          placeholder="e.g. Rohini Sen"
                          className="w-full border border-stone-200 bg-stone-50/50 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-[#B98A72]"
                        />
                      </div>

                      {/* WhatsApp Number Only */}
                      <div>
                        <label className="block text-[11.5px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                          WhatsApp Number Only <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          value={salonWhatsapp}
                          onChange={(e) => setSalonWhatsapp(e.target.value)}
                          placeholder="e.g. +91 98765 43210"
                          className="w-full border border-stone-200 bg-stone-50/50 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-[#B98A72]"
                        />
                      </div>

                      {/* Full Physical Address */}
                      <div>
                        <label className="block text-[11.5px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                          Full Physical Address <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          required
                          rows={2}
                          value={salonAddress}
                          onChange={(e) => setSalonAddress(e.target.value)}
                          placeholder="Complete salon address details (Shop No., Landmark, City, State, Pincode)"
                          className="w-full border border-stone-200 bg-stone-50/50 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-[#B98A72] focus:border-[#B98A72]"
                        />
                      </div>

                      {/* Type of Salon / Service Dropdown */}
                      <div>
                        <label className="block text-[11.5px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                          Type of Salon / Service <span className="text-rose-500">*</span>
                        </label>
                        <select
                          required
                          value={salonType}
                          onChange={(e) => setSalonType(e.target.value)}
                          className="w-full border border-stone-200 bg-stone-50 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-[#B98A72] cursor-pointer"
                        >
                          <option value="Men's Parlor">Men's Parlor</option>
                          <option value="Female Parlor">Female Parlor</option>
                          <option value="Unisex Parlor">Unisex Parlor</option>
                          <option value="Home Service">Home Service</option>
                        </select>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <div className="pt-4 border-t border-stone-100 flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setIsSalonModalOpen(false)}
                        className="bg-stone-100 hover:bg-stone-200/80 text-stone-700 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={salonSubmitting}
                        className="bg-stone-900 hover:bg-stone-800 text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition shadow-md hover:shadow-lg disabled:bg-stone-300 disabled:text-stone-500 cursor-pointer text-center flex items-center justify-center min-w-[160px]"
                      >
                        {salonSubmitting ? 'Submitting...' : 'Submit Registration'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
