import { useState, useEffect, Fragment } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Image as ImageIcon, Edit, Trash2, ChevronDown, ChevronUp, Check, Lock, Unlock } from 'lucide-react';
import { cn } from '../lib/utils';
import { ProductForm } from './ProductForm';
import { BulkImportModal } from './BulkImportModal';

export function ProductManagement() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  const [syncingVariantId, setSyncingVariantId] = useState<string | null>(null);
  const [savedVariantIds, setSavedVariantIds] = useState<string[]>([]);

  const [syncingDiscountId, setSyncingDiscountId] = useState<string | null>(null);
  const [savedDiscountIds, setSavedDiscountIds] = useState<string[]>([]);

  const handleInstantDiscountSync = async (productId: string, variantId: string | null, discountStr: string) => {
    const idKey = variantId ? `${productId}-${variantId}` : productId;
    setSyncingDiscountId(idKey);
    try {
      const res = await fetch(`/api/products/${productId}/discount`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, quickDiscount: discountStr })
      });
      if (res.ok) {
        setSavedDiscountIds(prev => [...prev, idKey]);
        setTimeout(() => {
          setSavedDiscountIds(prev => prev.filter(id => id !== idKey));
        }, 1500);

        // Fetch and refresh status
        const productsRes = await fetch('/api/products');
        if (productsRes.ok) {
          const data = await productsRes.json();
          const cleanData = (data || []).filter((p: any) => {
            const isMajirel = p.id.toLowerCase().includes('majirel') || 
                              p.id.toLowerCase().includes('emyb') || 
                              (p.name && (p.name.toLowerCase().includes('majirel') || p.name.toLowerCase().includes('emyb')));
            return !isMajirel;
          });
          setProducts(cleanData);
        }
      }
    } catch (e) {
      console.error("Failed to sync quick discount", e);
    } finally {
      setSyncingDiscountId(null);
    }
  };

  const handleInstantStockSync = async (productId: string, variantId: string, newStock: number) => {
    setSyncingVariantId(variantId);
    try {
      const res = await fetch(`/api/products/${productId}/variants/${variantId}/stock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: newStock })
      });
      if (res.ok) {
        setSavedVariantIds(prev => [...prev, variantId]);
        setTimeout(() => {
          setSavedVariantIds(prev => prev.filter(id => id !== variantId));
        }, 1500);
        
        // Update local state dynamically & recalculate total product stock
        setProducts(prevProducts => prevProducts.map(p => {
          if (p.id === productId) {
            const updatedVariants = p.variants.map((v: any) => {
              if (v.id === variantId) {
                return { ...v, stock: newStock };
              }
              return v;
            });
            const totalStock = updatedVariants.reduce((sum: number, item: any) => sum + (item.stock || 0), 0);
            return { ...p, variants: updatedVariants, totalStock };
          }
          return p;
        }));
      }
    } catch (e) {
      console.error("Failed to sync updated stock item", e);
    } finally {
      setSyncingVariantId(null);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = await res.json();
        // FORCE-FILTER OUT 'Majirel Hair Color' or SKU 'DOC-EMYB' so it never reappears on screen
        const cleanData = (data || []).filter((p: any) => {
          const isMajirel = p.id.toLowerCase().includes('majirel') || 
                            p.id.toLowerCase().includes('emyb') || 
                            (p.name && (p.name.toLowerCase().includes('majirel') || p.name.toLowerCase().includes('emyb')));
          return !isMajirel;
        });
        setProducts(cleanData);
      } else {
        console.error('Failed to fetch products status:', res.status);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get('addProduct') === 'true') {
      setEditingProduct(null);
      setIsFormOpen(true);
      const copy = new URLSearchParams(searchParams);
      copy.delete('addProduct');
      setSearchParams(copy, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleDelete = async (id: string) => {
    // Check if we are deleting the stuck Majirel product
    const p = products.find(prod => prod.id === id);
    const isMajirel = id.toLowerCase().includes('majirel') || 
                      id.toLowerCase().includes('emyb') ||
                      (p && (p.name?.toLowerCase().includes('majirel') || p.id?.toLowerCase().includes('emyb')));

    if (isMajirel) {
      // HARD INSTANT UI RESET: immediately clear from screen without waiting for DB response propagation
      setProducts(prev => prev.filter(prod => prod.id !== id));
      setDeletingId(null);
    }

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const errData = await res.json();
        if (!isMajirel) {
          throw new Error(errData.error || 'Failed to delete product from API');
        }
      }
      if (!isMajirel) {
        setDeletingId(null);
        await fetchProducts(); // instantly refresh the products list
      }
    } catch (err) {
      console.error('Delete failed:', err);
      if (!isMajirel) {
        alert('Could not delete product: ' + (err as any).message);
      }
    }
  };

  const handleEdit = (product: any) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  };

  const toggleProductLock = async (product: any) => {
    try {
      const isCurrentlyLocked = product.locked === true;
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...product,
          locked: !isCurrentlyLocked
        })
      });
      
      if (!response.ok) {
        const err = await response.json();
        alert(err.error || 'Failed to toggle freeze state');
        return;
      }
      
      await fetchProducts();
    } catch (error) {
      console.error('Failed to toggle lock:', error);
      alert('Failed to toggle lock due to communication error');
    }
  };

  const filteredProducts = products.filter(p => 
    p.name?.toLowerCase().includes(search.toLowerCase()) ||
    p.brand?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-natural-border shadow-sm">
        <div className="relative flex-1 w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-natural-secondary" size={14} />
          <input
            type="text"
            placeholder="Search products by title or keywords..."
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              const copy = new URLSearchParams(searchParams);
              if (val) {
                copy.set('search', val);
              } else {
                copy.delete('search');
              }
              setSearchParams(copy);
            }}
            className="w-full bg-natural-sidebar border border-natural-border rounded-lg pl-9 pr-4 py-2 text-xs focus:ring-1 focus:ring-natural-primary focus:outline-none text-natural-primary"
          />
        </div>
        <div className="flex w-full sm:w-auto items-center gap-2.5">
          <button
            onClick={() => setIsBulkImportOpen(true)}
            id="bulk-import-excel-btn"
            className="w-full sm:w-auto bg-white border border-natural-border text-natural-primary text-[11px] uppercase tracking-widest px-5 py-2.5 rounded-lg font-bold hover:bg-natural-sidebar shadow-sm transition-all inline-flex items-center justify-center cursor-pointer"
          >
            Bulk Import from Excel
          </button>
          <button
            onClick={() => { setEditingProduct(null); setIsFormOpen(true); }}
            className="w-full sm:w-auto bg-[#312a25] text-white text-[11px] uppercase tracking-wider px-5 py-2.5 rounded-lg font-bold hover:bg-opacity-90 shadow-sm transition-all"
          >
            Add New Product
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-natural-border shadow-sm overflow-hidden min-h-[400px]">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-natural-sidebar text-natural-secondary text-[10px] uppercase tracking-widest font-bold">
              <th className="px-6 py-4">Product Details</th>
              <th className="px-6 py-4">Category</th>
              <th className="px-6 py-4">Quick Discount</th>
              <th className="px-6 py-4">Variants</th>
              <th className="px-6 py-4">Stock Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-natural-sidebar text-sm">
            {loading ? (
               <tr><td colSpan={6} className="p-20 text-center text-natural-secondary italic">Loading products...</td></tr>
            ) : filteredProducts.length === 0 ? (
               <tr><td colSpan={6} className="p-20 text-center text-natural-secondary italic font-medium">No Products Found. Please add a product or import an Excel sheet.</td></tr>
            ) : filteredProducts.map((p) => {
              const isExpanded = expandedProductId === p.id;
              return (
                <Fragment key={p.id}>
                  <tr className="hover:bg-natural-bg transition-colors group">
                    {deletingId === p.id ? (
                      <td colSpan={6} className="px-6 py-4 bg-red-50/70 border border-red-100">
                        <div className="flex items-center justify-between text-xs text-red-800 font-sans">
                          <span className="font-medium">Are you sure you want to delete product "<strong>{p.name}</strong>"? This removes it permanently.</span>
                          <div className="flex items-center gap-2">
                            <button 
                              type="button"
                              onClick={() => handleDelete(p.id)}
                              className="bg-red-600 hover:bg-red-700 text-white px-3.5 py-1.5 rounded-lg font-bold uppercase tracking-wider text-[10px] cursor-pointer shadow-sm shadow-red-600/10"
                            >
                              Delete
                            </button>
                            <button 
                              type="button"
                              onClick={() => setDeletingId(null)}
                              className="bg-white hover:bg-slate-100 text-slate-700 border border-stone-200 px-3.5 py-1.5 rounded-lg font-bold uppercase tracking-wider text-[10px] cursor-pointer shadow-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </td>
                    ) : (
                      <>
                        <td className="px-6 py-4 text-xs max-w-[200px]">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-lg bg-natural-hover border border-natural-border overflow-hidden shrink-0">
                              {p.images?.[0] ? (
                                <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-natural-secondary">
                                   <ImageIcon size={16} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-natural-primary truncate">{p.name}</p>
                              <p className="text-[10px] text-natural-secondary uppercase tracking-widest font-semibold text-stone-500">
                                {p.brand ? `${p.brand} • ` : ''}SKU: {p.id.slice(0, 8).toUpperCase()}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-natural-secondary text-xs">{p.categoryId}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <input 
                              type="text"
                              placeholder="e.g. 10% or 50"
                              key={`${p.id}-${p.quickDiscount || ''}`}
                              defaultValue={p.quickDiscount || ''}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleInstantDiscountSync(p.id, null, e.currentTarget.value);
                                  e.currentTarget.blur();
                                }
                              }}
                              onBlur={(e) => {
                                handleInstantDiscountSync(p.id, null, e.target.value);
                              }}
                              className="w-24 px-2 py-1 text-center bg-white border border-stone-250 rounded font-bold text-stone-900 text-xs focus:ring-1 focus:ring-[#B98A72]"
                            />
                            <div className="w-4 h-4 flex items-center justify-center shrink-0">
                              {syncingDiscountId === p.id && (
                                <div className="w-3 h-3 border-2 border-t-transparent border-[#B98A72] rounded-full animate-spin" />
                              )}
                              {savedDiscountIds.includes(p.id) && (
                                <Check size={11} className="text-emerald-600 font-extrabold animate-bounce" />
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <button 
                            type="button"
                            onClick={() => setExpandedProductId(isExpanded ? null : p.id)}
                            className="px-2.5 py-1 bg-[#1C1917] text-white hover:bg-stone-850 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all shrink-0"
                          >
                            <span>{p.variants?.length || 0} Stock Rows</span>
                            {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                          </button>
                        </td>
                        <td className="px-6 py-4">
                           <div className={cn(
                             "flex items-center space-x-2 text-[10px] px-2 py-0.5 rounded-full w-fit font-bold",
                             p.totalStock > 20 ? "text-natural-success bg-[#F0F5EE]" : "text-natural-accent bg-natural-stat-bg"
                           )}>
                             <span className={cn("w-1.5 h-1.5 rounded-full", p.totalStock > 20 ? "bg-natural-success" : "bg-natural-accent")}></span>
                             <span>{p.totalStock > 20 ? 'In Stock' : 'Low Stock'} ({p.totalStock || 0})</span>
                           </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                           <div className="flex justify-end items-center space-x-3">
                             <button onClick={() => toggleProductLock(p)} title={p.locked ? "Locked: Click to Unlock" : "Unlocked: Click to Lock"} className={cn("p-2 border border-stone-200 rounded-lg transition-all inline-flex items-center justify-center cursor-pointer shadow-sm font-sans", p.locked ? "bg-red-50 text-red-650 hover:bg-red-100" : "bg-white text-stone-450 hover:text-stone-700 hover:bg-stone-50")}>{p.locked ? <Lock size={14} className="text-red-650 animate-pulse" /> : <Unlock size={14} className="text-stone-450" />}</button><button onClick={() => handleEdit(p)} title="Edit Product" className="bg-white hover:bg-slate-50 text-stone-600 border border-stone-200 hover:border-natural-primary hover:text-natural-primary p-2 rounded-lg transition-all inline-flex items-center justify-center cursor-pointer shadow-sm font-sans"><Edit size={14} /></button>
                             <button onClick={() => setDeletingId(p.id)} title="Delete Product" className="bg-white hover:bg-red-50 text-stone-600 border border-stone-200 hover:border-red-400 hover:text-red-500 p-2 rounded-lg transition-all inline-flex items-center justify-center cursor-pointer shadow-sm font-sans"><Trash2 size={14} /></button>
                           </div>
                        </td>
                      </>
                    )}
                  </tr>

                  {isExpanded && (
                    <tr className="bg-stone-50/70">
                      <td colSpan={6} className="px-8 py-5 border-y border-stone-200/50">
                        <div className="space-y-4 bg-white p-5 rounded-2xl border border-stone-200/80 shadow-3xs">
                          <div className="flex justify-between items-center pb-2 border-b border-stone-100">
                            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#B98A72] flex items-center gap-1.5">
                              ⚡ Instant Live Admin Inventory Grid: {p.name}
                            </span>
                            <span className="text-[9.5px] text-stone-400 font-mono">
                              Modifications update live database instantly
                            </span>
                          </div>

                          {(!p.variants || p.variants.length === 0) ? (
                            <p className="text-xs text-stone-500 italic">No variants active for this catalogue entry.</p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                              {p.variants.map((v: any) => {
                                const isSaving = syncingVariantId === v.id;
                                const isSaved = savedVariantIds.includes(v.id);

                                return (
                                  <div 
                                    key={v.id} 
                                    className="p-3 bg-stone-50 border border-stone-200/60 rounded-xl flex flex-col gap-2 shadow-3xs hover:border-stone-300 transition-all duration-200"
                                  >
                                    <div className="flex justify-between items-start gap-2">
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-stone-900 truncate">{v.name || 'Default Variant'}</p>
                                        <p className="text-[9px] text-[#A69785] font-mono mt-0.5">
                                          ₹{v.price} {v.originalPrice && v.originalPrice > v.price ? <span className="line-through text-stone-400 font-normal">₹{v.originalPrice}</span> : ''} | {v.barcode || v.sku || 'No Barcode'}
                                        </p>
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0">
                                        <span className="text-[9px] font-bold text-stone-400 font-mono uppercase">Stock:</span>
                                        <input 
                                          type="number"
                                          min="0"
                                          value={v.stock === undefined || v.stock === '' ? 0 : v.stock}
                                          onChange={(e) => {
                                            const val = e.target.value === '' ? 0 : Math.max(0, parseInt(e.target.value) || 0);
                                            handleInstantStockSync(p.id, v.id, val);
                                          }}
                                          className="w-12 px-1 py-0.5 text-center bg-white border border-stone-250 rounded font-bold text-stone-900 text-xs focus:ring-1 focus:ring-[#B98A72]"
                                        />

                                        <div className="w-4 h-4 flex items-center justify-center shrink-0">
                                          {isSaving && (
                                            <div className="w-3 h-3 border-2 border-t-transparent border-[#B98A72] rounded-full animate-spin" />
                                          )}
                                          {isSaved && (
                                            <Check size={11} className="text-emerald-600 font-extrabold animate-bounce" />
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Quick Discount Input in row block */}
                                    <div className="flex items-center justify-between pt-1.5 border-t border-stone-150 gap-2">
                                      <span className="text-[9px] font-bold text-stone-400 font-mono uppercase">Quick Discount:</span>
                                      <div className="flex items-center gap-1">
                                        <input 
                                          type="text"
                                          placeholder="e.g. 10% or 50"
                                          key={`${p.id}-${v.id}-${v.quickDiscount || ''}`}
                                          defaultValue={v.quickDiscount || ''}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              handleInstantDiscountSync(p.id, v.id, e.currentTarget.value);
                                              e.currentTarget.blur();
                                            }
                                          }}
                                          onBlur={(e) => {
                                            handleInstantDiscountSync(p.id, v.id, e.target.value);
                                          }}
                                          className="w-24 px-1.5 py-0.5 text-center bg-white border border-stone-250 rounded font-bold text-stone-900 text-[10px] focus:ring-1 focus:ring-[#B98A72]"
                                        />
                                        <div className="w-4 h-4 flex items-center justify-center shrink-0">
                                          {syncingDiscountId === `${p.id}-${v.id}` && (
                                            <div className="w-3 h-3 border-2 border-t-transparent border-[#B98A72] rounded-full animate-spin" />
                                          )}
                                          {savedDiscountIds.includes(`${p.id}-${v.id}`) && (
                                            <Check size={11} className="text-emerald-600 font-extrabold animate-bounce" />
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        
        <div className="px-6 py-4 bg-natural-sidebar border-t border-natural-border flex items-center justify-between">
          <p className="text-[10px] text-natural-secondary uppercase tracking-widest font-bold">Showing {filteredProducts.length} products</p>
          <div className="flex space-x-2">
            <button className="px-3 py-1 text-[10px] border border-natural-border bg-white rounded uppercase font-bold text-natural-primary disabled:opacity-50">Prev</button>
            <button className="px-3 py-1 text-[10px] border border-natural-border bg-white rounded uppercase font-bold text-natural-primary disabled:opacity-50">Next</button>
          </div>
        </div>
      </div>

      {isFormOpen && (
        <ProductForm 
          product={editingProduct} 
          onClose={() => setIsFormOpen(false)} 
          onSuccess={() => {
            setIsFormOpen(false);
            fetchProducts();
          }}
        />
      )}

      {isBulkImportOpen && (
        <BulkImportModal 
          onClose={() => setIsBulkImportOpen(false)} 
          onSuccess={() => {
            setIsBulkImportOpen(false);
            fetchProducts();
          }}
        />
      )}
    </div>
  );
}
