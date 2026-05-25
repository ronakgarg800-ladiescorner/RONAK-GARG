import { useState, useEffect } from 'react';
import { 
  Package, 
  Search, 
  Printer, 
  QrCode, 
  Plus, 
  Minus, 
  Trash2, 
  RefreshCcw, 
  Bell, 
  Check, 
  FileText,
  Clock,
  User,
  MapPin,
  AlertTriangle,
  Tag,
  Map,
  CheckCircle2,
  AlertCircle,
  HelpCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { collection, getDocs } from 'firebase/firestore';

interface Variant {
  id: string;
  name?: string;
  shade?: string;
  size?: string;
  price: string;
  stock: number;
  sku?: string;
  barcode?: string;
}

interface Product {
  id: string;
  name: string;
  description?: string;
  totalStock?: number;
  status: 'draft' | 'active' | 'archived';
  variants?: Variant[];
}

export function OrderManagement() {
  const [activeTab, setActiveTab] = useState<'orders' | 'pos' | 'logs' | 'notifications' | 'catalog-rules' | 'returns' | 'tickets'>('orders');
  
  // Custom Reusable Confirmation Dialog State
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
    confirmText?: string;
    cancelText?: string;
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {}
  });

  const confirmDelete = (title: string, description: string, onConfirm: () => void, confirmText?: string, cancelText?: string) => {
    setDeleteConfirmation({
      isOpen: true,
      title,
      description,
      onConfirm: () => {
        onConfirm();
        setDeleteConfirmation(prev => ({ ...prev, isOpen: false }));
      },
      confirmText,
      cancelText
    });
  };

  // Orders lists & query state
  const [orders, setOrders] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  // Shipment & Tracking timeline structures for selected order
  const [selectedOrderShipment, setSelectedOrderShipment] = useState<any | null>(null);
  const [selectedOrderTimeline, setSelectedOrderTimeline] = useState<any[]>([]);

  const loadSelectedOrderLogistics = async (oId: string) => {
    try {
      const res = await fetch(`/api/orders/${oId}/shipment`);
      if (res.ok) {
        const d = await res.json();
        setSelectedOrderShipment(d.shipment || null);
        setSelectedOrderTimeline(d.timeline || []);
      } else {
        setSelectedOrderShipment(null);
        setSelectedOrderTimeline([]);
      }
    } catch {
      setSelectedOrderShipment(null);
      setSelectedOrderTimeline([]);
    }
  };

  // POS & Interactive Simulator Switch
  const [checkoutMode, setCheckoutMode] = useState<'POS' | 'ONLINE_SIMULATOR'>('POS');
  const [posCatalog, setPosCatalog] = useState<Product[]>([]);
  const [posSearch, setPosSearch] = useState('');
  const [posCart, setPosCart] = useState<any[]>([]);
  
  // POS Specific fields
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI'>('Cash');
  const [posError, setPosError] = useState<string | null>(null);
  const [posSuccess, setPosSuccess] = useState<string | null>(null);

  // Online Simulator Fields
  const [simulationUserId] = useState('user-maya-sharma');
  const [simulationUserName] = useState('Maya Sharma');
  const [simulationUserEmail] = useState('maya.sharma@gmail.com');
  const [userAddresses, setUserAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [selectedPincode, setSelectedPincode] = useState('400001'); // default to Mumbai
  const [simulatorPaymentMethod, setSimulatorPaymentMethod] = useState<'Razorpay' | 'COD'>('Razorpay');
  const [serverCalculation, setServerCalculation] = useState<any>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  
  // Custom Address Creation Form
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddrName, setNewAddrName] = useState('');
  const [newAddrPhone, setNewAddrPhone] = useState('');
  const [newAddrLine, setNewAddrLine] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('');
  const [newAddrState, setNewAddrState] = useState('');
  const [newAddrPincode, setNewAddrPincode] = useState('');
  const [newAddrNotes, setNewAddrNotes] = useState('');

  // Sandbox Razorpay Processing Overlay
  const [pendingGatewayOrder, setPendingGatewayOrder] = useState<any>(null);
  const [isGatewayInFlight, setIsGatewayInFlight] = useState(false);

  // Admin Coupon & Pincode management lists
  const [couponsList, setCouponsList] = useState<any[]>([]);
  const [pincodesList, setPincodesList] = useState<any[]>([]);
  const [newCouponId, setNewCouponId] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'flat'>('percentage');
  const [newCouponValue, setNewCouponValue] = useState('');
  const [newCouponMinOrder, setNewCouponMinOrder] = useState('');
  const [newCouponExpiry, setNewCouponExpiry] = useState('');
  const [newCouponLimit, setNewCouponLimit] = useState('');

  const [newPincodeId, setNewPincodeId] = useState('');
  const [newPincodeCity, setNewPincodeCity] = useState('');
  const [newPincodeState, setNewPincodeState] = useState('');
  const [newPincodeDeliverable, setNewPincodeDeliverable] = useState(true);
  const [newPincodeCod, setNewPincodeCod] = useState(true);
  const [newPincodeCodFee, setNewPincodeCodFee] = useState('50');
  const [newPincodeDelCharge, setNewPincodeDelCharge] = useState('60');

  // Status transitions
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [isInteractiveRefunding, setIsInteractiveRefunding] = useState(false);

  // Custom Admin Returns and Tickets states and actions
  const [adminReturns, setAdminReturns] = useState<any[]>([]);
  const [adminTickets, setAdminTickets] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [ticketStatusUpdating, setTicketStatusUpdating] = useState(false);
  const [returnsProcessingId, setReturnsProcessingId] = useState<string | null>(null);
  const [adminReturnNotes, setAdminReturnNotes] = useState('');

  const fetchAdminReturnsQueue = async () => {
    try {
      const res = await fetch('/api/admin/returns');
      if (res.ok) {
        const d = await res.json();
        setAdminReturns(d.returns || []);
      }
    } catch (err) {
      console.error('Failed to load return requests queue:', err);
    }
  };

  const fetchAdminTicketsQueue = async () => {
    try {
      const res = await fetch('/api/admin/tickets');
      if (res.ok) {
        const d = await res.json();
        setAdminTickets(d.tickets || []);
      }
    } catch (err) {
      console.error('Failed to load support tickets queue:', err);
    }
  };

  const handleProcessReturn = async (requestId: string, status: 'Approved' | 'Rejected' | 'Refunded', adminComment: string) => {
    setReturnsProcessingId(requestId);
    try {
      const res = await fetch(`/api/admin/returns/${requestId}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, adminComment })
      });
      if (res.ok) {
        fetchAdminReturnsQueue();
        setAdminReturnNotes('');
      }
    } catch (err) {
      console.error('Failed to process return request:', err);
    } finally {
      setReturnsProcessingId(null);
    }
  };

  const handleAdminTicketAction = async (ticketId: string, status: 'Open' | 'In Progress' | 'Resolved' | 'Closed', adminReply: string) => {
    setTicketStatusUpdating(true);
    try {
      const res = await fetch(`/api/admin/tickets/${ticketId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, adminReply })
      });
      if (res.ok) {
        const d = await res.json();
        const updatedTicket = { ...selectedTicket, status, messages: d.messages, updatedAt: new Date().toISOString() };
        setSelectedTicket(updatedTicket);
        setTicketReplyText('');
        fetchAdminTicketsQueue();
      }
    } catch (err) {
      console.error('Dispute ticket update exception:', err);
    } finally {
      setTicketStatusUpdating(false);
    }
  };

  // 1. Fetch data on load/refresh
  const fetchOrders = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (statusFilter) queryParams.append('status', statusFilter);
      if (sourceFilter) queryParams.append('source', sourceFilter);
      if (searchTerm) queryParams.append('search', searchTerm);

      const res = await fetch(`/api/admin/orders?${queryParams.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch (err) {
      console.error('Failed to load orders lists:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLogsAndNotifications = async () => {
    try {
      const logsRes = await fetch('/api/admin/inventory-logs');
      if (logsRes.ok) {
        const data = await logsRes.json();
        setLogs(data.logs || []);
      }

      const flagsRes = await fetch('/api/admin/notifications');
      if (flagsRes.ok) {
        const data = await flagsRes.json();
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.error('Failed to load extra audit trails:', err);
    }
  };

  const fetchCatalogForPOS = async () => {
    try {
      if (isFirebaseConfigured && db) {
        const productsColRef = collection(db, 'products');
        const productsSnap = await getDocs(productsColRef);
        
        const loadedCatalog: Product[] = [];
        for (const pDoc of productsSnap.docs) {
          const pData = pDoc.data() as Product;
          if (pData.status === 'active') {
            const variantsColRef = collection(db, 'products', pDoc.id, 'variants');
            const variantsSnap = await getDocs(variantsColRef);
            const variants = variantsSnap.docs.map(vDoc => ({
              id: vDoc.id,
              ...vDoc.data()
            })) as Variant[];

            loadedCatalog.push({
              ...pData,
              id: pDoc.id,
              variants
            });
          }
        }
        setPosCatalog(loadedCatalog);
      } else {
        // Fallback to Express backend products API for POS catalog
        const res = await fetch('/api/products');
        if (res.ok) {
          const products = await res.json();
          // Filter active products and match layout
          const activeProds: Product[] = products
            .filter((p: any) => p.status === 'active')
            .map((p: any) => ({
              id: p.id,
              name: p.name,
              brand: p.brand || '',
              description: p.description || '',
              categoryId: p.categoryId || '',
              status: p.status || 'active',
              images: p.images || [],
              variants: p.variants || []
            }));
          setPosCatalog(activeProds);
        }
      }
    } catch (err) {
      console.error('POS Catalog fetching failed:', err);
    }
  };

  const fetchCampaignRulesAndPincodes = async () => {
    try {
      const cpRes = await fetch('/api/coupons');
      if (cpRes.ok) {
        const d = await cpRes.json();
        setCouponsList(d.coupons || []);
      }
      const pcRes = await fetch('/api/pincodes');
      if (pcRes.ok) {
        const d = await pcRes.json();
        setPincodesList(d.pincodes || []);
      }
    } catch (err) {
      console.error('Failed to load admin campaign items:', err);
    }
  };

  const fetchSavedAddresses = async (uId: string) => {
    try {
      const res = await fetch(`/api/addresses?userId=${uId}`);
      if (res.ok) {
        const data = await res.json();
        setUserAddresses(data.addresses || []);
        const defaultAddr = data.addresses?.find((a: any) => a.isDefault);
        if (defaultAddr) {
          setSelectedAddressId(defaultAddr.id);
          setSelectedPincode(defaultAddr.pincode);
        } else if (data.addresses?.length > 0) {
          setSelectedAddressId(data.addresses[0].id);
          setSelectedPincode(data.addresses[0].pincode);
        }
      }
    } catch (err) {
      console.error('Error fetching address config:', err);
    }
  };

  useEffect(() => {
    if (activeTab === 'orders') {
      fetchOrders();
    } else if (activeTab === 'logs' || activeTab === 'notifications') {
      fetchLogsAndNotifications();
    } else if (activeTab === 'pos') {
      fetchCatalogForPOS();
      fetchSavedAddresses(simulationUserId);
    } else if (activeTab === 'catalog-rules') {
      fetchCampaignRulesAndPincodes();
    } else if (activeTab === 'returns') {
      fetchAdminReturnsQueue();
    } else if (activeTab === 'tickets') {
      fetchAdminTicketsQueue();
    }
  }, [activeTab, statusFilter, sourceFilter]);

  // Recalculate price on cart change or config change
  useEffect(() => {
    if (activeTab === 'pos' && checkoutMode === 'ONLINE_SIMULATOR' && posCart.length > 0) {
      calculateSimulatorTotals();
    } else if (posCart.length === 0) {
      setServerCalculation(null);
    }
  }, [posCart, selectedPincode, appliedCoupon, simulatorPaymentMethod, checkoutMode]);

  const handleSearchKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      fetchOrders();
    }
  };

  // 2. Change order status on the fly
  const updateOrderStatus = async (orderId: string, status: string) => {
    setIsUpdatingStatus(true);
    try {
      const reqPayload: any = { status };
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqPayload)
      });

      if (res.ok) {
        const data = await res.json();
        const updatedOrders = orders.map(ord => {
          if (ord.id === orderId) {
            return { ...ord, status: data.status };
          }
          return ord;
        });
        setOrders(updatedOrders);
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder({ ...selectedOrder, status: data.status });
          loadSelectedOrderLogistics(orderId);
        }
        fetchLogsAndNotifications();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Stat transitions failed');
      }
    } catch (err) {
      console.error('Transitional error:', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleCreateRefund = async (orderId: string) => {
    if (!refundAmount) {
      alert('Must specify a numeric refund amount');
      return;
    }
    setIsUpdatingStatus(true);
    try {
      const res = await fetch('/api/admin/refunds/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          amount: parseFloat(refundAmount),
          reason: refundReason || 'Merchant cancel processed'
        })
      });

      if (res.ok) {
        const rData = await res.json();
        alert(`Atomically Refund Synchronized! Refund ID: ${rData.refundId}`);
        const updatedOrders = orders.map(ord => {
          if (ord.id === orderId) {
            return { ...ord, status: 'Refunded' };
          }
          return ord;
        });
        setOrders(updatedOrders);
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder({ ...selectedOrder, status: 'Refunded' });
        }
        setIsInteractiveRefunding(false);
        setRefundAmount('');
        setRefundReason('');
        fetchLogsAndNotifications();
      } else {
        const err = await res.json();
        alert(`Refund request failed: ${err.error}`);
      }
    } catch (e: any) {
      alert(`Network rejection during refund process: ${e.message}`);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // 3. Mark notification as read
  const markNotificationRead = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/notifications/${id}/read`, {
        method: 'POST'
      });
      if (res.ok) {
        setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 4. POS functions
  const handleAddToPOSCart = (product: Product, variant: Variant) => {
    const existingIndex = posCart.findIndex(
      item => item.productId === product.id && item.variantId === variant.id
    );

    if (existingIndex > -1) {
      const currentQty = posCart[existingIndex].quantity;
      if (currentQty >= variant.stock) {
        setPosError(`Cannot add more. In-stock limit is ${variant.stock}`);
        return;
      }
      const updatedCart = [...posCart];
      updatedCart[existingIndex].quantity += 1;
      setPosCart(updatedCart);
    } else {
      if (variant.stock < 1) {
        setPosError('Variant is entirely out of stock');
        return;
      }
      setPosCart([
        ...posCart,
        {
          productId: product.id,
          productName: product.name,
          variantId: variant.id,
          variantName: variant.name || `${variant.shade || ''} ${variant.size || ''}`.trim() || 'Default',
          sku: variant.sku || '',
          barcode: variant.barcode || '',
          price: parseFloat(variant.price) || 0,
          quantity: 1,
          stock: variant.stock
        }
      ]);
    }
    setPosError(null);
  };

  const handlePOSBarcodeScan = () => {
    if (!posSearch.trim()) return;
    
    let found = false;
    for (const p of posCatalog) {
      if (p.variants) {
        for (const v of p.variants) {
          if (v.barcode === posSearch.trim() || v.sku === posSearch.trim()) {
            handleAddToPOSCart(p, v);
            found = true;
            break;
          }
        }
      }
      if (found) break;
    }

    if (found) {
      setPosSearch('');
    } else {
      setPosError(`No item matching barcode/SKU "${posSearch}" found in active catalog.`);
    }
  };

  const updatePOSCartQuantity = (index: number, delta: number) => {
    const item = posCart[index];
    const nextQty = item.quantity + delta;

    if (nextQty <= 0) {
      setPosCart(posCart.filter((_, idx) => idx !== index));
      return;
    }

    if (nextQty > item.stock) {
      setPosError(`Only ${item.stock} items are available in stock`);
      return;
    }

    const updated = [...posCart];
    updated[index].quantity = nextQty;
    setPosCart(updated);
    setPosError(null);
  };

  const handlePOSSuccessClear = () => {
    setPosCart([]);
    setCustomerName('');
    setCustomerEmail('');
    setPosSuccess(null);
    setPosError(null);
  };

  const handlePOSCheckout = async () => {
    if (posCart.length === 0) {
      setPosError('No items in the cart');
      return;
    }

    setLoading(true);
    setPosError(null);

    const checkoutData = {
      cartItems: posCart.map(item => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity
      })),
      customerName: customerName || 'Retail Customer walkin',
      customerEmail: customerEmail || 'cash-customer@ladiescorner.com',
      paymentMethod
    };

    try {
      const res = await fetch('/api/offline/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(checkoutData)
      });

      if (res.ok) {
        const data = await res.json();
        setPosSuccess(`Order ${data.orderId} successfully billed! Clean inventory sync finished.`);
        fetchCatalogForPOS();
      } else {
        const data = await res.json();
        setPosError(data.error || 'Offline POS Billing transaction failed');
      }
    } catch (err) {
      console.error('POS Checkout network error:', err);
      setPosError('Connection timed out or internal server failed');
    } finally {
      setLoading(false);
    }
  };

  // 5. Simulated Online Checkout Logic
  const calculateSimulatorTotals = async () => {
    if (posCart.length === 0) return;
    setIsCalculating(true);
    setPosError(null);
    try {
      const res = await fetch('/api/checkout/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cartItems: posCart.map(i => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
          pincode: selectedPincode,
          couponCode: appliedCoupon,
          paymentMethod: simulatorPaymentMethod
        })
      });

      const data = await res.json();
      if (res.ok) {
        setServerCalculation(data.calculation);
      } else {
        setPosError(`Calculation reject: ${data.error}`);
        setServerCalculation(null);
      }
    } catch (err: any) {
      console.error('Server side calc failed:', err);
    } finally {
      setIsCalculating(false);
    }
  };

  const handleApplyCoupon = () => {
    if (!couponInput.trim()) return;
    setAppliedCoupon(couponInput.trim().toUpperCase());
    setCouponInput('');
  };

  const handleCreateNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddrName || !newAddrPhone || !newAddrPincode) {
      alert('Name, Phone and Pincode are required');
      return;
    }
    try {
      const res = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: simulationUserId,
          address: {
            name: newAddrName,
            phone: newAddrPhone,
            addressLine: newAddrLine,
            city: newAddrCity,
            state: newAddrState,
            pincode: newAddrPincode,
            deliveryNotes: newAddrNotes,
            isDefault: userAddresses.length === 0
          }
        })
      });

      if (res.ok) {
        const data = await res.json();
        setUserAddresses([data.address, ...userAddresses]);
        setSelectedAddressId(data.address.id);
        setSelectedPincode(data.address.pincode);
        setShowAddressForm(false);
        // Clear forms
        setNewAddrName('');
        setNewAddrPhone('');
        setNewAddrLine('');
        setNewAddrCity('');
        setNewAddrState('');
        setNewAddrPincode('');
        setNewAddrNotes('');
      } else {
        alert('Failed to register saved address');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteAddress = async (addrId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    confirmDelete(
      "Remove Saved Destination Address?",
      "Are you sure you want to permanently discard this buyer address coordinates from the current workspace simulation? Orders mapped to this address will not trace back to this address.",
      async () => {
        try {
          const res = await fetch(`/api/addresses/${addrId}?userId=${simulationUserId}`, { method: 'DELETE' });
          if (res.ok) {
            const nextList = userAddresses.filter(a => a.id !== addrId);
            setUserAddresses(nextList);
            if (selectedAddressId === addrId && nextList.length > 0) {
              setSelectedAddressId(nextList[0].id);
              setSelectedPincode(nextList[0].pincode);
            }
          }
        } catch (e) {
          console.error(e);
        }
      },
      "Delete Address Location",
      "Keep Destination"
    );
  };

  const handleOnlineCheckoutSimulatorInit = async () => {
    if (posCart.length === 0) {
      setPosError('No items in checkout queue');
      return;
    }
    const currentAddress = userAddresses.find(a => a.id === selectedAddressId);
    if (!currentAddress) {
      setPosError('Please provide or configure a valid shipping address first!');
      return;
    }

    setLoading(true);
    setPosError(null);

    const payload = {
      cartItems: posCart.map(i => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      customer: {
        uid: simulationUserId,
        email: simulationUserEmail,
        name: simulationUserName,
        shippingAddress: `${currentAddress.addressLine}, ${currentAddress.city}, ${currentAddress.state} - PN: ${currentAddress.pincode}`
      },
      pincode: selectedPincode,
      couponCode: appliedCoupon || null,
      deliveryNotes: currentAddress.deliveryNotes || ''
    };

    try {
      if (simulatorPaymentMethod === 'COD') {
        // Simple direct COD dispatch API
        const res = await fetch('/api/checkout/cod', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok) {
          setPosSuccess(`Order ${data.orderId} placed successfully via Cash on Delivery! Backed inventory adjusted!`);
          fetchCatalogForPOS();
        } else {
          setPosError(data.error || 'COD placement rejected');
        }
      } else {
        // Razorpay initialization
        const res = await fetch('/api/checkout/create-razorpay-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok) {
          setPendingGatewayOrder(data); // Open Sandbox Simulator Overlay Modal
        } else {
          setPosError(data.error || 'Failed to create pre-authorized checkout invoice');
        }
      }
    } catch (err) {
      setPosError('Rejection from checkout portal');
    } finally {
      setLoading(false);
    }
  };

  // Simulating payment feedback to /verify-payment
  const handleSimulateRazorpayResponse = async (success: boolean) => {
    if (!pendingGatewayOrder) return;
    setIsGatewayInFlight(true);
    try {
      if (!success) {
        // Abandon/Failure stimulation
        setPosError('Razorpay Payment was aborted. Order saved under "payment_pending" status. You can retry payment!');
        setPendingGatewayOrder(null);
        return;
      }

      // Successful capture signature simulation
      const mockPayId = 'pay_mock_' + Math.random().toString(36).substr(2, 9);
      const mockSig = 'sig_mock_' + Math.random().toString(36).substr(2, 12);
      
      const res = await fetch('/api/checkout/verify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: pendingGatewayOrder.orderId,
          razorpayPaymentId: mockPayId,
          razorpayOrderId: pendingGatewayOrder.razorpayOrderId,
          razorpaySignature: mockSig
        })
      });

      const d = await res.json();
      if (res.ok) {
        setPosSuccess(`Razorpay Synced successfully! Secure verification complete on Order: ${pendingGatewayOrder.orderId}`);
        fetchCatalogForPOS();
        setPendingGatewayOrder(null);
      } else {
        setPosError(`Cryptographic payment verify error: ${d.error}`);
        setPendingGatewayOrder(null);
      }
    } catch (err) {
      setPosError('Gateway connection exception');
    } finally {
      setIsGatewayInFlight(false);
    }
  };

  const handleOrderPaymentRetry = async (ord: any) => {
    setLoading(true);
    try {
      const res = await fetch('/api/checkout/retry-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: ord.id })
      });
      const data = await res.json();
      if (res.ok) {
        setPendingGatewayOrder(data); // pop simulator overlay
      } else {
        alert(`Payment Recovery Failed: ${data.error}`);
      }
    } catch (e) {
      alert('Payment server unreachable');
    } finally {
      setLoading(false);
    }
  };

  // Admin coupon additions
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponId || !newCouponValue) {
      alert('Coupon code and discount value are key inputs');
      return;
    }

    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: newCouponId,
          type: newCouponType,
          value: parseFloat(newCouponValue),
          minOrderValue: parseFloat(newCouponMinOrder) || 0,
          expiryDate: newCouponExpiry || null,
          usageLimit: parseInt(newCouponLimit) || null
        })
      });

      if (res.ok) {
        alert('Coupon campaign added successfully!');
        setNewCouponId('');
        setNewCouponValue('');
        setNewCouponMinOrder('');
        setNewCouponExpiry('');
        setNewCouponLimit('');
        fetchCampaignRulesAndPincodes();
      } else {
        const d = await res.json();
        alert(`Coupon creation failure: ${d.error}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    confirmDelete(
      "Retire Active Coupon Campaign",
      `Are you sure you want to permanently deactivate and delete coupon code "${code}"? Active checkout sessions utilizing this code will instantly fail simulation.`,
      async () => {
        try {
          const res = await fetch(`/api/admin/coupons/${code}`, { method: 'DELETE' });
          if (res.ok) {
            fetchCampaignRulesAndPincodes();
          }
        } catch (e) {
          console.error(e);
        }
      },
      "Retire Coupon",
      "Keep Code"
    );
  };

  // Admin pincode mapping additions
  const handleCreatePincode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPincodeId) {
      alert('Pincode code string is required');
      return;
    }

    try {
      const res = await fetch('/api/admin/pincodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pincode: newPincodeId,
          city: newPincodeCity,
          state: newPincodeState,
          deliverable: newPincodeDeliverable,
          codAvailable: newPincodeCod,
          codFee: parseFloat(newPincodeCodFee) || 0,
          deliveryCharge: parseFloat(newPincodeDelCharge) || 0
        })
      });

      if (res.ok) {
        alert('Serviceable Postal address configured!');
        setNewPincodeId('');
        setNewPincodeCity('');
        setNewPincodeState('');
        fetchCampaignRulesAndPincodes();
      } else {
        const d = await res.json();
        alert(`Error putting pincode configuration: ${d.error}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeletePincode = async (pin: string) => {
    confirmDelete(
      "Deregister Pincode Delivery Coverage",
      `Are you sure you want to permanently strip delivery services and cash access for pincode area "${pin}"? Buyers attempting checkout under this pincode will be immediately blocked.`,
      async () => {
        try {
          const res = await fetch(`/api/admin/pincodes/${pin}`, { method: 'DELETE' });
          if (res.ok) {
            fetchCampaignRulesAndPincodes();
          }
        } catch (e) {
          console.error(e);
        }
      },
      "Deregister Coverage",
      "Keep Coverage"
    );
  };

  // POS total calculations
  const calculateCartTotals = () => {
    let subtotal = 0;
    let preorderDeposit = 0;
    let hasPreorder = false;
    
    posCart.forEach(item => {
      const isPre = (item.stock || 0) < 1 || item.status === 'PRE_ORDER_ELIGIBLE' || item.preOrderEligible === true;
      if (isPre) {
        hasPreorder = true;
        const upfront = (item.price * item.quantity) * 0.20;
        preorderDeposit += upfront;
        subtotal += upfront;
      } else {
        subtotal += (item.price * item.quantity);
      }
    });

    const tax = 0;
    const total = parseFloat(subtotal.toFixed(2));
    return { subtotal, tax, total, hasPreorder, preorderDeposit };
  };

  // Invoice generator triggers standard printing
  const handlePrintReceipt = (order: any) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const itemsRows = order.items?.map((item: any) => `
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #EAE6E2;">
          <strong>${item.productName}</strong><br/>
          <span style="font-size: 11px; color:#8E8B82;">Variant: ${item.variantName} | SKU: ${item.sku || 'N/A'}</span>
        </td>
        <td style="padding: 10px 0; text-align: center; border-bottom: 1px solid #EAE6E2;">${item.quantity}</td>
        <td style="padding: 10px 0; text-align: right; border-bottom: 1px solid #EAE6E2;">₹${item.price.toFixed(2)}</td>
        <td style="padding: 10px 0; text-align: right; border-bottom: 1px solid #EAE6E2;">₹${item.totalPrice.toFixed(2)}</td>
      </tr>
    `).join('') || '';

    printWindow.document.write(`
      <html>
        <head>
          <title>LADIES CORNER - Tax Invoice ${order.id}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@1,600&display=swap');
            body { font-family: 'Inter', sans-serif; color: #312A25; padding: 40px; background-color: #FAF8F6; }
            .invoice-box { max-width: 800px; margin: auto; padding: 30px; border: 1px solid #EAE6E2; background-color: #FFF; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
            .header { border-bottom: 2px solid #5C534C; padding-bottom: 20px; margin-bottom: 25px; }
            .title { font-family: 'Playfair Display', serif; font-size: 26px; color: #312A25; font-style: italic; font-weight: bold; }
            .details { display: flex; justify-content: space-between; margin-bottom: 30px; font-size: 12.5px; line-height: 1.6; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
            th { text-align: left; padding: 10px 0; border-bottom: 2px solid #5C534C; font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.05em; color: #8E8B82; }
            .totals { float: right; width: 320px; font-size: 12.5px; }
            .totals div { display: flex; justify-content: space-between; padding: 7px 0; }
            .total-row { font-size: 14.5px; font-weight: 700; border-top: 1px solid #5C534C; padding-top: 10px !important; color: #312A25; }
            .footer { border-top: 1px solid #EAE6E2; padding-top: 25px; text-align: center; font-size: 11px; color: #8E8B82; margin-top: 40px; }
          </style>
        </head>
        <body onload="window.print();">
          <div class="invoice-box">
            <div class="header">
              <span class="title">Ladies Corner Boutique</span>
              <div style="float: right; text-align: right; font-size: 12px; line-height: 1.5;">
                <strong>Ladies Corner Main Outlet</strong><br/>
                GSTIN: 27AAAAA1111A1Z1<br/>
                Email: support@ladiescorner.com
              </div>
            </div>
            <div class="details">
              <div>
                <strong>BILL TO:</strong><br/>
                Customer Name: ${order.customerName}<br/>
                Email: ${order.email}<br/>
                Address: ${order.shippingAddress || 'Retail Counter Pickup'}<br/>
                Payment Method: ${order.paymentMethod}
              </div>
              <div style="text-align: right;">
                <strong>TAX INVOICE RECORD:</strong><br/>
                Invoice ID: ${order.id}<br/>
                Fulfillment Source: ${order.source.toUpperCase()}<br/>
                Created On: ${new Date(order.createdAt).toLocaleString()}<br/>
                Current Status: <strong>${order.status}</strong>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Product Details</th>
                  <th style="text-align: center;">Qty</th>
                  <th style="text-align: right;">Unit Price</th>
                  <th style="text-align: right;">Total Amount</th>
                </tr>
              </thead>
              <tbody>
                ${itemsRows}
              </tbody>
            </table>
            <div style="width: 100%; display: flex; justify-content: flex-end;">
              <div class="totals">
                <div>
                  <span>Subtotal</span>
                  <span>₹${order.subtotal?.toFixed(2) || '0.00'}</span>
                </div>
                <div>
                  <span>CGST & SGST (18%)</span>
                  <span>₹${order.tax?.toFixed(2) || '0.00'}</span>
                </div>
                ${order.deliveryCharge > 0 ? `
                  <div>
                    <span>Shipping Charges</span>
                    <span>₹${order.deliveryCharge.toFixed(2)}</span>
                  </div>
                ` : ''}
                ${order.codFee > 0 ? `
                  <div>
                    <span>COD Processing Surcharge</span>
                    <span>₹${order.codFee.toFixed(2)}</span>
                  </div>
                ` : ''}
                ${order.discount > 0 ? `
                  <div style="color: #7A3B2E; font-weight: 500;">
                    <span>Promo Discount (${order.discountCodeUsed})</span>
                    <span>-₹${order.discount?.toFixed(2)}</span>
                  </div>
                ` : ''}
                <div class="total-row">
                  <span>Grand Total (INR)</span>
                  <span>₹${order.total?.toFixed(2) || '0.00'}</span>
                </div>
              </div>
            </div>
            <div class="footer">
              This is a computer generated invoice. Stock levels, GST ledgers, and payments synced instantly in real-time.
              <br/><strong style="color: #5C534C; margin-top: 5px; display: inline-block;">Thank you for shopping with Ladies Corner!</strong>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6">
      {/* Category Tabs */}
      <div className="flex border-b border-natural-border overflow-x-auto no-scrollbar">
        {([
          { id: 'orders', label: 'Order Registry & Shipout' },
          { id: 'pos', label: 'Boutique Cashier POS' },
          { id: 'catalog-rules', label: 'Campaign Coupons & Pincodes' },
          { id: 'logs', label: 'Inventory Auditing' },
          { id: 'returns', label: 'Returns Bureau 💰' },
          { id: 'tickets', label: 'Dispute Support Tickets ✉️' },
          { id: 'notifications', label: 'Notifications Feed' }
        ] as const).map(tab => {
          const count = tab.id === 'notifications' ? notifications.filter(n => !n.read).length : 0;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedOrder(null);
              }}
              className={cn(
                "px-6 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all duration-200 shrink-0 relative",
                activeTab === tab.id 
                  ? "border-natural-primary text-natural-primary" 
                  : "border-transparent text-natural-secondary hover:text-natural-primary hover:border-natural-border"
              )}
            >
              {tab.label}
              {count > 0 && (
                <span className="ml-2 bg-natural-accent text-white font-mono text-[9px] px-1.5 py-0.5 rounded-full">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT: ORDERS MANAGEMENT */}
      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* List panel */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-4 rounded-xl border border-natural-border flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-natural-secondary" size={14} />
                <input 
                  type="text" 
                  placeholder="ID, Customer name, Email or SKU..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={handleSearchKeyPress}
                  className="w-full bg-natural-sidebar border border-natural-border rounded-lg pl-9 pr-4 py-2 text-xs focus:ring-1 focus:ring-natural-primary focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-natural-sidebar border border-natural-border rounded-lg px-3 py-2 text-xs focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="payment_pending">Payment Pending</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Packed">Packed</option>
                <option value="Shipped">Shipped</option>
                <option value="Out for delivery">Out for Delivery</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Returned">Returned</option>
                <option value="Refunded">Refunded</option>
              </select>

              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="bg-natural-sidebar border border-natural-border rounded-lg px-3 py-2 text-xs focus:outline-none"
              >
                <option value="">All Sources</option>
                <option value="online">Online Boutique</option>
                <option value="offline">In-Store Boutique POS</option>
              </select>

              <button
                onClick={fetchOrders}
                className="bg-natural-primary text-white px-4 py-2 rounded-lg text-xs font-semibold hover:opacity-95 transition-all flex items-center gap-1.5 shrink-0"
              >
                <RefreshCcw size={12} />
                <span>Search</span>
              </button>
            </div>

            {loading ? (
              <div className="h-64 flex items-center justify-center bg-white rounded-xl border border-natural-border">
                <div className="w-8 h-8 border-2 border-natural-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : orders.length === 0 ? (
              <div className="h-64 bg-white rounded-xl border border-natural-border flex flex-col items-center justify-center p-6 text-center">
                <Package className="text-natural-secondary mb-3" size={36} />
                <p className="text-sm font-medium text-natural-primary">No orders found matching the filter</p>
                <p className="text-xs text-natural-secondary mt-1">Place simulated orders using the Boutique POS tab!</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-natural-border overflow-hidden divide-y divide-natural-border shadow-sm">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => { setSelectedOrder(order); setIsInteractiveRefunding(false); loadSelectedOrderLogistics(order.id); }}
                    className={cn(
                      "p-4 cursor-pointer hover:bg-natural-sidebar/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4",
                      selectedOrder?.id === order.id ? "bg-natural-stat-bg border-l-4 border-natural-primary" : ""
                    )}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold font-serif text-natural-primary">{order.id}</span>
                        <span className={cn(
                          "text-[9px] uppercase px-2 py-0.5 rounded font-bold",
                          order.source === 'online' ? "bg-teal-50 text-teal-700 border border-teal-100" : "bg-purple-50 text-purple-700 border border-purple-100"
                        )}>
                          {order.source === 'online' ? 'Online client' : 'POS Store cashier'}
                        </span>
                        <span className={cn(
                          "text-[9px] uppercase px-2.5 py-0.5 rounded-full font-bold border",
                          order.status === 'Delivered' ? "bg-green-50 text-green-700 border-green-200" :
                          order.status === 'Cancelled' ? "bg-red-50 text-red-700 border-red-200" :
                          order.status === 'Refunded' ? "bg-stone-100 text-stone-600 border-stone-300" :
                          order.status === 'payment_pending' ? "bg-rose-50 text-rose-700 border-rose-200 animate-pulse" :
                          "bg-amber-50 text-amber-700 border-amber-200"
                        )}>
                          {order.status?.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-natural-primary">{order.customerName} &bull; <span className="text-natural-secondary font-mono">{order.email}</span></p>
                      <div className="flex items-center gap-2 text-[10px] text-natural-secondary">
                        <Clock size={10} />
                        <span>{new Date(order.createdAt).toLocaleString()}</span>
                        <span>&bull;</span>
                        <span>{order.items?.length || 0} Products</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0 flex flex-col items-end gap-1.5 justify-center">
                      <p className="text-sm font-bold font-mono text-natural-primary">₹{order.total?.toFixed(2)}</p>
                      <p className="text-[10px] text-natural-secondary">{order.paymentMethod}</p>
                      {order.status === 'payment_pending' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOrderPaymentRetry(order);
                          }}
                          className="mt-1 text-[10px] uppercase tracking-wider bg-rose-600 text-white font-bold py-1 px-2.5 rounded hover:bg-rose-700 transition"
                        >
                          Retry Payment Gateway ⚠️
                        </button>
                      )}
                      
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          confirmDelete(
                            "Confirm Permanent Order Deletion",
                            `Are you sure you want to permanently erase Order "${order.id}"? This will cascadingly delete all transaction metrics, invoices, and shipment tracking info associated with this item to prevent accidental data accumulation. This action is critical and irreversible.`,
                            async () => {
                              try {
                                const res = await fetch(`/api/admin/orders/${order.id}`, { method: 'DELETE' });
                                if (res.ok) {
                                  fetchOrders();
                                  if (selectedOrder?.id === order.id) {
                                    setSelectedOrder(null);
                                  }
                                } else {
                                  const blob = await res.json();
                                  alert(blob.error || 'Server rejected order deletion request.');
                                }
                              } catch (err: any) {
                                alert('Network error during deletion dispatch: ' + err.message);
                              }
                            },
                            "Purge From Database",
                            "Keep Safely"
                          );
                        }}
                        className="mt-1 pb-1 text-natural-accent hover:text-red-700 hover:bg-red-50 p-1.5 rounded transition flex items-center gap-1 font-sans font-bold text-[10px] uppercase border border-transparent hover:border-red-100 focus:outline-none"
                        title="Permanently Delete Order"
                      >
                        <Trash2 size={11} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Details / Receipt Inspector panel */}
          <div className="lg:col-span-1">
            {selectedOrder ? (
              <div className="bg-white rounded-xl border border-natural-border p-6 space-y-6 sticky top-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif italic font-bold text-natural-primary text-base">Receipt Metadata</h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePrintReceipt(selectedOrder)}
                      className="flex items-center gap-1.5 bg-natural-sidebar text-natural-primary border border-natural-border font-medium text-xs px-2.5 py-1.5 rounded-lg hover:bg-natural-hover transition-all cursor-pointer focus:outline-none"
                    >
                      <Printer size={12} />
                      <span>Print</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        confirmDelete(
                          "Confirm Permanent Order Deletion",
                          `Are you sure you want to permanently erase Order "${selectedOrder.id}"? This will cascadingly delete all transaction metrics, invoices, and shipment tracking info associated with this item to prevent accidental data accumulation. This action is critical and irreversible.`,
                          async () => {
                            try {
                              const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, { method: 'DELETE' });
                              if (res.ok) {
                                fetchOrders();
                                setSelectedOrder(null);
                              } else {
                                const blob = await res.json();
                                alert(blob.error || 'Server rejected order deletion request.');
                              }
                            } catch (err: any) {
                              alert('Network error during deletion dispatch: ' + err.message);
                            }
                          },
                          "Purge From Database",
                          "Keep Safely"
                        );
                      }}
                      className="flex items-center gap-1.5 bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 font-bold text-xs px-2.5 py-1.5 rounded-lg transition-all cursor-pointer focus:outline-none font-sans"
                    >
                      <Trash2 size={12} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <div className="bg-natural-sidebar/50 p-4 rounded-lg space-y-3">
                  <div className="flex items-start gap-2.5">
                    <User className="text-natural-secondary mt-0.5 shrink-0" size={14} />
                    <div className="text-xs">
                      <p className="font-semibold text-natural-primary">{selectedOrder.customerName}</p>
                      <p className="text-natural-secondary font-mono mt-0.5">{selectedOrder.email}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 pt-2 border-t border-natural-border/60">
                    <MapPin className="text-natural-secondary mt-0.5 shrink-0" size={14} />
                    <p className="text-xs text-natural-primary font-medium">{selectedOrder.shippingAddress || 'Retail Counter Pickup'}</p>
                  </div>
                </div>

                {/* Purchased items list */}
                <div className="space-y-3">
                  <h4 className="text-xs uppercase tracking-wider font-bold text-natural-secondary">Purchased Items</h4>
                  <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
                    {selectedOrder.items?.map((item: any, idx: number) => (
                      <div key={idx} className="flex justify-between text-xs gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-natural-primary truncate">{item.productName}</p>
                          <p className="text-[10px] text-natural-secondary mt-0.5">Variant: {item.variantName} | SKU: <span className="font-mono">{item.sku || 'N/A'}</span></p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-natural-primary font-mono">{item.quantity} x ₹{item.price?.toFixed(2)}</p>
                          <p className="text-[10px] text-natural-secondary font-mono mt-0.5">₹{item.totalPrice?.toFixed(2)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Secure Invoice Summaries */}
                <div className="pt-4 border-t border-natural-border space-y-2 text-xs">
                  <div className="flex justify-between text-natural-secondary">
                    <span>Subtotal</span>
                    <span className="font-mono">₹{selectedOrder.subtotal?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-natural-secondary">
                    <span>GST Combined (18%)</span>
                    <span className="font-mono">₹{selectedOrder.tax?.toFixed(2)}</span>
                  </div>
                  {selectedOrder.deliveryCharge > 0 && (
                    <div className="flex justify-between text-natural-secondary">
                      <span>Shipping Rate</span>
                      <span className="font-mono">₹{selectedOrder.deliveryCharge.toFixed(2)}</span>
                    </div>
                  )}
                  {selectedOrder.codFee > 0 && (
                    <div className="flex justify-between text-natural-secondary">
                      <span>COD Surcharge</span>
                      <span className="font-mono">₹{selectedOrder.codFee.toFixed(2)}</span>
                    </div>
                  )}
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-natural-accent font-medium">
                      <span>Promo Coupon Discount ({selectedOrder.discountCodeUsed})</span>
                      <span className="font-mono">-₹{selectedOrder.discount?.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-natural-primary pt-2 border-t border-natural-border">
                    <span>Grand Total</span>
                    <span className="font-mono text-base text-natural-primary">₹{selectedOrder.total?.toFixed(2)}</span>
                  </div>
                </div>

                {/* Status updater panel */}
                <div className="pt-4 border-t border-natural-border space-y-4">
                  <h4 className="text-xs uppercase tracking-wider font-bold text-natural-secondary">Manage Fulfillment State</h4>
                  
                  {selectedOrder.status === 'Cancelled' || selectedOrder.status === 'Returned' || selectedOrder.status === 'Refunded' ? (
                    <div className="p-3 bg-[#FAF8F6] text-natural-secondary text-[11px] rounded-lg border border-natural-border">
                      Order is locked in final terminal status: <strong>{selectedOrder.status}</strong>. All catalog volumes have been safely returned and logged in backends.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-col gap-2">
                        <span className="text-[10px] text-natural-secondary uppercase font-bold tracking-wider">Change Status:</span>
                        <select
                          onChange={(e) => {
                            const status = e.target.value;
                            if (status === 'Refunded') {
                              setRefundAmount(String(selectedOrder.total));
                              setIsInteractiveRefunding(true);
                            } else if (status) {
                              setIsInteractiveRefunding(false);
                              updateOrderStatus(selectedOrder.id, status);
                            }
                          }}
                          value={isInteractiveRefunding ? 'Refunded' : selectedOrder.status}
                          className="w-full bg-natural-sidebar border border-natural-border rounded-lg px-3 py-2 text-xs focus:outline-none"
                          disabled={isUpdatingStatus}
                        >
                          <option value="payment_pending">Payment Pending</option>
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Packed">Packed</option>
                          <option value="Ready to ship">Ready to Ship (Generate AWB)</option>
                          <option value="Shipped">Shipped Dispatch</option>
                          <option value="Out for delivery">Out for Delivery</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Failed delivery">Failed Delivery</option>
                          <option value="Cancelled">Cancelled (Cancel & Auto Restock)</option>
                          <option value="Returned">Returned (Return & Auto Restock)</option>
                          <option value="Refunded">Refunded (Refund & Auto Restock)</option>
                        </select>
                      </div>

                      {isInteractiveRefunding && (
                        <div className="p-4 bg-red-50/50 border border-red-100 rounded-lg space-y-3 mt-2">
                          <h5 className="text-[11px] font-bold text-natural-primary uppercase">Gateway / Cash Refund Portal</h5>
                          <div>
                            <label className="text-[10px] text-natural-secondary block mb-1">Refundable Amount (₹):</label>
                            <input
                              type="number"
                              value={refundAmount}
                              onChange={(e) => setRefundAmount(e.target.value)}
                              className="w-full bg-white border border-natural-border rounded p-1 text-xs"
                              placeholder="e.g. Total amount"
                            />
                            <p className="text-[9px] text-natural-secondary mt-1">Order Total: ₹{selectedOrder.total}</p>
                          </div>
                          <div>
                            <label className="text-[10px] text-natural-secondary block mb-1">Reason for Refund:</label>
                            <input
                              type="text"
                              value={refundReason}
                              onChange={(e) => setRefundReason(e.target.value)}
                              className="w-full bg-white border border-natural-border rounded p-1 text-xs"
                              placeholder="e.g., Fabric mismatch, sizing"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleCreateRefund(selectedOrder.id)}
                              disabled={isUpdatingStatus}
                              className="bg-natural-accent text-white px-3 py-1.5 rounded text-[10px] font-bold uppercase transition hover:bg-opacity-90"
                            >
                              Confirm Refund
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsInteractiveRefunding(false)}
                              className="bg-white border border-natural-border text-natural-primary px-3 py-1.5 rounded text-[10px] font-bold uppercase"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {isUpdatingStatus && !isInteractiveRefunding && (
                        <div className="text-xs text-natural-primary italic animate-pulse">Running status shift and inventory logs sync...</div>
                      )}
                    </div>
                  )}

                  {selectedOrderShipment && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3.5 mt-4">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                        <h5 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">Logistics Waybill & Labels</h5>
                        <span className="bg-slate-200 text-slate-705 text-[9px] font-semibold uppercase px-2 py-0.5 rounded-full">{selectedOrderShipment.carrier}</span>
                      </div>
                      
                      <div className="space-y-1.5 text-xs text-slate-600">
                        <div className="flex justify-between">
                          <span>Waybill AWB</span>
                          <span className="font-mono font-bold text-slate-800">{selectedOrderShipment.trackingAwb}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Delivery Status</span>
                          <span className="font-semibold text-natural-primary">{selectedOrderShipment.status}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Est. Delivery</span>
                          <span className="font-medium text-slate-700">{selectedOrderShipment.estimatedDeliveryDate ? new Date(selectedOrderShipment.estimatedDeliveryDate).toLocaleDateString() : 'N/A'}</span>
                        </div>
                      </div>

                      {/* Live scan status timeline */}
                      {selectedOrderTimeline && selectedOrderTimeline.length > 0 && (
                        <div className="space-y-2 mt-3 p-2.5 bg-white border border-slate-150 rounded-lg max-h-48 overflow-y-auto">
                          <p className="text-[10px] text-slate-500 font-bold uppercase">Transit Scans & Status History</p>
                          <div className="space-y-2 text-[11px]">
                            {selectedOrderTimeline.map((step: any, sIdx: number) => (
                              <div key={sIdx} className="border-l-2 border-slate-300 pl-2">
                                <div className="flex justify-between font-bold text-slate-700">
                                  <span>{step.status}</span>
                                  <span className="text-[9px] font-mono text-slate-400 font-medium">{new Date(step.timestamp).toLocaleTimeString()}</span>
                                </div>
                                <p className="text-slate-500 text-[10px] italic">"{step.description}" ({step.location})</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2 pt-1 font-semibold">
                        <a
                          href={`/api/shipping/labels/${selectedOrderShipment.trackingAwb}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 text-center bg-slate-100 border border-slate-250 text-slate-800 hover:bg-slate-200 transition px-2.5 py-1.5 rounded text-[10px] uppercase"
                        >
                          📄 Open label PDF
                        </a>
                      </div>

                      {/* Simulation tools */}
                      <div className="space-y-2 pt-2 border-t border-slate-150">
                        <p className="text-[10px] text-slate-500 font-bold uppercase text-center">Simulate Carrier Transit Scans</p>
                        <div className="grid grid-cols-2 gap-1.5 text-xs">
                          {[
                            { status: 'Shipped', label: 'Shipped Dispatch', loc: 'Delhi Cargo Airport', desc: 'Package leaves Ladies Corner warehouse.' },
                            { status: 'Out for delivery', label: 'Out For Delivery', loc: 'Local Hub', desc: 'Saree shipment is out with our last-mile delivery partner.' },
                            { status: 'Delivered', label: 'Delivered Lock', loc: 'Doorstep', desc: 'Parcel handed over to customer with OTP verified.' },
                            { status: 'Failed delivery', label: 'Failed Delivery', loc: 'Doorstep', desc: 'Customer unreachable, retrying scan tomorrow.' }
                          ].map((scan) => (
                            <button
                              key={scan.status}
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await fetch(`/api/admin/shipments/${selectedOrderShipment.id}/simulate-scan`, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                      status: scan.status,
                                      location: scan.loc,
                                      description: scan.desc
                                    })
                                  });
                                  if (res.ok) {
                                    alert(`Logged Carrier Scan: ${scan.status}`);
                                    loadSelectedOrderLogistics(selectedOrder.id);
                                    fetchOrders();
                                  }
                                } catch (err) {
                                  console.error(err);
                                }
                              }}
                              className="bg-white border border-slate-250 text-slate-700 hover:text-slate-900 hover:bg-slate-50 p-1.5 text-[9px] uppercase font-bold text-center rounded transition cursor-pointer"
                            >
                              {scan.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-natural-border h-[400px] flex flex-col items-center justify-center p-6 text-center text-natural-secondary shadow-sm">
                <FileText className="mb-2 text-natural-secondary" size={32} />
                <p className="text-sm font-medium text-natural-primary">Select an invoice row</p>
                <p className="text-xs text-natural-secondary mt-1">Review items purchased, billing components, address mappings and process secure refunds instantly.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: BOUTIQUE POS CASHIER & ONLINE SIMULATOR */}
      {activeTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            
            {/* SWITCH: POS VS ONLINE CLIENT SIMULATOR */}
            <div className="bg-white p-3 rounded-xl border border-natural-border flex gap-2">
              <button
                type="button"
                onClick={() => { setCheckoutMode('POS'); setPosError(null); setPosSuccess(null); }}
                className={cn(
                  "flex-1 py-2 rounded text-xs font-bold uppercase tracking-wider transition-all",
                  checkoutMode === 'POS' 
                    ? "bg-[#312a25] text-white shadow" 
                    : "bg-natural-bg/60 text-natural-secondary hover:bg-natural-sidebar"
                )}
              >
                In-Store Invoice Billing POS
              </button>
              <button
                type="button"
                onClick={() => { setCheckoutMode('ONLINE_SIMULATOR'); setPosError(null); setPosSuccess(null); }}
                className={cn(
                  "flex-1 py-2 rounded text-xs font-bold uppercase tracking-wider transition-all",
                  checkoutMode === 'ONLINE_SIMULATOR' 
                    ? "bg-[#312a25] text-white shadow" 
                    : "bg-natural-bg/60 text-natural-secondary hover:bg-natural-sidebar"
                )}
              >
                Simulated Customer Online Storefront
              </button>
            </div>

            {/* BARCODE SCANNER AND MOCK INPUTS */}
            <div className="bg-white p-4 rounded-xl border border-natural-border flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-natural-secondary" size={14} />
                <input
                  type="text"
                  placeholder="Scan SKU barcode and hit enter..."
                  value={posSearch}
                  onChange={(e) => setPosSearch(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') handlePOSBarcodeScan();
                  }}
                  className="w-full bg-natural-sidebar border border-natural-border rounded-lg pl-9 pr-4 py-2 text-xs focus:ring-1 focus:ring-natural-primary focus:outline-none"
                />
              </div>
              <button
                onClick={handlePOSBarcodeScan}
                className="bg-[#D6CFCA] text-[#312a25] px-4 py-2 border border-natural-border rounded-lg text-xs font-bold hover:bg-natural-hover transition-all flex items-center justify-center gap-1.5"
              >
                <QrCode size={14} />
                <span>Barcode Scan</span>
              </button>
            </div>

            {posError && (
              <div className="p-3 bg-red-50 text-red-700 font-medium text-xs rounded-lg border border-red-200 flex items-center gap-2">
                <AlertTriangle size={14} className="shrink-0" />
                <span>{posError}</span>
              </div>
            )}

            {posSuccess && (
              <div className="p-4 bg-green-50 text-green-700 font-semibold text-xs rounded-lg border border-green-200 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-sm">
                <span>{posSuccess}</span>
                <button 
                  onClick={handlePOSSuccessClear}
                  className="bg-green-700 text-white px-3 py-1.5 rounded uppercase font-bold text-[10px]"
                >
                  Reset Billing screen
                </button>
              </div>
            )}

            {/* CATALOG PRODUCTS SHELF */}
            <div className="bg-white rounded-xl border border-natural-border p-6 space-y-4 shadow-sm">
              <div className="flex justify-between items-center border-b border-natural-border pb-3">
                <h3 className="font-serif italic font-semibold text-natural-primary text-base">Boutique active Shelf Catalog</h3>
                <span className="text-[10px] font-bold text-natural-secondary uppercase tracking-widest">{posCatalog.length} active SKUs inside</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[460px] overflow-y-auto pr-1">
                {posCatalog.map((prod) => (
                  <div key={prod.id} className="border border-natural-border rounded-lg p-3 space-y-2 bg-natural-bg/10 hover:border-natural-primary/30 transition-all">
                    <p className="text-xs font-bold text-natural-primary line-clamp-1">{prod.name}</p>
                    <div className="space-y-1">
                      {prod.variants?.map((v) => (
                        <div 
                          key={v.id} 
                          onClick={() => handleAddToPOSCart(prod, v)}
                          className={cn(
                            "flex justify-between items-center text-[11px] p-2 rounded cursor-pointer transition-all",
                            v.stock < 1 
                              ? "bg-red-50/55 text-red-400 cursor-not-allowed border border-red-100" 
                              : "bg-natural-sidebar hover:bg-[#D6CFCA]/30 text-natural-primary border border-natural-border/30"
                          )}
                        >
                          <div className="pr-2">
                            <span className="font-bold text-natural-primary">{v.name || `${v.shade || ''} ${v.size || ''}`.trim() || 'Default'}</span>
                            <span className="text-natural-secondary block text-[9px] font-mono mt-0.5">Barcode: {v.barcode || 'N/A'}</span>
                          </div>
                          <div className="text-right font-mono shrink-0">
                            <span className="font-bold block text-natural-primary">₹{parseFloat(v.price).toLocaleString()}</span>
                            <span className={cn(
                              "block text-[9px] font-bold uppercase",
                              v.stock < 10 ? "text-natural-accent animate-pulse" : "text-natural-secondary"
                            )}>
                              Stock: {v.stock}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* POS BILLING / INTERACTIVE SIMULATOR PANEL */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-natural-border p-6 space-y-6 sticky top-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-natural-border pb-3">
                <h3 className="font-serif italic font-bold text-natural-primary text-base">
                  {checkoutMode === 'POS' ? 'Boutique Store POS Cart' : 'Online Store Checkout'}
                </h3>
                {posCart.length > 0 && (
                  <button 
                    onClick={() => {
                      confirmDelete(
                        "Clear Current Cashier POS Cart?",
                        "Are you sure you want to discard all design items currently loaded in this cashier checkout cart? This will clear the billing summary.",
                        () => {
                          setPosCart([]);
                          setAppliedCoupon('');
                        },
                        "Yes, Clear Cart",
                        "Keep Items"
                      );
                    }}
                    className="text-natural-accent font-semibold text-xs hover:underline flex items-center gap-1 cursor-pointer focus:outline-none"
                  >
                    <Trash2 size={12} />
                    <span>Clear Cart</span>
                  </button>
                )}
              </div>

              {posCart.length === 0 ? (
                <div className="h-44 flex flex-col items-center justify-center text-center text-natural-secondary p-4">
                  <Package size={24} className="mb-2 text-natural-secondary" />
                  <p className="text-xs">Cart is empty.</p>
                  <p className="text-[10px] text-natural-secondary mt-1">Tap variant list cells or scan barcodes to begin instant billing computations.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
                  {posCart.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs border-b border-natural-border/40 pb-2">
                      <div className="max-w-[45%] min-w-0">
                        <p className="font-bold text-natural-primary truncate">{item.productName}</p>
                        <p className="text-[10px] text-natural-secondary truncate">Size: {item.variantName}</p>
                        <p className="text-[9px] font-mono text-natural-secondary">SKU: {item.sku}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => updatePOSCartQuantity(idx, -1)}
                          className="w-5 h-5 bg-natural-sidebar rounded flex items-center justify-center text-natural-primary hover:bg-natural-hover"
                        >
                          <Minus size={10} />
                        </button>
                        <span className="w-6 text-center font-mono font-bold text-xs">{item.quantity}</span>
                        <button 
                          onClick={() => updatePOSCartQuantity(idx, 1)}
                          className="w-5 h-5 bg-natural-sidebar rounded flex items-center justify-center text-natural-primary hover:bg-natural-hover"
                        >
                          <Plus size={10} />
                        </button>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <p className="font-bold text-natural-primary">₹{(item.price * item.quantity).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 5A. STANDARD OFFLINE POS BILLING DRAWER INPUTS */}
              {checkoutMode === 'POS' && posCart.length > 0 && (
                <div className="space-y-4">
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs uppercase tracking-wider font-bold text-natural-secondary">Cashier Record Walk-in</h4>
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="Client Name"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full bg-natural-sidebar border border-natural-border rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-natural-primary focus:outline-none"
                      />
                      <input
                        type="email"
                        placeholder="Customer Email (Digital Receipt)"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full bg-natural-sidebar border border-natural-border rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-natural-primary focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('Cash')}
                          className={cn(
                            "flex-1 text-xs py-1.5 border rounded-lg font-bold uppercase transition",
                            paymentMethod === 'Cash' 
                              ? "bg-[#312a25] text-white border-[#312a25]" 
                              : "bg-white text-natural-secondary border-natural-border hover:bg-natural-sidebar"
                          )}
                        >
                          Cash Drawer
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('UPI')}
                          className={cn(
                            "flex-1 text-xs py-1.5 border rounded-lg font-bold uppercase transition",
                            paymentMethod === 'UPI' 
                              ? "bg-[#312a25] text-white border-[#312a25]" 
                              : "bg-white text-natural-secondary border-natural-border hover:bg-natural-sidebar"
                          )}
                        >
                          UPI QR Scan
                        </button>
                      </div>

                      {paymentMethod === 'UPI' && (
                        <div className="bg-emerald-50/50 border border-emerald-200/60 p-4 rounded-xl text-center space-y-3 mt-3 animate-fade-in font-sans">
                          <p className="font-extrabold uppercase tracking-widest text-[9px] text-emerald-800 tracking-widest uppercase">Scan UPI QR to Collect</p>
                          {(() => {
                            const totals = calculateCartTotals();
                            const upiData = `upi://pay?pa=ladiescorner@ybl&pn=LadiesCorner&am=${totals.total}&cu=INR`;
                            return (
                              <>
                                <div className="relative mx-auto w-36 h-36 bg-white border-2 border-emerald-200 p-2 rounded-lg flex items-center justify-center overflow-hidden">
                                  {/* Laser Scan beam scanning animation */}
                                  <div className="absolute left-0 right-0 h-[3px] bg-emerald-500 top-0 animate-scanner-scan shadow-[0_0_10px_#10b981]"></div>
                                  <img 
                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(upiData)}`}
                                    alt="UPI QR Code"
                                    className="w-full h-full object-contain"
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                                <div className="text-[10px] text-emerald-900 font-medium">
                                  <p>Grand Total: <span className="font-bold">₹{totals.total.toLocaleString()}</span></p>
                                  <span className="text-[9px] uppercase tracking-wider text-emerald-600 font-extrabold block mt-1 animate-pulse">🔴 Scanner Active / Waiting for payment</span>
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#FAF8F6] p-4 rounded-lg space-y-2 text-xs border border-natural-border">
                    {(() => {
                      const totals = calculateCartTotals();
                      return (
                        <>
                          {totals.hasPreorder && (
                            <div className="bg-amber-50/70 text-amber-900 border border-amber-200 p-3 rounded-xl text-[10px] space-y-1 font-sans mb-2">
                              <p className="font-extrabold uppercase tracking-widest text-[#B98A72]">⚠️ Pre-Order Booking Mode Active</p>
                              <p className="leading-relaxed">Your cart contains out-of-stock items requiring a <strong>20% partial advance booking deposit</strong> via UPI QR to secure reservations.</p>
                            </div>
                          )}
                          <div className="flex justify-between text-natural-secondary">
                            <span>POS Subtotal {totals.hasPreorder ? '(With Partial Deposits)' : ''}</span>
                            <span className="font-mono">₹{totals.subtotal.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-natural-secondary">
                            <span>In-Outlet GST (18%)</span>
                            <span className="font-mono">₹{totals.tax.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between font-bold text-natural-primary pt-2 border-t border-natural-border">
                            <span>Grand Total Payable</span>
                            <span className="font-mono text-base text-natural-primary">₹{totals.total.toLocaleString()}</span>
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  <button
                    type="button"
                    onClick={handlePOSCheckout}
                    disabled={loading || posCart.length === 0}
                    className="w-full bg-natural-primary text-white py-2.5 rounded-lg text-xs font-semibold hover:opacity-95 transition-all disabled:opacity-40 shadow-sm"
                  >
                    {loading ? 'Committing walk-in Order...' : 'Print Tax Invoice & complete Sale'}
                  </button>
                </div>
              )}

              {/* 5B. SIMULATED ONLINE STOREFRONT & ADDRESS INTEGRATION */}
              {checkoutMode === 'ONLINE_SIMULATOR' && posCart.length > 0 && (
                <div className="space-y-4">
                  {/* Address Selection with Saves capabilities */}
                  <div className="pt-2 border-t border-natural-border space-y-3">
                    <div className="flex justify-between items-center">
                      <h4 className="text-xs uppercase tracking-wider font-bold text-natural-secondary">Saved Shipping Address</h4>
                      <button
                        type="button"
                        onClick={() => setShowAddressForm(!showAddressForm)}
                        className="text-[9px] uppercase hover:underline leading-none flex items-center gap-1 font-bold text-natural-primary"
                      >
                        {showAddressForm ? 'Cancel Form' : '+ Save Address'}
                      </button>
                    </div>

                    {showAddressForm ? (
                      <form onSubmit={handleCreateNewAddress} className="p-3 bg-natural-sidebar/60 border border-natural-border rounded-lg space-y-2 text-xs">
                        <input
                          type="text"
                          required
                          placeholder="Contact Name"
                          value={newAddrName}
                          onChange={(e) => setNewAddrName(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded px-2 py-1 text-xs"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Phone Number"
                          value={newAddrPhone}
                          onChange={(e) => setNewAddrPhone(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded px-2 py-1 text-xs"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Address street details"
                          value={newAddrLine}
                          onChange={(e) => setNewAddrLine(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded px-2 py-1 text-xs"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="City"
                            value={newAddrCity}
                            onChange={(e) => setNewAddrCity(e.target.value)}
                            className="w-1/2 bg-white border border-natural-border rounded px-2 py-1 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="State"
                            value={newAddrState}
                            onChange={(e) => setNewAddrState(e.target.value)}
                            className="w-1/2 bg-white border border-natural-border rounded px-2 py-1 text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="Serviceable Pincode"
                          value={newAddrPincode}
                          onChange={(e) => setNewAddrPincode(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded px-2 py-1 text-xs focus:font-mono"
                        />
                        <input
                          type="text"
                          placeholder="Delivery instructions (notes)"
                          value={newAddrNotes}
                          onChange={(e) => setNewAddrNotes(e.target.value)}
                          className="w-full bg-white border border-natural-border rounded px-2 py-1 text-xs"
                        />
                        <button
                          type="submit"
                          className="bg-natural-primary text-white font-bold uppercase tracking-wider text-[9px] w-full py-1.5 rounded transition hover:opacity-90"
                        >
                          Register location
                        </button>
                      </form>
                    ) : userAddresses.length === 0 ? (
                      <div className="p-3 bg-red-50 text-red-700 text-[10px] rounded border border-red-100 italic">
                        No saved locations. Click "+ Save Address" above to seed a serviceable destination!
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                        {userAddresses.map((addr) => (
                          <div
                            key={addr.id}
                            onClick={() => {
                              setSelectedAddressId(addr.id);
                              setSelectedPincode(addr.pincode);
                            }}
                            className={cn(
                              "p-2.5 rounded-lg border text-[11px] cursor-pointer transition-all relative flex flex-col gap-1.5",
                              selectedAddressId === addr.id 
                                ? "bg-white border-natural-primary shadow-sm" 
                                : "bg-natural-sidebar/40 border-natural-border text-natural-secondary"
                            )}
                          >
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-natural-primary">{addr.name} - {addr.phone}</span>
                              <button 
                                onClick={(e) => handleDeleteAddress(addr.id, e)} 
                                className="text-natural-accent hover:opacity-80 pr-1 text-[9px] font-bold uppercase"
                              >
                                Delete
                              </button>
                            </div>
                            <p className="line-clamp-2 text-[10px] font-medium">{addr.addressLine}, {addr.city}, {addr.state} - <span className="font-mono font-bold text-natural-primary">{addr.pincode}</span></p>
                            {addr.deliveryNotes && (
                              <p className="text-[9px] text-[#A69B92] italic">Notes: {addr.deliveryNotes}</p>
                            )}
                            {addr.isDefault && (
                              <span className="text-[8px] bg-[#D6CFCA] text-natural-primary font-bold px-1 py-0.2 rounded w-fit uppercase">Default</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Coupon management codes inline */}
                  <div className="space-y-2.5 pt-2 border-t border-natural-border">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-natural-secondary uppercase tracking-wider">Campaign Coupon Codes:</span>
                      {appliedCoupon && (
                        <button
                          onClick={() => setAppliedCoupon('')}
                          className="text-[9px] text-natural-accent uppercase hover:underline font-bold"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between bg-green-50 border border-green-200 text-green-800 text-xs py-1.5 px-3 rounded font-bold">
                        <span className="flex items-center gap-1.5"><Tag size={12} /> appliedCoupon "{appliedCoupon}"</span>
                        <span className="text-[9px] uppercase bg-green-200 px-1 py-0.5 rounded">Active</span>
                      </div>
                    ) : (
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="e.g. SAVE20, DIWALI10"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          className="flex-1 bg-natural-sidebar border border-natural-border rounded-lg text-xs px-2.5 py-1.5 uppercase font-mono"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          className="bg-[#312a25] text-white px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider shrink-0"
                        >
                          Apply
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Payment selection modes */}
                  <div className="space-y-1.5 pt-2 border-t border-natural-border">
                    <span className="text-xs font-bold text-natural-secondary uppercase tracking-wider">Gateway options</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSimulatorPaymentMethod('Razorpay')}
                        className={cn(
                          "flex-1 text-xs py-2 border rounded-lg font-bold uppercase transition",
                          simulatorPaymentMethod === 'Razorpay' 
                            ? "bg-[#312a25] text-white border-[#312a25]" 
                            : "bg-white text-natural-secondary border-natural-border hover:bg-natural-sidebar"
                        )}
                      >
                        Razorpay API
                      </button>
                      <button
                        type="button"
                        onClick={() => setSimulatorPaymentMethod('COD')}
                        className={cn(
                          "flex-1 text-xs py-2 border rounded-lg font-bold uppercase transition",
                          simulatorPaymentMethod === 'COD' 
                            ? "bg-[#312a25] text-white border-[#312a25]" 
                            : "bg-white text-natural-secondary border-natural-border hover:bg-natural-sidebar"
                        )}
                      >
                        Cash on Delivery
                      </button>
                    </div>
                  </div>

                  {/* Real-time calculated invoice */}
                  {isCalculating ? (
                    <div className="p-4 bg-[#FAF8F6] rounded-lg border border-natural-border flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-natural-primary border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs text-natural-secondary">Calculating Taxes & GST (18%)...</span>
                    </div>
                  ) : serverCalculation ? (
                    <div className="bg-[#FAF8F6] p-4 rounded-lg space-y-2 text-xs border border-natural-border shadow-inner">
                      <div className="flex justify-between text-natural-secondary">
                        <span>Items Subtotal</span>
                        <span className="font-mono font-bold">₹{serverCalculation.subtotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-natural-secondary">
                        <span>Combined CGST & SGST (18%)</span>
                        <span className="font-mono">₹{serverCalculation.gstAmount.toLocaleString()}</span>
                      </div>
                      {serverCalculation.deliveryCharge === 0 ? (
                        <div className="flex justify-between text-green-600 font-semibold">
                          <span>Shipping Rate</span>
                          <span>FREE SHIPPING</span>
                        </div>
                      ) : (
                        <div className="flex justify-between text-natural-secondary">
                          <span>Shipping Rate</span>
                          <span className="font-mono font-bold">₹{serverCalculation.deliveryCharge}</span>
                        </div>
                      )}
                      {serverCalculation.codFee > 0 && (
                        <div className="flex justify-between text-natural-secondary">
                          <span>COD Processing surcharge</span>
                          <span className="font-mono">₹{serverCalculation.codFee}</span>
                        </div>
                      )}
                      {serverCalculation.discount > 0 && (
                        <div className="flex justify-between text-natural-accent font-bold">
                          <span>Promo Coupon Discount</span>
                          <span className="font-mono">-₹{serverCalculation.discount}</span>
                        </div>
                      )}
                      
                      <div className="flex justify-between font-bold text-natural-primary pt-2 border-t border-natural-border">
                        <span>Final Invoice Amount</span>
                        <span className="font-mono text-base text-natural-primary">₹{serverCalculation.total.toLocaleString()}</span>
                      </div>
                    </div>
                  ) : null}

                  {/* Trigger Online PlaceOrder Button */}
                  <button
                    type="button"
                    onClick={handleOnlineCheckoutSimulatorInit}
                    disabled={loading || isCalculating || posCart.length === 0}
                    className="w-full bg-natural-primary text-white py-2.5 rounded-lg text-xs font-semibold hover:opacity-95 transition-all disabled:opacity-45 shadow-sm"
                  >
                    {loading ? 'Initializing gateway orders...' : simulatorPaymentMethod === 'COD' ? 'Submit Cash Placement Order' : 'Authorize Gateways checkout'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: CAMPAIGN COUPONS & SERVICES PINCODES */}
      {activeTab === 'catalog-rules' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* COUPON REGISTRY MGR */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-natural-border space-y-4 shadow-sm">
              <h3 className="font-serif italic font-bold text-natural-primary text-base flex items-center gap-1.5">
                <Tag size={18} className="text-natural-primary" />
                <span>Active Coupon Campaigns Registry</span>
              </h3>
              
              <form onSubmit={handleCreateCoupon} className="p-4 bg-natural-sidebar/50 rounded-lg space-y-3 border border-natural-border text-xs">
                <span className="text-[10px] font-bold text-natural-secondary uppercase tracking-widest block">Create New Coupon</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="COUPON_CODE (e.g., FESTIVE15)"
                    value={newCouponId}
                    onChange={(e) => setNewCouponId(e.target.value)}
                    className="bg-white border border-natural-border rounded px-2 py-1.5 font-mono"
                  />
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as any)}
                    className="bg-white border border-natural-border rounded px-2 py-1.5"
                  >
                    <option value="percentage">Percentage (%) discount</option>
                    <option value="flat">Flat Price (₹) reduction</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    required
                    placeholder="Discount Value (e.g., 20)"
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(e.target.value)}
                    className="bg-white border border-natural-border rounded px-2 py-1.5"
                  />
                  <input
                    type="number"
                    placeholder="Min Order Value (e.g., 1000)"
                    value={newCouponMinOrder}
                    onChange={(e) => setNewCouponMinOrder(e.target.value)}
                    className="bg-white border border-natural-border rounded px-2 py-1.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    placeholder="Expiry Date"
                    value={newCouponExpiry}
                    onChange={(e) => setNewCouponExpiry(e.target.value)}
                    className="bg-white border border-natural-border rounded px-2 py-1.5 text-natural-secondary"
                  />
                  <input
                    type="number"
                    placeholder="Usage Threshold Limit"
                    value={newCouponLimit}
                    onChange={(e) => setNewCouponLimit(e.target.value)}
                    className="bg-white border border-natural-border rounded px-2 py-1.5"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-natural-primary text-white font-bold uppercase tracking-wider py-2 w-full rounded text-[10px] hover:opacity-90"
                >
                  Register Coupon Code
                </button>
              </form>

              {/* Coupons Registry List */}
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {couponsList.length === 0 ? (
                  <p className="text-xs text-natural-secondary italic text-center p-6 border rounded border-dashed">No campaigns recorded yet</p>
                ) : (
                  couponsList.map((cp) => (
                    <div key={cp.id} className="p-3 rounded border border-natural-border text-xs flex justify-between items-center bg-natural-bg/10">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-natural-primary text-xs bg-white border px-2 py-0.5 rounded shadow-sm">{cp.id}</span>
                          <span className="text-[10px] text-natural-secondary uppercase font-bold">
                            {cp.type === 'percentage' ? `${cp.value}% Off` : `₹${cp.value} Off`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-natural-secondary mt-1.5 font-semibold">
                          <span>Min Buy: ₹{cp.minOrderValue || 0}</span>
                          <span>&bull;</span>
                          <span>Used Count: {cp.usedCount || 0} / {cp.usageLimit || 'unlimited'}</span>
                        </div>
                        {cp.expiryDate && (
                          <div className="text-[9px] text-natural-accent font-semibold mt-1">Expiry Date: {new Date(cp.expiryDate).toLocaleDateString()}</div>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteCoupon(cp.id)}
                        className="text-natural-accent hover:opacity-80 font-bold uppercase text-[10px] pr-2"
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* DELIVERABLE PINCODE MGR */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-natural-border space-y-4 shadow-sm">
              <h3 className="font-serif italic font-bold text-natural-primary text-base flex items-center gap-1.5">
                <Map size={18} className="text-natural-primary" />
                <span>Serviceable Postal Circles</span>
              </h3>

              <form onSubmit={handleCreatePincode} className="p-4 bg-natural-sidebar/50 rounded-lg space-y-3 border border-natural-border text-xs">
                <span className="text-[10px] font-bold text-natural-secondary uppercase tracking-widest block">Configure Pincode Coverage</span>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Pincode ID (e.g. 560001)"
                    value={newPincodeId}
                    onChange={(e) => setNewPincodeId(e.target.value)}
                    className="bg-white border border-natural-border rounded px-2 py-1.5 font-mono"
                  />
                  <input
                    type="text"
                    placeholder="City Name"
                    value={newPincodeCity}
                    onChange={(e) => setNewPincodeCity(e.target.value)}
                    className="bg-white border border-natural-border rounded px-2 py-1.5"
                  />
                  <input
                    type="text"
                    placeholder="State Code"
                    value={newPincodeState}
                    onChange={(e) => setNewPincodeState(e.target.value)}
                    className="bg-white border border-natural-border rounded px-2 py-1.5"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-3 p-1">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={newPincodeDeliverable}
                      onChange={(e) => setNewPincodeDeliverable(e.target.checked)}
                      className="rounded text-natural-primary focus:ring-natural-primary focus:ring-1 border-natural-border"
                    />
                    <span>Active for Shipping</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={newPincodeCod}
                      onChange={(e) => setNewPincodeCod(e.target.checked)}
                      className="rounded text-natural-primary focus:ring-natural-primary focus:ring-1 border-natural-border"
                    />
                    <span>COD Available</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-natural-secondary block mb-1">COD Processing Fee (₹):</label>
                    <input
                      type="number"
                      value={newPincodeCodFee}
                      onChange={(e) => setNewPincodeCodFee(e.target.value)}
                      className="bg-white border border-natural-border rounded px-2 py-1.5 w-full font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-natural-secondary block mb-1">Delivery Charge (₹):</label>
                    <input
                      type="number"
                      value={newPincodeDelCharge}
                      onChange={(e) => setNewPincodeDelCharge(e.target.value)}
                      className="bg-white border border-natural-border rounded px-2 py-1.5 w-full font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="bg-natural-primary text-white font-bold uppercase tracking-wider py-2 w-full rounded text-[10px] hover:opacity-90"
                >
                  Configure Circle Setup
                </button>
              </form>

              {/* Pincodes map registry list */}
              <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                {pincodesList.map((pc) => (
                  <div key={pc.id} className="p-3 rounded border border-natural-border text-xs flex justify-between items-center bg-natural-sidebar/10">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-natural-primary bg-white border px-2 py-0.5 rounded">{pc.id}</span>
                        <span className="font-semibold text-natural-primary">{pc.city}, {pc.state}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[10px] text-natural-secondary mt-1.5">
                        <span className={pc.deliverable ? "text-green-700 font-bold" : "text-stone-400"}>
                          {pc.deliverable ? 'Deliverable' : 'Suspended'}
                        </span>
                        <span>&bull;</span>
                        <span className={pc.codAvailable ? "text-green-700 font-bold" : "text-stone-400"}>
                          {pc.codAvailable ? `COD (₹${pc.codFee || 0} surcharge)` : 'Prepaid Only'}
                        </span>
                        <span>&bull;</span>
                        <span>Dev Rate: ₹{pc.deliveryCharge || 0}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeletePincode(pc.id)}
                      className="text-natural-accent font-bold uppercase text-[10px]"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: INVENTORY LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-xl border border-natural-border p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-serif italic font-bold text-natural-primary text-base">Instant Sync Inventory Logs</h3>
            <button
              onClick={fetchLogsAndNotifications}
              className="flex items-center gap-1 bg-natural-sidebar text-natural-primary border border-natural-border font-medium text-xs px-3 py-1.5 rounded-lg hover:bg-natural-hover transition-all"
            >
              <RefreshCcw size={12} />
              <span>Refresh Logs</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-natural-border text-natural-secondary font-medium uppercase tracking-widest text-[9px]">
                  <th className="py-3">Timestamp</th>
                  <th className="py-3">Log ID</th>
                  <th className="py-3">Reference ID</th>
                  <th className="py-3">Adjustment Type</th>
                  <th className="py-3 font-semibold">SKU Details</th>
                  <th className="py-3 text-right">Adjustment Quantity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-natural-border">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-natural-secondary font-serif italic">
                      No stock sync logs generated yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log, idx) => (
                    <tr key={idx} className="hover:bg-natural-sidebar/30 transition-all group">
                      <td className="py-3 text-natural-secondary font-mono pl-4 border-l-2 border-transparent group-hover:border-natural-primary transition-all">{new Date(log.createdAt).toLocaleString()}</td>
                      <td className="py-3 text-natural-primary font-mono font-bold">{log.id}</td>
                      <td className="py-3 font-mono text-natural-primary">{log.referenceId}</td>
                      <td className="py-3">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full font-bold text-[9px] uppercase border",
                          log.type === 'online_sale' ? "bg-teal-50 text-teal-700 border border-teal-200" :
                          log.type === 'offline_sale' ? "bg-purple-50 text-purple-700 border-purple-200" :
                          log.type === 'refund_restock' ? "bg-green-50 text-green-700 border-green-200" :
                          "bg-amber-50 text-amber-700 border-amber-200"
                        )}>
                          {log.type.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 text-natural-primary font-bold">
                        SKU: <span className="font-mono text-natural-secondary font-medium">{log.sku || 'N/A'}</span>
                      </td>
                      <td className={cn(
                        "py-3 text-right font-mono font-bold text-sm",
                        log.quantityChanged < 0 ? "text-natural-accent" : "text-green-700"
                      )}>
                        {log.quantityChanged > 0 ? `+${log.quantityChanged}` : log.quantityChanged}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: ALERTS NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-xl border border-natural-border p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-natural-border pb-3">
            <h3 className="font-serif italic font-bold text-natural-primary text-base">Live Alert Notification Feeds</h3>
            <span className="bg-natural-stat-bg text-natural-primary text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full font-bold">
              {notifications.filter(n => !n.read).length} Unread
            </span>
          </div>

          <div className="space-y-3">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-natural-secondary border rounded-lg border-dashed">
                <Bell size={24} className="mx-auto mb-2 text-natural-secondary" />
                <p className="text-xs italic">No notifications or stock warnings generated yet.</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div 
                  key={n.id} 
                  className={cn(
                    "p-4 rounded-xl border transition-all flex justify-between items-start gap-4",
                    n.read 
                      ? "bg-natural-bg/50 border-natural-border text-natural-secondary" 
                      : "bg-white border-natural-primary/30 shadow-sm text-natural-primary"
                  )}
                >
                  <div className="flex gap-3">
                    <span className="p-1.5 rounded-lg bg-natural-sidebar shrink-0 text-xs">
                      {n.type === 'stock_alert' ? '⚠️' : '🔔'}
                    </span>
                    <div className="text-xs">
                      <h4 className="font-bold flex items-center gap-2">
                        <span>{n.title}</span>
                        {!n.read && <span className="w-1.5 h-1.5 bg-natural-accent rounded-full animate-pulse" />}
                      </h4>
                      <p className="mt-1 text-natural-secondary font-medium">{n.message}</p>
                      <span className="text-[9px] text-natural-secondary block mt-1 font-mono">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                  {!n.read && (
                    <button
                      onClick={() => markNotificationRead(n.id)}
                      className="text-[10px] uppercase font-bold flex items-center gap-1 shrink-0 text-[#312a25] hover:text-natural-accent border border-natural-border rounded px-2 py-0.5"
                    >
                      <Check size={12} />
                      <span>Mark Read</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: RETURNS BUREAU */}
      {activeTab === 'returns' && (
        <div className="bg-white rounded-xl border border-natural-border p-6 space-y-4 shadow-sm animate-fade-in">
          <div className="border-b border-natural-border pb-3">
            <h3 className="font-serif italic font-bold text-natural-primary text-base">Returns Bureau</h3>
            <p className="text-xs text-natural-secondary mt-1">Review live buyer return requests, assign Reverse AWB Waybills, restock inventory items, and trigger payment gateway cash refunds.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-natural-border">
              <thead>
                <tr className="text-natural-secondary uppercase tracking-wider font-bold">
                  <th className="py-3">Return Spec</th>
                  <th className="py-3">Customer Details</th>
                  <th className="py-3">Item Count</th>
                  <th className="py-3">Refund Amount</th>
                  <th className="py-3">AWB tracking</th>
                  <th className="py-3">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-natural-border text-slate-705">
                {adminReturns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-natural-secondary">
                      No returned / refunded requests currently logged on server.
                    </td>
                  </tr>
                ) : (
                  adminReturns.map((item) => (
                    <tr key={item.id} className="py-2 hover:bg-natural-hover/50 group">
                      <td className="py-3.5 pl-4 border-l-2 border-transparent group-hover:border-natural-primary transition-all">
                        <p className="font-bold text-natural-primary">{item.id}</p>
                        <p className="text-[10px] text-natural-secondary">Order: {item.orderId}</p>
                        <p className="text-[10px] text-natural-secondary italic mt-1 bg-red-50 text-natural-accent p-1 rounded max-w-xs">"{item.reason}"</p>
                      </td>
                      <td className="py-3.5">
                        <p className="font-medium text-natural-primary">{item.userId.replace('user-', '')}</p>
                      </td>
                      <td className="py-3.5 font-bold font-mono">
                        {item.items?.length || 1}
                      </td>
                      <td className="py-3.5 font-bold font-mono text-natural-primary">
                        ₹{item.refundAmount}
                      </td>
                      <td className="py-3.5 font-mono font-medium text-natural-accent text-[11px]">
                        {item.trackingAwb || 'N/A'}
                      </td>
                      <td className="py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                          item.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                          item.status === 'Approved' ? 'bg-green-100 text-green-800' :
                          item.status === 'Refunded' ? 'bg-indigo-100 text-indigo-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        {item.status === 'Pending' ? (
                          <div className="space-y-2 max-w-xs ml-auto">
                            <input
                              type="text"
                              value={adminReturnNotes}
                              placeholder="Notes or approval description..."
                              onChange={e => setAdminReturnNotes(e.target.value)}
                              className="w-full bg-white border border-natural-border rounded px-2 py-0.5 text-[10px] focus:ring-1 focus:ring-natural-primary"
                            />
                            {returnsProcessingId === item.id ? (
                              <p className="text-[10px] text-natural-accent italic animate-pulse">Updating database...</p>
                            ) : (
                              <div className="flex gap-1 justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleProcessReturn(item.id, 'Approved', adminReturnNotes)}
                                  className="bg-green-700 text-white px-2 py-1 rounded text-[9px] uppercase font-bold hover:opacity-90 cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleProcessReturn(item.id, 'Refunded', adminReturnNotes)}
                                  className="bg-indigo-700 text-white px-2 py-1 rounded text-[9px] uppercase font-bold hover:opacity-90 cursor-pointer"
                                >
                                  Refund
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleProcessReturn(item.id, 'Rejected', adminReturnNotes)}
                                  className="bg-rose-700 text-white px-2 py-1 rounded text-[9px] uppercase font-bold hover:opacity-90 cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] text-natural-secondary italic">{item.adminComment || 'Successfully finalized'}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: DISPUTE COALITION SUPPORT TICKETS */}
      {activeTab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          {/* List panel */}
          <div className="lg:col-span-1 bg-white rounded-xl border border-natural-border p-5 space-y-4 shadow-sm">
            <h3 className="font-serif italic font-bold text-natural-primary text-base pb-2 border-b border-natural-border">dispute Tickets queue</h3>
            <div className="space-y-2.5 max-h-120 overflow-y-auto pr-1">
              {adminTickets.length === 0 ? (
                <p className="text-xs text-natural-secondary italic text-center py-6">No support tickets currently logged.</p>
              ) : (
                adminTickets.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSelectedTicket(t);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all text-xs space-y-1 block ${
                      selectedTicket?.id === t.id 
                        ? 'border-natural-primary bg-natural-sidebar shadow-xs' 
                        : 'border-natural-border bg-white hover:bg-natural-hover hover:border-natural-primary cursor-pointer'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-natural-primary font-serif font-medium">{t.id}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider ${
                        t.status === 'Open' ? 'bg-green-100 text-green-800' :
                        t.status === 'In Progress' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-150 text-slate-700'
                      }`}>
                        {t.status}
                      </span>
                    </div>
                    <p className="font-semibold text-neutral-800 limit-text-1">{t.subject}</p>
                    <p className="text-[9px] text-natural-secondary">{t.userName} - {t.department}</p>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Messages chat view */}
          <div className="lg:col-span-2">
            {selectedTicket ? (
              <div className="bg-white rounded-xl border border-natural-border p-6 space-y-5 shadow-sm">
                <div className="flex justify-between items-center border-b border-natural-border pb-3">
                  <div>
                    <span className="text-[9px] font-bold uppercase bg-natural-sidebar border px-2 py-0.5 rounded-full text-natural-primary mr-2">{selectedTicket.department}</span>
                    <h4 className="font-serif italic text-base font-bold text-natural-primary inline-block">{selectedTicket.subject}</h4>
                    <p className="text-[10px] text-natural-secondary mt-1">Client Contact email: <strong className="font-mono">{selectedTicket.userEmail}</strong></p>
                  </div>
                  
                  <div className="flex gap-2">
                    {['Open', 'In Progress', 'Resolved', 'Closed'].map(st => (
                      <button
                        key={st}
                        onClick={() => handleAdminTicketAction(selectedTicket.id, st as any, '')}
                        disabled={ticketStatusUpdating}
                        className={`px-2 py-1 text-[9px] font-bold uppercase tracking-wider rounded border cursor-pointer ${
                          selectedTicket.status === st 
                            ? 'bg-[#312a25] text-white border-[#312a25]' 
                            : 'bg-white text-natural-secondary border-natural-border hover:bg-natural-hover'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 max-h-80 overflow-y-auto bg-natural-bg/40 border border-natural-border rounded-xl p-4">
                  {selectedTicket.messages?.map((msg: any) => {
                    const isClient = msg.sender === 'customer';
                    return (
                      <div key={msg.id} className={`flex ${isClient ? 'justify-start' : 'justify-end'}`}>
                        <div className={`p-3 max-w-sm rounded-2xl text-xs space-y-1 ${
                          isClient 
                            ? 'bg-white text-natural-primary border border-natural-border rounded-bl-none' 
                            : 'bg-natural-primary text-white rounded-br-none'
                        }`}>
                          <p className="font-bold text-[9px] opacity-75">{msg.senderName}</p>
                          <p className="leading-relaxed">{msg.body}</p>
                          <span className="block text-[8px] opacity-60 text-right mt-1">
                            {new Date(msg.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!ticketReplyText) return;
                    handleAdminTicketAction(selectedTicket.id, selectedTicket.status, ticketReplyText);
                  }}
                  className="space-y-3 pt-2 text-xs"
                >
                  <label className="font-semibold text-natural-primary">Reply Back as Support Helpdesk *</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={ticketReplyText}
                      onChange={(e) => setTicketReplyText(e.target.value)}
                      placeholder="Type official reply back to client..."
                      className="flex-1 bg-white border border-natural-border rounded-xl px-4 py-2 text-slate-700 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="bg-natural-primary text-white px-5 rounded-xl uppercase font-bold text-xs cursor-pointer"
                    >
                      Send Message
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-natural-border h-full min-h-[300px] flex flex-col items-center justify-center p-6 text-center text-natural-secondary shadow-sm">
                <HelpCircle className="text-natural-secondary mb-2" size={32} />
                <p className="text-sm font-medium text-natural-primary">Select a helpdesk ticket row</p>
                <p className="text-xs text-natural-secondary mt-1">Select any customer support inquiries filed under Delivery logistics or fabrics to reply back in real-time chat conversations.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RAZORPAY GATEWAY CHECKOUT SIMULATOR DIALOG OVERLAY */}
      {pendingGatewayOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-natural-border shadow-2xl p-6 space-y-6">
            <div className="bg-[#FAF8F6] p-4 rounded-xl border border-natural-border space-y-2 text-center">
              <span className="text-[10px] uppercase tracking-widest bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded">Razorpay Gateway API (Sandbox)</span>
              <h4 className="font-serif italic text-lg font-bold text-natural-primary">Simulated Secure Payment Portal</h4>
              <p className="text-xs text-natural-secondary">Authenticating secure transaction for Order <strong>{pendingGatewayOrder.orderId}</strong></p>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between border-b border-natural-border pb-1.5 text-natural-secondary">
                <span>Authorized Key Vendor</span>
                <span className="font-mono font-medium">{pendingGatewayOrder.razorpayKeyId}</span>
              </div>
              <div className="flex justify-between border-b border-natural-border pb-1.5 text-natural-secondary">
                <span>Order reference ID</span>
                <span className="font-mono font-semibold text-natural-primary">{pendingGatewayOrder.orderId}</span>
              </div>
              <div className="flex justify-between border-b border-natural-border pb-1.5 text-natural-secondary">
                <span>Razorpay Gateway ID</span>
                <span className="font-mono font-semibold text-natural-primary">{pendingGatewayOrder.razorpayOrderId}</span>
              </div>
              <div className="flex justify-between pt-1 text-sm font-bold text-[#312a25]">
                <span>Total Amount Charged</span>
                <span className="font-mono text-base text-natural-primary">₹{pendingGatewayOrder.amount?.toLocaleString()}</span>
              </div>
            </div>

            <div className="space-y-2 text-center">
              <span className="text-[10px] text-natural-secondary uppercase font-bold text-center block mb-1">Stimulate Response Actions</span>
              
              {isGatewayInFlight ? (
                <div className="p-4 bg-natural-sidebar text-natural-primary font-bold text-xs italic animate-pulse">
                  Verifying Cryptographic signatures in server databases...
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => handleSimulateRazorpayResponse(true)}
                    className="w-full bg-green-700 text-white font-bold py-2 rounded text-xs uppercase hover:bg-green-800 shadow transition flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 size={13} />
                    <span>Authorize Payment Success (🟢 Deduct stock & log)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateRazorpayResponse(false)}
                    className="w-full bg-rose-600 text-white font-bold py-2 rounded text-xs uppercase hover:bg-rose-700 transition flex items-center justify-center gap-1.5"
                  >
                    <AlertCircle size={13} />
                    <span>Simulate Payment Abort/Failure (🔴 Pend Checkout)</span>
                  </button>
                </div>
              )}
            </div>

            <p className="text-[10px] text-natural-secondary text-center leading-relaxed">
              *Confirming authorization deducts real stock and creates invoices in real-time. Aborted payments can be retried using Failed Payment Recovery!
            </p>
          </div>
        </div>
      )}

      {/* CUSTOM REUSABLE DELETE CONFIRMATION MODAL OVERLAY */}
      {deleteConfirmation.isOpen && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center z-55 p-4 animate-fade-in">
          <div className="bg-[#FAF8F6] rounded-2xl max-w-sm w-full border-2 border-natural-border shadow-2xl p-6 space-y-5 transform transition-all scale-100">
            <div className="space-y-2 text-center">
              <div className="mx-auto w-10 h-10 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                <AlertTriangle size={20} />
              </div>
              <h4 className="font-serif italic text-base font-bold text-natural-primary">
                {deleteConfirmation.title || "Confirm Removal Request"}
              </h4>
              <p className="text-xs text-natural-secondary leading-relaxed font-sans px-2">
                {deleteConfirmation.description || "Are you absolute certain you want to delete this resource model document?"}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmation(prev => ({ ...prev, isOpen: false }))}
                className="flex-1 py-2 rounded-xl text-xs font-semibold uppercase bg-natural-sidebar text-natural-primary border border-natural-border hover:bg-natural-hover transition-all focus:outline-none cursor-pointer text-center"
              >
                {deleteConfirmation.cancelText || "Cancel Action"}
              </button>
              <button
                type="button"
                onClick={deleteConfirmation.onConfirm}
                className="flex-1 py-2 rounded-xl text-xs font-bold uppercase bg-red-700 text-white hover:bg-red-800 shadow transition-all focus:outline-none cursor-pointer text-center"
              >
                {deleteConfirmation.confirmText || "Confirm Erase"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
