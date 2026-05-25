import { useState, useEffect, useRef } from 'react';
import { X, AlertTriangle, Play, RefreshCw, Layers, Database, ChevronRight, UploadCloud, Check, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import * as XLSX from 'xlsx';

interface BulkImportModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface ExcelItem {
  product_name: string;
  brand_name: string;
  main_category: string;
  sub_category: string;
  barcode: string;
  mrp: number;
  quantity: number;
}

const MAIN_CATEGORIES = [
  "MAKEUP", "SKIN", "HAIR", "FRAGRANCE", "MAN", 
  "BATH & BODY", "TOOLS & APPLIANCES", "MOM & BABY", "WELLNESS", "PARLOR"
];

function mapToMainCategory(input: string): string {
  const clean = (input || '').trim().toUpperCase();
  if (MAIN_CATEGORIES.includes(clean)) return clean;
  
  // Attempt to match substring
  for (const mc of MAIN_CATEGORIES) {
    if (clean.includes(mc) || mc.includes(clean)) {
      return mc;
    }
  }
  
  // Common cosmetic/beauty retail aliases mapping
  if (clean.includes('COSMETIC') || clean.includes('LIP') || clean.includes('EYE') || clean.includes('FACE') || clean.includes('NAIL')) return 'MAKEUP';
  if (clean.includes('SKIN') || clean.includes('CREAM') || clean.includes('LOTION') || clean.includes('FACIAL')) return 'SKIN';
  if (clean.includes('HAIR') || clean.includes('COLOR') || clean.includes('SHAMPOO') || clean.includes('SALON') || clean.includes('MAJIREL')) return 'HAIR';
  if (clean.includes('FRAGRANCE') || clean.includes('PERFUME') || clean.includes('DEO') || clean.includes('SCENT')) return 'FRAGRANCE';
  if (clean.includes('MAN') || clean.includes('MEN') || clean.includes('SHAVING') || clean.includes('MALE')) return 'MAN';
  if (clean.includes('BATH') || clean.includes('BODY') || clean.includes('SOAP') || clean.includes('SHOWER')) return 'BATH & BODY';
  if (clean.includes('TOOL') || clean.includes('APPLIANCE') || clean.includes('DRYER') || clean.includes('BRUSH') || clean.includes('SCISSOR')) return 'TOOLS & APPLIANCES';
  if (clean.includes('MOM') || clean.includes('BABY') || clean.includes('KID') || clean.includes('CHILD')) return 'MOM & BABY';
  if (clean.includes('WELLNESS') || clean.includes('DIET') || clean.includes('HEALTH') || clean.includes('VITAMIN')) return 'WELLNESS';
  if (clean.includes('PARLOR') || clean.includes('EQUIPMENT') || clean.includes('SPA')) return 'PARLOR';
  
  return 'MAKEUP'; // Safe default
}

function detectAndExtractBrand(fullName: string, existingBrandFromSheet: string): { brandName: string; productName: string } {
  let name = fullName.trim();
  let brand = (existingBrandFromSheet || '').trim();
  
  // A comprehensive array of known cosmetics, hair, skin & parlor brands
  const KNOWN_BRANDS = [
    "Charlotte Tilbury", "Estee Lauder", "Estée Lauder", "MAC Cosmetics", "MAC",
    "Maybelline New York", "Maybelline New-York", "Maybelline", 
    "L'Oreal Paris", "L'Oreal-Paris", "L'Oreal", "L'Oréal Paris", "L'Oréal", "Loreal Paris", "Loreal-Paris", "Loreal", "L-Oreal", 
    "Lakme Beauty", "Lakme", "Lakmé", "Dyson", "Sugar Cosmetics", "Sugar", "Clinique", "The Ordinary",
    "Minimalist", "Nykaa", "CeraVe", "Cetaphil", "Vichy", "Nivea", "Plum", "Mamaearth",
    "Biotique", "Himalaya", "Tresemme", "TRESemmé", "Dove", "Sunsilk", "Olay", "Neutrogena",
    "Matrix", "Schwarzkopf", "Wella", "Kerastase", "Kérastase", "Majirel", "Emyb"
  ];

  // Sort by length descending so that longer prefix matches are checked first
  const sortedBrands = [...KNOWN_BRANDS].sort((a, b) => b.length - a.length);

  let detectedBrand = "";
  
  // Try to find a prefix match at the start of the string first
  for (const b of sortedBrands) {
    const bEscaped = b.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    
    // Starting with brand name (case-insensitive)
    const regexStart = new RegExp(`^(${bEscaped})\\b`, 'i');
    if (regexStart.test(name)) {
      detectedBrand = b;
      name = name.replace(regexStart, '').trim();
      break;
    }
    
    // Starting with brand name followed by some separator
    const regexStartSeparator = new RegExp(`^(${bEscaped})\\s*[-|:/+,]\\s*`, 'i');
    if (regexStartSeparator.test(name)) {
      detectedBrand = b;
      name = name.replace(regexStartSeparator, '').trim();
      break;
    }
  }

  // If no prefix match and brand is generic, search for known brand anywhere as a separate word in name
  if (!detectedBrand && (!brand || brand.toLowerCase() === 'generic' || brand.toLowerCase() === 'standard' || brand.toLowerCase() === 'unknown')) {
    for (const b of sortedBrands) {
      const bEscaped = b.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const regexAny = new RegExp(`\\b(${bEscaped})\\b`, 'i');
      if (regexAny.test(name)) {
        detectedBrand = b;
        name = name.replace(regexAny, '').replace(/\s+/g, ' ').trim();
        break;
      }
    }
  }

  // Clean up punctuation and white spaces
  name = name.replace(/^[-|:/,\s\+]+/g, '').replace(/[-|:/,\s\+]+$/g, '').trim();

  let finalBrand = brand;
  if (detectedBrand) {
    finalBrand = detectedBrand;
  }
  
  if (!finalBrand || finalBrand.toLowerCase() === 'generic' || finalBrand.toLowerCase() === 'standard') {
    finalBrand = 'Generic';
  }

  return {
    brandName: finalBrand,
    productName: name || fullName
  };
}

export function BulkImportModal({ onClose, onSuccess }: BulkImportModalProps) {
  const [step, setStep] = useState<'upload' | 'preview' | 'importing' | 'completed'>('upload');
  const [parsedData, setParsedData] = useState<ExcelItem[]>([]);
  const [existingCategories, setExistingCategories] = useState<any[]>([]);
  const [existingBrands, setExistingBrands] = useState<any[]>([]);
  const [groupByVariants, setGroupByVariants] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string>('');

  // Live progress logging
  const [progressLogs, setProgressLogs] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Load current classifications to verify on the fly
    fetch('/api/categories')
      .then(res => (res.ok ? res.json() : []))
      .then(data => setExistingCategories(data))
      .catch(err => console.error('Error fetching categories:', err));

    fetch('/api/brands')
      .then(res => (res.ok ? res.json() : []))
      .then(data => setExistingBrands(data))
      .catch(err => console.error('Error fetching brands:', err));
  }, []);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setFileName(file.name);
      processFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileName(file.name);
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        setValidationError(null);
        const data = e.target?.result;
        if (!data) throw new Error("Could not read file data.");
        
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawJson = XLSX.utils.sheet_to_json<any>(worksheet, { defval: '' });

        if (!rawJson || rawJson.length === 0) {
          throw new Error("The uploaded spreadsheet is empty or could not be parsed.");
        }

        // Auto map columns intelligently
        const mapped: ExcelItem[] = rawJson.map((row) => {
          const keys = Object.keys(row);
          
          const findVal = (possibleKeys: string[], fallback: string = "") => {
            const match = keys.find(k => 
              possibleKeys.some(p => k.toLowerCase().replace(/[^a-z0-9]/g, '').includes(p.toLowerCase().replace(/[^a-z0-9]/g, '')))
            );
            return match ? String(row[match]).trim() : fallback;
          };

          const rawPName = findVal(["productname", "product", "title", "name", "itemname"]);
          const rawBrand = findVal(["brand", "brandname", "maker", "manufacturer", "vendor"], "Generic");
          const mainCat = findVal(["maincategory", "maincat", "department", "parentcategory"]);
          const subCat = findVal(["subcategory", "subcat", "category", "categoryname", "type"]);
          const barcode = findVal(["barcode", "upc", "ean", "sku", "code"]);
          
          const priceVal = findVal(["price", "mrp", "rate", "cost", "variantprice", "sellingprice"], "0");
          const qtyVal = findVal(["stock", "quantity", "qty", "inventory", "volumes", "quantities"], "0");

          const parsedPrice = parseFloat(priceVal.replace(/[^0-9.]/g, '')) || 0;
          const parsedQty = parseInt(qtyVal.replace(/[^0-9]/g, ''), 10) || 0;

          const { brandName, productName } = detectAndExtractBrand(rawPName, rawBrand);

          return {
            product_name: productName,
            brand_name: brandName,
            main_category: mainCat,
            sub_category: subCat || "General",
            barcode: barcode,
            mrp: parsedPrice,
            quantity: parsedQty
          };
        }).filter(item => item.product_name.length > 0);

        if (mapped.length === 0) {
          throw new Error("No products with valid 'Product Name' or 'Brand Name' columns were resolved. Please verify column headings inside your spreadsheet.");
        }

        setParsedData(mapped);
        setStep('preview');
      } catch (err: any) {
        setValidationError(err.message || 'Error occurred while processing Excel/CSV file.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Group Excel Rows as product variations
  const groupExcelProducts = (items: ExcelItem[]) => {
    const map: { [key: string]: { name: string; brand: string; mainCategory: string; subCategory: string; rows: ExcelItem[] } } = {};
    items.forEach(item => {
      const key = `${item.brand_name.toLowerCase()}::${item.product_name.toLowerCase()}`;
      if (!map[key]) {
        map[key] = {
          name: item.product_name,
          brand: item.brand_name,
          mainCategory: mapToMainCategory(item.main_category),
          subCategory: item.sub_category || 'General',
          rows: []
        };
      }
      map[key].rows.push(item);
    });
    return Object.values(map);
  };

  const groupedProducts = groupExcelProducts(parsedData);

  // Verification / Registration status counts
  const newBrandsToCreate = Array.from(new Set(parsedData.map(p => p.brand_name)))
    .filter(bName => !existingBrands.some(eb => eb.name.toLowerCase() === bName.toLowerCase()));

  const newCategoriesToCreate = Array.from(new Set(parsedData.map(p => `${mapToMainCategory(p.main_category)} - ${p.sub_category}`)))
    .filter(catSlug => {
      const parts = catSlug.split(' - ');
      return !existingCategories.some(ec => 
        (ec.mainCategory || '').toLowerCase() === parts[0].toLowerCase() && 
        (ec.subCategory || '').toLowerCase() === parts[1].toLowerCase()
      );
    });

  // Confirm and save Excel items to the database
  const handleStartImport = async () => {
    setIsProcessing(true);
    setStep('importing');
    setProgressLogs(['Initializing database session...']);

    let localCategories = [...existingCategories];
    let localBrands = [...existingBrands];

    const pushLog = (msg: string) => {
      setProgressLogs(prev => [...prev, `${new Date().toLocaleTimeString()} - ${msg}`]);
    };

    try {
      // 1. Auto-register brands that don't exist
      for (const brandName of newBrandsToCreate) {
        pushLog(`Brand "${brandName}" is unregistered. Registering brand profile...`);
        const res = await fetch('/api/brands', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: brandName })
        });
        if (res.ok) {
          const out = await res.json();
          localBrands.push({ id: out.id, name: brandName });
          pushLog(`Registered brand: "${brandName}" (ID: ${out.id})`);
        } else {
          pushLog(`⚠️ Warning: Failed to register brand: "${brandName}"`);
        }
      }

      // 2. Auto-register sub-categories that don't exist
      for (const catSlug of newCategoriesToCreate) {
        const parts = catSlug.split(' - ');
        const mainCat = parts[0];
        const subCat = parts[1];
        pushLog(`Sub-category "${subCat}" under "${mainCat}" is unregistered. Registering...`);
        const res = await fetch('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            name: `${mainCat} - ${subCat}`, 
            mainCategory: mainCat,
            subCategory: subCat 
          })
        });
        if (res.ok) {
          const out = await res.json();
          localCategories.push({ id: out.id, name: `${mainCat} - ${subCat}`, mainCategory: mainCat, subCategory: subCat });
          pushLog(`Registered sub-category: "${subCat}" under "${mainCat}" (ID: ${out.id})`);
        } else {
          pushLog(`⚠️ Warning: Failed to register sub-category: "${subCat}"`);
        }
      }

      // 3. Process Products Grouped or Individual
      if (groupByVariants) {
        pushLog(`Processing ${groupedProducts.length} grouped products with shade/barcode variants...`);
        for (const item of groupedProducts) {
          pushLog(`Compiling variations for product: "${item.name}"...`);
          
          const compiledVariants = item.rows.map((row, rIdx) => {
            const varId = `var-${Date.now()}-${Math.floor(Math.random() * 100000)}-${rIdx}`;
            return {
              id: varId,
              name: row.sub_category || 'Standard',
              price: row.mrp,
              stock: row.quantity,
              sku: `${row.brand_name.slice(0, 2)}-${row.product_name.slice(0, 3)}-${rIdx}-${row.barcode || 'S'}`.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
              barcode: row.barcode || '',
              shade: row.sub_category || '',
              size: 'Tube'
            };
          });

          const productPayload = {
            name: item.name,
            brand: item.brand,
            description: `Imported via Bulk Excel Stock Sync on ${new Date().toLocaleDateString()}. Subcategory: ${item.subCategory}`,
            categoryId: item.mainCategory,
            mainCategory: item.mainCategory,
            subCategory: item.subCategory,
            status: 'active',
            variants: compiledVariants,
            images: ['https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=600']
          };

          const res = await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productPayload)
          });

          if (res.ok) {
            pushLog(`✔ Saved custom catalog product: "${item.name}" with ${compiledVariants.length} variants safely.`);
          } else {
            const errBody = await res.json().catch(() => ({}));
            pushLog(`❌ Failed saving item: "${item.name}". Reason: ${errBody.error || 'Server error'}`);
          }
        }
      } else {
        pushLog(`Processing ${parsedData.length} individual rows...`);
        for (const row of parsedData) {
          const resolvedMain = mapToMainCategory(row.main_category);
          
          const compiledVariants = [{
            id: `var-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
            name: row.sub_category || 'Standard',
            price: row.mrp,
            stock: row.quantity,
            sku: `${row.brand_name.slice(0, 2)}-${row.product_name.slice(0, 3)}-${row.barcode || 'S'}`.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
            barcode: row.barcode || '',
            shade: row.sub_category || '',
            size: 'Piece'
          }];

          const productPayload = {
            name: row.product_name,
            brand: row.brand_name,
            description: `Imported individually. Barcode: ${row.barcode}`,
            categoryId: resolvedMain,
            mainCategory: resolvedMain,
            subCategory: row.sub_category,
            status: 'active',
            variants: compiledVariants,
            images: ['https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&q=80&w=600']
          };

          const res = await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productPayload)
          });

          if (res.ok) {
            pushLog(`✔ Saved singular row item: "${row.product_name}"`);
          } else {
            pushLog(`❌ Failed singular row item: "${row.product_name}"`);
          }
        }
      }

      pushLog("Completing final steps... Sinking operations completed cleanly!");
      setStep('completed');
    } catch (err: any) {
      pushLog(`Fatal System Interruption: ${err.message || err}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2926]/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white w-full max-w-5xl h-[85vh] rounded-[32px] shadow-2xl flex flex-col overflow-hidden border border-stone-200"
      >
        {/* Header */}
        <div className="px-10 py-6 border-b border-stone-100 flex justify-between items-center bg-stone-50 shrink-0">
          <div>
            <h2 className="text-xl font-serif italic font-bold text-stone-900 flex items-center gap-2">
              <Database size={20} className="text-stone-800" />
              Spreadsheet Bulk Inventory Importer
            </h2>
            <p className="text-[10px] uppercase tracking-widest text-stone-500 mt-1 font-bold">
              Automated Mapping & Verification Hub
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-1.5 hover:bg-stone-200 rounded-full transition-colors text-stone-600 disabled:opacity-40 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Dynamic Step Contents */}
        <div className="flex-1 overflow-y-auto p-8 no-scrollbar bg-white">
          <AnimatePresence mode="wait">
            {step === 'upload' && (
              <motion.div
                key="upload-step"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6 h-full flex flex-col"
              >
                <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5 text-xs text-amber-900 flex gap-3">
                  <AlertCircle size={18} className="shrink-0 text-amber-700 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">Spreadsheet Operational Guidelines:</p>
                    <p className="text-[11px] leading-relaxed text-amber-800 font-medium font-sans">
                      Upload your Excel (.xlsx / .xls) file or CSV sheet. Column headings are automatically mapped, automatically verified against your 10 Fixed Main Categories, and newly registered brands/sub-categories will be set up automatically inside master registers on confirmation.
                    </p>
                  </div>
                </div>

                {/* Dashed Drag/Drop Area */}
                <div 
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-3xl p-10 cursor-pointer transition-all ${
                    dragActive 
                      ? 'border-stone-900 bg-stone-50/80 scale-[0.99]' 
                      : 'border-stone-300 hover:border-stone-600 hover:bg-stone-50/40 bg-white'
                  }`}
                >
                  <input 
                    ref={fileInputRef}
                    type="file" 
                    accept=".xlsx, .xls, .csv" 
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <UploadCloud size={48} className="text-stone-400 mb-4 animate-pulse" />
                  <p className="text-sm font-semibold text-stone-800">
                    {fileName ? `Selected: ${fileName}` : 'Drag & drop Excel sheet or click to browse'}
                  </p>
                  <p className="text-xs text-stone-500 mt-1.5 font-medium">
                    Supports Microsoft Excel Spreadsheet (.xlsx, .xls) and standard text delimited CSV
                  </p>
                </div>

                {/* Column Headers Template info */}
                <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200">
                  <h4 className="text-[10px] uppercase tracking-wider text-stone-500 font-bold mb-3">Recognized Column Mappings</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px] font-sans font-medium text-stone-700">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Product Name</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Brand Name</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Main Category</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Sub-Category</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Barcode / SKU</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Variant Prices (MRP)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Stock Quantities</span>
                    </div>
                  </div>
                </div>

                {validationError && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-800">
                    <AlertTriangle size={16} className="shrink-0 text-red-700 mt-0.5" />
                    <span>{validationError}</span>
                  </div>
                )}
              </motion.div>
            )}

            {step === 'preview' && (
              <motion.div
                key="preview-step"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Statistics panel */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-stone-50 p-4 rounded-2xl border border-stone-200 text-xs">
                  <div>
                    <span className="text-[10px] text-stone-500 uppercase tracking-widest font-bold">Total Spreadsheet Lines</span>
                    <p className="text-xl font-bold text-stone-900 mt-1 leading-none">{parsedData.length}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-500 uppercase tracking-widest font-bold">Unique Grouped Titles</span>
                    <p className="text-xl font-bold text-stone-900 mt-1 leading-none">{groupedProducts.length}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-500 uppercase tracking-widest font-bold font-sans">New Brands Detected</span>
                    <p className={`text-xl font-bold mt-1 leading-none ${newBrandsToCreate.length > 0 ? 'text-amber-600' : 'text-stone-950'}`}>
                      {newBrandsToCreate.length > 0 ? `+${newBrandsToCreate.length} New` : '0 (All Linked)'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-500 uppercase tracking-widest font-bold">New Sub-Categories</span>
                    <p className={`text-xl font-bold mt-1 leading-none ${newCategoriesToCreate.length > 0 ? 'text-amber-600' : 'text-stone-950'}`}>
                      {newCategoriesToCreate.length > 0 ? `+${newCategoriesToCreate.length} New` : '0 (All Linked)'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-stone-100/50 p-4 rounded-xl border border-stone-200">
                  <div className="text-xs">
                    <span className="font-bold text-stone-800">Dynamic Excel Mapping Verified</span>
                    <p className="text-[11px] text-stone-500 mt-0.5">Items with same brand + product name automatically group as variants dynamically.</p>
                  </div>

                  <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-stone-200 shrink-0 select-none">
                    <input
                      type="checkbox"
                      id="variant_group_chk"
                      checked={groupByVariants}
                      onChange={e => setGroupByVariants(e.target.checked)}
                      className="rounded text-stone-900 focus:ring-stone-950 border-stone-300 w-4 h-4 cursor-pointer"
                    />
                    <label htmlFor="variant_group_chk" className="text-xs font-bold text-stone-800 cursor-pointer">
                      Group shades with same name as variants
                    </label>
                  </div>
                </div>

                {/* Preview and Verify Grid */}
                <div className="border border-stone-200 bg-white rounded-2xl overflow-hidden max-h-[350px] overflow-y-auto no-scrollbar shadow-sm">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-100 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                        <th className="px-5 py-3.5">Product Name</th>
                        <th className="px-5 py-3.5">Brand</th>
                        <th className="px-5 py-3.5">Main Category</th>
                        <th className="px-5 py-3.5">Sub-Category</th>
                        <th className="px-5 py-3.5 text-center">Barcode</th>
                        <th className="px-5 py-3.5 text-right">Selling Price</th>
                        <th className="px-5 py-3.5 text-right">In Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 font-sans font-medium text-stone-700">
                      {parsedData.map((row, idx) => {
                        const verifiedMain = mapToMainCategory(row.main_category);
                        const brandExists = existingBrands.some(b => b.name.toLowerCase() === row.brand_name.toLowerCase());
                        const categoryExists = existingCategories.some(c => 
                          (c.mainCategory || '').toLowerCase() === verifiedMain.toLowerCase() && 
                          (c.subCategory || '').toLowerCase() === row.sub_category.toLowerCase()
                        );

                        return (
                          <tr key={idx} className="hover:bg-stone-50/50">
                            <td className="px-5 py-3 font-semibold text-stone-900">{row.product_name}</td>
                            <td className="px-5 py-3">
                              <span className="flex flex-col">
                                <span className="font-semibold text-stone-800">{row.brand_name}</span>
                                {!brandExists && (
                                  <span className="text-[9px] text-amber-600 font-bold uppercase tracking-wider mt-0.5">★ Will auto-register</span>
                                )}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <span className="px-2 py-0.5 font-mono text-[9px] font-bold text-stone-600 bg-stone-100 rounded border border-stone-200">
                                {verifiedMain}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <span className="flex flex-col">
                                <span className="font-semibold text-stone-800">{row.sub_category}</span>
                                {!categoryExists && (
                                  <span className="text-[9px] text-amber-600 font-bold uppercase tracking-wider mt-0.5">★ Will auto-register</span>
                                )}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-center text-stone-500 font-mono text-[11px]">{row.barcode || '—'}</td>
                            <td className="px-5 py-3 text-right font-bold text-stone-900 font-mono">₹{row.mrp.toFixed(2)}</td>
                            <td className="px-5 py-3 text-right font-bold text-stone-700 font-mono">
                              {row.quantity > 0 ? `${row.quantity} Units` : <span className="text-red-500 font-sans text-[10px] uppercase font-bold">Out of stock</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-between items-center bg-blue-50/30 p-4 border border-blue-200 rounded-xl text-xs text-blue-900 font-medium">
                  <div className="flex gap-2.5">
                    <Layers size={16} className="text-blue-700 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      Confirm you want to import this catalog data. The system automatically registers any new brands or sub-categories inside Master registers first, then processes products and variants synchronously into Firestore.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 'importing' && (
              <motion.div
                key="importing-step"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6 flex flex-col h-full"
              >
                <div className="flex items-center gap-3">
                  <RefreshCw className="animate-spin text-stone-950" size={20} />
                  <div>
                    <h3 className="text-sm font-bold text-stone-900">Synchronizing Stock Sheets...</h3>
                    <p className="text-[10px] text-stone-500 font-bold uppercase tracking-wider">Live Firebase catalog writes underway</p>
                  </div>
                </div>

                <div className="flex-1 bg-stone-950 text-stone-200 p-6 rounded-3xl font-mono text-[11px] leading-relaxed min-h-[300px] max-h-[350px] overflow-y-auto space-y-1.5 shadow-inner border border-stone-900 no-scrollbar">
                  {progressLogs.map((log, idx) => (
                    <div key={idx} className="flex gap-2">
                      <ChevronRight size={12} className="text-stone-500 shrink-0 mt-1" />
                      <span className="font-mono text-stone-300">{log}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 'completed' && (
              <motion.div
                key="completed-step"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-12 flex flex-col items-center justify-center text-center space-y-6 bg-white"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-500 flex items-center justify-center text-emerald-500 shadow-md">
                  <Check size={32} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-serif italic font-bold text-stone-900">
                    Stock Sheets Imported Successfully!
                  </h3>
                  <p className="text-xs text-stone-500 max-w-md mx-auto">
                    Spreadsheet rows have been completely verified, automatically mapped, registered, and synchronized directly with the Google Cloud Firestore database.
                  </p>
                </div>

                <div className="bg-stone-50 p-6 border border-stone-200 rounded-3xl w-full max-w-sm text-xs space-y-3 font-semibold text-stone-700">
                  <div className="flex justify-between border-b border-stone-200 pb-2">
                    <span>Target Products Processed</span>
                    <span className="font-bold text-stone-900">
                      {groupByVariants ? groupedProducts.length : parsedData.length} Items
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-stone-200 pb-2">
                    <span>Catalog Shades / Variants</span>
                    <span className="font-bold text-stone-900">{parsedData.length} shades</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Database Engine</span>
                    <span className="font-bold text-stone-900 font-sans uppercase">Google Cloud Firestore</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="px-10 py-6 border-t border-stone-100 flex justify-end gap-4 bg-stone-50 shrink-0">
          {step === 'upload' && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-bold uppercase tracking-widest text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </>
          )}

          {step === 'preview' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setStep('upload');
                  setFileName('');
                  setParsedData([]);
                }}
                className="text-xs font-bold uppercase tracking-widest text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
              >
                Back to Upload
              </button>
              <button
                type="button"
                onClick={handleStartImport}
                className="bg-stone-900 text-white px-10 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-all inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-stone-900/10"
              >
                <Play size={14} /> Confirm and Sync Stock
              </button>
            </>
          )}

          {step === 'completed' && (
            <button
              type="button"
              onClick={onSuccess}
              className="bg-stone-900 text-white px-12 py-3 rounded-full text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-all cursor-pointer shadow-xl shadow-stone-900/25 font-sans animate-fade-in"
            >
              Finish & Refresh Catalog
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
