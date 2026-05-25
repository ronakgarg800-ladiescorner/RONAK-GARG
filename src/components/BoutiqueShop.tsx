import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { collection, getDocs, onSnapshot } from 'firebase/firestore';
import { 
  Filter, 
  Sparkles, 
  Heart, 
  ShoppingBag, 
  Star, 
  Minus, 
  Plus, 
  X, 
  Check, 
  ShoppingBag as BagIcon,
  MapPin,
  Clock,
  ShieldCheck,
  CreditCard,
  Award,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ARBeautyTryOn } from './ARBeautyTryOn';
import { useAuth } from '../context/AuthContext';

interface HeroContent {
  mediaType: 'image' | 'video' | 'html' | 'empty';
  imageUrl: string;
  videoUrl: string;
  htmlContent: string;
  title: string;
  subtitle: string;
  primaryBtnText: string;
  primaryBtnLink: string;
  secondaryBtnText: string;
  secondaryBtnLink: string;
  slides?: Array<{ id: string; type: 'image' | 'video'; url: string }>;
}

interface BoutiqueShopProps {
  userId: string;
  userName: string;
  userEmail: string;
  addresses: any[];
  wishlistProductIds: string[];
  onToggleWishlist: (productId: string) => void;
  onOrderPlaced: () => void;
  onGoToOrders: () => void;
  isPartnerMode?: boolean;
  selectedCategory?: string;
  setSelectedCategory?: (category: string) => void;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  sortBy?: string;
  setSortBy?: (s: string) => void;
  selectedBrand?: string;
  setSelectedBrand?: (brand: string) => void;
  isAnonymous?: boolean;
}

export function BoutiqueShop({ 
  userId, 
  userName, 
  userEmail, 
  addresses = [], 
  wishlistProductIds = [], 
  onToggleWishlist, 
  onOrderPlaced,
  onGoToOrders,
  isPartnerMode = false,
  selectedCategory: propCategory,
  setSelectedCategory: propSetCategory,
  searchQuery: propSearchQuery,
  setSearchQuery: propSetSearchQuery,
  sortBy: propSortBy,
  setSortBy: propSetSortBy,
  selectedBrand: propSelectedBrand,
  setSelectedBrand: propSetSelectedBrand,
  isAnonymous = false
}: BoutiqueShopProps) {

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdmin } = useAuth();

  // Catalog State
  const visitRndSeed = useMemo(() => Math.random(), []);
  const [localCategory, setLocalCategory] = useState<string>('all');
  const selectedCategory = propCategory !== undefined ? propCategory : localCategory;
  const setSelectedCategory = propSetCategory !== undefined ? propSetCategory : setLocalCategory;
  const [selectedConcern, setSelectedConcern] = useState<string>('all');
  
  const [localSearchQuery, setLocalSearchQuery] = useState<string>('');
  const searchQuery = propSearchQuery !== undefined ? propSearchQuery : localSearchQuery;
  const setSearchQuery = propSetSearchQuery !== undefined ? propSetSearchQuery : setLocalSearchQuery;

  const [localSortBy, setLocalSortBy] = useState<string>('featured');
  const sortBy = propSortBy !== undefined ? propSortBy : localSortBy;
  const setSortBy = propSetSortBy !== undefined ? propSetSortBy : setLocalSortBy;

  const [localBrand, setLocalBrand] = useState<string>('all');
  const selectedBrand = propSelectedBrand !== undefined ? propSelectedBrand : localBrand;
  const setSelectedBrand = propSetSelectedBrand !== undefined ? propSetSelectedBrand : setLocalBrand;

  const [pincodeQuery, setPincodeQuery] = useState<string>('');
  const [pincodeMessage, setPincodeMessage] = useState<{ text: string, deliverable: boolean } | null>(null);

  // Loyalty, active Campaigns, Recommendations & Recently Viewed states
  const [userPointsBalance, setUserPointsBalance] = useState<number>(0);
  const [pointsToRedeem, setPointsToRedeem] = useState<number>(0);
  const [activeCampaigns, setActiveCampaigns] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<any[]>([]);
  const [dbProducts, setDbProducts] = useState<any[]>([]);

  // Hero Content State
  const [heroContent, setHeroContent] = useState<HeroContent>({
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
  });

  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  // Auto-transition loop for top-level red media showcase banner (triggers every 5 seconds)
  useEffect(() => {
    const activeSlides = (heroContent.slides && heroContent.slides.length > 0)
      ? heroContent.slides
      : [
          { id: 'default-1', type: 'image', url: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=1200' },
          { id: 'default-2', type: 'image', url: 'https://images.unsplash.com/photo-1522337365288-c7e37d7a5b6e?auto=format&fit=crop&q=80&w=1200' },
          { id: 'default-3', type: 'image', url: 'https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&q=80&w=1200' }
        ];

    if (activeSlides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % activeSlides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [heroContent.slides]);

  // AR Beauty State & Helper
  const [isArOpen, setIsArOpen] = useState(false);
  const [arCategory, setArCategory] = useState<'lipstick' | 'foundation' | 'blush' | 'eyeshadow' | 'eyeliner'>('lipstick');

  const getProductARCategory = (product: any): 'lipstick' | 'foundation' | 'blush' | 'eyeshadow' | 'eyeliner' => {
    const name = (product?.name || '').toLowerCase();
    const desc = (product?.description || '').toLowerCase();
    if (name.includes('lipstick') || name.includes('lip') || desc.includes('lipstick')) return 'lipstick';
    if (name.includes('foundation') || name.includes('base') || desc.includes('foundation')) return 'foundation';
    if (name.includes('blush') || name.includes('cheek') || desc.includes('blush')) return 'blush';
    if (name.includes('eyeshadow') || name.includes('shadow') || desc.includes('eyeshadow')) return 'eyeshadow';
    if (name.includes('eyeliner') || name.includes('liner') || desc.includes('eyeliner')) return 'eyeliner';
    return 'lipstick';
  };

  // Fetch loyalty balance, active campaign banners, recommendations, viewed histories & live products
  useEffect(() => {
    const fetchBoutiqueCrm = async () => {
      try {
        const pRes = await fetch(`/api/loyalty/${userId}`);
        if (pRes.ok) {
          const d = await pRes.json();
          setUserPointsBalance(d.pointsBalance || 0);
        }
        
        const cRes = await fetch('/api/campaigns/active');
        if (cRes.ok) {
          const d = await cRes.json();
          setActiveCampaigns(d.campaigns || []);
        }

        try {
          const hRes = await fetch('/api/hero-content');
          if (hRes.ok) {
            const hData = await hRes.json();
            if (hData && hData.mediaType) {
              setHeroContent(hData);
            }
          }
        } catch (hErr) {
          console.warn("Failed to load hero banner custom content:", hErr);
        }
        
        const rRes = await fetch(`/api/recommendations?userId=${userId}`);
        if (rRes.ok) {
          const d = await rRes.json();
          setRecommendations(d.recommendedProducts || []);
        }

        const rvRes = await fetch(`/api/recently-viewed?userId=${userId}`);
        if (rvRes.ok) {
          const d = await rvRes.json();
          setRecentlyViewed(d.recentlyViewed || []);
        }

        // Fetch live catalog products from Firestore immediately upon mounting
        loadProducts();
      } catch (err) {
        console.warn("CRM and live product loaders completed with warning/fallback:", err);
      }
    };
    
    fetchBoutiqueCrm();
  }, [userId]);

  // Rule 1 & Rule 2: Force direct API / Firestore queries to restore all active products from ladies_corner_db.json
  const loadProducts = async () => {
    try {
      let list: any[] = [];
      
      // Fetch from Express products API which runs directly off ladies_corner_db.json
      const pRes = await fetch('/api/products');
      if (pRes.ok) {
        list = await pRes.json();
      }
      
      // Fallback to client-side Firestore collection if Express API fails or is empty
      if ((!list || list.length === 0) && isFirebaseConfigured && db) {
        try {
          const querySnapshot = await getDocs(collection(db, 'products'));
          list = querySnapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
        } catch (e) {
          console.warn("Direct Firestore load failed:", e);
        }
      }

      // Filter out stuck Majirel entries
      const cleanList = (list || []).filter((p: any) => {
        const isMajirel = p.id.toLowerCase().includes('majirel') || 
                          p.id.toLowerCase().includes('emyb') || 
                          (p.name && (p.name.toLowerCase().includes('majirel') || p.name.toLowerCase().includes('emyb')));
        return !isMajirel;
      });

      // Show ACTIVE status products by default: "Ensure that every product with an "ACTIVE" status automatically renders on the homepage catalog layout by default so the main screen is never empty."
      const activeProducts = cleanList.filter((p: any) => {
        if (!p.status) return true; // Default to active if status is undefined in record
        return p.status.toLowerCase() === 'active';
      });

      const isSpecialTab = ['offers', 'top-shelf', 'for-you'].includes(selectedCategory.toLowerCase());
      if (selectedCategory === 'all' || isSpecialTab) {
        setDbProducts(activeProducts);
      } else {
        const filtered = activeProducts.filter((p: any) => {
          const prodCatId = (p.categoryId || '').toLowerCase();
          const prodMainCat = (p.mainCategory || '').toLowerCase();
          const prodCatName = (p.categoryName || '').toLowerCase();
          const selLower = selectedCategory.toLowerCase();
          return prodCatId === selLower || prodMainCat === selLower || prodCatName.includes(selLower);
        });
        setDbProducts(filtered);
      }
    } catch (fbErr) {
      console.log("Direct load products failed:", fbErr);
    }
  };

  // Dynamically re-trigger database query immediately whenever selectedCategory changes
  useEffect(() => {
    loadProducts();
  }, [selectedCategory]);

  // Real-time instant sync logic for storefront products
  useEffect(() => {
    if (isFirebaseConfigured && db) {
      const q = collection(db, 'products');
      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (snapshot.empty) {
          console.log("Real-time snapshot is empty, holding onto local persistent products.");
          return;
        }
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
        // Filter out stuck Majirel entries
        const cleanList = list.filter((p: any) => {
          const isMajirel = p.id.toLowerCase().includes('majirel') || 
                            p.id.toLowerCase().includes('emyb') || 
                            (p.name && (p.name.toLowerCase().includes('majirel') || p.name.toLowerCase().includes('emyb')));
          return !isMajirel;
        });

        const activeList = cleanList.filter((p: any) => {
          if (!p.status) return true;
          return p.status.toLowerCase() === 'active';
        });

        const isSpecialTab = ['offers', 'top-shelf', 'for-you'].includes(selectedCategory.toLowerCase());
        if (selectedCategory === 'all' || isSpecialTab) {
          setDbProducts(activeList);
        } else {
          const filtered = activeList.filter((p: any) => {
            const prodCatId = (p.categoryId || '').toLowerCase();
            const prodMainCat = (p.mainCategory || '').toLowerCase();
            const prodCatName = (p.categoryName || '').toLowerCase();
            const selLower = selectedCategory.toLowerCase();
            return prodCatId === selLower || prodMainCat === selLower || prodCatName.includes(selLower);
          });
          setDbProducts(filtered);
        }
      }, (error) => {
        console.warn("Real-time products snapshot failed, using fallback:", error);
      });
      return () => unsubscribe();
    }
  }, [selectedCategory, isFirebaseConfigured]);

  // Log product browsing views inside recentlyViewed collection
  const logProductView = async (productId: string) => {
    try {
      await fetch('/api/recently-viewed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, productId })
      });
      const rvRes = await fetch(`/api/recently-viewed?userId=${userId}`);
      if (rvRes.ok) {
        const d = await rvRes.json();
        setRecentlyViewed(d.recentlyViewed || []);
      }
    } catch (e) {
      console.warn("Log view error:", e);
    }
  };

  // Cart State (Persisted locally for reliability)
  const [cart, setCart] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem(`cart-${userId}`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Keep cart in sync with localStorage
  useEffect(() => {
    localStorage.setItem(`cart-${userId}`, JSON.stringify(cart));
  }, [cart, userId]);

  // Filter and Sort Logic
  const filteredProducts = useMemo(() => {
    // Only display dynamic products that are in the database (dbProducts)
    const mergedList: any[] = [];
    
    if (Array.isArray(dbProducts)) {
      dbProducts.forEach(dbProd => {
        if (!dbProd || !dbProd.id) return;

        const isHairColor = dbProd.categoryId?.toLowerCase() === 'parlor-products' || 
                            dbProd.categoryName?.toLowerCase() === 'hair color' || 
                            dbProd.name?.toLowerCase().includes('hair color') ||
                            dbProd.categoryId?.toLowerCase() === 'hair-color';

        if (isHairColor && Array.isArray(dbProd.variants) && dbProd.variants.length > 0) {
          // Separate all hair color shades that are in stock
          dbProd.variants.forEach((v: any) => {
            const stockNum = Number(v.stock) || 0;
            if (stockNum > 0) {
              const formatted = {
                id: `${dbProd.id}-${v.id}`,
                name: `${dbProd.name || 'Majirel Hair Color'} - ${v.name || v.shade || ('Shade ' + v.id)}`,
                brand: dbProd.brand || 'Loreal Professional',
                categoryId: 'hair-color', // Category should be hair color!
                categoryName: 'Hair Color',
                description: `${dbProd.description || ''} Specially presented as an individual, ready-to-dispatch shade. Stock code: ${v.sku || 'SKU-AUTHENTIC'}.`,
                rating: Number(dbProd.rating) || 4.8,
                reviewsCount: Number(dbProd.reviewsCount) || 42,
                images: [v.image || dbProd.images?.[0] || 'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&q=80&w=600'],
                tags: [...(dbProd.tags || []), 'In Stock', `Shade ${v.shade || ''}`, `Stock SKU: ${v.sku || ''}`],
                concern: dbProd.concern || 'Professional Hair',
                createdAt: dbProd.createdAt || '',
                variants: [{
                  id: v.id,
                  name: v.name || v.shade || 'Color shade',
                  shade: v.shade || '',
                  shadeColor: v.shadeColor || '',
                  price: String(v.price || '420'),
                  originalPrice: String(v.originalPrice || v.price || '499'),
                  stock: stockNum,
                  sku: v.sku || `SK-${v.id}`,
                  barcode: v.barcode || '',
                  image: v.image || ''
                }]
              };
              mergedList.push(formatted);
            }
          });
        } else {
          if (!mergedList.some(p => p.id === dbProd.id)) {
            // Normalize dynamic product parameters to luxury item specification
            const formatted = {
              id: dbProd.id,
              name: dbProd.name || 'Unnamed Masterpiece',
              brand: dbProd.brand || 'LADIES CORNER',
              categoryId: dbProd.categoryId || 'cosmetics',
              categoryName: dbProd.categoryName || 'Cosmetics',
              description: dbProd.description || 'A highly requested curation designed exclusively for Ladies Corner clients.',
              rating: Number(dbProd.rating) || 4.7,
              reviewsCount: Number(dbProd.reviewsCount) || 12,
              images: Array.isArray(dbProd.images) && dbProd.images.length > 0
                ? dbProd.images
                : [dbProd.image || 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=600'],
              tags: Array.isArray(dbProd.tags) ? dbProd.tags : ['New Release', 'Curated'],
              concern: dbProd.concern || 'General-use',
              createdAt: dbProd.createdAt || '',
              variants: Array.isArray(dbProd.variants) && dbProd.variants.length > 0
                ? dbProd.variants
                : [{
                    id: `v-${dbProd.id}-def`,
                    name: dbProd.size || dbProd.volume || dbProd.shade || 'Standard Selection',
                    price: String(dbProd.price || '999'),
                    originalPrice: String(dbProd.originalPrice || dbProd.price || '1200'),
                    stock: Number(dbProd.stock) || 30,
                    sku: dbProd.sku || `SK-JW-${dbProd.id}`,
                    barcode: dbProd.barcode || ''
                  }]
            };
            mergedList.push(formatted);
          }
        }
      });
    }

    let result = mergedList;

    if (selectedCategory !== 'all') {
      const selCatLower = selectedCategory.toLowerCase();
      if (selCatLower === 'offers') {
        result = result.filter(p => {
          const mainDisc = String(p.quickDiscount || '').trim();
          const hasMainDisc = mainDisc && (mainDisc.includes('%') || parseFloat(mainDisc) > 0);
          if (hasMainDisc) return true;
          if (Array.isArray(p.variants)) {
            return p.variants.some((v: any) => {
              const varDisc = String(v.quickDiscount || '').trim();
              return varDisc && (varDisc.includes('%') || parseFloat(varDisc) > 0);
            });
          }
          return false;
        });
      } else if (selCatLower === 'top-shelf') {
        result = result.filter(p => p.locked === true);
      } else if (selCatLower === 'for-you') {
        const getHash = (str: string) => {
          let hash = 0;
          for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + ((hash << 5) - hash);
          }
          return Math.abs(hash) % 10000;
        };
        result = [...result].sort((a, b) => {
          const scoreA = (getHash(a.id) * 17 + visitRndSeed * 10000) % 73;
          const scoreB = (getHash(b.id) * 17 + visitRndSeed * 10000) % 73;
          return scoreA - scoreB;
        });
      } else {
        result = result.filter(p => {
          const prodCatId = (p.categoryId || '').toLowerCase();
          const prodMainCat = (p.mainCategory || '').toLowerCase();
          const prodCatName = (p.categoryName || '').toLowerCase();
          
          if (selCatLower === 'makeup') {
            return prodMainCat === 'makeup' || prodCatId === 'makeup' || prodCatId === 'cosmetics' || prodCatName.includes('makeup') || prodCatName.includes('cosmetics');
          }
          if (selCatLower === 'skin') {
            return prodMainCat === 'skin' || prodMainCat === 'skincare' || prodCatId === 'skin' || prodCatId === 'skincare' || prodCatName.includes('skin');
          }
          if (selCatLower === 'hair') {
            return prodMainCat === 'hair' || prodCatId === 'hair' || prodCatId === 'parlor-products' || prodCatId === 'hair-color' || prodCatName.includes('hair');
          }
          if (selCatLower === 'fragrance') {
            return prodMainCat === 'fragrance' || prodCatId === 'fragrance' || prodCatName.includes('fragrance');
          }
          if (selCatLower === 'man') {
            return prodMainCat === 'man' || prodCatId === 'man';
          }
          if (selCatLower === 'bath & body') {
            return prodMainCat === 'bath & body' || prodCatId === 'bath & body' || prodCatId === 'bath-body' || prodCatName.includes('bath');
          }
          if (selCatLower === 'tools & appliances') {
            return prodMainCat === 'tools & appliances' || prodMainCat === 'tools-appliances' || prodCatId === 'tools & appliances' || prodCatId === 'tools-appliances';
          }
          if (selCatLower === 'mom & baby') {
            return prodMainCat === 'mom & baby' || prodCatId === 'mom & baby';
          }
          if (selCatLower === 'wellness') {
            return prodMainCat === 'wellness' || prodCatId === 'wellness';
          }
          if (selCatLower === 'parlor') {
            return prodMainCat === 'parlor' || prodCatId === 'parlor';
          }

          return prodCatId === selCatLower || prodMainCat === selCatLower || prodCatName === selCatLower;
        });
      }
    }

    if (selectedBrand !== 'all') {
      result = result.filter(p => p.brand && p.brand.trim().toUpperCase() === selectedBrand.trim().toUpperCase());
    }

    if (selectedConcern !== 'all') {
      result = result.filter(p => p.concern === selectedConcern);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const synonyms: Record<string, string[]> = {
        'acne': ['pimple', 'blemish', 'pore', 'clay', 'sakura', 'oily'],
        'dry': ['dehydrated', 'hydration', 'saffron', 'dryness', 'elixir', 'cream'],
        'glow': ['radiance', 'dull', 'saffron', 'gold', 'elixir', 'dewy'],
        'long-lasting': ['long-wear', 'lipstick', 'matte', 'smudge-proof'],
        'perfume': ['jasmine', 'fragrance', 'absolu', 'scent']
      };

      result = result.filter(p => {
        const name = (p.name || '').toLowerCase();
        const brand = (p.brand || '').toLowerCase();
        const desc = (p.description || '').toLowerCase();
        const concern = (p.concern || '').toLowerCase();
        const mainCat = (p.mainCategory || '').toLowerCase();
        const subCat = (p.subCategory || '').toLowerCase();
        const catId = (p.categoryId || '').toLowerCase();
        const catName = (p.categoryName || '').toLowerCase();
        const ingredientsVal = Array.isArray(p.ingredients)
          ? p.ingredients.map((i: any) => String(i).toLowerCase()).join(' ')
          : String(p.ingredients || '').toLowerCase();
        const tags = (p.tags || []).map((t: string) => String(t).toLowerCase());

        const directMatch = name.includes(q) || 
                            brand.includes(q) ||
                            desc.includes(q) ||
                            concern.includes(q) ||
                            mainCat.includes(q) ||
                            subCat.includes(q) ||
                            catId.includes(q) ||
                            catName.includes(q) ||
                            ingredientsVal.includes(q) ||
                            tags.some((t: string) => t.includes(q));

        if (directMatch) return true;

        // Synonym mapping helper
        for (const [key, synList] of Object.entries(synonyms)) {
          if (q.includes(key) || key.includes(q)) {
            const matchesSyn = synList.some(syn => {
              return name.includes(syn) || desc.includes(syn) || concern.includes(syn) || subCat.includes(syn) || mainCat.includes(syn);
            });
            if (matchesSyn) return true;
          }
        }
        return false;
      });
    }

    if (sortBy === 'price-low') {
      result.sort((a, b) => parseFloat(a.variants[0].price) - parseFloat(b.variants[0].price));
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => parseFloat(b.variants[0].price) - parseFloat(a.variants[0].price));
    } else if (sortBy === 'rating') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (selectedCategory === 'all') {
      // What's New pulls recently added chronologically (newest first)
      result.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (timeA !== timeB) {
          return timeB - timeA;
        }
        return b.rating - a.rating;
      });
    } else {
      // Default Featured sorting: Boost featured and heavily discounted items to the top!
      result.sort((a, b) => {
        const getPriorityScore = (p: any) => {
          let score = p.rating || 0;
          try {
            const price = parseFloat(p.variants?.[0]?.price || '0');
            const originalPrice = parseFloat(p.variants?.[0]?.originalPrice || '0');
            if (originalPrice > price) {
              const discountRate = (originalPrice - price) / originalPrice;
              score += discountRate * 15; // heavily discounted items boosted
            }
          } catch {}

          const isFeatured = p.tags?.some((t: string) => {
            const tl = t.toLowerCase();
            return tl.includes('top') || tl.includes('featured') || tl.includes('new') || tl.includes('popular') || tl.includes('elite') || tl.includes('priority');
          });

          if (isFeatured) {
            score += 5;
          }
          return score;
        };
        return getPriorityScore(b) - getPriorityScore(a);
      });
    }

    return result;
  }, [selectedCategory, selectedConcern, searchQuery, sortBy, selectedBrand, dbProducts]);

  // Product Selection (Detail View Modal)
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [detailQuantity, setDetailQuantity] = useState<number>(1);

  // Set default variant on select with dynamic real-time live database inventory sync
  const openProductDetail = async (prod: any) => {
    let latestProd = prod;
    try {
      if (isFirebaseConfigured && db) {
        const { doc, getDoc } = await import('firebase/firestore');
        const baseId = prod.id.split('-var-')[0];
        const actualId = prod.id.includes('-var-') ? baseId : prod.id;
        const docRef = doc(db, 'products', actualId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          latestProd = { id: docSnap.id, ...docSnap.data() };
        }
      }
    } catch (refErr) {
      console.warn("Live inventory sync failed during product modal open:", refErr);
    }

    setSelectedProduct(latestProd);
    setActiveImageIdx(0);
    const matchedV = latestProd.variants?.find((v: any) => v.id === prod.variants?.[0]?.id) || latestProd.variants?.[0];
    setSelectedVariant(matchedV || null);
    setDetailQuantity(1);
    logProductView(latestProd.id);
  };

  // Watch for direct deep link navigation to specific products via ?productId=
  useEffect(() => {
    const prodId = searchParams.get('productId');
    if (prodId) {
      const fetchAndOpenProduct = async () => {
        try {
          const res = await fetch(`/api/products/${prodId}`);
          if (res.ok) {
            const productData = await res.json();
            openProductDetail(productData);
            
            // Clean up query param after successfully opening the full view
            const newParams = new URLSearchParams(searchParams);
            newParams.delete('productId');
            setSearchParams(newParams, { replace: true });
          }
        } catch (e) {
          console.error("Failed to load routed product details:", e);
        }
      };
      fetchAndOpenProduct();
    }
  }, [searchParams, setSearchParams]);

  // Advanced Reviews System states
  const [reviews, setReviews] = useState<any[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewPhotoBase64, setNewReviewPhotoBase64] = useState('');
  const [newReviewSkinTag] = useState('Normal');

  useEffect(() => {
    if (selectedProduct) {
      setLoadingReviews(true);
      const baseProductId = selectedProduct.id.includes('-var-') 
        ? selectedProduct.id.split('-var-')[0] 
        : selectedProduct.id;
      fetch(`/api/beauty/reviews/${baseProductId}`)
        .then(res => res.json())
        .then(data => {
          if (data.reviews) setReviews(data.reviews);
          setLoadingReviews(false);
        })
        .catch(err => {
          console.error(err);
          setLoadingReviews(false);
        });
    } else {
      setReviews([]);
    }
  }, [selectedProduct]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewReviewPhotoBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      const baseProductId = selectedProduct.id.includes('-var-') 
        ? selectedProduct.id.split('-var-')[0] 
        : selectedProduct.id;
      const resp = await fetch('/api/beauty/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          productId: baseProductId,
          userId: userId || 'mock-user-current',
          userName: 'You (Aura Client)',
          rating: newReviewRating,
          comment: newReviewComment,
          skinTypeTag: newReviewSkinTag,
          imageBase64: newReviewPhotoBase64
        })
      });
      const resData = await resp.json();
      if (resData.success) {
        setReviews(prev => [resData.review, ...prev]);
        setNewReviewComment('');
        setNewReviewRating(5);
        setNewReviewPhotoBase64('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this customer review?")) {
      return;
    }
    try {
      const resp = await fetch(`/api/beauty/reviews/${reviewId}`, {
        method: 'DELETE'
      });
      const data = await resp.json();
      if (data.success) {
        setReviews(prev => prev.filter(r => r.id !== reviewId));
      } else {
        alert(data.error || 'Failed to delete review');
      }
    } catch (err) {
      console.error(err);
      alert('Error calling delete review endpoint.');
    }
  };

  // Cart Management
  const addToCart = (product: any, variant: any, quantity: number) => {
    const existingIdx = cart.findIndex(
      item => item.productId === product.id && item.variantId === variant.id
    );

    const isPreorder = (variant.stock || 0) < 1 || variant.status === 'PRE_ORDER_ELIGIBLE' || variant.preOrderEligible === true || product?.status === 'PRE_ORDER_ELIGIBLE';

    if (existingIdx > -1) {
      const newCart = [...cart];
      const nextQty = newCart[existingIdx].quantity + quantity;
      
      if (!isPreorder && nextQty > variant.stock) {
        alert(`Cannot add more. We only have ${variant.stock} left in stock.`);
        return;
      }
      
      newCart[existingIdx].quantity = nextQty;
      setCart(newCart);
    } else {
      setCart([
        ...cart,
        {
          productId: product.id,
          productName: product.name,
          variantId: variant.id,
          variantName: variant.name || variant.shade || 'Default',
          price: parseFloat(variant.price),
          originalPrice: parseFloat(variant.originalPrice || variant.price),
          image: variant.image || product.images[0],
          brand: product.brand,
          quantity: quantity,
          stock: variant.stock,
          status: variant.status || product.status || (isPreorder ? 'PRE_ORDER_ELIGIBLE' : 'active'),
          preOrderEligible: isPreorder,
          sku: variant.sku,
          barcode: variant.barcode
        }
      ]);
    }

    // Microfeedback logic - show brief confirmation alert or trigger close details
    setSelectedProduct(null);
    setIsCartOpen(true);
  };

  const handleInstaBuy = (product: any, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    const primaryVariant = product.variants?.[0];
    if (!primaryVariant) return;
    addToCart(product, primaryVariant, 1);
    setCheckoutStep('checkout');
  };

  const updateCartQty = (idx: number, delta: number) => {
    const item = cart[idx];
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
      setCart(cart.filter((_, i) => i !== idx));
    } else if (item.stock > 0 && newQty > item.stock) {
      alert(`Limited inventory. Maximum in-stock limit reached for ${item.productName}`);
    } else {
      const nextCart = [...cart];
      nextCart[idx].quantity = newQty;
      setCart(nextCart);
    }
  };

  // Cart slide-over state
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  // Checkout Config
  const [selectedAddress, setSelectedAddress] = useState<any>(() => {
    return addresses.find(a => a.isDefault) || addresses[0] || null;
  });

  // Keep address updated if user profile updates
  useEffect(() => {
    if (addresses.length > 0 && !selectedAddress) {
      setSelectedAddress(addresses.find(a => a.isDefault) || addresses[0]);
    }
  }, [addresses, selectedAddress]);

  // Coupon configuration
  const [couponCode, setCouponCode] = useState<string>('');
  const [appliedDiscountRate, setAppliedDiscountRate] = useState<number>(0);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Auto flat 25% trade discount for registered partners
  const effectiveDiscountRate = useMemo(() => {
    return isPartnerMode ? Math.max(appliedDiscountRate, 0.25) : appliedDiscountRate;
  }, [isPartnerMode, appliedDiscountRate]);

  const applyCoupon = () => {
    setCouponError(null);
    const code = couponCode.trim().toUpperCase();
    if (code === 'GOLDEN20') {
      setAppliedDiscountRate(0.20);
      setAppliedCoupon('GOLDEN20');
      setCouponCode('');
    } else if (code === 'LADIES10') {
      setAppliedDiscountRate(0.10);
      setAppliedCoupon('LADIES10');
      setCouponCode('');
    } else if (code === 'ROSELIMITED') {
      setAppliedDiscountRate(0.15);
      setAppliedCoupon('ROSELIMITED');
      setCouponCode('');
    } else {
      setCouponError('Invalid campaign coupon code');
    }
  };

  // Calculate totals
  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    return Math.round(cartSubtotal * effectiveDiscountRate);
  }, [cartSubtotal, effectiveDiscountRate]);

  const preorderDeferredSum = useMemo(() => {
    return cart.reduce((sum, item) => {
      const isPre = (item.stock || 0) < 1 || item.status === 'PRE_ORDER_ELIGIBLE' || item.preOrderEligible === true;
      if (isPre) {
        const proportionalPrice = item.price * (1 - effectiveDiscountRate);
        return sum + (proportionalPrice * item.quantity * 0.75);
      }
      return sum;
    }, 0);
  }, [cart, effectiveDiscountRate]);

  const finalTotal = useMemo(() => {
    const baseline = Math.max(0, cartSubtotal - discountAmount - preorderDeferredSum);
    return Math.max(0, Math.round(baseline - pointsToRedeem));
  }, [cartSubtotal, discountAmount, preorderDeferredSum, pointsToRedeem]);

  // Shipping Pin Checker
  const checkServiceability = async () => {
    setPincodeMessage(null);
    if (!pincodeQuery.trim()) return;

    try {
      const res = await fetch('/api/pincodes');
      if (res.ok) {
        const d = await res.json();
        const pins = d.pincodes || [];
        const found = pins.find((p: any) => p.id === pincodeQuery.trim());
        if (found && found.deliverable) {
          setPincodeMessage({
            text: `✨ Serviced by ${found.carrier} inside 3-4 days! Tariff: ${found.rateDescription || 'Standard free delivery'}`,
            deliverable: true
          });
          if (selectedAddress) {
            setSelectedAddress({ ...selectedAddress, pincode: pincodeQuery.trim() });
          }
        } else {
          setPincodeMessage({
            text: `⚠️ Pincode ${pincodeQuery} is currently not deliverable.`,
            deliverable: false
          });
        }
      }
    } catch {
      setPincodeMessage({ text: `Connection diagnostic error check.`, deliverable: false });
    }
  };

  // Checkout Execution
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'checkout'>('cart');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'RAZORPAY'>('COD');

  const hasPreorderItems = cart.some(item => item.preOrderEligible === true);

  useEffect(() => {
    if (hasPreorderItems && paymentMethod !== 'RAZORPAY') {
      setPaymentMethod('RAZORPAY');
    }
  }, [hasPreorderItems, paymentMethod]);

  const [deliveryNotes, setDeliveryNotes] = useState<string>('');
  const [isSubmitLoading, setIsSubmitLoading] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  
  // Simulated Pay overlay
  const [pendingRazorpayResponse, setPendingRazorpayResponse] = useState<any | null>(null);
  const [orderFinalSuccess, setOrderFinalSuccess] = useState<string | null>(null);

  const startCheckoutSubmit = async () => {
    setCheckoutError(null);
    if (!selectedAddress) {
      setCheckoutError('Please provide or select a saved delivery address first');
      return;
    }

    setIsSubmitLoading(true);

    const payload = {
      cartItems: cart.map(i => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
      userId,
      pointsToRedeem,
      customer: {
        uid: userId,
        email: userEmail,
        name: userName,
        shippingAddress: `${selectedAddress.addressLine}, ${selectedAddress.city}, ${selectedAddress.state} - PN: ${selectedAddress.pincode}`
      },
      pincode: selectedAddress.pincode,
      couponCode: appliedCoupon,
      deliveryNotes: deliveryNotes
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
          setOrderFinalSuccess(`🎉 Hurrah! Your order ${d.orderId} have been registered securely using cash collection dispatch. Welcome to the Ladies Corner family!`);
          setCart([]);
          setAppliedCoupon(null);
          setAppliedDiscountRate(0);
          setPointsToRedeem(0);
          fetch(`/api/loyalty/${userId}`).then(r => r.json()).then(res => setUserPointsBalance(res.pointsBalance || 0)).catch(() => {});
          onOrderPlaced();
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
        setAppliedCoupon(null);
        setAppliedDiscountRate(0);
        setPointsToRedeem(0);
        fetch(`/api/loyalty/${userId}`).then(r => r.json()).then(res => setUserPointsBalance(res.pointsBalance || 0)).catch(() => {});
        onOrderPlaced();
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

  return (
    <div className="bg-[#FAF8F5] text-[#1e1b18] min-h-screen relative font-sans">
      
      {/* Hero Glamour Screen - NEW LAUNCHES Showcase */}
      <div className={`relative overflow-hidden transition-all duration-500 border-b py-16 md:py-24 px-6 md:px-12 ${
        heroContent.title.includes('RED') 
          ? 'bg-gradient-to-r from-[#5a0205] via-[#850408] to-[#9c0a0f] text-white border-red-950/20' 
          : 'bg-gradient-to-br from-[#FAF6F0] via-[#FCEFE3]/30 to-[#FAF6F0] border-stone-200/60 text-[#1e1b18]'
      }`}>
        {/* Delicate background shapes for soft luxury feel */}
        {heroContent.title.includes('RED') ? (
          <>
            <div className="absolute top-0 right-1/4 w-96 h-96 bg-red-400/5 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-red-400/5 rounded-full blur-3xl pointer-events-none" />
          </>
        ) : (
          <>
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#B98A72]/8 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-[#5A5A40]/8 rounded-full blur-3xl pointer-events-none" />
          </>
        )}
        
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-10 md:gap-16 relative">
          
          {/* Left Block - Prestige New Launch Header & Text */}
          <div className={`w-full ${heroContent.mediaType === 'empty' ? 'md:w-10/12 md:mx-auto text-center flex flex-col items-center' : 'md:w-7/12'} space-y-6 text-left`}>
            <div className="inline-flex items-center gap-2">
              <span className={`text-[9px] uppercase font-extrabold tracking-[0.25em] px-3.5 py-1.5 rounded-full border shadow-xs ${
                heroContent.title.includes('RED')
                  ? 'text-red-100 bg-red-950/40 border-red-500/20'
                  : 'text-[#B98A72] bg-[#FAF1E8] border-[#B98A72]/20'
              }`}>
                ✦ LUXURY COSMETICS ✦
              </span>
              <span className={`h-px w-8 ${heroContent.title.includes('RED') ? 'bg-red-400/20' : 'bg-[#B98A72]/40'}`} />
              <span className={`text-[9.5px] uppercase tracking-[0.2em] font-black ${
                heroContent.title.includes('RED') ? 'text-red-200' : 'text-[#5A5A40]'
              }`}>Prestige Showcase</span>
            </div>
            
            <h1 className={`text-4xl md:text-5.5xl font-serif font-light tracking-tight leading-[1.15] ${
              heroContent.mediaType === 'empty' ? 'text-center' : ''
            } ${heroContent.title.includes('RED') ? 'text-white' : 'text-stone-900'}`}>
              {heroContent.title}
            </h1>
            
            <p className={`text-xs md:text-sm leading-relaxed font-sans mt-2 ${
              heroContent.mediaType === 'empty' ? 'max-w-3xl text-center mx-auto' : 'max-w-xl text-left'
            } ${heroContent.title.includes('RED') ? 'text-red-100/90' : 'text-stone-600'}`}>
              {heroContent.subtitle}
            </p>

            {/* Duality Filter Badges for Brand New Arrivals */}
            <div className={`backdrop-blur-md border rounded-2xl p-4.5 space-y-3 shadow-xs ${
              heroContent.title.includes('RED')
                ? 'bg-black/25 border-red-500/10 text-white'
                : 'bg-white/60 border-stone-200/50 text-stone-900'
            } ${heroContent.mediaType === 'empty' ? 'w-full max-w-xl mx-auto' : 'max-w-xl'}`}>
              <span className={`text-[10px] uppercase font-bold tracking-widest flex items-center gap-1.5 font-sans justify-center ${
                heroContent.title.includes('RED') ? 'text-red-200' : 'text-[#5A5A40]'
              }`}>
                <Sparkles size={11} className={heroContent.title.includes('RED') ? 'text-yellow-400' : 'text-[#B98A72]'} /> Tap to browse new seasonal arrivals:
              </span>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { tag: 'cosmetics', label: '💄 Makeup', bg: 'hover:bg-pink-55/50' },
                  { tag: 'imitation-jewelry', label: '💎 Jewelry', bg: 'hover:bg-amber-55/50' },
                  { tag: 'parlor-products', label: '🧴 Salon Bath', bg: 'hover:bg-teal-55/50' },
                  { tag: 'hair-color', label: '🎨 Hair Color', bg: 'hover:bg-orange-55/50' },
                ].map(d => {
                  const active = selectedCategory === d.tag;
                  return (
                    <button
                      key={d.tag}
                      onClick={() => {
                        setSelectedCategory(d.tag);
                        const el = document.getElementById('discover-section');
                        el?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={`text-[9.5px] font-bold text-center py-2.5 px-1.5 rounded-xl border transition-all cursor-pointer ${
                        heroContent.title.includes('RED')
                          ? active 
                            ? 'border-white bg-[#ab0b12] text-white shadow-3xs'
                            : 'border-white/10 bg-black/20 text-red-100 hover:border-white'
                          : active
                            ? 'border-[#B98A72] bg-[#FAF1E8] text-stone-900 shadow-3xs'
                            : 'border-stone-200 bg-white/80 text-[#1C1917] hover:border-[#B98A72]'
                      } active:scale-95`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick action buttons to latest dynamic arrivals */}
            <div className={`flex flex-wrap gap-3 pt-1 ${heroContent.mediaType === 'empty' ? 'justify-center w-full' : ''}`}>
              <button 
                onClick={() => {
                  if (heroContent.primaryBtnLink === 'discover-section') {
                    const el = document.getElementById('discover-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    setSelectedCategory(heroContent.primaryBtnLink);
                    const el = document.getElementById('discover-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className={`px-7 py-3 rounded-full text-xs font-bold uppercase tracking-widest transition shadow-md hover:shadow-lg active:scale-98 cursor-pointer ${
                  heroContent.title.includes('RED')
                    ? 'bg-white text-[#80070b] hover:bg-red-50'
                    : 'bg-[#1C1917] text-white hover:bg-[#2E2A27]'
                }`}
              >
                {heroContent.primaryBtnText || 'What\'s New'}
              </button>
              <button 
                onClick={() => {
                  if (heroContent.secondaryBtnLink === 'discover-section') {
                    const el = document.getElementById('discover-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    setSelectedCategory(heroContent.secondaryBtnLink);
                    const el = document.getElementById('discover-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className={`px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest transition duration-200 cursor-pointer ${
                  heroContent.title.includes('RED')
                    ? 'bg-transparent border border-white/30 text-white hover:bg-white/10 hover:border-white'
                    : 'bg-transparent border border-stone-300 text-stone-800 hover:bg-white hover:border-[#B98A72]'
                }`}
              >
                {heroContent.secondaryBtnText || 'Shop Best Sellers'}
              </button>
            </div>
          </div>
          
          {/* Right Block - Infinitely looping automated media slider/carousel */}
          {heroContent.mediaType !== 'empty' && (
            <div className="w-full md:w-5/12 flex flex-col items-center justify-center relative min-h-[320px] md:min-h-[420px]">
              {(() => {
                const activeSlides = (heroContent.slides && heroContent.slides.length > 0)
                  ? heroContent.slides
                  : [
                      { id: 'default-1', type: 'image', url: 'https://images.unsplash.com/photo-1596462502278-27bfdc453348?auto=format&fit=crop&q=80&w=1200' },
                      { id: 'default-2', type: 'image', url: 'https://images.unsplash.com/photo-1522337365288-c7e37d7a5b6e?auto=format&fit=crop&q=80&w=1200' },
                      { id: 'default-3', type: 'image', url: 'https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&q=80&w=1200' }
                    ];

                return (
                  <div className="w-full aspect-[4/3] md:aspect-[4/5] overflow-hidden rounded-3xl border-[6px] border-white/15 shadow-2xl relative z-10 bg-stone-950 flex items-center justify-center">
                    <AnimatePresence mode="wait">
                      {activeSlides.map((slide, index) => {
                        if (index !== currentSlideIndex) return null;
                        return (
                          <motion.div
                            key={slide.id || index}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.6 }}
                            className="absolute inset-x-0 inset-y-0 w-full h-full"
                          >
                            {slide.type === 'video' ? (
                              <video
                                src={slide.url}
                                className="w-full h-full object-cover"
                                autoPlay
                                muted
                                loop
                                playsInline
                                key={slide.url}
                              />
                            ) : (
                              <img
                                src={slide.url}
                                alt="Luxury Brand Feature Presentation"
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                            <div className="absolute bottom-5 left-5 text-white z-20 text-left">
                              <span className="text-[8px] uppercase tracking-widest bg-red-600 text-white font-extrabold px-2.5 py-1 rounded font-sans">
                                {slide.type === 'video' ? 'EXCLUSIVE FOOTAGE' : 'EDITORIAL EDIT'}
                              </span>
                              <p className="text-sm font-serif italic mt-1.5 font-bold">
                                RED Collection Option {index + 1}
                              </p>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                    
                    {/* Navigation Dots */}
                    <div className="absolute bottom-4 right-4 flex gap-1.5 z-30 bg-black/40 px-2.5 py-1.5 rounded-full backdrop-blur-xs">
                      {activeSlides.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentSlideIndex(index)}
                          className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${
                            index === currentSlideIndex 
                              ? 'bg-white w-3' 
                              : 'bg-white/40 hover:bg-white/70'
                          }`}
                          title={`Go to slide ${index + 1}`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

        </div>
      </div>

      {/* Main Container - Filters and Discover Grid */}
      <div id="discover-section" className="max-w-6xl mx-auto px-4 py-12 space-y-10 relative">

        {/* Dynamic Marketing Active Campaigns & Offers Highlights */}
        {activeCampaigns.length > 0 && (
          <div className="bg-[#FAF2EC]/40 border border-[#B98A72]/20 p-6 rounded-3xl space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-serif italic text-lg font-bold text-stone-950 flex items-center gap-1.5">
                  <Sparkles size={16} className="text-[#B98A72] animate-pulse" />
                  Exclusive Loyalty Campaigns
                </h3>
                <p className="text-[11px] text-stone-600 mt-0.5">Premium benefits, seasonal coupons, and special deals curated for your shopping loyalty status</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeCampaigns.map((camp: any, idx: number) => (
                <div 
                  key={camp.id || idx}
                  className="bg-white border border-[#B98A72]/10 p-4.5 rounded-2xl flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md transition-all duration-350"
                >
                  <div className="space-y-1.5">
                    <span className="text-[8px] font-mono tracking-widest uppercase font-bold text-white bg-[#B98A72] px-2 py-0.5 rounded">
                      {camp.type}
                    </span>
                    <h4 className="font-serif italic text-xs font-bold text-stone-900 leading-snug">{camp.title}</h4>
                    <p className="text-[10px] text-stone-500 leading-relaxed limit-text-2">{camp.description}</p>
                  </div>

                  <div className="pt-2.5 border-t border-stone-100 flex justify-between items-center">
                    <div>
                      <span className="text-[8px] text-stone-400 block font-semibold uppercase">Coupon Code</span>
                      <strong className="text-xs text-stone-900 font-mono tracking-widest">{camp.code}</strong>
                    </div>
                    
                    <button
                      type="button"
                      onClick={() => {
                        setCouponCode(camp.code);
                        setIsCartOpen(true);
                      }}
                      className="bg-[#1C1917] hover:bg-stone-850 text-white text-[9px] uppercase font-bold tracking-wider px-3.5 py-1.5 rounded-xl transition cursor-pointer"
                    >
                      Apply Coupon
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cart Quick Access Trigger Pin */}
        <div className="absolute top-4 right-4 z-40">
          <div className="flex justify-end items-center">
            <button 
              onClick={() => setIsCartOpen(true)}
              className="relative p-3 bg-white hover:bg-stone-50 border border-stone-200 rounded-full shadow-md duration-200 transition shrink-0 cursor-pointer animate-fadeIn"
            >
              <ShoppingBag size={18} className="text-[#B98A72]" />
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#1c1917] text-white font-mono font-bold text-[9px] w-5 h-5 rounded-full flex items-center justify-center animate-bounce">
                  {cart.reduce((s, i) => s + i.quantity, 0)}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Trending beauty products Grid Section */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-stone-200/60 p-4 rounded-2xl shadow-3xs">
            <div className="space-y-0.5">
              <h3 className="font-serif italic text-lg font-bold text-stone-950 flex items-center gap-2">
                <Sparkles size={16} className="text-[#B98A72] fill-[#B98A72]/20" />
                Verified Boutique Collection ({filteredProducts.length})
              </h3>
              <p className="text-[10px] text-stone-500 font-mono">India Secured Dispatch • pH Preserved Storage</p>
            </div>
            
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="flex items-center gap-2 text-stone-600 font-mono text-[10px] uppercase font-bold">
                <span>Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-[#FAF9F5] border border-stone-200 text-stone-800 text-[10px] font-bold uppercase py-1.5 px-3.5 rounded-full focus:outline-none focus:border-[#B98A72] cursor-pointer shadow-3xs"
                >
                  <option value="featured">✨ Priority / Top Shelf</option>
                  <option value="whats-new">📅 What's New</option>
                  <option value="price-low">📉 Price: Low to High</option>
                  <option value="price-high">📈 Price: High to Low</option>
                  <option value="rating">⭐️ Top Rated</option>
                </select>
              </div>

              {(selectedCategory !== 'all' || selectedBrand !== 'all') && (
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedBrand('all');
                    setSortBy('featured');
                  }}
                  className="text-[9.5px] uppercase font-bold text-stone-500 hover:text-[#B98A72] border border-stone-200 px-3 py-1.5 rounded-full bg-white hover:bg-stone-50 transition-all cursor-pointer"
                >
                  Reset Filters ✕
                </button>
              )}
            </div>
          </div>

          {selectedBrand !== 'all' && (
            <div className="bg-gradient-to-r from-[#FAF1E8] via-[#FDFBF9] to-[#FAF1E8] border border-[#B98A72]/30 rounded-2xl p-5 md:p-6 flex flex-col md:flex-row justify-between items-center gap-4.5 shadow-xs transition-all duration-350 select-none">
              <div className="flex-1 space-y-1.5 text-center md:text-left">
                <div className="flex flex-wrap gap-2 items-center justify-center md:justify-start">
                  <span className="text-[9.5px] font-bold bg-[#B98A72]/15 text-[#B98A72] border border-[#B98A72]/35 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    ✦ Selected Brand Focus ✦
                  </span>
                </div>
                <h3 className="font-serif italic text-lg md:text-xl font-bold text-stone-900">
                  {selectedBrand.toUpperCase()} Showcase
                </h3>
                <p className="text-[11.5px] text-stone-600 max-w-xl leading-relaxed">
                  {selectedBrand.toLowerCase().includes('loreal') ? (
                    "Explore clinical-grade salon colors from Loreal Professional. Direct authorized dispatch guarantees immaculate formulation standards, optimal pH preservation, and pristine salon styling results."
                  ) : selectedBrand.toLowerCase().includes('aura') ? (
                    "Witness premium Himalayan botanicals hand-infused with pure saffron stigma extracts and organic gold-leaf compounds for stellar cellular reflection."
                  ) : selectedBrand.toLowerCase().includes('kaizen') ? (
                    "Delve into Kyoto-spa thermal rituals fusing cherry blossom minerals with active clarifying clay muds for deep sensory pore-clearance protocols."
                  ) : (
                    "Indulge in certified luxury beauty formulations. Guaranteed direct sourcing channels from global partner warehouses. Shipped with complimentary signature tester flacons in every order."
                  )}
                </p>
              </div>

              <div className="shrink-0 flex flex-col items-center gap-1.5 p-3.5 bg-white rounded-xl border border-stone-200 text-center font-mono w-full md:w-auto shadow-2xs">
                <span className="text-[9px] font-extrabold uppercase text-[#B98A72] tracking-wider">Active Exclusive Benefit</span>
                <span className="text-sm font-bold text-stone-900 tracking-widest bg-stone-50 border border-dashed border-stone-300 px-3.5 py-1 rounded">
                  {selectedBrand.toUpperCase().replace(/\s+/g, '').slice(0, 4)}-PRO
                </span>
                <span className="text-[9.5px] text-stone-500 mt-1">Loyalty rewards automatically applied</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.length === 0 ? (
              <div className="col-span-full bg-white border border-stone-200 py-16 px-6 text-center space-y-4 rounded-2xl shadow-3xs">
                <div className="w-14 h-14 bg-[#FAF1E8] rounded-full flex items-center justify-center text-[#B98A72] mx-auto border border-[#B98A72]/20 shadow-inner">
                  <Filter size={22} className="animate-pulse" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-serif text-stone-900 italic font-semibold">No products available in this category yet</h4>
                  <p className="text-[11.5px] text-stone-500 max-w-sm mx-auto leading-relaxed">
                    Our curation teams are hand-selecting pristine luxury additions for this shelf. Swap filters or tap below to browse our active catalog collections!
                  </p>
                </div>
                <div className="pt-1.5">
                  <button 
                    onClick={() => { setSelectedCategory('all'); setSelectedConcern('all'); setSearchQuery(''); setSelectedBrand('all'); }}
                    className="bg-stone-900 hover:bg-stone-800 text-white px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider active:scale-95 transition-all cursor-pointer shadow-2xs"
                  >
                    Clear Filters & Tour Curation
                  </button>
                </div>
              </div>
            ) : (
              filteredProducts.map((p) => {
                const hasDiscount = !isAnonymous && parseFloat(p.variants[0].price) < parseFloat(p.variants[0].originalPrice);
                const discountRate = !isAnonymous && hasDiscount 
                  ? Math.round((1 - parseFloat(p.variants[0].price) / parseFloat(p.variants[0].originalPrice)) * 100) 
                  : 0;

                const isWished = wishlistProductIds.includes(p.id);
                const totalProductStock = p.variants.reduce((sum: number, v: any) => sum + (v.stock || 0), 0);

                return (
                  <div 
                    key={p.id}
                    className="bg-white border border-stone-200 rounded-2xl overflow-hidden group flex flex-col hover:shadow-md transition-all duration-300 relative"
                  >
                    
                    {/* Badge Overlay */}
                    <div className="absolute top-3 left-3 z-10 flex flex-col gap-1 items-start">
                      {discountRate > 0 && (
                        <>
                          <span className="bg-red-600 text-white text-[8px] font-extrabold tracking-widest uppercase px-2 py-0.5 rounded-sm shadow-sm animate-pulse">
                            SALE
                          </span>
                          <span className="bg-[#B98A72] text-white text-[9px] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full">
                            {discountRate}% Off
                          </span>
                        </>
                      )}
                      {totalProductStock > 0 && totalProductStock <= 5 ? (
                        <span className="bg-[#D64545] text-white text-[8px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-sm">
                          Only {totalProductStock} Left
                        </span>
                      ) : null}
                    </div>

                    {/* Wishlist Icon Sticky */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(p.id);
                      }}
                      className="absolute top-3 right-3 z-10 w-9 h-9 border border-stone-100 bg-white/90 shadow-sm rounded-full flex items-center justify-center text-stone-600 hover:text-red-500 duration-200 transition cursor-pointer"
                    >
                      <Heart 
                        size={15} 
                        className={isWished ? 'fill-red-500 text-red-500' : 'text-stone-700'} 
                      />
                    </button>

                    {/* Clean Picture Box */}
                    <div 
                      onClick={() => openProductDetail(p)}
                      className="aspect-square w-full overflow-hidden bg-stone-100 relative cursor-pointer group-hover:opacity-95"
                    >
                      {p.videos && p.videos.length > 0 && p.videos[0] ? (
                        <video
                          src={p.videos[0]}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-104"
                        />
                      ) : (
                        <img 
                          src={p.images?.[0] || 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=600'} 
                          alt={p.name}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-104 animate-fade-in"
                        />
                      )}
                    </div>

                    {/* Details block */}
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <span className="text-[9px] uppercase tracking-wider text-[#B98A72] font-semibold">
                            {p.categoryName}
                          </span>
                          
                          {totalProductStock > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[8.5px] font-extrabold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shadow-3xs uppercase tracking-wider">
                              <span className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse inline-block"></span>
                              In Stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[8.5px] font-extrabold text-stone-500 bg-stone-100 border border-stone-200 px-2 py-0.5 rounded-full uppercase tracking-wider">
                              <span className="w-1 h-1 bg-stone-305 rounded-full inline-block"></span>
                              Sold Out
                            </span>
                          )}
                        </div>
                        
                        {/* Dual-Line Typography Design */}
                        <div className="space-y-0.5 select-none text-left">
                          {/* Line 1 (Brand Header) */}
                          <div 
                            onClick={() => navigate('/brand/' + encodeURIComponent(p.brand || 'GENERIC'))}
                            className="text-xs font-sans font-extrabold uppercase tracking-widest text-[#2D2926] hover:text-[#B98A72] cursor-pointer transition-colors leading-tight"
                          >
                            {p.brand || 'GENERIC'}
                          </div>
                          
                          {/* Line 2 (Full Product Name) */}
                          <h4 
                            onClick={() => openProductDetail(p)}
                            className="font-sans font-normal text-[#6E645E] text-xs hover:text-[#B98A72] hover:underline cursor-pointer transition leading-snug limit-text-2"
                          >
                            {p.name}
                          </h4>
                        </div>

                        {/* Dynamic Shade info badge */}
                        {p.variants?.[0]?.shade && (
                          <div className="flex items-center gap-1.5 py-0.5">
                            {p.variants[0].shadeColor && (
                              <span 
                                className="w-3.5 h-3.5 rounded-full border border-stone-300 shadow-3xs shrink-0" 
                                style={{ backgroundColor: p.variants[0].shadeColor }} 
                              />
                            )}
                            <span className="text-[10px] text-stone-600 font-mono">
                              Shade: <strong className="text-stone-850 font-bold">{p.variants[0].shade}</strong>
                            </span>
                          </div>
                        )}
                        
                        <p className="text-[11px] text-[#A69785] limit-text-2 bg-stone-50/50 p-1.5 rounded">
                          {p.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-stone-100">
                        {/* Pricing segment */}
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5">
                            {hasDiscount ? (
                              <>
                                <span className="text-xs text-stone-400 font-mono line-through">
                                  MRP: ₹{p.variants[0].originalPrice}
                                </span>
                                <span className="font-serif text-sm font-bold text-stone-900">
                                  ₹{p.variants[0].price}
                                </span>
                              </>
                            ) : (
                              <span className="font-serif text-sm font-bold text-[#1C1917]">
                                MRP: ₹{isAnonymous ? p.variants[0].originalPrice : p.variants[0].price}
                              </span>
                            )}
                          </div>
                          
                          <div className="flex gap-1.5 items-center mt-1 text-[9px] text-[#C59F1B] font-bold">
                            <Star size={9} className="fill-[#C59F1B]" />
                            <span>{p.rating} / 5</span>
                            <span className="text-stone-400 font-normal">({p.reviewsCount})</span>
                          </div>
                        </div>

                        {/* Interactive Buttons footer */}
                        <div className="flex gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openProductDetail(p)}
                            className="font-semibold text-[10px] uppercase tracking-wider px-3.5 py-2.5 rounded-xl transition hover:shadow-xs cursor-pointer flex items-center gap-1 bg-stone-100 hover:bg-stone-200 text-stone-850"
                          >
                            <span>{p.totalStock < 1 ? 'Pre-Order' : 'Explore'}</span>
                          </button>

                          {p.totalStock >= 1 && (
                            <button
                              type="button"
                              onClick={(e) => handleInstaBuy(p, e)}
                              className="font-semibold text-[10px] uppercase tracking-wider px-3.5 py-2.5 rounded-xl bg-[#B98A72] hover:bg-[#a3765c] text-white font-serif italic transition cursor-pointer shadow-3xs flex items-center gap-1"
                            >
                              <span>Insta Buy</span>
                            </button>
                          )}
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>



        {/* Personalized Recommendations Section */}
        {recommendations.length > 0 && (
          <div className="space-y-4 pt-6 mt-6 border-t border-stone-200">
            <div>
              <span className="text-[9px] uppercase tracking-widest font-bold text-[#B98A72] bg-[#FAF1E8] px-2.5 py-1 rounded-full border border-[#B98A72]/20">
                Aura Matching Intelligence
              </span>
              <h3 className="font-serif italic text-xl font-bold text-stone-950 mt-1.5">Recommended For Your Style</h3>
              <p className="text-[11px] text-stone-600 mt-0.5">Slightly customized formulations and trends matched to your skincare activity profile</p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {recommendations.map((prod: any) => {
                const globalMatch = dbProducts.find((p: any) => p.id === prod.id) || prod;
                const variant = globalMatch.variants?.[0];
                const hasDiscount = variant && parseFloat(variant.originalPrice || variant.price) > parseFloat(variant.price);
                
                return (
                  <div 
                    key={globalMatch.id}
                    onClick={() => openProductDetail(globalMatch)}
                    className="bg-white border border-stone-200 rounded-2xl p-3.5 space-y-3 cursor-pointer hover:shadow-md transition-all duration-300 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="aspect-square rounded-xl overflow-hidden bg-stone-50 relative border border-stone-100">
                        <img 
                          src={globalMatch.images?.[0] || 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=600'} 
                          alt={globalMatch.name}
                          className="w-full h-full object-cover"
                        />
                        {hasDiscount && (
                          <span className="absolute top-2 left-2 bg-[#B98A72] text-white text-[8px] font-bold px-2 py-0.5 rounded-sm">
                            OFFER
                          </span>
                        )}
                      </div>
                      
                      <div className="space-y-0.5 text-left">
                        {/* Line 1 (Brand Header) */}
                        <div 
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate('/brand/' + encodeURIComponent(globalMatch.brand || 'GENERIC'));
                          }}
                          className="text-[11px] font-sans font-extrabold uppercase tracking-widest text-[#2D2926] hover:text-[#B98A72] cursor-pointer transition-colors leading-tight"
                        >
                          {globalMatch.brand || 'GENERIC'}
                        </div>
                        {/* Line 2 (Full Product Name) */}
                        <h4 className="font-sans font-normal text-[#6E645E] text-xs limit-text-2 leading-snug">
                          {globalMatch.name}
                        </h4>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-1.5 flex-wrap">
                      <div className="text-left">
                        <span className="font-mono text-xs font-bold text-stone-900 block font-semibold">₹{variant?.price || '999'}</span>
                        <span className="text-[9px] text-[#C59F1B] font-bold flex items-center gap-0.5">
                          ★ {globalMatch.rating || '4.8'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleInstaBuy(globalMatch, e)}
                        className="font-extrabold text-[8.5px] uppercase tracking-wider px-2 py-1.5 rounded bg-[#B98A72] hover:bg-[#a3765c] text-white font-serif italic transition cursor-pointer shadow-3xs"
                      >
                        Insta Buy
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recently Viewed / Continue Shopping Section */}
        {recentlyViewed.length > 0 && (
          <div className="space-y-4 pt-6 mt-6 border-t border-stone-200">
            <div>
              <span className="text-[9px] uppercase tracking-widest font-bold text-[#B98A72] bg-[#FAF1E8] px-2.5 py-1 rounded-full border border-[#B98A72]/20">
                Browsing Legacy
              </span>
              <h3 className="font-serif italic text-xl font-bold text-stone-950 mt-1.5">Continue Shopping</h3>
              <p className="text-[11px] text-stone-600 mt-0.5">Instantly recover items you have previously discovered inside our catalogue</p>
            </div>
            
            <div className="flex gap-4 overflow-x-auto pb-4 pt-1 scrollbar-none snap-x">
              {recentlyViewed.map((prod: any, rvIdx: number) => {
                const globalMatch = dbProducts.find((p: any) => p.id === prod.productId) || prod;
                const variant = globalMatch.variants?.[0];
                return (
                  <div 
                    key={rvIdx}
                    onClick={() => openProductDetail(globalMatch)}
                    className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-3.5 scroll-mx-4 snap-center shrink-0 w-[190px] space-y-2.5 cursor-pointer hover:bg-white duration-250 transition-all hover:shadow-xs"
                  >
                    <div className="aspect-square rounded-xl overflow-hidden bg-white border border-stone-150 relative">
                      <img 
                        src={globalMatch.images?.[0] || 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=600'} 
                        alt="" 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="space-y-0.5 text-left">
                      {/* Line 1 (Brand Header) */}
                      <div 
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate('/brand/' + encodeURIComponent(globalMatch.brand || 'GENERIC'));
                        }}
                        className="text-[10px] font-sans font-extrabold uppercase tracking-widest text-[#2D2926] hover:text-[#B98A72] cursor-pointer transition-colors leading-tight"
                      >
                        {globalMatch.brand || 'GENERIC'}
                      </div>
                      {/* Line 2 (Full Product Name) */}
                      <h4 className="font-sans font-normal text-[#6E645E] text-[11px] limit-text-1 leading-snug">
                        {globalMatch.name}
                      </h4>
                      <div className="flex justify-between items-center mt-2 pt-2 border-t border-stone-150">
                        <span className="font-mono text-[11px] font-bold text-stone-900">₹{variant?.price || '899'}</span>
                        <span className={`text-[9px] font-semibold flex items-center gap-0.5 ${(globalMatch.totalStock || 0) < 1 ? 'text-rose-600' : 'text-[#B98A72]'}`}>
                          {(globalMatch.totalStock || 0) < 1 ? 'Pre-Order ➔' : 'Explore ➔'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* LUXURIOUS PRODUCT DETAILS DIALOG OVERLAY */}
      <AnimatePresence>
        {selectedProduct && selectedVariant && (
          <div className="fixed inset-0 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center z-50 p-3 md:p-6 transition-all">
            <motion.div 
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white border text-[#1e1b18] border-stone-200 rounded-3xl w-full max-w-5xl max-h-[92vh] overflow-hidden shadow-2xl relative flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              
              {/* STICKY LUXURY COMPACT HEADER */}
              <div className="px-6 py-4.5 border-b border-stone-150 flex items-center justify-between bg-[#FCFAF8] shrink-0">
                <div className="space-y-1 pr-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span 
                      onClick={() => {
                        setSelectedProduct(null);
                        navigate('/brand/' + encodeURIComponent(selectedProduct.brand || 'GENERIC'));
                      }}
                      className="text-[9px] bg-stone-200/70 text-stone-700 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-extrabold font-mono hover:text-[#B98A72] cursor-pointer hover:bg-stone-300/80 transition-all duration-200"
                    >
                      {selectedProduct.brand} Premium Boutique
                    </span>
                    {selectedProduct.categoryName && (
                      <span className="text-[9px] bg-[#FAF1E8] text-[#B98A72] border border-[#B98A72]/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono font-bold">
                        {selectedProduct.categoryName}
                      </span>
                    )}
                  </div>
                  <h2 className="font-serif italic text-lg md:text-xl font-black text-stone-950 leading-tight">
                    {selectedProduct.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="bg-white hover:bg-stone-50 border border-stone-250 text-stone-800 w-9 h-9 rounded-full flex items-center justify-center hover:shadow cursor-pointer transition shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              {/* CORE SPLIT VIEW CONTAINER */}
              <div className="flex-1 overflow-hidden flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-stone-150">
                
                {/* LEFT SIDE: SCROLLABLE GALLERY + STORY + REVIEWS */}
                <div className="w-full md:w-3/5 overflow-y-auto p-5 md:p-6 space-y-6 scrollbar-thin">
                  
                  {/* Gallery Unit */}
                  <div className="space-y-4">
                    <div className="aspect-square w-full max-h-[360px] md:max-h-none rounded-2xl overflow-hidden bg-white border border-stone-200 shadow-inner relative flex items-center justify-center">
                      {selectedProduct.videos && selectedProduct.videos.length > 0 && selectedProduct.videos[0] ? (
                        <video
                          src={selectedProduct.videos[0]}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover transition-all duration-300"
                        />
                      ) : (
                        <img 
                          src={selectedVariant?.image || selectedProduct.images[activeImageIdx] || selectedProduct.images[0]} 
                          alt=""
                          className="w-full h-full object-cover transition-all duration-300"
                        />
                      )}
                      
                      {/* Discount Special Offer Label Overlay */}
                      {parseFloat(selectedVariant.originalPrice || selectedVariant.price) > parseFloat(selectedVariant.price) && (
                        <span className="absolute bottom-4 left-4 bg-[#B98A72] text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded shadow-sm">
                          Special Discounted Backbar Offer
                        </span>
                      )}
                    </div>

                    <div className="flex gap-2 justify-center overflow-x-auto py-1">
                      {selectedProduct.images.map((img: string, iIdx: number) => (
                        <button
                          key={iIdx}
                          onClick={() => setActiveImageIdx(iIdx)}
                          className={`w-14 h-14 rounded-lg overflow-hidden border shrink-0 transition ${
                            activeImageIdx === iIdx ? 'border-[#B98A72] ring-1 ring-[#B98A72]' : 'border-stone-200 opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img src={img} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Lore & Dynamic Specifications */}
                  <div className="space-y-4 border-t border-stone-150 pt-5">
                    <div className="flex items-center gap-1.5 text-xs text-[#C59F1B] font-extrabold">
                      <Star size={13} className="fill-[#C59F1B] text-[#C59F1B]" />
                      <span>{selectedProduct.rating} / 5 Rating</span>
                      <span className="text-stone-400 font-normal">({selectedProduct.reviewsCount} verified clients reviews)</span>
                    </div>

                    <div className="text-xs text-stone-605 space-y-2 bg-[#FAF9F7] p-4.5 rounded-2xl border border-stone-200/60 leading-relaxed">
                      <p className="font-bold text-stone-900 border-b border-stone-150 pb-1.5 mb-2 uppercase tracking-wider text-[10px]">Product Composition & Integrity</p>
                      <p>{selectedProduct.description}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-[10px] text-stone-500 font-mono">
                      <div className="bg-stone-50/80 p-3 rounded-xl border border-stone-200/50">
                        <span className="block text-stone-400 font-bold uppercase text-[9px]">Secure Dispatch</span>
                        <span className="text-stone-850 font-sans font-semibold mt-0.5 block">Insulated Heat-Barrier Wrappers</span>
                      </div>
                      <div className="bg-stone-50/80 p-3 rounded-xl border border-stone-200/50">
                        <span className="block text-stone-400 font-bold uppercase text-[9px]">Backbar Certification</span>
                        <span className="text-stone-850 font-sans font-semibold mt-0.5 block">100% Authorized Salon Grade</span>
                      </div>
                    </div>
                  </div>

                  {/* CLIENT REVIEWS INTEGRATION */}
                  <div className="border-t border-stone-150 pt-5 space-y-5">
                    <div className="pb-3 border-b border-stone-150">
                      <h3 className="font-serif italic text-base font-bold text-stone-900">Client Reviews</h3>
                      <p className="text-[10px] text-stone-500 mt-0.5">Authentic reviews recorded from verified boutique buyers.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
                      {/* Post Review Form Column */}
                      <div className="md:col-span-2 bg-stone-50/50 border border-stone-200/80 p-4 rounded-xl space-y-4 h-fit">
                        <h4 className="font-bold text-stone-900 text-[10px] uppercase tracking-wider">Log Your Evaluation</h4>
                        <form onSubmit={handleSubmitReview} className="space-y-3 text-xs text-left">
                          <div>
                            <label className="block text-[9px] uppercase font-bold text-stone-500 mb-1">Star Grade</label>
                            <div className="flex gap-1.5">
                              {[1, 2, 3, 4, 5].map(num => (
                                <button
                                  key={num}
                                  type="button"
                                  onClick={() => setNewReviewRating(num)}
                                  className="text-lg transition transform active:scale-95 text-[#C59F1B]"
                                >
                                  <Star className={`h-4.5 w-4.5 ${newReviewRating >= num ? 'fill-[#C59F1B]' : 'text-stone-300'}`} />
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="block text-[9px] uppercase font-bold text-stone-500 mb-1">Comments</label>
                            <textarea
                              rows={3}
                              value={newReviewComment}
                              onChange={e => setNewReviewComment(e.target.value)}
                              placeholder="Detail shade effects, texture, or cellular hydration..."
                              className="w-full bg-white text-stone-700 border border-stone-200 p-2 text-xs rounded-lg focus:ring-1 focus:ring-[#B98A72] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[9px] uppercase font-bold text-stone-500 mb-1">Photo Attachment</label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handlePhotoChange}
                              className="w-full text-[9px] file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:bg-stone-200 file:text-stone-700 hover:file:bg-stone-300"
                            />
                            {newReviewPhotoBase64 && (
                              <div className="relative mt-2 w-12 h-12 rounded border border-stone-200 overflow-hidden group">
                                <img src={newReviewPhotoBase64} alt="Preview" className="w-full h-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() => setNewReviewPhotoBase64('')}
                                  className="absolute inset-0 bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 text-[8px] transition"
                                >
                                  Remove
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            type="submit"
                            disabled={submittingReview || !newReviewComment.trim()}
                            className="w-full bg-[#B98A72] text-white py-2 rounded-xl text-[9px] uppercase tracking-wider font-extrabold hover:bg-[#A57861] transition disabled:opacity-40"
                          >
                            {submittingReview ? 'Publishing...' : 'Submit Evaluation'}
                          </button>
                        </form>
                      </div>

                      {/* Reviews Listing Column */}
                      <div className="md:col-span-3 space-y-3.5 text-left">
                        <h4 className="font-bold text-stone-900 text-[10px] uppercase tracking-wider">Patron Verified Feedbacks ({reviews.length})</h4>
                        
                        {loadingReviews ? (
                          <div className="py-8 text-center text-stone-400 text-xs italic">Loading active feed...</div>
                        ) : reviews.length === 0 ? (
                          <div className="py-8 text-center text-stone-400 text-xs italic">No feedbacks logged yet. Be the first to express.</div>
                        ) : (
                          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1.5 scrollbar-thin">
                            {reviews.map((r: any) => (
                              <div key={r.id} className="bg-stone-50 border border-stone-150 p-4 rounded-xl space-y-2.5 text-xs">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <p className="font-semibold text-stone-900 text-[11px]">{r.userName}</p>
                                      {r.verifiedPurchase && (
                                        <span className="bg-green-100 text-green-700 text-[8px] font-extrabold uppercase px-1 rounded flex items-center gap-0.5">
                                          <ShieldCheck size={8} /> verified patron
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex gap-1 items-center mt-1">
                                      <div className="flex text-[#C59F1B]">
                                        {Array.from({ length: 5 }).map((_, idx) => (
                                          <Star key={idx} className={`h-2.5 w-2.5 ${idx < r.rating ? 'fill-[#C59F1B] text-[#C59F1B]' : 'text-stone-200'}`} />
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-[9px] text-stone-400 font-mono">
                                      {new Date(r.createdAt).toLocaleDateString()}
                                    </span>
                                    {isAdmin && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteReview(r.id)}
                                        className="text-stone-400 hover:text-red-500 hover:bg-stone-200/50 p-1 rounded transition cursor-pointer"
                                        title="Delete Review"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <p className="text-stone-705 leading-relaxed text-[11px] italic">
                                  "{r.comment}"
                                </p>

                                {r.images && r.images.length > 0 && (
                                  <div className="flex gap-1.5 pt-1">
                                    {r.images.map((img: string, index: number) => (
                                      <div key={index} className="w-12 h-12 rounded border border-stone-200 overflow-hidden">
                                        <img src={img} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                </div>

                {/* RIGHT SIDE: PERSISTENT STICKY CHECKOUT & VARIANT PICKER PANEL */}
                <div className="w-full md:w-2/5 p-5 md:p-6 bg-[#FCFAF8] overflow-y-auto flex flex-col justify-between border-t md:border-t-0 border-stone-150 scrollbar-thin">
                  
                  {/* Part A: Currently Selected Shade/Variant Details */}
                  <div className="space-y-4 pb-5 border-b border-stone-150">
                    <div className="space-y-1 bg-white p-3 rounded-xl border border-stone-200/80">
                      <p className="text-[9px] font-mono uppercase tracking-widest text-stone-400 font-extrabold">Active Selection Spec</p>
                      <div className="flex items-center gap-2 mt-1">
                        {selectedVariant.shadeColor && (
                          <span className="w-4 h-4 rounded-full border border-stone-300 shadow-sm block shrink-0" style={{ backgroundColor: selectedVariant.shadeColor }} />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-serif italic text-xs font-black text-stone-900 truncate">{selectedVariant.name || selectedVariant.shade}</p>
                          <p className="text-[9px] text-stone-400 font-mono inline-block font-bold">SKU: {selectedVariant.sku || 'SKU-AUTHENTIC'}</p>
                        </div>
                        <span className="text-[9px] bg-amber-50 text-amber-700 font-bold px-1.5 py-0.5 rounded border border-amber-200/40 font-mono shrink-0">
                          {selectedVariant.stock <= 3 ? `Only ${selectedVariant.stock} left!` : `In stock (${selectedVariant.stock})`}
                        </span>
                      </div>
                    </div>

                    {/* All shade choices listing */}
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-stone-550 uppercase tracking-widest">Toggle Available shades</p>
                      <div className="flex flex-col gap-1.5 max-h-[180px] md:max-h-[220px] overflow-y-auto pr-1 scrollbar-thin">
                        {selectedProduct.variants.map((v: any) => {
                          const active = selectedVariant.id === v.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => {
                                setSelectedVariant(v);
                                setDetailQuantity(1);
                              }}
                              className={`w-full px-3 py-2 border rounded-xl text-left transition duration-200 flex items-center justify-between text-xs cursor-pointer ${
                                active 
                                  ? 'border-[#B98A72] bg-[#FAF1E8] ring-1 ring-[#B98A72]/20' 
                                  : 'border-stone-200 hover:border-stone-350 bg-white'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                {v.shadeColor && (
                                  <span className="w-3 h-3 rounded-full border border-stone-300" style={{ backgroundColor: v.shadeColor }} />
                                )}
                                <div className="truncate">
                                  <span className="font-bold text-stone-900 block leading-tight">{v.name}</span>
                                  <span className="text-[9px] text-stone-400 font-mono italic">{v.size || '50g Formula'}</span>
                                </div>
                              </div>
                              <div className="text-right shrink-0 ml-2">
                                <span className="font-mono font-extrabold text-stone-900 block">₹{v.price}</span>
                                <span className="text-[8px] block font-bold uppercase text-stone-400 tracking-wider">
                                  {v.stock <= 3 ? `Low Stock` : `Available`}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Part B: Dynamic Subtotal Calculating Block & Quantity Toggles */}
                  <div className="py-5 space-y-4">
                    <div className="bg-white p-4 rounded-xl border border-stone-200 flex justify-between items-center shadow-xs">
                      <div>
                        <p className="text-stone-400 text-[9px] uppercase font-bold font-mono tracking-wider">Live Subtotal</p>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <span className="text-base font-black text-[#1C1917] font-serif">
                            ₹{parseFloat(selectedVariant.price) * detailQuantity}
                          </span>
                          {parseFloat(selectedVariant.originalPrice || selectedVariant.price) > parseFloat(selectedVariant.price) && (
                            <span className="text-[10px] text-stone-400 line-through font-mono">
                              ₹{parseFloat(selectedVariant.originalPrice) * detailQuantity}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right flex flex-col items-center">
                        <span className="text-stone-400 text-[9px] uppercase font-bold font-mono tracking-wider mb-1">Batch Qty</span>
                        <div className="flex items-center justify-center gap-2 bg-stone-50 border border-stone-200 py-1 px-1.5 rounded-lg w-fit">
                          <button
                            type="button"
                            onClick={() => setDetailQuantity(Math.max(1, detailQuantity - 1))}
                            className="w-5 h-5 rounded bg-white hover:bg-stone-50 border border-stone-250 flex items-center justify-center font-bold text-stone-700 cursor-pointer shadow-3xs"
                          >
                            <Minus size={9} />
                          </button>
                          <span className="font-mono font-extrabold text-stone-950 text-xs min-w-[14px] text-center">{detailQuantity}</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (detailQuantity >= selectedVariant.stock) {
                                alert(`Cannot add more. We only have ${selectedVariant.stock} left.`);
                                return;
                              }
                              setDetailQuantity(detailQuantity + 1);
                            }}
                            className="w-5 h-5 rounded bg-white hover:bg-stone-50 border border-stone-250 flex items-center justify-center font-bold text-stone-700 cursor-pointer shadow-3xs"
                          >
                            <Plus size={9} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Part C: Checkout triggers & Trust Badges */}
                  <div className="pt-5 space-y-4 border-t border-stone-150">
                    {(() => {
                      const isPreorderActive = (selectedVariant.stock || 0) < 1 || 
                                               selectedVariant.status === 'PRE_ORDER_ELIGIBLE' || 
                                               selectedVariant.preOrderEligible === true || 
                                               (selectedProduct && selectedProduct.status === 'PRE_ORDER_ELIGIBLE');
                      return isPreorderActive ? (
                        <div className="space-y-3">
                          <button
                            type="button"
                            onClick={() => addToCart(selectedProduct, selectedVariant, detailQuantity)}
                            className="w-full bg-gradient-to-r from-rose-700 to-rose-600 hover:from-rose-800 hover:to-rose-700 text-white text-xs font-serif italic font-bold uppercase tracking-widest py-3 rounded-xl transition duration-200 cursor-pointer shadow-md flex items-center justify-center gap-2 border border-black/10"
                          >
                            <Clock size={13} />
                            <span>Pre-Order Now • Pay 20% (₹{(parseFloat(selectedVariant.price) * detailQuantity * 0.20).toFixed(0)})</span>
                          </button>
                          <p className="text-[10px] text-[#A67C52] text-center font-mono mt-1 font-semibold leading-relaxed">
                            📦 Pay ₹{(parseFloat(selectedVariant.price) * detailQuantity * 0.20).toFixed(0)} deposit now to reserve. The remaining balance (80%) will be collected at shipment.
                          </p>

                          <button
                            type="button"
                            onClick={() => {
                              const detected = getProductARCategory(selectedProduct);
                              setArCategory(detected);
                              setIsArOpen(true);
                            }}
                            className="w-full bg-gradient-to-r from-pink-600 to-rose-500 hover:from-pink-700 hover:to-rose-600 text-white text-xs font-serif italic font-bold uppercase tracking-widest py-3 rounded-xl transition duration-200 shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            ✧ Try On in Live AR Camera ✦
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <button
                            type="button"
                            onClick={() => {
                              addToCart(selectedProduct, selectedVariant, detailQuantity);
                              setSelectedProduct(null);
                              setCheckoutStep('checkout');
                            }}
                            className="w-full bg-[#1C1917] hover:bg-stone-900 text-white text-xs font-serif italic font-bold uppercase tracking-widest py-3 rounded-xl transition duration-200 cursor-pointer shadow flex items-center justify-center gap-2 border border-black/10"
                          >
                            <BagIcon size={13} />
                            <span>Buy Now • ₹{parseFloat(selectedVariant.price) * detailQuantity}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const detected = getProductARCategory(selectedProduct);
                              setArCategory(detected);
                              setIsArOpen(true);
                            }}
                            className="w-full bg-gradient-to-r from-pink-600 to-rose-500 hover:from-pink-700 hover:to-rose-600 text-white text-xs font-serif italic font-bold uppercase tracking-widest py-3 rounded-xl transition duration-200 shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            ✧ Try On in Live AR Camera ✦
                          </button>
                        </div>
                      );
                    })()}

                    <div className="bg-[#FAF1E8] border border-[#B98A72]/20 p-3 rounded-xl space-y-1 text-[10px] text-stone-600 leading-normal">
                      <p className="font-extrabold text-stone-900 flex items-center gap-1">
                        <ShieldCheck size={12} className="text-[#B98A72]" /> 
                        Assured Heat Protection Wrap
                      </p>
                      <p>All Luxury Cosmeceuticals dispatch with protective, climate-insulated packaging for peak pigment formula freshness.</p>
                    </div>
                  </div>

                </div>

              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CART & CHECKOUT SLIDE-OVER DRAWER */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden bg-stone-900/40 backdrop-blur-xs flex justify-end">
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="bg-white border-l text-[#1e1b18] border-stone-200 w-full max-w-md h-full flex flex-col justify-between relative shadow-2xl"
            >
              
              {/* Header */}
              <div className="p-5 border-b border-stone-100 flex justify-between items-center bg-stone-50">
                <div className="flex items-center gap-2">
                  <BagIcon size={18} className="text-[#B98A72]" />
                  <h3 className="font-serif italic font-bold text-[#111] text-base">Your Shopping Bag</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    setCheckoutStep('cart');
                  }}
                  className="w-8 h-8 rounded-full hover:bg-stone-250 flex items-center justify-center text-stone-600 transition cursor-pointer border border-stone-200"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                
                {orderFinalSuccess && (
                  <div className="bg-green-50 border border-green-200 p-5 rounded-2xl text-center space-y-3.5 animate-fade-in text-xs">
                    <Check className="mx-auto text-green-700 bg-green-150 p-2.5 rounded-full w-12 h-12 stroke-3" />
                    <p className="font-bold text-green-900 uppercase">Confirmed Dispatch</p>
                    <p className="text-green-700 leading-relaxed">{orderFinalSuccess}</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOrderFinalSuccess(null);
                          setIsCartOpen(false);
                          setCheckoutStep('cart');
                          onGoToOrders();
                        }}
                        className="flex-1 bg-green-700 hover:bg-green-800 text-white font-bold py-2 rounded-xl"
                      >
                        Track Safe Shipments
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderFinalSuccess(null);
                          setIsCartOpen(false);
                          setCheckoutStep('cart');
                        }}
                        className="bg-white border border-green-300 text-green-800 font-medium px-3.5 py-2 rounded-xl"
                      >
                        Keep Browsing
                      </button>
                    </div>
                  </div>
                )}

                {!orderFinalSuccess && checkoutStep === 'cart' && (
                  <div className="space-y-4">
                    {cart.length === 0 ? (
                      <div className="text-center py-16 space-y-3">
                        <ShoppingBag className="mx-auto text-stone-250 stroke-1" size={48} />
                        <p className="text-xs text-stone-500 font-serif italic">Your shopping bag is dreaming of luxury cosmetics...</p>
                        <button
                          type="button"
                          onClick={() => setIsCartOpen(false)}
                          className="bg-stone-900 text-white text-xs px-4 py-2 rounded-full font-semibold uppercase tracking-wider"
                        >
                          Find Products Now
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        <p className="text-[10px] text-stone-500 uppercase font-mono tracking-wider font-bold">Curated selections ({cart.length})</p>
                        
                        {cart.map((item, idx) => (
                          <div key={idx} className="flex gap-3 border border-stone-200 p-3 rounded-xl bg-stone-50/50 hover:bg-stone-50 transition">
                            <div className="w-16 h-16 rounded-xl overflow-hidden bg-white shrink-0 border border-stone-200">
                              <img src={item.image} alt="" className="w-full h-full object-cover" />
                            </div>
                            
                            <div className="flex-1 text-xs space-y-1.5 flex flex-col justify-between">
                              <div>
                                <span className="text-[8px] uppercase tracking-wider text-stone-400 font-bold">{item.brand}</span>
                                <h4 className="font-semibold text-stone-900 limit-text-1">{item.productName}</h4>
                                <p className="text-[10px] text-stone-500 font-medium mt-0.5">{item.variantName}</p>
                              </div>

                              <div className="flex justify-between items-center">
                                <span className="font-mono font-bold text-stone-900">₹{item.price}</span>
                                
                                <div className="flex items-center gap-2 border bg-white border-stone-250 py-0.5 px-2 rounded-lg">
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(idx, -1)}
                                    className="text-stone-500 hover:text-stone-900 font-bold"
                                  >
                                    <Minus size={9} />
                                  </button>
                                  <span className="font-mono font-bold text-[11px] text-stone-800">{item.quantity}</span>
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(idx, 1)}
                                    className="text-stone-500 hover:text-stone-900 font-bold"
                                  >
                                    <Plus size={9} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}

                        {/* Pin Code Shipping Checker in Cart */}
                        <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-2 text-xs">
                          <label className="font-semibold text-stone-800 flex items-center gap-1">
                            <MapPin size={13} className="text-[#B98A72]" />
                            Verify Deliverable pincode
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={pincodeQuery}
                              onChange={e => setPincodeQuery(e.target.value)}
                              placeholder="E.g. 400001"
                              className="bg-white border border-stone-250 rounded-lg px-2.5 py-1.5 text-xs font-medium w-full"
                            />
                            <button
                              type="button"
                              onClick={checkServiceability}
                              className="bg-stone-900 hover:bg-stone-800 text-white font-bold px-3 text-[10px] rounded-lg tracking-wider uppercase shrink-0 cursor-pointer"
                            >
                              Check
                            </button>
                          </div>
                          {pincodeMessage && (
                            <p className={`text-[10px] font-medium leading-relaxed ${pincodeMessage.deliverable ? 'text-green-800 bg-green-50 p-1 px-2 rounded border border-green-200' : 'text-red-800 bg-red-50 p-1 px-2 rounded border border-red-200'}`}>
                              {pincodeMessage.text}
                            </p>
                          )}
                        </div>

                      </div>
                    )}
                  </div>
                )}

                {!orderFinalSuccess && checkoutStep === 'checkout' && (
                  <div className="space-y-5 text-xs animate-fade-in">
                    
                    {checkoutError && (
                      <p className="bg-red-50 text-red-800 p-3 rounded-lg border border-red-200 font-medium">
                        ⚠️ {checkoutError}
                      </p>
                    )}

                    {/* Delivery Address Details */}
                    <div className="space-y-2">
                      <p className="font-bold text-stone-800 uppercase tracking-wider text-[10px]">Select Delivery Location *</p>
                      {addresses.length === 0 ? (
                        <div className="p-3 bg-[#FAF1E8] border border-[#B98A72]/20 text-stone-700 rounded-xl">
                          <p className="font-bold text-stone-900">No Shipping Address Saved yet.</p>
                          <p className="text-[11px] text-stone-500 mt-1">Please close checkout, tap "Saved Addresses" index to file your home, and finalize.</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {addresses.map((addr) => {
                            const isChosen = selectedAddress?.id === addr.id;
                            return (
                              <div
                                key={addr.id}
                                onClick={() => setSelectedAddress(addr)}
                                className={`p-3.5 border rounded-xl cursor-pointer text-left transition ${
                                  isChosen 
                                    ? 'border-[#B98A72] bg-[#FAF1E8]' 
                                    : 'border-stone-200 bg-white hover:bg-stone-50'
                                }`}
                              >
                                <div className="flex justify-between items-center font-bold text-stone-950">
                                  <span>{addr.name}</span>
                                  {isChosen && <Check size={14} className="text-[#B98A72]" />}
                                </div>
                                <p className="text-[11px] text-stone-500 mt-0.5">{addr.phone}</p>
                                <p className="text-[11px] text-stone-600 mt-1">{addr.addressLine}, {addr.city}, {addr.state} - <strong className="font-mono text-stone-900">{addr.pincode}</strong></p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Delivery Notes */}
                    <div className="space-y-1">
                      <label className="font-medium text-stone-700">Delivery Instructions / Landmarks</label>
                      <input
                        type="text"
                        value={deliveryNotes}
                        onChange={e => setDeliveryNotes(e.target.value)}
                        placeholder="Leave at front desk, ring bell..."
                        className="bg-white border border-stone-250 w-full rounded-xl px-3 py-2"
                      />
                    </div>

                    {/* Payment Mode Selector */}
                    <div className="space-y-2">
                      <p className="font-bold text-stone-800 uppercase tracking-wider text-[10px]">Verify Payment Option</p>
                      <div className="grid grid-cols-2 gap-3.5">
                        <button
                          type="button"
                          disabled={hasPreorderItems}
                          onClick={() => !hasPreorderItems && setPaymentMethod('COD')}
                          className={`p-3 border rounded-xl text-center flex flex-col items-center justify-center gap-1 transition ${
                            hasPreorderItems 
                              ? 'border-stone-200 bg-stone-50 text-stone-400 opacity-50 cursor-not-allowed'
                              : paymentMethod === 'COD' 
                                ? 'border-[#B98A72] bg-[#FAF1E8] font-bold cursor-pointer' 
                                : 'border-stone-200 bg-white hover:bg-stone-50 cursor-pointer'
                          }`}
                        >
                          <Clock size={16} className={hasPreorderItems ? "text-stone-300" : "text-stone-705"} />
                          <span className="text-[11px]">COD Handover</span>
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('RAZORPAY')}
                          className={`p-3 border rounded-xl text-center flex flex-col items-center justify-center gap-1 cursor-pointer transition ${
                            paymentMethod === 'RAZORPAY' 
                              ? 'border-[#B98A72] bg-[#FAF1E8] font-bold' 
                              : 'border-stone-200 bg-white hover:bg-stone-50'
                          }`}
                        >
                          <CreditCard size={16} className="text-stone-705" />
                          <span className="text-[11px]">Razorpay Portal</span>
                        </button>
                      </div>
                      {hasPreorderItems && (
                        <p className="text-[10px] text-amber-700 font-sans font-medium mt-1.5 leading-normal bg-amber-50 p-2 border border-amber-200/50 rounded-lg">
                          ⚠️ Cash on Delivery (COD) is disabled for pre-order checkouts. A strict 25% partial gateway token payment must be authorized online to reserve out-of-stock items.
                        </p>
                      )}
                    </div>

                  </div>
                )}

              </div>

              {/* Footer Calculations */}
              {!orderFinalSuccess && cart.length > 0 && (
                <div className="p-5 border-t border-stone-100 bg-stone-50 space-y-4">
                  
                  {/* Coupon Application section (Only in Cart step) */}
                  {checkoutStep === 'cart' && (
                    <div className="space-y-2">
                      <label className="text-[10px] text-stone-500 uppercase tracking-widest font-bold">Apply Campaign Coupon</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponCode}
                          onChange={e => setCouponCode(e.target.value)}
                          placeholder="GOLDEN20, LADIES10..."
                          className="bg-white border border-stone-250 rounded-lg px-2.5 py-1.5 text-xs w-full uppercase"
                        />
                        <button
                          type="button"
                          onClick={applyCoupon}
                          className="bg-[#1C1917] text-white px-4 py-1.5 rounded-lg text-xs font-bold uppercase shrink-0 cursor-pointer hover:bg-stone-850"
                        >
                          Apply
                        </button>
                      </div>
                      
                      {couponError && (
                        <p className="text-[10px] text-red-700 italic font-medium">{couponError}</p>
                      )}
                      
                      {appliedCoupon && (
                        <p className="text-[10px] text-green-800 bg-green-100 p-1 px-2 border border-green-200 rounded font-semibold flex items-center justify-between">
                          <span>🏷️ Coupon {appliedCoupon} applied ({(appliedDiscountRate*100)}% discount)</span>
                          <button 
                            type="button" 
                            onClick={() => { setAppliedCoupon(null); setAppliedDiscountRate(0); }}
                            className="font-bold underline uppercase ml-1"
                          >
                            Remove
                          </button>
                        </p>
                      )}
                      
                      {isPartnerMode && (
                        <div className="bg-[#FAF2EC] border border-[#B98A72]/20 p-2.5 rounded-lg text-stone-800 space-y-0.5">
                          <div className="flex justify-between items-center">
                            <span className="text-[9.5px] font-bold text-[#B98A72] flex items-center gap-1">
                              💼 B2B VIP Trade Discount Active
                            </span>
                            <span className="font-serif italic text-[10.5px] bg-[#B98A72] text-white px-1.5 py-0.5 rounded font-black">{(effectiveDiscountRate*100)}% OFF</span>
                          </div>
                          <p className="text-[9px] text-[#5A5A40] leading-relaxed">
                            Wholesale pricing is automatically applied to all stock arrivals, jewelry bulk items, and parlor supplies.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Loyalty Points Redemption Panel */}
                  {userPointsBalance > 0 && (
                    <div className="bg-[#FAF9F5] border border-[#B98A72]/20 p-3.5 rounded-xl space-y-1.5 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-stone-800 flex items-center gap-1">
                          <Award size={13} className="text-[#B98A72]" />
                          Redeem Reward Points (1 pt = ₹1)
                        </span>
                        <span className="text-[10px] text-[#B98A72] font-bold">Available: {userPointsBalance} pts</span>
                      </div>
                      
                      <div className="space-y-1.5">
                        <div className="flex gap-2 items-center">
                          <input 
                            type="range" 
                            min="0" 
                            max={Math.min(userPointsBalance, cartSubtotal - discountAmount)} 
                            value={pointsToRedeem}
                            onChange={(e) => setPointsToRedeem(parseInt(e.target.value) || 0)}
                            className="flex-1 accent-[#B98A72] h-1.5 bg-stone-200 rounded-lg cursor-pointer"
                          />
                          <span className="font-mono font-bold text-stone-900 border border-stone-200 rounded bg-white px-2 py-0.5 text-center shrink-0 min-w-[50px]">
                            {pointsToRedeem}
                          </span>
                        </div>
                        <p className="text-[9px] text-stone-500 italic">Redeeming {pointsToRedeem} points saves additional ₹{pointsToRedeem} on this order!</p>
                      </div>
                    </div>
                  )}

                  {/* Pricing lines */}
                  <div className="text-xs text-stone-700 space-y-1.5 text-slate-705">
                    <div className="flex justify-between">
                      <span>Bag Original Subtotal</span>
                      <span className="font-mono">₹{cartSubtotal}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-[#B98A72] font-semibold">
                        <span>Campaign Discount Saved</span>
                        <span className="font-mono">- ₹{discountAmount}</span>
                      </div>
                    )}
                    {preorderDeferredSum > 0 && (
                      <div className="flex flex-col gap-0.5 bg-rose-50/70 border border-rose-100 p-2.5 rounded-xl text-[11px]">
                        <div className="flex justify-between text-rose-800 font-bold">
                          <span>📦 Pre-Order Balance Deferred</span>
                          <span className="font-mono">- ₹{preorderDeferredSum}</span>
                        </div>
                        <p className="text-[10px] text-stone-500 font-normal leading-relaxed">
                          Deferred 75% balance will be collected later when stock is dispatched.
                        </p>
                      </div>
                    )}
                    {pointsToRedeem > 0 && (
                      <div className="flex justify-between text-green-700 font-semibold">
                        <span>Loyalty Points Redeemed</span>
                        <span className="font-mono">- ₹{pointsToRedeem}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-stone-900 font-bold text-sm pt-2.5 border-t border-stone-200 font-serif">
                      <span>{preorderDeferredSum > 0 ? 'Due Upfront Now' : 'Total Invoice'}</span>
                      <span className="font-mono text-stone-950 font-serif font-bold">₹{finalTotal}</span>
                    </div>
                  </div>

                  {/* Step Action buttons */}
                  {checkoutStep === 'cart' ? (
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('checkout')}
                      className="w-full bg-[#1C1917] hover:bg-stone-850 text-white font-serif italic text-xs font-bold py-3 rounded-full uppercase tracking-wider transition-all cursor-pointer"
                    >
                      Refine Delivery Details ➔
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setCheckoutStep('cart')}
                        className="bg-white border border-stone-250 text-stone-700 px-3 py-3 rounded-full text-xs font-semibold uppercase cursor-pointer hover:bg-stone-50"
                      >
                        Back
                      </button>
                      
                      <button
                        type="button"
                        disabled={isSubmitLoading || addresses.length === 0}
                        onClick={startCheckoutSubmit}
                        className="flex-1 bg-[#1C1917] hover:bg-stone-850 disabled:bg-stone-300 disabled:opacity-50 text-white font-serif italic text-xs font-bold py-3 rounded-full uppercase tracking-wider transition cursor-pointer"
                      >
                        {isSubmitLoading ? 'Transmitting...' : `Complete Order (₹${finalTotal})`}
                      </button>
                    </div>
                  )}

                </div>
              )}

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* RAZORPAY MOCK IN-DEV COUNTDOWN GATEWAY SANDBOX OVERLAY */}
      {pendingRazorpayResponse && (
        <div className="fixed inset-0 bg-stone-950/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl border border-stone-200 p-6 max-w-sm w-full space-y-4 shadow-2xl text-center text-[#1e1b18]">
            <div className="flex justify-between items-center border-b pb-3">
              <span className="text-[10px] uppercase tracking-wide font-bold bg-[#FAF1E8] text-[#B98A72] border border-[#B98A72]/20 px-2.5 py-0.5 rounded-full">
                Developer Sandbox Portal
              </span>
              <span className="text-[10px] text-stone-400 font-semibold font-mono">ID: {pendingRazorpayResponse.orderId}</span>
            </div>

            {hasPreorderItems ? (
              /* Pre-Order specific partial payment via UPI QR Scanner Code Interface */
              <div className="space-y-4">
                <p className="font-serif italic font-medium text-[#B98A72] text-sm leading-snug">
                  ✨ Pre-Order UPI Booking Down-Payment Portal
                </p>
                
                <div className="bg-emerald-50/50 border border-emerald-200/60 p-4 rounded-3xl text-center space-y-3 font-sans">
                  <span className="font-extrabold uppercase tracking-widest text-[9px] text-[#B98A72] border border-[#B98A72]/25 px-2.5 py-0.5 rounded-full bg-orange-50/50">
                    UPI QR Scanner Code Booking
                  </span>
                  
                  {(() => {
                    const upiData = `upi://pay?pa=ladiescorner@ybl&pn=LadiesCorner&am=${pendingRazorpayResponse.amount / 100}&cu=INR`;
                    return (
                      <>
                        <div className="relative mx-auto w-32 h-32 bg-white border-2 border-[#B98A72]/25 p-2 rounded-2xl flex items-center justify-center overflow-hidden">
                          {/* Laser Scan beam scanning animation */}
                          <div className="absolute left-0 right-0 h-[2.5px] bg-[#B98A72] top-0 animate-scanner-scan shadow-[0_0_10px_#B98A72] z-10"></div>
                          <img 
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(upiData)}`}
                            alt="UPI Booking QR Code"
                            className="w-full h-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="text-[10px] text-stone-700 font-medium leading-relaxed">
                          <p>Required Pay Deposit: <span className="font-bold text-natural-primary">₹{(pendingRazorpayResponse.amount / 100).toLocaleString()}</span></p>
                          <span className="text-[8px] uppercase tracking-wider text-emerald-600 font-extrabold block mt-1 animate-pulse">
                            🟢 Live booking agent active / Scan to deposit
                          </span>
                        </div>
                      </>
                    );
                  })()}
                </div>
                
                <p className="text-[10px] text-stone-500 leading-relaxed text-left bg-stone-50 p-3 rounded-xl">
                  By scanning the QR above and authoring booking, your **25% item pre-order advance down-payment** will be received and your product reservation will be secured immediately.
                </p>
              </div>
            ) : (
              /* Standard Razorpay dialog display */
              <>
                <p className="font-serif italic font-medium text-[#111] text-base leading-snug">
                  Secure Simulated Razorpay Gateway pre-authorized checkout charge
                </p>

                <div className="p-4 bg-stone-50 border border-stone-150 rounded-2xl text-xs space-y-2">
                  <div className="flex justify-between text-stone-500 font-semibold">
                    <span>Authorized Invoice Order ID</span>
                    <span className="font-mono text-stone-900 font-bold">{pendingRazorpayResponse.razorpayOrderId}</span>
                  </div>
                  <div className="flex justify-between text-stone-500 font-semibold">
                    <span>Charge Amount Total</span>
                    <span className="font-serif text-[#B98A72] font-bold text-sm">₹{pendingRazorpayResponse.amount / 100}</span>
                  </div>
                </div>

                <p className="text-[11px] text-stone-500 leading-relaxed text-left bg-[#FAF9F7] p-3 rounded-xl">
                  This sandbox is preconfigured in local development. Selecting **Authorized Success Capture** returns simulated payload headers to `/api/verify-payment` automatically adjusting inventory.
                </p>
              </>
            )}

            {/* Simulated gateway buttons */}
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => completeSimulatedPayment(false)}
                className="flex-1 border border-stone-250 hover:bg-stone-50 text-stone-700 py-2.5 rounded-xl text-xs font-bold uppercase transition"
              >
                Abort
              </button>
              <button
                type="button"
                onClick={() => completeSimulatedPayment(true)}
                className="flex-1 bg-green-700 hover:bg-green-800 text-white py-2.5 rounded-xl text-xs font-bold uppercase transition"
              >
                Secure Authorize
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AR VIRTUAL BEAUTY TRY-ON UNDERLAY SCREEN */}
      <AnimatePresence>
        {isArOpen && (
          <ARBeautyTryOn
            productId={selectedProduct?.id}
            productName={selectedProduct?.name}
            productBrand={selectedProduct?.brand}
            initialCategory={arCategory}
            userId={userId}
            userName={userName}
            onAddToCart={(prod, vr, qty) => {
              addToCart(prod, vr, qty);
              setIsArOpen(false);
            }}
            onClose={() => setIsArOpen(false)}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
