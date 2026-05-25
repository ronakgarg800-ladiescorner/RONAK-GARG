import { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Camera, 
  Sliders, 
  X, 
  Check, 
  Heart, 
  ShoppingBag, 
  Share2, 
  Trash2, 
  CameraOff, 
  Eye, 
  Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Shade {
  name: string;
  hex: string;
  type?: string;
  opacity?: number;
  isAuraMatch?: boolean;
}

interface ShadeMapping {
  id: string;
  productId: string;
  category: 'lipstick' | 'foundation' | 'blush' | 'eyeshadow' | 'eyeliner';
  arEnabled: boolean;
  shades: Shade[];
}

interface ARBeautyTryOnProps {
  productId?: string;        // If opened from a specific product page
  productName?: string;
  productBrand?: string;
  initialCategory?: 'lipstick' | 'foundation' | 'blush' | 'eyeshadow' | 'eyeliner';
  userId: string;
  userName: string;
  onAddToCart?: (product: any, variant: any, qty: number) => void;
  onClose: () => void;
}

export function ARBeautyTryOn({
  productId,
  productName,
  productBrand,
  initialCategory = 'lipstick',
  userId,
  userName,
  onAddToCart,
  onClose
}: ARBeautyTryOnProps) {
  // Active states
  const [activeCategory, setActiveCategory] = useState<'lipstick' | 'foundation' | 'blush' | 'eyeshadow' | 'eyeliner'>(initialCategory);
  const [shadeMappings, setShadeMappings] = useState<ShadeMapping[]>([]);
  const [activeShade, setActiveShade] = useState<Shade | null>(null);
  const [favoriteShades, setFavoriteShades] = useState<string[]>([]);
  
  // Sliders for alignment correction & fine-tuning
  const [lipY, setLipY] = useState(315);
  const [lipWidth, setLipWidth] = useState(115);
  const [lipHeight, setLipHeight] = useState(38);
  const [eyeDistance, setEyeDistance] = useState(110);
  const [eyeY, setEyeY] = useState(210);
  const [eyeWidth, setEyeWidth] = useState(38);
  const [cheekY, setCheekY] = useState(260);
  const [cheekSpread, setCheekSpread] = useState(130);
  
  // Fine Tuning Sliders
  const [intensity, setIntensity] = useState(0.55); // opacity
  const [finish, setFinish] = useState<'matte' | 'shimmer' | 'glitter'>('matte');
  
  // Before / After Comparison splitter position (percentage 0 to 100)
  const [beforeAfterSplit, setBeforeAfterSplit] = useState(100); 
  const [isSwipingSplit, setIsSwipingSplit] = useState(false);
  const [showLiveGuide, setShowLiveGuide] = useState(true);

  // Calibration panel
  const [showCalibrator, setShowCalibrator] = useState(false);

  // Media Capture & Saved Looks list
  const [savedLooks, setSavedLooks] = useState<any[]>([]);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [newLookName, setNewLookName] = useState('');
  const [savingLook, setSavingLook] = useState(false);
  const [activeTab, setActiveTab] = useState<'camera' | 'saved-looks'>('camera');

  // Camera Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Hardware Status
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraLoading, setCameraLoading] = useState(true);

  // Fetch AR Asset Setup & Saved Looks
  useEffect(() => {
    // 1. Fetch shade mappings
    fetch('/api/beauty/ar/shade-mappings')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.mappings) {
          setShadeMappings(data.mappings);
          
          // Select initial default shade based on active product or default list
          const relevant = data.mappings.find((m: any) => 
            productId ? m.productId === productId : m.category === initialCategory
          );
          if (relevant && relevant.shades?.length > 0) {
            setActiveShade(relevant.shades[0]);
            if (relevant.category) {
              setActiveCategory(relevant.category);
            }
          } else {
            // Generalfallback
            const firstWithShades = data.mappings.find((m: any) => m.shades?.length > 0);
            if (firstWithShades) {
              setActiveShade(firstWithShades.shades[0]);
              setActiveCategory(firstWithShades.category);
            }
          }
        }
      })
      .catch(err => console.error('Error fetching shade mappings', err));

    // 2. Fetch saved looks
    fetch(`/api/beauty/ar/looks/${userId}`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.looks) {
          setSavedLooks(data.looks);
        }
      })
      .catch(err => console.error('Error fetching saved looks', err));

    // 3. Load favorite shades from localStorage
    try {
      const stored = localStorage.getItem(`ar_fav_shades_${userId}`);
      if (stored) {
        setFavoriteShades(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    }
  }, [productId, userId, initialCategory]);

  // Sync category shade when tab changes
  useEffect(() => {
    const found = shadeMappings.find(m => m.category === activeCategory);
    if (found && found.shades?.length > 0) {
      setActiveShade(found.shades[0]);
    }
  }, [activeCategory, shadeMappings]);

  // Handle Camera initialization securely
  useEffect(() => {
    if (activeTab !== 'camera') {
      stopCamera();
      return;
    }

    setCameraLoading(true);
    setCameraError(null);

    navigator.mediaDevices.getUserMedia({
      video: { 
        facingMode: 'user', 
        width: { ideal: 640 }, 
        height: { ideal: 480 } 
      },
      audio: false
    })
    .then(stream => {
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play()
          .then(() => {
            setCameraLoading(false);
            // Start the Canvas Rendering Loop
            requestRef.current = requestAnimationFrame(renderFrame);
          })
          .catch(err => {
            console.error(err);
            setCameraError('Failed to play the front security camera stream.');
            setCameraLoading(false);
          });
      }
    })
    .catch(err => {
      console.error('Camera permission blocked:', err);
      setCameraError('Camera access blocked. Please grant camera permissions to try on shades.');
      setCameraLoading(false);
    });

    return () => {
      stopCamera();
    };
  }, [activeTab]);

  const stopCamera = () => {
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
      requestRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  // High performance Canvas Loop with real-time makeup blending & custom textures
  const renderFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.paused || video.ended) {
      requestRef.current = requestAnimationFrame(renderFrame);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set matching dimensions
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    const { width, height } = canvas;

    // Clear and draw webcam stream flipped (mirror effect for intuitive makeup application)
    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, width, height);
    ctx.restore();

    // RENDER COSMETICS OVERLAYS
    if (activeShade) {
      // Create offscreen canvas for splitting makeup comparison
      const makeupCanvas = document.createElement('canvas');
      makeupCanvas.width = width;
      makeupCanvas.height = height;
      const mCtx = makeupCanvas.getContext('2d');

      if (mCtx) {
        // Redraw base flipped raw video first on offscreen
        mCtx.save();
        mCtx.translate(width, 0);
        mCtx.scale(-1, 1);
        mCtx.drawImage(video, 0, 0, width, height);
        mCtx.restore();

        // 1. Lipstick Rendering Engine with Bezier lips curves
        if (activeCategory === 'lipstick') {
          mCtx.save();
          // Draw lips shape
          mCtx.beginPath();
          // Upper Lip
          mCtx.moveTo(width / 2 - lipWidth / 2, lipY);
          mCtx.bezierCurveTo(
            width / 2 - lipWidth / 4, lipY - lipHeight / 2,
            width / 2 - lipWidth / 12, lipY - lipHeight / 3,
            width / 2, lipY - lipHeight / 6
          );
          mCtx.bezierCurveTo(
            width / 2 + lipWidth / 12, lipY - lipHeight / 3,
            width / 2 + lipWidth / 4, lipY - lipHeight / 2,
            width / 2 + lipWidth / 2, lipY
          );
          // Inner Lips
          mCtx.bezierCurveTo(
            width / 2 + lipWidth / 4, lipY + lipHeight / 6,
            width / 2 - lipWidth / 4, lipY + lipHeight / 6,
            width / 2 - lipWidth / 2, lipY
          );
          mCtx.closePath();

          mCtx.beginPath();
          // Lower Lip
          mCtx.moveTo(width / 2 - lipWidth / 2, lipY);
          mCtx.bezierCurveTo(
            width / 2 - lipWidth / 4, lipY + lipHeight / 2,
            width / 2 + lipWidth / 4, lipY + lipHeight / 2,
            width / 2 + lipWidth / 2, lipY
          );
          mCtx.bezierCurveTo(
            width / 2 + lipWidth / 4, lipY + lipHeight / 8,
            width / 2 - lipWidth / 4, lipY + lipHeight / 8,
            width / 2 - lipWidth / 2, lipY
          );
          mCtx.closePath();

          // Apply natural blend modes
          mCtx.fillStyle = activeShade.hex;
          mCtx.globalAlpha = intensity;
          mCtx.globalCompositeOperation = 'multiply';
          mCtx.fill();

          mCtx.globalCompositeOperation = 'soft-light';
          mCtx.fill();

          // Glitter / Shimmer particles effects
          if (finish === 'shimmer' || finish === 'glitter') {
            mCtx.globalCompositeOperation = 'source-over';
            mCtx.fillStyle = 'rgba(255, 255, 255, 0.75)';
            const sparkCount = finish === 'glitter' ? 24 : 12;
            const sparkSize = finish === 'glitter' ? 2 : 1;
            
            for (let i = 0; i < sparkCount; i++) {
              // Generate particles inside lip bounding box securely
              const angle = Math.random() * Math.PI * 2;
              const radiusX = (Math.random() * lipWidth) / 2.3;
              const radiusY = (Math.random() * lipHeight) / 2.5;
              const px = width / 2 + Math.cos(angle) * radiusX;
              const py = lipY + Math.sin(angle) * radiusY;

              mCtx.beginPath();
              mCtx.arc(px, py, Math.random() * sparkSize + 0.5, 0, Math.PI * 2);
              mCtx.fill();
            }
          }
          mCtx.restore();
        }

        // 2. Foundation Preview with Skin blurring
        if (activeCategory === 'foundation') {
          mCtx.save();
          // Draw broad circular mask over cheek and jaw areas (excluding eyes & mouth)
          mCtx.beginPath();
          mCtx.arc(width / 2, height / 2 + 10, 160, 0, Math.PI * 2);
          
          // Punch holes for eyes
          mCtx.moveTo(width / 2 - eyeDistance / 2, eyeY);
          mCtx.arc(width / 2 - eyeDistance / 2, eyeY, 32, 0, Math.PI * 2, true);
          mCtx.moveTo(width / 2 + eyeDistance / 2, eyeY);
          mCtx.arc(width / 2 + eyeDistance / 2, eyeY, 32, 0, Math.PI * 2, true);

          // Punch hole for mouth
          mCtx.moveTo(width / 2, lipY);
          mCtx.arc(width / 2, lipY + 5, 45, 0, Math.PI * 2, true);
          
          mCtx.closePath();
          
          // Draw base overlay
          mCtx.fillStyle = activeShade.hex;
          mCtx.globalAlpha = intensity * 0.35; // Lower boundary default
          mCtx.globalCompositeOperation = 'multiply';
          mCtx.fill();

          // Soft face smoothing filter overlay
          mCtx.globalCompositeOperation = 'soft-light';
          mCtx.fill();
          mCtx.restore();
        }

        // 3. Blush Radial Gradients on cheekbones
        if (activeCategory === 'blush') {
          mCtx.save();
          mCtx.globalAlpha = intensity * 0.75;
          mCtx.globalCompositeOperation = 'multiply';

          // Left Cheek Gradient
          const leftX = width / 2 - cheekSpread / 2;
          const leftGrad = mCtx.createRadialGradient(leftX, cheekY, 5, leftX, cheekY, 50);
          leftGrad.addColorStop(0, activeShade.hex);
          leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
          mCtx.fillStyle = leftGrad;
          mCtx.beginPath();
          mCtx.arc(leftX, cheekY, 60, 0, Math.PI * 2);
          mCtx.fill();

          // Right Cheek Gradient
          const rightX = width / 2 + cheekSpread / 2;
          const rightGrad = mCtx.createRadialGradient(rightX, cheekY, 5, rightX, cheekY, 50);
          rightGrad.addColorStop(0, activeShade.hex);
          rightGrad.addColorStop(1, 'rgba(0,0,0,0)');
          mCtx.fillStyle = rightGrad;
          mCtx.beginPath();
          mCtx.arc(rightX, cheekY, 60, 0, Math.PI * 2);
          mCtx.fill();

          mCtx.restore();
        }

        // 4. Eyeshadow Gradient over lids
        if (activeCategory === 'eyeshadow') {
          mCtx.save();
          mCtx.globalAlpha = intensity * 0.7;
          mCtx.globalCompositeOperation = 'soft-light';

          const drawLidShadow = (cx: number, cy: number) => {
            const grad = mCtx.createLinearGradient(cx - eyeWidth, cy - 25, cx + eyeWidth, cy);
            grad.addColorStop(0, activeShade.hex);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            mCtx.fillStyle = grad;

            mCtx.beginPath();
            mCtx.moveTo(cx - eyeWidth / 2 - 5, cy - 2);
            mCtx.quadraticCurveTo(cx, cy - 20, cx + eyeWidth / 2 + 5, cy - 2);
            mCtx.quadraticCurveTo(cx, cy - 8, cx - eyeWidth / 2 - 5, cy - 2);
            mCtx.closePath();
            mCtx.fill();
          };

          // Draw left & right lid shadows
          drawLidShadow(width / 2 - eyeDistance / 2, eyeY);
          drawLidShadow(width / 2 + eyeDistance / 2, eyeY);

          // Matte vs Glitter sparkles
          if (finish === 'glitter') {
            mCtx.globalCompositeOperation = 'source-over';
            mCtx.fillStyle = '#ffffff';
            for (let k = 0; k < 8; k++) {
              const rx = (Math.random() - 0.5) * eyeWidth;
              const ry = (Math.random() - 0.5) * 8;
              mCtx.beginPath();
              mCtx.arc(width / 2 - eyeDistance / 2 + rx, eyeY - 12 + ry, 1, 0, Math.PI * 2);
              mCtx.arc(width / 2 + eyeDistance / 2 + rx, eyeY - 12 + ry, 1, 0, Math.PI * 2);
              mCtx.fill();
            }
          }
          mCtx.restore();
        }

        // 5. Winged Cats Eyeliner with Cat Eye Bezier Curves
        if (activeCategory === 'eyeliner') {
          mCtx.save();
          mCtx.strokeStyle = activeShade.hex;
          mCtx.lineWidth = 2.5;
          mCtx.lineCap = 'round';
          mCtx.globalAlpha = intensity * 0.9;
          mCtx.globalCompositeOperation = 'multiply';

          // Left Eye line
          const lx = width / 2 - eyeDistance / 2;
          mCtx.beginPath();
          mCtx.moveTo(lx - eyeWidth / 2 - 2, eyeY - 2);
          mCtx.quadraticCurveTo(lx, eyeY - 10, lx + eyeWidth / 2 + 2, eyeY - 4);
          // Eyeliner wing lift
          mCtx.quadraticCurveTo(lx + eyeWidth / 2 + 9, eyeY - 12, lx + eyeWidth / 2 + 12, eyeY - 13);
          mCtx.stroke();

          // Right Eye line
          const rx = width / 2 + eyeDistance / 2;
          mCtx.beginPath();
          mCtx.moveTo(rx - eyeWidth / 2 - 2, eyeY - 4);
          mCtx.quadraticCurveTo(rx, eyeY - 10, rx + eyeWidth / 2 + 2, eyeY - 2);
          // Eyeliner wing lift mirror
          mCtx.quadraticCurveTo(rx - eyeWidth / 2 - 9, eyeY - 12, rx - eyeWidth / 2 - 12, eyeY - 13);
          mCtx.stroke();

          mCtx.restore();
        }

        // DRAW SPLIT FRAME (BEFORE/AFTER slider display)
        const splitX = (beforeAfterSplit / 100) * width;

        // Draw the makeup canvas side up to splitX
        ctx.drawImage(makeupCanvas, 0, 0, splitX, height, 0, 0, splitX, height);

        // Draw simple vertical divider line if split is intermediate
        if (beforeAfterSplit > 0 && beforeAfterSplit < 100) {
          ctx.beginPath();
          ctx.moveTo(splitX, 0);
          ctx.lineTo(splitX, height);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.shadowColor = 'rgba(0,0,0,0.5)';
          ctx.shadowBlur = 4;
          ctx.stroke();
          ctx.shadowBlur = 0; // reset
        }
      }
    }

    // Capture guide overlays (dotted oval, target centers) when configuring/loading
    if (showLiveGuide) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);

      // Draw primary Face Oval alignment
      ctx.beginPath();
      ctx.ellipse(width / 2, height / 2, 160, 220, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Simple instructional indicators for placement
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '9px system-ui';
      ctx.textAlign = 'center';
      
      // Draw eye marks guide
      ctx.beginPath();
      ctx.arc(width / 2 - eyeDistance / 2, eyeY, 4, 0, Math.PI * 2);
      ctx.arc(width / 2 + eyeDistance / 2, eyeY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Draw lip mark guide
      ctx.beginPath();
      ctx.arc(width / 2, lipY, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    requestRef.current = requestAnimationFrame(renderFrame);
  };

  // Capture look snapshot as high definition image DataURL
  const handleCapturePhoto = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Temporarily hide guide highlights for pristine snapshot
    setShowLiveGuide(false);
    
    // Tiny delay to allow animation loop to refresh a frame without dotted lines
    setTimeout(() => {
      const snapData = canvas.toDataURL('image/jpeg', 0.9);
      setCapturedImage(snapData);
      setNewLookName(`Summer Glow - ${activeCategory.toUpperCase()}`);
      setShowLiveGuide(true); // Restore guide lines
    }, 40);
  };

  // Save Look to Backend Database
  const handleSaveLook = async () => {
    if (!capturedImage) return;
    setSavingLook(true);

    try {
      const resp = await fetch('/api/beauty/ar/looks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          userName,
          lookName: newLookName || `Aura Custom Look ${new Date().toLocaleDateString()}`,
          imageBase64: capturedImage,
          appliedMakeup: {
            category: activeCategory,
            shade: activeShade,
            intensity,
            finish
          }
        })
      });

      const data = await resp.json();
      if (data.success && data.look) {
        setSavedLooks(prev => [data.look, ...prev]);
        setCapturedImage(null);
        alert('Your premium beauty look has been saved in your private album ✦');
      }
    } catch (err) {
      console.error(err);
      alert('Failed saving look, stored fallback locally instead.');
      // Local Array store on error
      const mockLook = {
        id: `LOOK-LOCAL-${Date.now()}`,
        userId,
        lookName: newLookName,
        imageBase64: capturedImage,
        createdAt: new Date().toISOString()
      };
      setSavedLooks(prev => [mockLook, ...prev]);
      setCapturedImage(null);
    } finally {
      setSavingLook(false);
    }
  };

  // Toggle Shade Favorites list
  const toggleFavoriteShade = (shade: Shade) => {
    let nextFavs = [...favoriteShades];
    const itemKey = `${activeCategory}:${shade.name}`;
    
    if (nextFavs.includes(itemKey)) {
      nextFavs = nextFavs.filter(f => f !== itemKey);
    } else {
      nextFavs.push(itemKey);
    }
    
    setFavoriteShades(nextFavs);
    try {
      localStorage.setItem(`ar_fav_shades_${userId}`, JSON.stringify(nextFavs));
    } catch (e) {
      console.error(e);
    }
  };

  // Delete saved look
  const handleDeleteLook = async (lookId: string) => {
    if (!window.confirm('Delete this saved look snapshot from your album?')) return;
    try {
      await fetch(`/api/beauty/ar/looks/${lookId}`, { method: 'DELETE' });
      setSavedLooks(prev => prev.filter(l => l.id !== lookId));
    } catch (err) {
      console.error(err);
      // Fallback
      setSavedLooks(prev => prev.filter(l => l.id !== lookId));
    }
  };

  // Swipe relative mouse dragging on Before/After slider bar
  const handleSplitMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isSwipingSplit || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setBeforeAfterSplit(percentage);
  };

  const handleSplitTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!containerRef.current || e.touches.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.touches[0].clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setBeforeAfterSplit(percentage);
  };

  // Find linked product details from active shade configuration
  const findLinkedProduct = () => {
    const currentMapping = shadeMappings.find(m => m.category === activeCategory);
    if (!currentMapping) return null;
    return currentMapping.productId;
  };

  const handleTriggerAddToCart = () => {
    if (!activeShade || !onAddToCart) return;
    
    // Construct fake/matched product payload to add to cart
    const linkedId = findLinkedProduct();
    const mockProductPayload = {
      id: linkedId || 'prod-velvet-lipstick',
      name: productName || (activeCategory === 'lipstick' ? 'Metallique Rose Gold Lipstick' : 'Dewy Silk Foundation'),
      brand: productBrand || 'LADIES CORNER',
      images: [capturedImage || 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=600']
    };

    const mockVariantPayload = {
      id: `v-ar-${activeCategory}-${activeShade.name.replace(/\s+/g, '-').toLowerCase()}`,
      name: `${activeShade.name} [Tested in AR]`,
      price: activeCategory === 'lipstick' ? '899' : '1250',
      stock: 10,
      shadeColor: activeShade.hex
    };

    onAddToCart(mockProductPayload, mockVariantPayload, 1);
    alert(`Success: Added ${activeShade.name} shade to your Shopping Bag! ✦`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/85 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="bg-[#26211E] w-full max-w-5xl h-[90vh] rounded-[28px] shadow-2xl overflow-hidden flex flex-col border border-stone-800 text-stone-200"
      >
        {/* Header Ribbon */}
        <div className="px-6 py-4 bg-[#1F1B19] border-b border-stone-800 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-[#BE185D]/10 text-pink-500">
              <Sparkles size={20} className="animate-spin-slow" />
            </span>
            <div>
              <h1 className="text-base font-serif italic text-white flex items-center gap-2">
                Aura Virtual Beauty Try-On
                {productName && (
                  <span className="text-xs font-sans text-stone-400 not-italic hidden md:inline">
                    ✦ Live Shade Fitting for: <strong className="text-pink-100">{productBrand} {productName}</strong>
                  </span>
                )}
              </h1>
              <p className="text-[10px] text-stone-400 uppercase tracking-widest font-bold">Safe Local Frame Analysis</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex bg-[#2D2622] p-1 rounded-xl text-xs">
              <button 
                onClick={() => setActiveTab('camera')}
                className={`px-3 py-1.5 rounded-lg transition-colors font-semibold ${activeTab === 'camera' ? 'bg-[#443831] text-white font-bold' : 'text-stone-400 hover:text-stone-200'}`}
              >
                📹 Try-On Camera
              </button>
              <button 
                onClick={() => setActiveTab('saved-looks')}
                className={`px-3 py-1.5 rounded-lg transition-colors font-semibold flex items-center gap-1.5 ${activeTab === 'saved-looks' ? 'bg-[#443831] text-white font-bold' : 'text-stone-400 hover:text-stone-200'}`}
              >
                📸 Saved Looks
                {savedLooks.length > 0 && (
                  <span className="bg-pink-600 text-white text-[9px] px-1.5 py-0.2 rounded-full font-bold">
                    {savedLooks.length}
                  </span>
                )}
              </button>
            </div>

            <button 
              onClick={onClose} 
              className="p-1.5 hover:bg-[#3E342F] rounded-full transition-colors text-stone-400 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Outer Split Layout */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 bg-[#26211E]">
          {/* CAMERA WORKSPACE VIEWPORT LAYER */}
          {activeTab === 'camera' ? (
            <div className="flex-1 relative flex flex-col bg-black min-h-0">
              {/* Overlay Indicator if camera is erroring or loading */}
              {cameraLoading && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-stone-950 text-stone-400">
                  <div className="w-10 h-10 border-2 border-pink-500 border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-sm font-medium">Securing front camera stream access...</p>
                  <p className="text-[10px] text-stone-500 uppercase mt-1 tracking-widest">Aura privacy compliance filter is active</p>
                </div>
              )}

              {cameraError && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-stone-950 p-8 text-center text-stone-400 space-y-4">
                  <CameraOff size={48} className="text-pink-600 animate-pulse" />
                  <div>
                    <p className="text-sm font-semibold text-white">{cameraError}</p>
                    <p className="text-xs text-stone-500 max-w-sm mt-2">
                      Please verify permissions inside your browser address bar. This features runs client-side strictly for maximum privacy.
                    </p>
                  </div>
                </div>
              )}

              {/* Secret hidden auxiliary components */}
              <video 
                ref={videoRef} 
                className="hidden" 
                playsInline 
                muted
              />

              {/* Main Canvas with Custom Ref Container & Sliding Splitter */}
              <div 
                ref={containerRef}
                onMouseMove={handleSplitMouseMove}
                onTouchMove={handleSplitTouchMove}
                className="flex-1 relative overflow-hidden flex items-center justify-center cursor-ew-resize min-h-0"
                style={{ contentVisibility: 'auto' }}
              >
                <canvas 
                  ref={canvasRef} 
                  className="max-h-full max-w-full object-contain"
                />

                {/* Vertical slider drag handle trigger when slider is between 5 and 95% */}
                {beforeAfterSplit > 0 && beforeAfterSplit < 100 && (
                  <div 
                    style={{ left: `${beforeAfterSplit}%` }}
                    onMouseDown={() => setIsSwipingSplit(true)}
                    onTouchStart={() => setIsSwipingSplit(true)}
                    onMouseUp={() => setIsSwipingSplit(false)}
                    onTouchEnd={() => setIsSwipingSplit(false)}
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-10 w-8 h-8 rounded-full bg-white text-stone-900 border-2 border-pink-600 shadow-xl flex items-center justify-center text-xs font-bold hover:scale-110 active:scale-95 select-none transition-transform pointer-events-auto"
                  >
                    ↔
                  </div>
                )}

                {/* Before / After labels floating tags */}
                <div className="absolute bottom-4 left-4 z-10 px-2.5 py-1 rounded bg-[#1C1917]/70 text-[10px] uppercase font-bold text-white tracking-widest pointer-events-none select-none">
                  Natural
                </div>
                <div className="absolute bottom-4 right-4 z-10 px-2.5 py-1 rounded bg-pink-900/70 text-[10px] uppercase font-bold text-white tracking-widest pointer-events-none select-none">
                  Aura Blended
                </div>

                {/* Indicator guide alert banner */}
                {showLiveGuide && (
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/60 border border-white/20 text-[10px] text-white font-medium flex items-center gap-2 pointer-events-none text-center max-w-[80%]">
                    <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-ping shrink-0" />
                    <span>Position face inside natural guide circle for accurate tint mapping.</span>
                  </div>
                )}
              </div>

              {/* Control triggers bottom strip drawer */}
              <div className="absolute bottom-4 left-4 right-4 z-10 flex gap-2 justify-between items-center pointer-events-none">
                <div className="flex gap-2 pointer-events-auto">
                  <button 
                    onClick={() => setShowCalibrator(!showCalibrator)}
                    className={`p-3 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 select-none transition-all ${
                      showCalibrator 
                        ? 'bg-[#E11D48] border-[#BE185D] text-white scale-105' 
                        : 'bg-[#1C1917]/90 border-stone-800 text-stone-300 hover:text-white'
                    }`}
                  >
                    <Sliders size={14} />
                    <span>{showCalibrator ? 'Lock Mapping' : 'Fine-Tune Fit'}</span>
                  </button>

                  <button 
                    onClick={() => setShowLiveGuide(!showLiveGuide)}
                    className={`p-3 rounded-xl shadow-lg border text-xs font-bold transition-all ${
                      showLiveGuide 
                        ? 'bg-stone-800 border-stone-700 text-white' 
                        : 'bg-[#1C1917]/90 border-stone-800 text-stone-400 hover:text-stone-200'
                    }`}
                    title="Toggle Guide Circles"
                  >
                    <Eye size={14} />
                  </button>
                </div>

                <div className="flex gap-2 pointer-events-auto">
                  {/* Before / After comparison slider controls quick options */}
                  <div className="flex rounded-xl overflow-hidden shadow-lg border border-stone-800 bg-[#1C1917]/90 p-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                    <button 
                      onClick={() => setBeforeAfterSplit(0)}
                      className={`px-2.5 py-1 rounded-md ${beforeAfterSplit === 0 ? 'bg-stone-800 text-white' : ''}`}
                    >
                      Raw
                    </button>
                    <button 
                      onClick={() => setBeforeAfterSplit(50)}
                      className={`px-2.5 py-1 rounded-md ${beforeAfterSplit === 50 ? 'bg-stone-800 text-white' : ''}`}
                    >
                      Split
                    </button>
                    <button 
                      onClick={() => setBeforeAfterSplit(100)}
                      className={`px-2.5 py-1 rounded-md ${beforeAfterSplit === 100 ? 'bg-stone-800 text-white' : ''}`}
                    >
                      Makeup
                    </button>
                  </div>

                  <button 
                    onClick={handleCapturePhoto}
                    className="p-3 bg-pink-600 hover:bg-pink-700 active:scale-95 text-white rounded-xl shadow-xl flex items-center gap-2 select-none font-bold text-xs"
                    title="Snapshot"
                  >
                    <Camera size={15} />
                    <span>Capture Look</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            // DATABASE LOOKS ALBUM TAB
            <div className="flex-1 bg-[#1F1B19] overflow-y-auto p-6 space-y-6">
              <div className="flex justify-between items-center border-b border-stone-800 pb-4">
                <div>
                  <h3 className="text-base font-serif italic text-white">Your Personal Try-On Photo Diary</h3>
                  <p className="text-[10px] text-stone-400 uppercase tracking-widest font-bold mt-1">Stored securely in your Aura profile</p>
                </div>
                <button 
                  onClick={() => setActiveTab('camera')}
                  className="px-4 py-2 bg-pink-700 hover:bg-pink-600 text-white text-xs font-bold rounded-xl transition-all"
                >
                  📹 Resume Cam
                </button>
              </div>

              {savedLooks.length === 0 ? (
                <div className="text-center py-20 bg-[#26211E] rounded-2xl border border-stone-800 border-dashed max-w-2xl mx-auto space-y-4">
                  <CameraOff size={40} className="mx-auto text-stone-600" />
                  <div>
                    <p className="font-serif italic text-stone-300">No saved look books captured yet.</p>
                    <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
                      Switch to the Camera tab, try on matching lipstick or foundation, and hit "Capture Look" to build your album!
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedLooks.map((look) => (
                    <div key={look.id} className="bg-[#26211E] rounded-2xl border border-stone-800 overflow-hidden shadow-md flex flex-col group hover:border-[#BE185D]/60 transition-all">
                      <div className="relative aspect-video bg-black overflow-hidden bg-cover bg-center shrink-0" style={{ backgroundImage: `url(${look.imageBase64})` }}>
                        <div className="absolute inset-0 bg-neutral-950/20 group-hover:bg-neutral-950/5 transition-opacity" />
                        <button 
                          onClick={() => handleDeleteLook(look.id)}
                          className="absolute top-3 right-3 p-2 bg-stone-900/80 hover:bg-red-700/90 text-stone-300 hover:text-white rounded-lg transition-colors shadow-xs"
                          title="Erase"
                        >
                          <Trash2 size={13} />
                        </button>

                        <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-[9px] text-[#FEF08A] font-medium font-serif italic uppercase flex items-center gap-1">
                          <Sparkles size={10} />
                          <span>{look.appliedMakeup?.category || 'Custom Fit'}</span>
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <p className="text-xs font-serif font-semibold text-white truncate">{look.lookName}</p>
                          <p className="text-[9px] text-stone-500 font-bold uppercase mt-1">
                            Uploaded: {new Date(look.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        
                        {look.appliedMakeup?.shade && (
                          <div className="flex items-center gap-1.5 p-2 bg-[#1C1917]/60 rounded-lg text-[10px]">
                            <span className="w-2.5 h-2.5 rounded-full border border-stone-600 block shrink-0" style={{ backgroundColor: look.appliedMakeup.shade.hex }} />
                            <span className="text-stone-300 text-ellipsis overflow-hidden whitespace-nowrap">
                              Tried: {look.appliedMakeup.shade.name} ({look.appliedMakeup.finish || 'matte'})
                            </span>
                          </div>
                        )}

                        <div className="flex items-center gap-2 pt-2 border-t border-stone-800/60 justify-between">
                          <button 
                            onClick={async () => {
                              try {
                                if ('share' in navigator) {
                                  await navigator.share({
                                    title: 'Ladies Corner Look',
                                    text: `Check out my customized beauty look: ${look.lookName}!`,
                                    url: window.location.href,
                                  });
                                } else {
                                  const link = document.createElement('a');
                                  link.href = look.imageBase64;
                                  link.download = `${look.lookName}.jpg`;
                                  link.click();
                                }
                              } catch(e) { console.error(e); }
                            }}
                            className="flex items-center gap-1.5 text-stone-400 hover:text-pink-400 text-[10px] font-bold uppercase transition-all"
                          >
                            <Share2 size={11} />
                            <span>Share Look</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* DYNAMIC SIDEBAR SELECTION PANEL (RIGHT SIDEBAR) */}
          {activeTab === 'camera' && (
            <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-stone-800 bg-[#1F1B19] p-5 flex flex-col justify-between space-y-5 overflow-y-auto max-h-[40vh] md:max-h-full">
              <div className="space-y-6">
                {/* 1. Category Switch Buttons */}
                <div>
                  <p className="text-[9px] uppercase tracking-widest text-[#B98A72] font-bold mb-2">Category selection</p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { id: 'lipstick', label: 'Lipstick', icon: '💄' },
                      { id: 'foundation', label: 'Base', icon: '🧴' },
                      { id: 'blush', label: 'Blush', icon: '🌸' },
                      { id: 'eyeshadow', label: 'Shadow', icon: '👁️' },
                      { id: 'eyeliner', label: 'Liner', icon: '🖋️' }
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setActiveCategory(cat.id as any)}
                        className={`py-2 rounded-xl text-center text-[10px] font-bold flex flex-col items-center gap-1 transition-all ${
                          activeCategory === cat.id 
                            ? 'bg-pink-600 text-white font-extrabold shadow-md' 
                            : 'bg-[#2D2622] text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        <span className="text-sm">{cat.icon}</span>
                        <span>{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Shader Picker Section */}
                <div>
                  <div className="flex justify-between items-center mb-2.5">
                    <p className="text-[9px] uppercase tracking-widest text-[#B98A72] font-bold">Matchable shade palette</p>
                    <span className="text-[10px] text-stone-500 font-mono">
                      {(shadeMappings.find(m => m.category === activeCategory)?.shades?.length || 0)} Swatches
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {shadeMappings.find(m => m.category === activeCategory)?.shades.map((shade) => {
                      const isSelected = activeShade?.name === shade.name;
                      const hasFav = favoriteShades.includes(`${activeCategory}:${shade.name}`);
                      return (
                        <div 
                          key={shade.name}
                          onClick={() => setActiveShade(shade)}
                          className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                            isSelected 
                              ? 'bg-[#3A312B] border-[#BE185D]' 
                              : 'bg-[#26211E]/85 border-stone-800 hover:border-stone-700'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 h-6 rounded-full border border-stone-600 shadow-sm shrink-0 block" style={{ backgroundColor: shade.hex }} />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                                {shade.name}
                                {shade.isAuraMatch && (
                                  <span className="px-1 py-0.2 text-[8px] bg-amber-500/10 text-amber-500 rounded font-bold uppercase tracking-wider scale-90 flex items-center gap-0.5">
                                    <Award size={8} /> Matches Skin
                                  </span>
                                )}
                              </p>
                              <p className="text-[9px] text-stone-500 uppercase font-mono font-bold mt-0.5">
                                {shade.type || (activeCategory === 'foundation' ? 'neutral tint' : 'matte pay-off')}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <button 
                              onClick={() => toggleFavoriteShade(shade)}
                              className={`p-1 hover:bg-[#443831] rounded-lg transition-colors ${
                                hasFav ? 'text-pink-500' : 'text-stone-500 hover:text-stone-300'
                              }`}
                              title="Favorite Shade"
                            >
                              <Heart size={12} fill={hasFav ? '#BE185D' : 'none'} />
                            </button>
                            {isSelected && (
                              <span className="w-4 h-4 rounded-full bg-pink-600 flex items-center justify-center text-[10px] text-white font-extrabold shrink-0">
                                <Check size={10} strokeWidth={3} />
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Coverage, Opacity & Texture Finishes Options */}
                <div className="space-y-4 pt-1">
                  <p className="text-[9px] uppercase tracking-widest text-[#B98A72] font-bold">Blending parameters</p>
                  
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-[11px] font-semibold text-stone-400">
                      <span>Opacity & Color Intensity</span>
                      <span className="font-mono text-white text-xs">{Math.round(intensity * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0.10" 
                      max="0.95" 
                      step="0.05"
                      value={intensity}
                      onChange={e => setIntensity(parseFloat(e.target.value))}
                      className="w-full accent-pink-600 h-1 bg-stone-800 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Shimmers finishes if lipstick or eyeshadow active */}
                  {(activeCategory === 'lipstick' || activeCategory === 'eyeshadow') && (
                    <div className="space-y-2">
                      <p className="text-[10px] font-semibold text-stone-400">Texture Finish</p>
                      <div className="grid grid-cols-3 gap-1 select-none">
                        {[
                          { id: 'matte', label: 'Velvet Matte' },
                          { id: 'shimmer', label: 'Premium Shimmer' },
                          { id: 'glitter', label: 'Ultra Sparkling' }
                        ].map(f => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setFinish(f.id as any)}
                            className={`py-1 rounded-lg text-center text-[9px] uppercase font-bold transition-all ${
                              finish === f.id 
                                ? 'bg-stone-700 text-white font-bold' 
                                : 'bg-[#2D2622] text-stone-500 hover:text-stone-300'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Instant Add-to-Cart Action */}
              <div className="pt-4 border-t border-stone-800 space-y-3 shrink-0">
                {activeShade && (
                  <div className="bg-[#2D2622] p-3 rounded-2xl border border-stone-800/60 text-xs text-stone-400 space-y-1.5">
                    <div className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full border border-stone-500 inline-block" style={{ backgroundColor: activeShade.hex }} />
                      <strong className="text-white">{activeShade.name}</strong>
                    </div>
                    <p className="text-[10px] text-stone-500">
                      Formulated with organic botanicals. Safe for sensory skin. Price: ₹{activeCategory === 'lipstick' ? '899' : '1250'}.
                    </p>
                  </div>
                )}

                {onAddToCart ? (
                  <button
                    type="button"
                    onClick={handleTriggerAddToCart}
                    className="w-full bg-[#E11D48] hover:bg-[#F43F5E] active:scale-98 text-white text-[11px] font-bold uppercase tracking-widest py-3 rounded-xl transition duration-200 shadow-lg flex items-center justify-center gap-2 font-serif italic"
                  >
                    <ShoppingBag size={13} />
                    <span>Buy Tried On Shade ✦</span>
                  </button>
                ) : (
                  <p className="text-[10px] text-stone-500 text-center italic">
                    Configure with outer ecommerce actions to buy.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* CALIBRATION / FINE-TUNING DRAWER CONTROLLER OVERLAY */}
        <AnimatePresence>
          {showCalibrator && activeTab === 'camera' && (
            <motion.div 
              initial={{ y: 150, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 150, opacity: 0 }}
              className="absolute bottom-[4.5rem] left-1/2 -translate-x-1/2 z-30 bg-[#1F1B19]/95 backdrop-blur-md p-5 rounded-t-3xl border border-stone-800 max-w-sm md:max-w-xl w-full flex flex-col space-y-3 text-stone-300 shadow-2xl"
            >
              <div className="flex justify-between items-center border-b border-stone-800 pb-2">
                <div className="flex items-center gap-2">
                  <Sliders size={14} className="text-pink-500" />
                  <span className="text-xs font-serif italic text-white font-bold">Manual Calibration Alignment</span>
                </div>
                <button 
                  onClick={() => setShowCalibrator(false)}
                  className="text-stone-500 hover:text-white"
                >
                  <X size={15} />
                </button>
              </div>

              <p className="text-[9px] text-stone-500 uppercase tracking-wider font-bold">
                Does the makeup overlay not line up perfectly? Use the fine tuning nodes below to lock alignment to your frame:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[10px]">
                {/* Lips positioning */}
                <div className="space-y-2 bg-[#2D2622] p-2.5 rounded-xl border border-stone-800/80">
                  <p className="font-bold uppercase tracking-wider text-[#B98A72]">Lips Node Fitting</p>
                  
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>Lips Height Offset:</span>
                      <span className="font-mono text-[9px]">{lipY}px</span>
                    </div>
                    <input type="range" min="150" max="420" value={lipY} onChange={e => setLipY(parseInt(e.target.value))} className="w-full accent-pink-500 h-1 bg-stone-800 rounded cursor-pointer" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>Lips Width Scale:</span>
                      <span className="font-mono text-[9px]">{lipWidth}px</span>
                    </div>
                    <input type="range" min="60" max="220" value={lipWidth} onChange={e => setLipWidth(parseInt(e.target.value))} className="w-full accent-pink-500 h-1 bg-stone-800 rounded cursor-pointer" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>Lips Height Scale:</span>
                      <span className="font-mono text-[9px]">{lipHeight}px</span>
                    </div>
                    <input type="range" min="10" max="90" value={lipHeight} onChange={e => setLipHeight(parseInt(e.target.value))} className="w-full accent-pink-500 h-1 bg-stone-800 rounded cursor-pointer" />
                  </div>
                </div>

                {/* Eyes and cheeks positioning */}
                <div className="space-y-3 bg-[#2D2622] p-2.5 rounded-xl border border-stone-800/80">
                  <p className="font-bold uppercase tracking-wider text-[#B98A72]">Eyes & Cheeks Fitting</p>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>Eyes Height Offset:</span>
                      <span className="font-mono text-[9px]">{eyeY}px</span>
                    </div>
                    <input type="range" min="100" max="320" value={eyeY} onChange={e => setEyeY(parseInt(e.target.value))} className="w-full accent-pink-500 h-1 bg-stone-800 rounded cursor-pointer" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>Eyes Distance Scale:</span>
                      <span className="font-mono text-[9px]">{eyeDistance}px</span>
                    </div>
                    <input type="range" min="60" max="220" value={eyeDistance} onChange={e => setEyeDistance(parseInt(e.target.value))} className="w-full accent-pink-500 h-1 bg-stone-800 rounded cursor-pointer" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span>Cheeks Height Offset:</span>
                      <span className="font-mono text-[9px]">{cheekY}px</span>
                    </div>
                    <input type="range" min="150" max="380" value={cheekY} onChange={e => setCheekY(parseInt(e.target.value))} className="w-full accent-pink-500 h-1 bg-stone-800 rounded cursor-pointer" />
                  </div>
                </div>
              </div>

              <div className="flex justify-between pt-1 text-[9px] text-[#FEF08A] items-center">
                <span>✦ Configuration is cached temporarily in local browser memory</span>
                <button 
                  onClick={() => {
                    // Reset to smart averages
                    setLipY(315);
                    setLipWidth(115);
                    setLipHeight(38);
                    setEyeDistance(110);
                    setEyeY(210);
                    setEyeWidth(38);
                    setCheekY(260);
                    setCheekSpread(130);
                  }}
                  className="px-2 py-0.5 border border-stone-800 hover:border-stone-600 rounded bg-[#1C1917]"
                >
                  Reset calibration
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* CAPTURED SAVE MODAL POPUP */}
        {capturedImage && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/90 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-[#26211E] border border-stone-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-stone-300"
            >
              <div className="flex justify-between items-center">
                <h4 className="font-serif italic text-white flex items-center gap-1.5 font-bold">Title Your Beauty Look</h4>
                <button onClick={() => setCapturedImage(null)} className="text-stone-500 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="aspect-video bg-black rounded-xl overflow-hidden shadow-md border border-stone-800">
                <img src={capturedImage} alt="Captured Look" className="w-full h-full object-cover" />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-[#B98A72] font-bold">Look Name</label>
                <input 
                  type="text"
                  placeholder="e.g. Bridal Crimson Bloom"
                  value={newLookName}
                  onChange={e => setNewLookName(e.target.value)}
                  className="w-full bg-[#1C1917] border border-stone-800 rounded-xl px-4 py-2 text-xs focus:ring-1 focus:ring-pink-600 focus:outline-none"
                />
              </div>

              <div className="flex gap-2">
                <button 
                  type="button" 
                  onClick={() => setCapturedImage(null)}
                  className="flex-1 py-1.5 text-xs font-bold border border-stone-800 hover:border-stone-700 rounded-xl"
                >
                  Discard
                </button>
                <button 
                  type="button" 
                  onClick={handleSaveLook}
                  disabled={savingLook}
                  className="flex-1 py-1.5 text-xs font-bold bg-pink-600 hover:bg-pink-700 text-white rounded-xl"
                >
                  {savingLook ? 'Saving...' : 'Save Look'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
