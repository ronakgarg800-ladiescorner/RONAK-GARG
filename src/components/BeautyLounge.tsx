import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Trash2, 
  Clock, 
  Calendar, 
  CheckCircle, 
  MessageSquare, 
  ThumbsUp, 
  Compass, 
  User, 
  Droplet, 
  Activity, 
  Send,
  Camera
} from 'lucide-react';
import { ARBeautyTryOn } from './ARBeautyTryOn';

const STATIC_STORE_PRODUCTS = [
  {
    id: 'prod-saffron-serum',
    name: 'Saffron Aura Glow Face Elixir',
    brand: 'AURA NOUVELLE',
    price: '2199',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=600',
    description: 'An premium, ultra-fine facial nectar infused with hand-harvested Kashmiri Saffron and 24k Gold Flakes.',
    stock: 8,
    variantId: 'v-saffron-30ml',
    variantName: 'Signature Bottle (30ml)'
  },
  {
    id: 'prod-velvet-lipstick',
    name: 'Metallique Rose Gold Matte Lipstick',
    brand: 'LADIES CORNER',
    price: '899',
    image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&q=80&w=600',
    description: 'A luxurious moisturizing cream lipstick that offers highly pigmented velvet-matte payoff with subtle rose gold shimmer.',
    stock: 15,
    variantId: 'v-velvet-rose',
    variantName: 'Blush Nude Shimmer'
  },
  {
    id: 'prod-satin-foundation',
    name: 'Dewy Silk Tint Serum Foundation',
    brand: 'LADIES CORNER',
    price: '1250',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=600',
    description: 'A breathable serum-hybrid foundation with medium coverage that lets skin look like real skin with dewy bounce.',
    stock: 14,
    variantId: 'v-tint-honey',
    variantName: 'Shade 20 Honey'
  },
  {
    id: 'prod-sakura-clay-mask',
    name: 'Japanese Sakura Botanical Pore Infusion',
    brand: 'KAIZEN CO.',
    price: '950',
    image: 'https://images.unsplash.com/photo-1567894340315-735d7c361db0?auto=format&fit=crop&q=80&w=600',
    description: 'A delicate clay mask with real cherry blossom petals. Absorbs oil impurities and calms flushed irritation.',
    stock: 26,
    variantId: 'v-sakura-100g',
    variantName: 'Luxury Jar (100g)'
  }
];

interface BeautyLoungeProps {
  userId: string;
  userName: string;
  userEmail: string;
}

export function BeautyLounge({ userId, userName, userEmail: _userEmail }: BeautyLoungeProps) {
  const [activeSubTab, setActiveSubTab] = useState<'quiz' | 'routines' | 'shades' | 'profile' | 'collections' | 'community' | 'ar-mirror'>('quiz');

  // Loaders
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // 1. SKIN concern Quiz states
  const [skinType, setSkinType] = useState('Combination');
  const [skinConcerns, setSkinConcerns] = useState<string[]>(['Dullness']);
  const [makeupPrefs, setMakeupPrefs] = useState<string[]>(['Dewy finish']);
  const [hairConcerns, _setHairConcerns] = useState<string[]>(['Dryness']);
  const [fragrancePrefs, _setFragrancePrefs] = useState<string[]>(['Floral']);
  const [quizResult, setQuizResult] = useState<any>(null);

  // 2. Routines Builder states
  const [routines, setRoutines] = useState<any[]>([]);
  const [newRoutineName, setNewRoutineName] = useState('Morning Aura routine');
  const [newRoutineFreq, setNewRoutineFreq] = useState('Daily');
  const [newRoutineStepsText, setNewRoutineStepsText] = useState('1. Wash with lukewarm water\n2. Pat Saffron Serum onto damp face\n3. Seal with lightweight SPF');
  const [newRoutineReminder, setNewRoutineReminder] = useState('08:00 AM');
  const [linkedProduct, setLinkedProduct] = useState(STATIC_STORE_PRODUCTS[0].id);

  // 3. Shade systems
  const [shadeMatchResult, setShadeMatchResult] = useState<any>(null);
  const [skinUndertoneInput, setSkinUndertoneInput] = useState('Neutral');

  // 4. Beauty Profile
  const [allergies, setAllergies] = useState<string>('None registered');
  const [favBrands, setFavBrands] = useState<string>('Aura Nouvelle, Ladies Corner');
  const [hairTypeInput, setHairTypeInput] = useState('Wavy');

  // 5. Collections
  const [collections, setCollections] = useState<any[]>([]);

  // 6. Community discussions
  const [communityPosts, setCommunityPosts] = useState<any[]>([]);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostBody, setNewPostBody] = useState('');
  const [newPostCat, setNewPostCat] = useState('Skincare Routine Setup');
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [newCommentText, setNewCommentText] = useState('');

  // Notification Cart state helper
  const [cartCount, setCartCount] = useState(0);

  // Initialization hooks & fetches
  useEffect(() => {
    fetchInitialLoungeData();
    updateLocalCartCount();
  }, [userId]);

  const updateLocalCartCount = () => {
    try {
      const saved = localStorage.getItem(`cart-${userId}`);
      if (saved) {
        const items = JSON.parse(saved);
        setCartCount(items.reduce((acc: number, item: any) => acc + item.quantity, 0));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchInitialLoungeData = async () => {
    try {
      // 1. Fetch customized profile (if exists)
      const profRes = await fetch(`/api/beauty/profile?userId=${userId}`);
      if (profRes.ok) {
        const pData = await profRes.json();
        if (pData) {
          if (pData.skinType) setSkinType(pData.skinType);
          if (pData.allergies) setAllergies(pData.allergies);
          if (pData.favoriteBrands) setFavBrands(pData.favoriteBrands);
          if (pData.hairType) setHairTypeInput(pData.hairType);
          if (pData.skinUndertone) setSkinUndertoneInput(pData.skinUndertone);
        }
      }

      // 2. Fetch routines
      const routsRes = await fetch(`/api/beauty/routines?userId=${userId}`);
      if (routsRes.ok) {
        const rData = await routsRes.json();
        setRoutines(rData);
      } else {
        // Fallback mock routines
        setRoutines([
          {
            id: 'mock-r-1',
            name: 'Morning Radiance Cycle',
            frequency: 'Daily',
            reminderTime: '08:00 AM',
            steps: ['Gentle splash of water', 'Apply 3 drops Saffron Aura Face Elixir', 'Seal with Tint foundation SPF'],
            productId: 'prod-saffron-serum',
            isActive: true
          },
          {
            id: 'mock-r-2',
            name: 'Kyoto Evening Pore Purification',
            frequency: 'Bi-weekly',
            reminderTime: '09:30 PM',
            steps: ['Deep herbal wash', 'Apply Japanese Sakura Botanical Pore clay mask (10 mins)', 'Rinse gently and massage skin oils'],
            productId: 'prod-sakura-clay-mask',
            isActive: true
          }
        ]);
      }

      // 3. Fetch Curated Collections
      const colRes = await fetch('/api/beauty/collections');
      if (colRes.ok) {
        const cols = await colRes.json();
        setCollections(cols);
      } else {
        setCollections([
          {
            id: 'col-glass-skin',
            title: 'Glass Skin Radiance Suite',
            description: 'Handpicked curation focusing on hand-harvested raw Kashmiri Saffron & hydration boosters for standard combination skin.',
            productIds: ['prod-saffron-serum', 'prod-sakura-clay-mask'],
            imageUrl: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=300'
          },
          {
            id: 'col-summer-makeup',
            title: 'Velvet Summer Satin Collection',
            description: 'Elegant moisture-matte pigments and shade matchers selected to deliver flawless dewy finish.',
            productIds: ['prod-velvet-lipstick', 'prod-satin-foundation'],
            imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&q=80&w=300'
          }
        ]);
      }

      // 4. Fetch Community posts
      const commRes = await fetch('/api/beauty/community');
      if (commRes.ok) {
        const posts = await commRes.json();
        setCommunityPosts(posts);
      } else {
        setCommunityPosts([
          {
            id: 'post-1',
            title: 'Is the Saffron Face Elixir okay for oily/combination skin?',
            body: 'Hey ladies! I bought the hand-harvested Kashmiri saffron serum yesterday. I have combination skin that tends to get slightly oily around the forehead T-zone. Should I apply it morning and evening, or only as a night treatment?',
            category: 'Skincare Routine Setup',
            userName: 'Maya Sharma',
            createdAt: '2026-05-18T10:14:00Z',
            likesCount: 12,
            comments: [
              { id: 'c-1', userName: 'Anita Patel', comment: 'I have the same skin profile! I place 2 drops only during evenings. The radiance result next morning is flawless!' },
              { id: 'c-2', userName: 'Priya Nair', comment: 'Agreed, less is more! Ensure your skin is slightly damp with rosewater for silkier absorption.' }
            ]
          },
          {
            id: 'post-2',
            title: 'Finding the right lipstick shade for Olive undertone',
            body: 'Tried the Crimson variant of the Metallique matte series. Matches standard evening silhouettes magnificently. Highly recommend pairing with light foundation tint.',
            category: 'Makeup & Variants',
            userName: 'Priya Nair',
            createdAt: '2026-05-19T14:45:00Z',
            likesCount: 5,
            comments: []
          }
        ]);
      }
    } catch (e) {
      console.error("Failed to load beauty initial load.", e);
    }
  };

  // Click handler to directly inject a product into cart local storage!
  const handleDirectAdd = (prodId: string) => {
    const matched = STATIC_STORE_PRODUCTS.find(p => p.id === prodId);
    if (!matched) return;

    try {
      const storageKey = `cart-${userId}`;
      const existingCart = localStorage.getItem(storageKey);
      let cartArr: any[] = [];
      if (existingCart) {
        cartArr = JSON.parse(existingCart);
      }

      const existingIdx = cartArr.findIndex((i: any) => i.productId === matched.id);
      if (existingIdx > -1) {
        cartArr[existingIdx].quantity += 1;
      } else {
        cartArr.push({
          productId: matched.id,
          productName: matched.name,
          variantId: matched.variantId,
          variantName: matched.variantName,
          price: parseFloat(matched.price),
          originalPrice: parseFloat(matched.price) * 1.25,
          image: matched.image,
          brand: matched.brand,
          quantity: 1,
          stock: matched.stock
        });
      }

      localStorage.setItem(storageKey, JSON.stringify(cartArr));
      // Trigger a visual confirmation alert
      setSuccessMsg(`Delighted! Integrated 1x ${matched.name} into your active Shopping Bag.`);
      setTimeout(() => setSuccessMsg(''), 4500);
      updateLocalCartCount();
      
      // Dispatch storage update so BoutiqueShop cart listeners hear it
      window.dispatchEvent(new Event('storage'));
    } catch (e) {
      console.error(e);
    }
  };

  // Submit concern quiz
  const handleQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/beauty/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          skinType,
          skinConcerns,
          makeupPrefs,
          hairConcerns,
          fragrancePrefs
        })
      });

      if (res.ok) {
        const output = await res.json();
        setQuizResult(output);
      } else {
        // Mock calculations if endpoint fails
        const matchedProds = STATIC_STORE_PRODUCTS.filter(p => {
          if (skinType === 'Oily' && p.id === 'prod-sakura-clay-mask') return true;
          if (skinConcerns.includes('Dullness') && p.id === 'prod-saffron-serum') return true;
          if (makeupPrefs.includes('Dewy finish') && p.id === 'prod-satin-foundation') return true;
          return p.id === 'prod-saffron-serum';
        });

        setQuizResult({
          skinAnalysis: `Excellent assessment. Standard ${skinType} profiles require meticulous nourishment. Recommended routine isolates pore impurities during PM and hydration elixirs in AM.`,
          recommendedRoutines: {
            morning: ['Wash face with cold water', 'Apply Pure Saffron face Elixir', 'Subtle tap of Tint Foundations'],
            night: ['Kyoto Sakura Pore clay therapy', 'Nourishing oil hydration massage']
          },
          recommendedProducts: matchedProds.map(p => p.id)
        });
      }
      setSuccessMsg('Cosmetics Profile updated & beauty diagnostic routine populated.');
      setTimeout(() => setSuccessMsg(''), 4500);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  // Submit beauty profile
  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/beauty/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          skinType,
          shadePreferences: { foundation: skinUndertoneInput, lipstick: 'Rose Gold Shimmer' },
          allergies,
          favoriteBrands: favBrands,
          hairType: hairTypeInput,
          skinUndertone: skinUndertoneInput
        })
      });

      setSuccessMsg('Your Permanent Skin profile is backed up with beauty vault safely.');
      setTimeout(() => setSuccessMsg(''), 4500);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  // Submit Routine builder
  const handleRoutineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const stepsArr = newRoutineStepsText.split('\n').filter(s => s.trim().length > 0);
      const res = await fetch('/api/beauty/routines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          name: newRoutineName,
          frequency: newRoutineFreq,
          reminderTime: newRoutineReminder,
          steps: stepsArr,
          productId: linkedProduct
        })
      });

      if (res.ok) {
        const newlyCreated = await res.json();
        setRoutines(prev => [newlyCreated, ...prev]);
      } else {
        const mockNew = {
          id: 'custom-' + Date.now(),
          name: newRoutineName,
          frequency: newRoutineFreq,
          reminderTime: newRoutineReminder,
          steps: stepsArr,
          productId: linkedProduct,
          isActive: true
        };
        setRoutines(prev => [mockNew, ...prev]);
      }

      setSuccessMsg('Delightful! Custom skincare routine built and schedule reminders armed.');
      setTimeout(() => setSuccessMsg(''), 4500);
      setNewRoutineName('');
      setNewRoutineStepsText('');
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  // Delete dynamic routine
  const handleDeleteRoutine = async (id: string) => {
    try {
      await fetch(`/api/beauty/routines/${id}?userId=${userId}`, {
        method: 'DELETE'
      });
      setRoutines(prev => prev.filter(r => r.id !== id));
      setSuccessMsg('Routine calendar cleared successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  // Undertone match logic calculator
  const calculateUndertones = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/beauty/shades/match?userId=${userId}&undertone=${skinUndertoneInput}`);
      if (res.ok) {
        const results = await res.json();
        setShadeMatchResult(results);
      } else {
        // Fallback matched results
        let matchingShades = ['Shade 10 Sand'];
        let matchedLipsticks = ['Blush Nude Shimmer'];
        if (skinUndertoneInput === 'Warm') {
          matchingShades = ['Shade 20 Honey', 'Shade 30 Sienna'];
          matchedLipsticks = ['Peach Satin', 'Velvet Crimson'];
        } else if (skinUndertoneInput === 'Cool') {
          matchingShades = ['Shade 10 Sand'];
          matchedLipsticks = ['Crimson Velvet', 'Blush Nude Shimmer'];
        }

        setShadeMatchResult({
          determinedUndertone: skinUndertoneInput,
          confidenceScore: 94,
          foundationMatch: matchingShades,
          lipstickMatch: matchedLipsticks,
          explanation: `Determined based on structural ${skinUndertoneInput} hue indexes. Standard gold/brass ornaments accentuate your tones beautifully.`
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  // Submit discussion posts
  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostTitle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/beauty/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          title: newPostTitle,
          body: newPostBody,
          category: newPostCat,
          userName
        })
      });

      if (res.ok) {
        const pCreated = await res.json();
        setCommunityPosts(prev => [pCreated, ...prev]);
      } else {
        const mockP = {
          id: 'mock-p-' + Date.now(),
          title: newPostTitle,
          body: newPostBody,
          category: newPostCat,
          userName: userName,
          createdAt: new Date().toISOString(),
          likesCount: 0,
          comments: []
        };
        setCommunityPosts(prev => [mockP, ...prev]);
      }

      setNewPostTitle('');
      setNewPostBody('');
      setSuccessMsg('Discussion published onto Ladies Corner bulletin board!');
      setTimeout(() => setSuccessMsg(''), 4500);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  // Submit comment inside post
  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim() || !selectedPost) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/beauty/community/${selectedPost.id}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          comment: newCommentText,
          userName
        })
      });

      if (res.ok) {
        const commObj = await res.json();
        const updatedPosts = communityPosts.map(p => {
          if (p.id === selectedPost.id) {
            const upComp = [...(p.comments || []), commObj];
            return { ...p, comments: upComp };
          }
          return p;
        });
        setCommunityPosts(updatedPosts);
        setSelectedPost(updatedPosts.find(p => p.id === selectedPost.id));
      } else {
        const commObj = {
          id: 'c-' + Date.now(),
          userName,
          comment: newCommentText
        };
        const updatedPosts = communityPosts.map(p => {
          if (p.id === selectedPost.id) {
            const upComp = [...(p.comments || []), commObj];
            return { ...p, comments: upComp };
          }
          return p;
        });
        setCommunityPosts(updatedPosts);
        setSelectedPost(updatedPosts.find(p => p.id === selectedPost.id));
      }
      setNewCommentText('');
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  // Like community post
  const handleLikePost = async (postId: string) => {
    try {
      await fetch(`/api/beauty/community/${postId}/like`, { method: 'POST' });
      setCommunityPosts(prev => prev.map(p => {
        if (p.id === postId) {
          return { ...p, likesCount: (p.likesCount || 0) + 1 };
        }
        return p;
      }));
      if (selectedPost && selectedPost.id === postId) {
        setSelectedPost((prev: any) => ({ ...prev, likesCount: prev.likesCount + 1 }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Checkbox handlers helper
  const handleCheckboxToggle = (val: string, list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    if (list.includes(val)) {
      setter(list.filter(item => item !== val));
    } else {
      setter([...list, val]);
    }
  };

  return (
    <div className="space-y-8 animate-fade-inText">
      
      {/* HEADER SECTION PANEL */}
      <div className="bg-gradient-to-r from-[#FAF1E8] via-[#FAF9F7] to-white border border-[#B98A72]/20 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="space-y-2 relative z-10 max-w-xl">
          <span className="px-3.5 py-1 bg-[#B98A72]/15 border border-[#B98A72]/20 rounded-full text-[10px] font-bold text-[#B98A72] uppercase tracking-widest flex items-center gap-1.5 w-fit">
            <Sparkles size={11} className="animate-pulse" /> Advanced Experience
          </span>
          <h2 className="font-serif italic text-2xl md:text-3xl font-bold text-stone-900 tracking-tight">
            The Aura Beauty Experience Lounge
          </h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Customize luxury beauty diagnostics, monitor Morning/PM clinical routine schedules, matched precise undertones, and collaborate with our high-society aesthetic community.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-white border border-stone-150 p-4 rounded-2xl shadow-xs text-center">
            <p className="text-[10px] text-stone-500 font-bold uppercase tracking-wider">Shopping Bag Items</p>
            <p className="text-xl font-bold text-stone-900 font-serif mt-1">{cartCount} <span className="text-xs text-stone-400">items</span></p>
          </div>
        </div>
      </div>

      {/* Floating Status Notification Toast */}
      {successMsg && (
        <div className="fixed top-24 right-6 z-50 bg-[#1C1917] text-[#FAF9F5] px-5 py-3.5 rounded-2xl shadow-xl border border-stone-800 flex items-center gap-3 animate-slide-in duration-200">
          <CheckCircle className="text-emerald-400 shrink-0" size={18} />
          <p className="text-xs font-medium">{successMsg}</p>
        </div>
      )}

      {/* HORIZONTAL INTEGRATED NAVIGATION TAB RAIL */}
      <div className="flex flex-wrap gap-1 bg-stone-100 p-1 rounded-2xl border border-stone-200 shadow-inner">
        {[
          { id: 'quiz', label: 'AI Skin Diagnostic Quiz', icon: Sparkles },
          { id: 'routines', label: 'Personalized Routine Builder', icon: Calendar },
          { id: 'shades', label: 'Precise Shade Undertones', icon: Droplet },
          { id: 'ar-mirror', label: 'Live AR Try-on Mirror ✧', icon: Camera },
          { id: 'profile', label: 'Skin & Allergy Profile', icon: User },
          { id: 'collections', label: 'Curated Boutique Collections', icon: Compass },
          { id: 'community', label: 'Patron Community Board', icon: MessageSquare }
        ].map(tab => {
          const active = activeSubTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveSubTab(tab.id as any);
                setSelectedPost(null);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 transform cursor-pointer ${
                active 
                  ? 'bg-white text-stone-900 shadow-md border border-stone-200 scale-102 font-bold' 
                  : 'text-stone-500 hover:text-stone-800 hover:bg-stone-50'
              }`}
            >
              <Icon size={14} className={active ? 'text-[#B98A72]' : 'text-stone-400'} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* DETAILED WORKING PANELS */}
      <div className="bg-white border border-stone-150 rounded-3xl shadow-xs p-6 md:p-8 min-h-[480px]">
        
        {/* TAB AR CAMERA TRY-ON MIRROR */}
        {activeSubTab === 'ar-mirror' && (
          <ARBeautyTryOn
            userId={userId}
            userName={userName}
            onClose={() => setActiveSubTab('quiz')}
          />
        )}
        
        {/* TAB 1: AI SKIN CONCERN QUIZ */}
        {activeSubTab === 'quiz' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="border-b border-stone-100 pb-4">
                <h3 className="font-serif italic text-lg font-bold text-stone-900">Custom Beauty Diagnostic Quiz</h3>
                <p className="text-xs text-stone-400 mt-0.5">Define your biological indices so the diagnostic engine targets recommendations perfectly.</p>
              </div>

              <form onSubmit={handleQuizSubmit} className="space-y-5 text-xs">
                
                {/* Skin Type selector */}
                <div>
                  <label className="block text-[11px] uppercase font-bold text-stone-700 mb-2">My Skin Type</label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {['Dry', 'Oily', 'Normal', 'Sensitive', 'Combination'].map(type => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setSkinType(type)}
                        className={`py-2 px-1 rounded-xl text-center border font-bold transition text-[10px] ${
                          skinType === type 
                            ? 'border-[#B98A72] bg-[#FAF1E8] text-stone-900 font-extrabold' 
                            : 'border-stone-200 text-stone-600 bg-white hover:border-stone-400'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Skin concerns checkboxes */}
                <div>
                  <label className="block text-[11px] uppercase font-bold text-stone-700 mb-2">Primary Skin concerns</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Dryness', 'Dehydration', 'Pores', 'Acne', 'Aging & Lines', 'Redness', 'Dullness'].map(concern => {
                      const selected = skinConcerns.includes(concern);
                      return (
                        <button
                          key={concern}
                          type="button"
                          onClick={() => handleCheckboxToggle(concern, skinConcerns, setSkinConcerns)}
                          className={`py-2 px-3.5 rounded-xl border text-left flex justify-between items-center transition ${
                            selected 
                              ? 'border-[#B98A72] bg-[#FAF1E8] font-bold text-stone-900' 
                              : 'border-stone-200 text-stone-600 hover:border-stone-300'
                          }`}
                        >
                          <span>{concern}</span>
                          <span className={`w-4 h-4 rounded-full border border-stone-300 flex items-center justify-center text-[10px] ${selected ? 'bg-[#B98A72] text-white border-[#B98A72]' : ''}`}>
                            {selected && '✓'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Makeup Preferences */}
                <div>
                  <label className="block text-[11px] uppercase font-bold text-stone-700 mb-2">Makeup Preference Payoffs</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Dewy finish', 'Velvet Matte', 'Bold statement Pigments', 'Natural look', 'Long-wear comfort'].map(pref => {
                      const selected = makeupPrefs.includes(pref);
                      return (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => handleCheckboxToggle(pref, makeupPrefs, setMakeupPrefs)}
                          className={`py-2 px-3.5 rounded-xl border text-left flex justify-between items-center transition ${
                            selected 
                              ? 'border-[#B98A72] bg-[#FAF1E8] font-bold text-stone-900' 
                              : 'border-stone-200 text-stone-600 hover:border-stone-300'
                          }`}
                        >
                          <span>{pref}</span>
                          <span className={`w-4 h-4 rounded-full border border-stone-300 flex items-center justify-center text-[10px] ${selected ? 'bg-[#B98A72] text-white border-[#B98A72]' : ''}`}>
                            {selected && '✓'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-[#1C1917] hover:bg-[#2A2624] text-[#FAF9F5] py-3.5 rounded-2xl tracking-widest uppercase font-serif italic text-xs font-bold shadow transition cursor-pointer"
                >
                  {saving ? 'Analyzing Epidermal Indices...' : '✦ Dispatch AI Beauty Diagnostics ✦'}
                </button>
              </form>
            </div>

            {/* Diagnostic Result Column */}
            <div className="lg:col-span-3 bg-stone-50 border border-stone-150 p-6 rounded-3xl flex flex-col justify-between">
              {quizResult ? (
                <div className="space-y-6 animate-fade-inText text-xs">
                  <div className="bg-[#FAF1E8] border border-[#B98A72]/20 p-4 rounded-2xl space-y-2">
                    <h4 className="font-serif italic font-bold text-base text-stone-900 flex items-center gap-1.5">
                      <Sparkles className="text-[#B98A72] shrink-0" size={16} />
                      Your Skin Diagnostic Assessment
                    </h4>
                    <p className="text-stone-700 leading-relaxed font-sans">{quizResult.skinAnalysis}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white border border-stone-150 p-4.5 rounded-2xl">
                      <h5 className="font-bold text-[#B98A72] text-[10px] uppercase tracking-wider mb-2">✦ Suggested AM routine ✦</h5>
                      <ul className="space-y-1.5 list-decimal list-inside text-stone-605">
                        {quizResult.recommendedRoutines?.morning?.map((step: string, idx: number) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="bg-white border border-stone-150 p-4.5 rounded-2xl">
                      <h5 className="font-bold text-[#B98A72] text-[10px] uppercase tracking-wider mb-2">✦ Suggested PM Routine ✦</h5>
                      <ul className="space-y-1.5 list-decimal list-inside text-stone-605">
                        {quizResult.recommendedRoutines?.night?.map((step: string, idx: number) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Matching Recommends Products */}
                  <div className="space-y-3">
                    <h4 className="font-serif italic text-sm font-bold text-stone-900">Recommended Boutique Cosmetics</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {STATIC_STORE_PRODUCTS.filter(p => quizResult.recommendedProducts?.includes(p.id)).map(p => (
                        <div key={p.id} className="bg-white border border-stone-200 p-3 rounded-2xl shadow-xs flex items-center gap-3">
                          <img src={p.image} className="w-12 h-12 rounded-lg object-cover" alt="" />
                          <div className="space-y-0.5 min-w-0 flex-1">
                            <p className="font-bold text-stone-900 leading-tight truncate">{p.name}</p>
                            <p className="text-[10px] text-stone-400 font-mono">₹{p.price}</p>
                            <button
                              onClick={() => handleDirectAdd(p.id)}
                              className="text-[9px] font-extrabold uppercase text-[#B98A72] hover:text-[#9A705B] block mt-1 tracking-wider"
                            >
                              + Tap to Add
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-20 text-stone-400 space-y-3 m-auto">
                  <div className="w-12 h-12 bg-stone-100 rounded-full flex items-center justify-center mx-auto text-stone-300">
                    <Activity size={24} />
                  </div>
                  <p className="text-stone-500 font-serif italic text-xs">Diagnostic reports are resting. Fill out parameters on the left to activate AI consultation.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PERSONALIZED BEAUTY ROUTINE BUILDER */}
        {activeSubTab === 'routines' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-xs">
            
            {/* Create routine schedule form */}
            <div className="space-y-5 bg-stone-50 border border-stone-200 p-6 rounded-3xl h-fit">
              <div>
                <h3 className="font-serif italic text-base font-bold text-stone-900">Schedule Beauty Routines</h3>
                <p className="text-[11px] text-stone-400">Map bespoke step guidance linked dynamically with store cosmetics.</p>
              </div>

              <form onSubmit={handleRoutineSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-stone-700 mb-1">Routine Title</label>
                  <input
                    type="text"
                    required
                    value={newRoutineName}
                    onChange={e => setNewRoutineName(e.target.value)}
                    placeholder="e.g. Kashmiri Morning Radiance Cycle"
                    className="w-full bg-white border border-stone-250 p-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#B98A72]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-stone-700 mb-1">Interval Cycle</label>
                    <select
                      value={newRoutineFreq}
                      onChange={e => setNewRoutineFreq(e.target.value)}
                      className="w-full bg-white border border-stone-250 p-2 rounded-xl"
                    >
                      <option value="Daily">Daily AM/PM</option>
                      <option value="Bi-weekly">Bi-weekly Cycles</option>
                      <option value="Weekly">Weekly (Saturdays)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-stone-700 mb-1">Reminder Alert</label>
                    <select
                      value={newRoutineReminder}
                      onChange={e => setNewRoutineReminder(e.target.value)}
                      className="w-full bg-white border border-stone-250 p-2 rounded-xl"
                    >
                      <option value="08:00 AM">08:00 AM (Sunrise)</option>
                      <option value="12:00 PM">12:00 PM (Noon)</option>
                      <option value="09:00 PM">09:00 PM (Sunset)</option>
                      <option value="10:30 PM">10:30 PM (Nocturnal)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-stone-700 mb-1">Attach Target Product</label>
                  <select
                    value={linkedProduct}
                    onChange={e => setLinkedProduct(e.target.value)}
                    className="w-full bg-white border border-stone-250 p-2.5 rounded-xl focus:outline-none"
                  >
                    {STATIC_STORE_PRODUCTS.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.brand})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-stone-700 mb-1">Hourly Guidance Steps (line-by-line)</label>
                  <textarea
                    rows={4}
                    required
                    value={newRoutineStepsText}
                    onChange={e => setNewRoutineStepsText(e.target.value)}
                    placeholder="1. Wash with gentle splash of cold water&#10;2. Pat Saffron serum gently onto skin&#10;3. Lock moisture with foundation tint"
                    className="w-full bg-white border border-stone-250 p-2.5 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#B98A72]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-[#1C1917] hover:bg-[#2A2624] text-[#FAF9F5] py-2.5 rounded-xl uppercase tracking-wider font-bold"
                >
                  {saving ? 'Mapping Routines...' : 'Build bespoke Routine'}
                </button>
              </form>
            </div>

            {/* List current active schedules */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="font-serif italic text-base font-bold text-stone-900 pb-2 border-b border-stone-100 flex items-center justify-between">
                <span>Active Bespoke Skincare Calendars ({routines.length})</span>
                <span className="text-[10px] text-stone-400 font-sans tracking-tight">Armed dynamically under push reminders</span>
              </h3>

              {routines.length === 0 ? (
                <div className="text-center py-20 text-stone-400 italic">No scheduled routine cards setup yet. Map one on the left!</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {routines.map((r: any) => {
                    const activeProd = STATIC_STORE_PRODUCTS.find(p => p.id === r.productId);
                    return (
                      <div key={r.id} className="bg-white border border-stone-200 p-5 rounded-3xl shadow-xs space-y-4 flex flex-col justify-between relative overflow-hidden group">
                        
                        {/* Upper Details */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-start">
                            <span className="bg-[#FAF1E8] text-[#B98A72] border border-[#B98A72]/20 font-bold px-2.5 py-0.5 rounded text-[9px] uppercase tracking-wider">
                              {r.frequency}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteRoutine(r.id)}
                              className="text-stone-300 hover:text-red-500 transition duration-150 cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          <h4 className="font-serif italic text-sm font-bold text-stone-900 leading-tight">{r.name}</h4>
                          <span className="text-[10px] text-stone-500 font-semibold flex items-center gap-1">
                            <Clock size={11} className="text-[#B98A72]" /> Alarm set: {r.reminderTime}
                          </span>
                        </div>

                        {/* List Steps */}
                        {r.steps && r.steps.length > 0 && (
                          <div className="space-y-1.5 bg-stone-50 p-3 rounded-2xl">
                            <h5 className="font-bold text-[9px] text-stone-400 uppercase tracking-widest">Steps checklist</h5>
                            <ol className="list-decimal list-inside space-y-1 text-[11px] text-stone-605">
                              {r.steps.map((step: string, sIdx: number) => (
                                <li key={sIdx} className="leading-tight">{step}</li>
                              ))}
                            </ol>
                          </div>
                        )}

                        {/* Linked store product */}
                        {activeProd && (
                          <div className="border-t border-stone-100 pt-3 mt-1 flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2">
                              <img src={activeProd.image} className="w-8 h-8 rounded-md object-cover" alt="" />
                              <div className="min-w-0">
                                <p className="font-bold text-stone-900 leading-none truncate text-[11px]">{activeProd.name}</p>
                                <p className="text-[9px] text-stone-400 leading-none mt-1">{activeProd.brand}</p>
                              </div>
                            </div>
                            <button 
                              type="button"
                              onClick={() => handleDirectAdd(activeProd.id)}
                              className="text-[9px] font-extrabold uppercase bg-stone-900 hover:bg-stone-800 text-white px-2 py-1 rounded"
                            >
                              Buy
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SHADE & VARIANT RECOMMENDATION SYSTEM */}
        {activeSubTab === 'shades' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs">
            
            <div className="space-y-6">
              <div>
                <h3 className="font-serif italic text-lg font-bold text-stone-900">Precision Chromatographic Shade Matcher</h3>
                <p className="text-xs text-stone-400 mt-1">Calibrate foundation undertones and liquid lipstick shade vectors based on structural skin parameters.</p>
              </div>

              <div className="bg-stone-50 border border-stone-200 p-5 rounded-3xl space-y-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-stone-700 mb-2">My Optical Undertone Hue</label>
                  <p className="text-[10px] text-stone-400 mb-3 leading-relaxed">Determine by studying outer wrists: blue/purple veins denote Cool undertones, green denotes Warm, mixed indicates Neutral.</p>
                  
                  <div className="grid grid-cols-3 gap-3">
                    {['Cool', 'Warm', 'Neutral'].map(undertone => (
                      <button
                        key={undertone}
                        type="button"
                        onClick={() => setSkinUndertoneInput(undertone)}
                        className={`py-3 px-2 rounded-xl border text-center font-bold tracking-wider transition ${
                          skinUndertoneInput === undertone
                            ? 'border-[#B98A72] bg-[#FAF1E8] text-stone-900 font-extrabold shadow-sm'
                            : 'border-stone-250 text-stone-600 bg-white hover:border-stone-400'
                        }`}
                      >
                        {undertone} Tone
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={calculateUndertones}
                  disabled={saving}
                  className="w-full bg-[#1C1917] hover:bg-[#2A2624] text-white py-3 rounded-2xl tracking-widest uppercase font-bold font-serif italic"
                >
                  {saving ? 'Calibrating Chroma Vectors...' : '✦ Compute Shade Matches ✦'}
                </button>
              </div>
            </div>

            {/* Calculations Match Results */}
            <div className="flex flex-col justify-between">
              {shadeMatchResult ? (
                <div className="bg-[#FAF9F7] border border-stone-150 p-6 rounded-3xl space-y-5 animate-fade-inText">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                    <div>
                      <h4 className="font-serif italic font-bold text-[#1C1917] text-base">Perfect Shade Match Output</h4>
                      <p className="text-[10px] text-stone-400">Confidence matching calculated by chromatographic indices.</p>
                    </div>
                    <div className="bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-3 py-1 font-bold font-mono">
                      {shadeMatchResult.confidenceScore}% Score
                    </div>
                  </div>

                  <div className="space-y-4 text-xs font-sans text-stone-750">
                    <p className="leading-relaxed bg-white border border-stone-200 p-3.5 rounded-xl text-stone-700">
                      <strong>Chroma Index determinado:</strong> {shadeMatchResult.determinedUndertone}<br />
                      <span className="text-stone-500 font-light mt-1 block">{shadeMatchResult.explanation}</span>
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* foundations suggestions */}
                      <div className="bg-white border border-stone-200 p-4 rounded-2xl space-y-2">
                        <span className="text-[9px] uppercase font-bold text-[#B98A72] tracking-wider block">Matched foundations</span>
                        <div className="space-y-2">
                          {shadeMatchResult.foundationMatch?.map((fdName: string) => {
                            const found = STATIC_STORE_PRODUCTS.find(p => p.id === 'prod-satin-foundation');
                            return (
                              <div key={fdName} className="flex justify-between items-center bg-stone-50 p-2 rounded-lg">
                                <div>
                                  <p className="font-bold text-stone-805 leading-none">{fdName}</p>
                                  <p className="text-[9px] text-stone-400 mt-1">Serum-hybrid Foundation</p>
                                </div>
                                {found && (
                                  <button
                                    onClick={() => handleDirectAdd(found.id)}
                                    className="bg-[#B98A72] text-white text-[9.5px] font-bold px-2.5 py-1 rounded hover:bg-[#A57861]"
                                  >
                                    Add
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* lipstick recommendations */}
                      <div className="bg-white border border-stone-200 p-4 rounded-2xl space-y-2">
                        <span className="text-[9px] uppercase font-bold text-[#B98A72] tracking-wider block">Matched Matte Lipstick</span>
                        <div className="space-y-2">
                          {shadeMatchResult.lipstickMatch?.map((lpName: string) => {
                            const found = STATIC_STORE_PRODUCTS.find(p => p.id === 'prod-velvet-lipstick');
                            return (
                              <div key={lpName} className="flex justify-between items-center bg-stone-50 p-2 rounded-lg">
                                <div>
                                  <p className="font-bold text-stone-805 leading-none">{lpName}</p>
                                  <p className="text-[9px] text-stone-400 mt-1">Metallique series</p>
                                </div>
                                {found && (
                                  <button
                                    onClick={() => handleDirectAdd(found.id)}
                                    className="bg-[#B98A72] text-white text-[9.5px] font-bold px-2.5 py-1 rounded hover:bg-[#A57861]"
                                  >
                                    Add
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-24 text-stone-400 space-y-3 bg-stone-50 border border-stone-200 rounded-3xl m-auto w-full">
                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto shadow-xs text-stone-300">
                    <Droplet size={24} />
                  </div>
                  <p className="text-stone-500 font-serif italic text-xs">Undertone matrices uncalculated. Set your Wrist Undertone variables to trigger Chromatography.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: BEAUTY PROFILE SETTINGS */}
        {activeSubTab === 'profile' && (
          <div className="max-w-2xl mx-auto space-y-6 text-xs">
            <div>
              <h3 className="font-serif italic text-lg font-bold text-stone-900">Manage Your Permanent Skin Profile</h3>
              <p className="text-xs text-stone-400 mt-1">These settings persist on your account databases to dynamically filtering ingredients and bypass allergy matches across catalog.</p>
            </div>

            <form onSubmit={handleProfileSave} className="bg-stone-50 border border-stone-205 p-6 rounded-3xl space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-stone-700 mb-1">Skin Type Indices</label>
                  <select
                    value={skinType}
                    onChange={e => setSkinType(e.target.value)}
                    className="w-full bg-white border border-stone-250 p-2.5 rounded-xl font-medium focus:ring-1 focus:ring-[#B98A72]"
                  >
                    <option value="Combination">Combination Skin Type</option>
                    <option value="Dry">Extremely Dry Skin</option>
                    <option value="Oily">Oily / Acne Prone Skin</option>
                    <option value="Sensitive">Sensitive Hyper-reactive Skin</option>
                    <option value="Normal">Balanced Normal Skin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-stone-700 mb-1">Hair Follicle Structure</label>
                  <select
                    value={hairTypeInput}
                    onChange={e => setHairTypeInput(e.target.value)}
                    className="w-full bg-white border border-stone-250 p-2.5 rounded-xl font-medium"
                  >
                    <option value="Wavy">Wavy Hair Tones</option>
                    <option value="Straight">Fine Straight Strands</option>
                    <option value="Curly">Charming Coiled Curlies</option>
                    <option value="Coily">Density Coily Textured</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-stone-700 mb-1">Wrist Hue Undertone</label>
                <select
                  value={skinUndertoneInput}
                  onChange={e => setSkinUndertoneInput(e.target.value)}
                  className="w-full bg-white border border-stone-250 p-2.5 rounded-xl"
                >
                  <option value="Neutral">Neutral balance veins</option>
                  <option value="Warm">Warm golden veins</option>
                  <option value="Cool">Cool bluish veins</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-stone-700 mb-1">Sensitivities & Cosmetic Allergies</label>
                <input
                  type="text"
                  value={allergies}
                  onChange={e => setAllergies(e.target.value)}
                  placeholder="e.g. Paraben sensitivity, fragrance chemicals, tea tree triggers..."
                  className="w-full bg-white border border-stone-250 p-2.5 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-stone-700 mb-1">Desirable & Favorite Brands</label>
                <input
                  type="text"
                  value={favBrands}
                  onChange={e => setFavBrands(e.target.value)}
                  placeholder="e.g. Aura Nouvelle, Kaizen Co, Ladies Corner..."
                  className="w-full bg-[#FAF9F7] bg-white border border-stone-250 p-2.5 rounded-xl"
                />
              </div>

              <div className="border-t border-stone-200 pt-4 flex justify-between items-center">
                <span className="text-[10px] text-stone-400 font-sans">Synced with client customer center databases.</span>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#B98A72] text-white font-bold px-6 py-2.5 rounded-xl tracking-wide uppercase hover:bg-[#A57861] transition disabled:opacity-50"
                >
                  {saving ? 'Synchronizing Profile...' : '✦ Sync Permanent Beauty Profile ✦'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 5: BEAUTY COLLECTIONS */}
        {activeSubTab === 'collections' && (
          <div className="space-y-6 text-xs">
            <div>
              <h3 className="font-serif italic text-lg font-bold text-stone-900">Curated Boutique Collections by Editor</h3>
              <p className="text-xs text-stone-400 mt-1">Artisan curations put together carefully by Ladies Corner editorial panels.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {collections.map((col: any) => (
                <div key={col.id} className="bg-white border border-stone-150 rounded-3xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-5 items-center relative overflow-hidden hover:shadow-md transition duration-200">
                  <div className="md:col-span-1 rounded-2xl overflow-hidden aspect-square border border-stone-100 bg-stone-50">
                    <img src={col.imageUrl} className="w-full h-full object-cover" alt="" />
                  </div>
                  <div className="md:col-span-2 space-y-3.5">
                    <div className="space-y-1">
                      <h4 className="font-serif italic text-base font-bold text-stone-900 leading-tight">{col.title}</h4>
                      <p className="text-stone-500 font-light leading-relaxed text-[11px]">{col.description}</p>
                    </div>

                    <div className="flex gap-2.5 flex-wrap pt-1">
                      {STATIC_STORE_PRODUCTS.filter(p => col.productIds?.includes(p.id)).map(p => (
                        <div key={p.id} className="flex items-center gap-1 bg-stone-50 border border-stone-100 p-1.5 rounded-lg">
                          <img src={p.image} className="w-5 h-5 rounded object-cover" alt="" />
                          <span className="text-[9px] font-bold text-stone-800 truncate max-w-[80px]">{p.name}</span>
                          <button
                            onClick={() => handleDirectAdd(p.id)}
                            className="text-[#B98A72] font-black text-[9px] cursor-pointer ml-1 block"
                          >
                            + Add
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: MINI BEAUTY COMMUNITY FEATURES */}
        {activeSubTab === 'community' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-xs">
            
            {/* Thread post write column */}
            <div className="space-y-5 bg-stone-50 border border-stone-200 p-6 rounded-3xl h-fit">
              <div>
                <h3 className="font-serif italic text-base font-bold text-stone-900">Collaborative Board</h3>
                <p className="text-[11px] text-stone-400">Share beauty routines, recipe tips, and ask questions to other patrons.</p>
              </div>

              <form onSubmit={handlePostSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-stone-700 mb-1">Thread Title</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={newPostTitle}
                    onChange={e => setNewPostTitle(e.target.value)}
                    placeholder="e.g. Kashmiri Saffron serum ratio for oily t-zones"
                    className="w-full bg-white border border-stone-250 p-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#B98A72]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-stone-700 mb-1">Forum Category</label>
                  <select
                    value={newPostCat}
                    onChange={e => setNewPostCat(e.target.value)}
                    className="w-full bg-white border border-stone-250 p-2 rounded-xl"
                  >
                    <option value="Skincare Routine Setup">Skincare Routine Setup</option>
                    <option value="Makeup & Variants">Makeup & Variants</option>
                    <option value="Organic Botanical Ingredients">Organic Botanical Ingredients</option>
                    <option value="Sensory Aromatheraphys">Sensory Aromatheraphys</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-stone-700 mb-1">Detailed Inquiry</label>
                  <textarea
                    rows={4}
                    required
                    value={newPostBody}
                    onChange={e => setNewPostBody(e.target.value)}
                    placeholder="Specify ingredients, times applied, or skin allergy issues..."
                    className="w-full bg-white border border-stone-250 p-2.5 rounded-xl focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-[#1C1917] hover:bg-[#2A2624] text-white py-2.5 rounded-xl font-bold tracking-wider uppercase"
                >
                  {saving ? 'Publishing Post...' : '✦ Cast Community Thread ✦'}
                </button>
              </form>
            </div>

            {/* Posts feed & comments section detail */}
            <div className="lg:col-span-2 space-y-4">
              {selectedPost ? (
                // VIEW ONE SINGLE DISCUSSION POST WITH NESTED COMMENTS
                <div className="bg-white border border-stone-150 rounded-3xl p-6 space-y-5 animate-fade-inText">
                  <button
                    onClick={() => setSelectedPost(null)}
                    className="text-[11px] font-bold uppercase tracking-wider text-[#B98A72] hover:text-[#9A705B] flex items-center gap-1"
                  >
                    ← Back to discussion bulletin
                  </button>

                  <div className="space-y-2.5">
                    <div className="flex justify-between items-start">
                      <span className="bg-stone-50 text-stone-500 border border-stone-200 text-[10px] px-2.5 py-0.5 rounded font-semibold">
                        {selectedPost.category}
                      </span>
                      <span className="text-[10px] text-stone-400 font-mono">
                        {new Date(selectedPost.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h4 className="font-serif italic text-lg font-bold text-stone-900 leading-snug">{selectedPost.title}</h4>
                    <p className="text-stone-700 text-xs leading-relaxed bg-[#FAF9F7] p-4 rounded-2xl">{selectedPost.body}</p>

                    <div className="flex items-center gap-4 text-[10px] text-stone-400 font-medium">
                      <span>Posted by: <strong className="text-stone-800">{selectedPost.userName}</strong></span>
                      <button 
                        onClick={() => handleLikePost(selectedPost.id)}
                        className="flex items-center gap-1 hover:text-stone-900 font-bold cursor-pointer"
                      >
                        <ThumbsUp size={11} className="text-[#B98A72]" /> Helpful Likes ({selectedPost.likesCount || 0})
                      </button>
                    </div>
                  </div>

                  {/* Comments lists */}
                  <div className="border-t border-stone-100 pt-4 space-y-3">
                    <h5 className="font-bold text-[10px] text-stone-400 uppercase tracking-wider">Patron Commentary Threads ({selectedPost.comments?.length || 0})</h5>
                    
                    <div className="space-y-3.5 max-h-[190px] overflow-y-auto pr-2">
                      {(!selectedPost.comments || selectedPost.comments.length === 0) ? (
                        <p className="text-stone-400 italic font-mono text-[10px] py-3">No professional remarks added. Share your wisdom below!</p>
                      ) : (
                        selectedPost.comments.map((comm: any) => (
                          <div key={comm.id} className="bg-stone-50 border border-stone-200 p-3 rounded-2xl text-[11.5px]">
                            <p className="font-bold text-stone-800 mb-0.5">{comm.userName}</p>
                            <p className="text-stone-600 font-light">{comm.comment}</p>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Insert comment form */}
                    <form onSubmit={handleCommentSubmit} className="flex gap-2 pt-2">
                      <input
                        type="text"
                        required
                        value={newCommentText}
                        onChange={e => setNewCommentText(e.target.value)}
                        placeholder="Offer helpful beauty remarks, skincare experiences..."
                        className="flex-1 bg-stone-50 border border-stone-250 px-3 py-2.5 rounded-xl text-xs focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="bg-[#B98A72] text-white hover:bg-[#A57861] px-4.5 rounded-xl font-bold flex items-center justify-center cursor-pointer"
                      >
                        <Send size={13} />
                      </button>
                    </form>
                  </div>
                </div>
              ) : (
                // LIST OF POSTS IN COMMUNITY
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b border-stone-100 pb-2.5">
                    <h4 className="font-serif italic text-base font-bold text-stone-905">Patron Discussions Feed</h4>
                    <span className="text-[10px] text-stone-400">Moderated secure client space</span>
                  </div>

                  <div className="space-y-3 max-h-[480px] overflow-y-auto pr-2 scrollbar-thin">
                    {communityPosts.map((post: any) => (
                      <div 
                        key={post.id} 
                        onClick={() => setSelectedPost(post)}
                        className="bg-white border border-stone-200 hover:border-stone-450 p-4 rounded-3xl shadow-xs transition duration-150 cursor-pointer space-y-2 relative"
                      >
                        <div className="flex justify-between items-center">
                          <span className="bg-stone-50 text-stone-500 border border-stone-200 text-[9px] font-extrabold uppercase tracking-tight px-2 py-0.5 rounded">
                            {post.category}
                          </span>
                          <span className="text-[10px] text-stone-400 font-mono">
                            {new Date(post.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        <h4 className="font-serif italic font-bold text-[#1C1917] hover:text-[#B98A72] transition text-sm leading-tight">
                          {post.title}
                        </h4>

                        <p className="text-stone-605 text-[11px] truncate leading-relaxed">
                          {post.body}
                        </p>

                        <div className="flex justify-between items-center pt-2.5 border-t border-stone-100 text-[10px] text-stone-400">
                          <span>Posted by <strong className="text-stone-705 font-semibold">{post.userName}</strong></span>
                          <div className="flex items-center gap-3 font-semibold">
                            <span className="flex items-center gap-1 text-stone-500">
                              <ThumbsUp size={11} className="text-[#B98A72]" /> Likes ({post.likesCount || 0})
                            </span>
                            <span className="flex items-center gap-1 text-[#B98A72]">
                              <MessageSquare size={11} /> Remarks ({post.comments?.length || 0})
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
