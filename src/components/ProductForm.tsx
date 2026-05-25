import { useState, useEffect, useRef } from 'react';
import { X, Plus, Trash2, Image as ImageIcon, Video, Upload, List, Info } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';

// High-performance asynchronous client-side video downscale, loop trim & compression engine
const compressVideoToProductLoop = (file: File, onProgress?: (msg: string) => void): Promise<File> => {
  return new Promise((resolve) => {
    if (!window.URL || !window.MediaRecorder) {
      console.warn("Browser environment does not support native media streaming captures. Preserving raw video binary.");
      resolve(file);
      return;
    }
    
    onProgress?.("Pruning payload & spawning loop...");
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.autoplay = false;
    video.controls = false;
    
    const objectUrl = URL.createObjectURL(file);
    video.src = objectUrl;
    
    video.onloadedmetadata = () => {
      const duration = video.duration || 5;
      // Start around 10% into the video to avoid initial black frames
      const startAt = duration > 4 ? duration * 0.1 : 0;
      video.currentTime = startAt;
    };
    
    video.onseeked = () => {
      try {
        const stream = (video as any).captureStream 
          ? (video as any).captureStream(20) 
          : ((video as any).mozCaptureStream ? (video as any).mozCaptureStream(20) : null);
          
        if (!stream) {
          console.warn("captureStream API not supported. Forwarding original video.");
          resolve(file);
          return;
        }
        
        onProgress?.("Encoding 150Kbps high-density WebM loop...");
        
        let options = { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 150000 };
        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
          options = { mimeType: 'video/mp4;codecs=avc1', videoBitsPerSecond: 150000 };
        }
        if (!MediaRecorder.isTypeSupported(options.mimeType)) {
          options = { mimeType: '', videoBitsPerSecond: 150000 };
        }
        
        const mediaRecorder = new MediaRecorder(stream, options);
        const segments: Blob[] = [];
        
        mediaRecorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            segments.push(ev.data);
          }
        };
        
        mediaRecorder.onstop = () => {
          URL.revokeObjectURL(objectUrl);
          const finalBlob = new Blob(segments, { type: segments[0]?.type || 'video/webm' });
          const processedFile = new File([finalBlob], file.name.replace(/\.[^/.]+$/, "") + "_loop.webm", {
            type: finalBlob.type
          });
          onProgress?.("Completed micro-buffer loop!");
          resolve(processedFile);
        };
        
        mediaRecorder.start();
        video.play().catch(e => {
          console.error("Video play failed:", e);
          mediaRecorder.stop();
        });
        
        // Trim video loop strictly to 3 seconds for fast-loading on retail storefronts
        setTimeout(() => {
          if (mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
            video.pause();
          }
        }, 3000);
        
      } catch (err) {
        console.error("MediaRecorder spawn failed. Falling back to original binary.", err);
        resolve(file);
      }
    };
    
    video.onerror = () => {
      console.error("Video file load failed inside container.");
      resolve(file);
    };
  });
};

interface ProductFormProps {
  product: any;
  onClose: () => void;
  onSuccess: () => void;
}

export function ProductForm({ product, onClose, onSuccess }: ProductFormProps) {
  const isEditing = !!product;
  const [loading, setLoading] = useState(false);

  // 10 Fixed Main Categories
  const MAIN_CATEGORIES = [
    "MAKEUP", "SKIN", "HAIR", "FRAGRANCE", "MAN", 
    "BATH & BODY", "TOOLS & APPLIANCES", "MOM & BABY", "WELLNESS", "PARLOR"
  ];

  const [dbCategories, setDbCategories] = useState<any[]>([]);
  const [dbBrands, setDbBrands] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: product?.name || '',
    brand: product?.brand || '',
    description: product?.description || '',
    categoryId: product?.categoryId || '',
    mainCategory: product?.mainCategory || product?.categoryId || '',
    subCategory: product?.subCategory || '',
    status: 'active', // Strip away status toggle context - always force active by default
    images: product?.images || [],
    videos: product?.videos || [],
    ingredients: product?.ingredients || [],
    locked: product?.locked === true
  });

  // Small optional field to append specific model details, formatted in absolute block uppercase
  const [variantDetail, setVariantDetail] = useState(() => {
    if (product?.name) {
      const parts = [
        product.brand,
        product.mainCategory || product.categoryId,
        product.subCategory
      ].map(e => (e || '').trim()).filter(Boolean);
      const prefix = parts.join(' ').toUpperCase();
      if (product.name.toUpperCase().startsWith(prefix)) {
        return product.name.substring(prefix.length).trim();
      }
    }
    return '';
  });

  // Calculate Product Name automatically from selected Brand, Categories and Model Variant Details
  useEffect(() => {
    const parts = [
      formData.brand,
      formData.mainCategory,
      formData.subCategory,
      variantDetail
    ].map(p => (p || '').trim()).filter(Boolean);
    
    const computedName = parts.join(' ').toUpperCase();
    setFormData(prev => ({ ...prev, name: computedName }));
  }, [formData.brand, formData.mainCategory, formData.subCategory, variantDetail]);

  const [variants, setVariants] = useState<any[]>(
    product?.variants ? product.variants.map((v: any) => ({
      ...v,
      price: v.originalPrice || v.price || '',
      originalPrice: v.originalPrice || v.price || '',
    })) : [
      {
        id: `var-${Date.now()}-1`,
        name: '',
        price: '',
        originalPrice: '',
        stock: 0,
        barcode: '',
        sku: '',
        size: '',
        shade: '',
        shadeColor: '',
        image: ''
      }
    ]
  );

  const [imageUrlInput, setImageUrlInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState('');
  
  // Drag and Drop States
  const [imageDragging, setImageDragging] = useState(false);
  const [videoDragging, setVideoDragging] = useState(false);

  const imageFileInputRef = useRef<HTMLInputElement>(null);
  const videoFileInputRef = useRef<HTMLInputElement>(null);

  // Fetch registered Categories & Brands
  useEffect(() => {
    fetch('/api/categories')
      .then(res => (res.ok ? res.json() : []))
      .then(data => setDbCategories(data))
      .catch(err => console.error('Failed to load categories:', err));

    fetch('/api/brands')
      .then(res => (res.ok ? res.json() : []))
      .then(data => setDbBrands(data))
      .catch(err => console.error('Failed to load brands:', err));
  }, []);

  // Compute subcategories for the selected Main Category (strictly pulled only from dynamic database categories)
  const getDeduplicatedSubcategories = (mainCat: string) => {
    const listSet = new Set<string>();
    
    // 1. Matches from db categories ONLY (No Mock Fallbacks allowed!)
    dbCategories.forEach(cat => {
      const dbMc = (cat.mainCategory || '').trim().toUpperCase();
      const dbSc = (cat.subCategory || cat.name || '').trim();
      if (dbMc === mainCat.toUpperCase() && dbSc) {
        // Strip out the prefix if present
        const cleanSub = dbSc.replace(new RegExp(`^${mainCat}\\s*-\\s*`, 'i'), '').trim();
        if (cleanSub) listSet.add(cleanSub);
      }
    });

    // Support current product subcategory in edit mode for validation safety
    if (product?.subCategory && (product?.mainCategory || product?.categoryId || '').trim().toUpperCase() === mainCat.toUpperCase()) {
      listSet.add(product.subCategory.trim());
    }

    return Array.from(listSet).sort();
  };

  // Get deduplicated sorted list of Brands (strictly pulled only from manually created brand page)
  const getDeduplicatedBrands = () => {
    const brandSet = new Set<string>();
    dbBrands.forEach(b => {
      if (b.name) brandSet.add(b.name.trim());
    });
    
    // Ensure the product's current brand is included in edit mode so as not to break old data compatibility
    if (product?.brand) {
      brandSet.add(product.brand.trim());
    }

    return Array.from(brandSet).sort();
  };

  // Keep defaults updated dynamically on loading
  useEffect(() => {
    if (!isEditing) return;
    const subs = getDeduplicatedSubcategories(formData.mainCategory);
    if (subs.length > 0) {
      if (!formData.subCategory || !subs.includes(formData.subCategory)) {
        setFormData(prev => ({ ...prev, subCategory: subs[0] }));
      }
    } else {
      setFormData(prev => ({ ...prev, subCategory: '' }));
    }
  }, [formData.mainCategory, dbCategories]);

  useEffect(() => {
    if (!isEditing) return;
    const brandList = getDeduplicatedBrands();
    if (brandList.length > 0) {
      if (!formData.brand || !brandList.includes(formData.brand)) {
        setFormData(prev => ({ ...prev, brand: brandList[0] }));
      }
    }
  }, [dbBrands]);

  // Handle direct file upload to /api/upload-media in base64
  const processUpload = async (file: File, isVideo: boolean) => {
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const payload = {
          filename: file.name,
          mimeType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
          base64Data: reader.result as string
        };

        const res = await fetch('/api/upload-media', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        if (!res.ok) {
          throw new Error('Upload server returned an error: ' + res.statusText);
        }

        const data = await res.json();
        if (data.success && data.url) {
          if (isVideo) {
            setFormData(prev => ({ ...prev, videos: [...prev.videos, data.url] }));
          } else {
            setFormData(prev => ({ ...prev, images: [...prev.images, data.url] }));
          }
        }
      } catch (err: any) {
        console.error('File direct upload failed:', err);
        alert('Upload Failed: ' + err.message);
      } finally {
        if (isVideo) setUploadingVideo(false);
        else setUploadingImage(false);
      }
    };
    reader.onerror = () => {
      alert('Failed to read desktop file');
      if (isVideo) setUploadingVideo(false);
      else setUploadingImage(false);
    };
    reader.readAsDataURL(file);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    processUpload(file, false);
  };

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    setVideoProgress("Initializing compression engine...");
    try {
      const processed = await compressVideoToProductLoop(file, (msg) => {
        setVideoProgress(msg);
      });
      setVideoProgress("Uploading lightweight web-optimized loop...");
      await processUpload(processed, true);
    } catch (err: any) {
      console.error("Video native process failed, uploading original stream:", err);
      await processUpload(file, true);
    } finally {
      setVideoProgress("");
    }
  };

  // Drag and Drop Zone Handlers
  const handleImageDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setImageDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        setUploadingImage(true);
        processUpload(file, false);
      } else {
        alert('Please drop a valid image file.');
      }
    }
  };

  const handleVideoDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setVideoDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const isVid = file.type.startsWith('video/') || file.name.endsWith('.mp4') || file.name.endsWith('.webm') || file.name.endsWith('.mov');
      if (isVid) {
        setUploadingVideo(true);
        setVideoProgress("Preprocessing long format drop...");
        try {
          const processed = await compressVideoToProductLoop(file, (msg) => {
            setVideoProgress(msg);
          });
          setVideoProgress("Uploading trimmed fast-loading sequence...");
          await processUpload(processed, true);
        } catch (err) {
          console.error("Dropped video process error:", err);
          await processUpload(file, true);
        } finally {
          setVideoProgress("");
        }
      } else {
        alert('Please drop a valid MP4/WEBM/MOV video file.');
      }
    }
  };

  // Add a new row to the Product Variants stock grid
  const addStockRow = () => {
    setVariants([
      ...variants,
      {
        id: `var-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: '',
        price: '',
        originalPrice: '',
        stock: 0,
        barcode: '',
        sku: '',
        size: '',
        shade: '',
        shadeColor: '',
        image: ''
      }
    ]);
  };

  // Submit data back to parent success
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.name.trim()) {
      alert('Product Name is custom required and cannot be left blank.');
      return;
    }

    if (!formData.brand || !formData.brand.trim()) {
      alert('Brand is a mandatory field and cannot be left blank.');
      return;
    }

    if (!formData.mainCategory || !formData.mainCategory.trim()) {
      alert('Main Category is a mandatory field and cannot be left blank.');
      return;
    }
    
    const brandList = getDeduplicatedBrands();
    if (brandList.length === 0) {
      alert('Please create at least one Brand on the Brand Management Page before syncing a product.');
      return;
    }
    
    const subCategories = getDeduplicatedSubcategories(formData.mainCategory);
    if (subCategories.length === 0) {
      alert('Please create at least one Category/Sub-Category for the selected Main Category before syncing a product.');
      return;
    }

    if (variants.length === 0) {
      alert('Please add at least one stock inventory row before saving.');
      return;
    }

    setLoading(true);
    try {
      const finalPayload = {
        id: isEditing ? product.id : undefined,
        ...formData,
        variantDetail,
        categoryId: formData.mainCategory,
        variants: variants.map((v, i) => {
          const vPrice = Number(v.price) || 0;
          const vStock = Number(v.stock) || 0;
          return {
            ...v,
            name: v.name || `Row ${i + 1} Stock`,
            price: vPrice,
            originalPrice: vPrice,
            stock: vStock,
            preOrderEligible: vStock === 0,
            status: vStock === 0 ? 'PRE_ORDER_ELIGIBLE' : 'active',
            barcode: v.barcode || '',
            sku: v.barcode || v.sku || `SKU-${Date.now()}-${i + 1}`,
          };
        })
      };

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(finalPayload)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to sync product data.');
      }

      onSuccess();
    } catch (err: any) {
      console.error('Save failed:', err);
      alert('Could not save product: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const brandList = getDeduplicatedBrands();
  const subCategories = getDeduplicatedSubcategories(formData.mainCategory);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2926]/40 backdrop-blur-sm overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-natural-bg w-full max-w-5xl h-[90vh] rounded-[32px] shadow-2xl flex flex-col overflow-hidden border border-natural-border my-auto"
      >
        {/* Modal Header */}
        <div className="px-10 py-8 border-b border-natural-border flex justify-between items-center bg-natural-sidebar">
          <div>
            <h2 className="text-2xl font-serif italic font-bold text-natural-primary">
              {isEditing ? 'Modify Product Specifications' : 'Add New Product to Catalogue'}
            </h2>
            <p className="text-[10px] uppercase tracking-widest text-natural-secondary mt-1 font-bold">
              Strict Dynamic Popup Selection Mode Enabled
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-natural-hover rounded-full transition-colors text-natural-primary cursor-pointer">
            <X size={24} />
          </button>
        </div>

        {/* Modal Content Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-10 space-y-12 no-scrollbar">
          
          {/* General Information */}
          <section className="space-y-6">
            <div className="flex items-center gap-2 text-natural-primary font-bold uppercase tracking-widest text-[10px] pb-2 border-b border-natural-border">
              <Info size={14} />
              <span>General Information</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Strict Brand Dropdown */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#B98A72] font-semibold">Brand Name (Select Only) *</label>
                <select 
                  required
                  className="w-full px-4 py-3 bg-natural-sidebar border border-stone-200/50 rounded-xl text-sm focus:ring-1 focus:ring-natural-primary text-slate-800 font-bold"
                  value={formData.brand}
                  onChange={e => setFormData({ ...formData, brand: e.target.value })}
                >
                  <option value="">-- Select Brand --</option>
                  {brandList.map(brand => (
                    <option key={brand} value={brand}>{brand}</option>
                  ))}
                </select>
              </div>

              {/* Variant/Model Details (Optional) */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#B98A72] font-semibold">Variant/Model Details (Optional)</label>
                <input 
                  type="text" 
                  placeholder="e.g. Shade 04, 50ml, Classic"
                  className="w-full px-4 py-3 bg-natural-sidebar border border-stone-200/50 rounded-xl focus:ring-1 focus:ring-natural-primary text-sm text-slate-800 font-semibold"
                  value={variantDetail}
                  onChange={e => setVariantDetail(e.target.value)}
                />
              </div>

              {/* Product Label (Auto-Generated) */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-natural-secondary font-semibold">Product Name (Auto-Generated) 🔒</label>
                <input 
                  type="text" 
                  required
                  readOnly
                  placeholder="Auto-generated UPPERCASE"
                  className="w-full px-4 py-3 bg-stone-100 cursor-not-allowed border border-stone-200 rounded-xl text-sm text-stone-500 font-bold tracking-wider"
                  value={formData.name}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Strict Main Category Dropdown */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-natural-secondary">Main Category (Select Only) *</label>
                <select 
                  required
                  className="w-full px-4 py-3 bg-natural-sidebar border border-stone-200/50 rounded-xl text-sm focus:ring-1 focus:ring-natural-primary text-slate-800 font-semibold"
                  value={formData.mainCategory}
                  onChange={e => setFormData({ ...formData, mainCategory: e.target.value, categoryId: e.target.value })}
                >
                  <option value="">-- Select Main Category --</option>
                  {MAIN_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {/* Strict Sub-Category Dropdown */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-natural-secondary">Sub-Category (Select Only)</label>
                <select 
                  required
                  className="w-full px-4 py-3 bg-natural-sidebar border border-stone-200/50 rounded-xl text-sm focus:ring-1 focus:ring-natural-primary text-slate-800 font-semibold"
                  value={formData.subCategory}
                  onChange={e => setFormData({ ...formData, subCategory: e.target.value })}
                >
                  {subCategories.length === 0 ? (
                    <option value="">-- No Sub-Categories Created. Add under Categories tab first --</option>
                  ) : (
                    subCategories.map(sub => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* Description Textarea */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-[#B98A72]">Detailed Description</label>
              <textarea 
                rows={3}
                placeholder="Write rich notes about specifications, application formula and highlights..."
                className="w-full px-4 py-3 bg-natural-sidebar border border-stone-200/50 rounded-xl focus:ring-1 focus:ring-natural-primary text-sm text-slate-800 font-medium"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            {/* Safety Lock toggle switch */}
            <div className="p-5 bg-red-50/40 border border-red-200/50 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-4">
              <div className="flex-1 text-left space-y-1">
                <span className="text-xs font-extrabold text-red-700 uppercase tracking-wider flex items-center gap-1.5 font-sans">
                  <span className="inline-block w-2 h-2 bg-red-600 rounded-full animate-pulse"></span>
                  🔒 Safety Lock / DO NOT TOUCH Guard
                </span>
                <p className="text-[10px] text-stone-500 leading-relaxed max-w-2xl font-sans">
                  Enabling this freeze blocks all modifications, deletes, or automated stock synchronizations. The record remains strictly read-only until manually unlocked context.
                </p>
              </div>
              <div className="flex items-center gap-3 self-end sm:self-auto shrink-0 select-none">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={formData.locked}
                    onChange={e => setFormData({ ...formData, locked: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                  <span className="ml-3 text-[11px] font-extrabold text-stone-700 uppercase tracking-widest min-w-[70px]">
                    {formData.locked ? 'LOCKED' : 'UNLOCKED'}
                  </span>
                </label>
              </div>
            </div>
          </section>

          {/* Desktop Media Upload Section */}
          <section className="space-y-6">
            <div className="flex items-center gap-2 text-natural-primary font-bold uppercase tracking-widest text-[10px] pb-2 border-b border-natural-border">
              <ImageIcon size={14} />
              <span>Product Media (Desktop Upload or Direct Web URLs)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Image Upload & Alternative URL UI */}
              <div 
                className={cn(
                  "p-6 bg-natural-sidebar rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center space-y-4 transition-all duration-200",
                  imageDragging ? "border-[#312a25] bg-natural-sidebar/80 scale-[1.01]" : "border-stone-200"
                )}
                onDragOver={(e) => { e.preventDefault(); setImageDragging(true); }}
                onDragLeave={() => setImageDragging(false)}
                onDrop={handleImageDrop}
              >
                <div className="p-3 bg-white rounded-full text-natural-primary border border-stone-100">
                  <Upload size={24} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-natural-primary uppercase tracking-wider">Drag & Drop or Upload Image</h4>
                  <p className="text-[10px] text-natural-secondary mt-1 max-w-[220px]">Choose JPG, PNG, WEBP files instantly</p>
                </div>
                <input 
                  type="file" 
                  accept="image/*" 
                  ref={imageFileInputRef}
                  onChange={handleImageFileChange}
                  className="hidden"
                />
                
                <div className="flex flex-col w-full gap-3">
                  <button 
                    type="button" 
                    disabled={uploadingImage}
                    onClick={() => imageFileInputRef.current?.click()}
                    className="w-full py-2 bg-stone-900 text-white text-[10px] font-bold uppercase tracking-wider rounded-lg shadow-xs hover:bg-stone-800 cursor-pointer disabled:opacity-50"
                  >
                    {uploadingImage ? 'Uploading Image...' : 'Browse Local Image File'}
                  </button>

                  <div className="flex gap-1.5 items-center bg-white p-1 rounded-lg border border-stone-250">
                    <input 
                      type="text" 
                      placeholder="Or paste Direct Web Image URL..."
                      value={imageUrlInput}
                      onChange={e => setImageUrlInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (imageUrlInput.trim()) {
                            setFormData(prev => ({ ...prev, images: [...prev.images, imageUrlInput.trim()] }));
                            setImageUrlInput('');
                          }
                        }
                      }}
                      className="flex-1 px-2 py-1 bg-transparent text-xs font-medium text-slate-800 outline-none"
                    />
                    <button 
                      type="button"
                      onClick={() => {
                        if (imageUrlInput.trim()) {
                          setFormData(prev => ({ ...prev, images: [...prev.images, imageUrlInput.trim()] }));
                          setImageUrlInput('');
                        }
                      }}
                      className="px-3 py-1 bg-[#B98A72] text-white text-[9px] font-bold uppercase rounded hover:opacity-90 shrink-0"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {/* Display list of uploaded images & fallback url inputs */}
                {formData.images.length > 0 && (
                  <div className="w-full space-y-2 pt-4 border-t border-stone-200/50">
                    <p className="text-[10px] font-bold text-natural-secondary uppercase text-left tracking-wider">Product Photos ({formData.images.length})</p>
                    {formData.images.map((img: string, idx: number) => (
                      <div key={idx} className="flex gap-2 items-center bg-white p-2 rounded-xl border border-stone-100">
                        <img src={img} alt="Thumbnail" className="w-8 h-8 rounded-lg object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=600'; }} />
                        <span className="text-[10px] text-slate-800 font-mono font-medium truncate flex-1 text-left">{img}</span>
                        <button type="button" onClick={() => setFormData({ ...formData, images: formData.images.filter((_: any, i: number) => i !== idx) })} className="text-red-500 hover:text-red-700 p-1">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Video Upload & Alternative URL UI */}
              <div 
                className={cn(
                  "p-6 bg-natural-sidebar rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center space-y-4 transition-all duration-200",
                  videoDragging ? "border-[#312a25] bg-natural-sidebar/80 scale-[1.01]" : "border-stone-200"
                )}
                onDragOver={(e) => { e.preventDefault(); setVideoDragging(true); }}
                onDragLeave={() => setVideoDragging(false)}
                onDrop={handleVideoDrop}
              >
                <div className="p-3 bg-white rounded-full text-natural-primary border border-stone-100">
                  <Video size={24} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-natural-primary uppercase tracking-wider">Drag & Drop or Upload Video</h4>
                  <p className="text-[10px] text-natural-secondary mt-1 max-w-[220px]">Choose MP4, WEBM format product loops</p>
                </div>
                <input 
                  type="file" 
                  accept="video/*" 
                  ref={videoFileInputRef}
                  onChange={handleVideoFileChange}
                  className="hidden"
                />

                <div className="flex flex-col w-full gap-3">
                  <button 
                    type="button" 
                    disabled={uploadingVideo}
                    onClick={() => videoFileInputRef.current?.click()}
                    className="w-full py-2 bg-stone-900 text-white text-[10px] font-bold uppercase tracking-wider rounded-lg shadow-xs hover:bg-stone-800 cursor-pointer disabled:opacity-50"
                  >
                    {uploadingVideo ? 'Compressing Loop...' : 'Browse Local Video File'}
                  </button>

                  <div className="flex gap-1.5 items-center bg-white p-1 rounded-lg border border-stone-250">
                    <input 
                      type="text" 
                      placeholder="Or paste Direct Web Video URL..."
                      value={videoUrlInput}
                      onChange={e => setVideoUrlInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (videoUrlInput.trim()) {
                            setFormData(prev => ({ ...prev, videos: [...prev.videos, videoUrlInput.trim()] }));
                            setVideoUrlInput('');
                          }
                        }
                      }}
                      className="flex-1 px-2 py-1 bg-transparent text-xs font-medium text-slate-800 outline-none"
                    />
                    <button 
                      type="button"
                      onClick={() => {
                        if (videoUrlInput.trim()) {
                          setFormData(prev => ({ ...prev, videos: [...prev.videos, videoUrlInput.trim()] }));
                          setVideoUrlInput('');
                        }
                      }}
                      className="px-3 py-1 bg-[#B98A72] text-white text-[9px] font-bold uppercase rounded hover:opacity-90 shrink-0"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {uploadingVideo && videoProgress && (
                  <p className="text-[10px] text-[#B98A72] font-mono animate-pulse mt-1.5 font-bold">
                    ⚡ {videoProgress}
                  </p>
                )}

                {/* Display list of uploaded videos */}
                {formData.videos.length > 0 && (
                  <div className="w-full space-y-2 pt-4 border-t border-stone-200/50">
                    <p className="text-[10px] font-bold text-natural-secondary uppercase text-left tracking-wider">Product Videos ({formData.videos.length})</p>
                    {formData.videos.map((vid: string, idx: number) => (
                      <div key={idx} className="flex gap-2 items-center bg-white p-2 rounded-xl border border-stone-100">
                        <span className="text-[10px] text-slate-800 font-mono font-medium truncate flex-1 text-left">{vid}</span>
                        <button type="button" onClick={() => setFormData({ ...formData, videos: formData.videos.filter((_: any, i: number) => i !== idx) })} className="text-red-500 hover:text-red-700 p-1">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Dynamic Product Variants Grid Section */}
          <section className="space-y-6">
            <div className="flex justify-between items-center pb-2 border-b border-natural-border">
              <div className="flex items-center gap-2 text-natural-primary font-bold uppercase tracking-widest text-[10px]">
                <List size={14} />
                <span>Product Stock Variants Inventory Grid</span>
              </div>
              <button 
                type="button" 
                onClick={addStockRow} 
                className="text-[10px] bg-white border border-stone-200 text-natural-primary font-bold uppercase tracking-widest flex items-center gap-1 hover:bg-natural-sidebar px-3 py-1.5 rounded-lg transition-all"
              >
                <Plus size={14} /> Add Stock Row
              </button>
            </div>

            {/* Inventory Dynamic Grid Spreadsheet */}
            <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-natural-sidebar text-slate-500 font-bold uppercase tracking-widest text-[9px] border-b border-stone-100">
                    <th className="px-4 py-3">Variant Label *</th>
                    <th className="px-4 py-3 w-40">MRP (₹) *</th>
                    <th className="px-4 py-3 w-32">Stock Quantity *</th>
                    <th className="px-4 py-3">Barcode / QR Code *</th>
                    <th className="px-4 py-3 text-center w-20">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {variants.map((v, idx) => (
                    <tr key={v.id} className="hover:bg-slate-50/50">
                      {/* Variant name/label */}
                      <td className="px-4 py-3">
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. Row 1 Stock, 50ml, Shade 02"
                          className="w-full px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-semibold text-slate-800"
                          value={v.name || ''}
                          onChange={e => {
                            const newV = [...variants];
                            newV[idx].name = e.target.value;
                            setVariants(newV);
                          }}
                        />
                      </td>

                      {/* Sole Single Price input: MRP (₹) */}
                      <td className="px-4 py-3">
                        <input 
                          type="number" 
                          required
                          min={0}
                          placeholder="MRP"
                          className="w-full px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-bold text-natural-primary"
                          value={v.price === undefined || v.price === '' ? '' : v.price}
                          onChange={e => {
                            const newV = [...variants];
                            const priceVal = e.target.value === '' ? '' : Number(e.target.value);
                            newV[idx].price = priceVal;
                            newV[idx].originalPrice = priceVal; // Sole MRP acts as both price and catalog base
                            setVariants(newV);
                          }}
                        />
                      </td>

                      {/* Stock Quantity */}
                      <td className="px-4 py-3">
                        <input 
                          type="number" 
                          required
                          min={0}
                          placeholder="0"
                          className="w-full px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-bold text-slate-800"
                          value={v.stock === undefined || v.stock === '' ? 0 : v.stock}
                          onChange={e => {
                            const newV = [...variants];
                            const stockVal = e.target.value === '' ? '' : Number(e.target.value);
                            newV[idx].stock = stockVal;
                            // Auto flag as pre-order if stock is 0
                            if (stockVal === 0 || stockVal === '') {
                              newV[idx].status = 'PRE_ORDER_ELIGIBLE';
                              newV[idx].preOrderEligible = true;
                            } else {
                              newV[idx].status = 'active';
                              newV[idx].preOrderEligible = false;
                            }
                            setVariants(newV);
                          }}
                        />
                      </td>

                      {/* Barcode / QR Code */}
                      <td className="px-4 py-3">
                        <input 
                          type="text" 
                          required
                          placeholder="Scan Barcode / QR..."
                          className="w-full px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-mono text-slate-700 bg-amber-50/15 focus:bg-amber-100/20"
                          value={v.barcode || v.sku || ''}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault(); // Natively suspend scanner Enter signals to prevent premature form execution
                            }
                          }}
                          onChange={e => {
                            const newV = [...variants];
                            newV[idx].barcode = e.target.value;
                            newV[idx].sku = e.target.value;
                            setVariants(newV);
                          }}
                        />
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-center">
                        <button 
                          type="button" 
                          onClick={() => setVariants(variants.filter(item => item.id !== v.id))}
                          className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors cursor-pointer"
                          title="Remove Row"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>


        </form>

        {/* Modal Actions Footer */}
        <div className="px-10 py-8 border-t border-natural-border flex justify-end gap-6 bg-white shrink-0">
          <button 
            type="button"
            onClick={onClose}
            className="text-xs font-bold uppercase tracking-widest text-[#2D2926] hover:opacity-75 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button 
            disabled={loading}
            onClick={handleSubmit}
            className="bg-[#312a25] text-white px-12 py-3 rounded-full text-xs font-bold uppercase tracking-widest hover:opacity-95 shadow-xl transition-all disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Processing...' : 'Sync Catalogue Entry'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
