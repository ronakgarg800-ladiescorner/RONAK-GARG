import React, { useState, useEffect } from 'react';
import { Plus, Trash2, FolderPlus, Edit, Lock, Unlock } from 'lucide-react';

export function CategoryManagement() {
  const MAIN_CATEGORIES = [
    "MAKEUP", "SKIN", "HAIR", "FRAGRANCE", "MAN", 
    "BATH & BODY", "TOOLS & APPLIANCES", "MOM & BABY", "WELLNESS", "PARLOR"
  ];

  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [mainCategory, setMainCategory] = useState('MAKEUP');
  const [subCategory, setSubCategory] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [flatSearch, setFlatSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
      } else {
        console.error('Failed to fetch categories status:', res.status);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subCategory.trim()) return;

    try {
      const payload: any = {
        name: `${mainCategory} - ${subCategory.trim()}`,
        mainCategory: mainCategory,
        subCategory: subCategory.trim()
      };
      if (editingCatId) {
        payload.id = editingCatId;
      }

      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setMainCategory('MAKEUP');
        setSubCategory('');
        setEditingCatId(null);
        await fetchCategories();
      } else {
        const errorData = await res.json();
        alert('Error saving category: ' + (errorData.error || res.statusText));
      }
    } catch (err: any) {
      console.error('Save failed:', err);
      alert('Network/API Error: ' + err.message);
    }
  };

  const startEdit = (cat: any) => {
    setEditingCatId(cat.id);
    setMainCategory(cat.mainCategory || 'MAKEUP');
    setSubCategory(cat.subCategory || cat.name || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteCategory = async (id: string) => {
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        if (editingCatId === id) {
          setEditingCatId(null);
          setMainCategory('MAKEUP');
          setSubCategory('');
        }
        setDeletingId(null);
        await fetchCategories();
      } else {
        const errorData = await res.json();
        alert('Error deleting category: ' + (errorData.error || res.statusText));
      }
    } catch (err: any) {
      console.error('Delete failed:', err);
      alert('Network/API Error: ' + err.message);
    }
  };

  const toggleCategoryLock = async (cat: any) => {
    try {
      const isCurrentlyLocked = cat.locked === true;
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...cat,
          locked: !isCurrentlyLocked
        })
      });
      
      if (!response.ok) {
        const err = await response.json();
        alert(err.error || 'Failed to toggle category freeze state');
        return;
      }
      
      await fetchCategories();
    } catch (error) {
      console.error('Failed to toggle lock:', error);
      alert('Failed to toggle lock due to communication error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
      {/* Category Creation / Edit Form Panel */}
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white p-8 rounded-[32px] border border-natural-border shadow-sm">
          <h3 className="text-xl font-serif italic font-bold text-natural-primary mb-2 flex items-center gap-2">
            <FolderPlus size={22} /> {editingCatId ? 'Edit Category' : 'Add Category'}
          </h3>
          <p className="text-[10px] uppercase tracking-widest text-natural-secondary mb-8 font-bold border-b border-natural-border pb-2">
            {editingCatId ? 'Update Existing Category' : 'New Taxonomy Entry'}
          </p>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-1.5">
              <label htmlFor="category-main-select" className="text-[10px] font-bold uppercase tracking-widest text-natural-secondary">Main Category (Select Only)</label>
              <select 
                id="category-main-select"
                required
                className="w-full px-4 py-3 bg-natural-sidebar border border-transparent rounded-xl text-sm focus:border-stone-300 focus:outline-none focus:ring-1 focus:ring-natural-primary font-medium text-slate-800"
                value={mainCategory}
                onChange={e => setMainCategory(e.target.value)}
              >
                {MAIN_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="category-sub-input" className="text-[10px] font-bold uppercase tracking-widest text-natural-secondary">Sub-Category Name</label>
              <input 
                id="category-sub-input"
                type="text" 
                className="w-full px-4 py-3 bg-natural-sidebar border border-transparent rounded-xl text-sm focus:border-stone-300 focus:outline-none focus:ring-1 focus:ring-natural-primary font-medium text-slate-800"
                value={subCategory}
                onChange={e => setSubCategory(e.target.value)}
                placeholder="e.g. Lipsticks, Sunscreen, Deodorant"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <button 
                id="category-submit-btn"
                type="submit"
                className="w-full bg-natural-primary text-white py-3.5 rounded-full text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-natural-primary/10 cursor-pointer"
              >
                {editingCatId ? <Edit size={16} /> : <Plus size={16} />} 
                {editingCatId ? 'Update Category' : 'Register Category'}
              </button>
              {editingCatId && (
                <button 
                  id="category-cancel-edit-btn"
                  type="button" 
                  onClick={() => {
                    setEditingCatId(null);
                    setMainCategory('MAKEUP');
                    setSubCategory('');
                  }}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all text-center flex items-center justify-center cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Category List Panel */}
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white p-8 rounded-[32px] border border-natural-border shadow-sm">
           <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10 pb-4 border-b border-stone-100">
              <div>
                <h3 className="text-xl font-serif italic font-bold text-natural-primary">Category Management</h3>
                <p className="text-[10px] uppercase tracking-widest text-natural-secondary mt-1 font-bold">Active Store Structures</p>
              </div>
              <div className="text-[11px] text-natural-secondary font-mono">
                Total: {categories.length} Categories
              </div>
           </div>

           <div className="space-y-4">
              <div className="mb-4">
                <input 
                  id="categories-search-filter"
                  type="text"
                  placeholder="Search categories by name..."
                  className="w-full px-4 py-3 bg-natural-sidebar border border-stone-200/60 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-natural-primary"
                  value={flatSearch}
                  onChange={e => setFlatSearch(e.target.value)}
                />
              </div>

              {loading ? (
                <p className="text-center py-20 text-natural-secondary italic text-sm">Fetching store entries...</p>
              ) : categories.length === 0 ? (
                <p className="text-center py-20 text-natural-secondary italic text-sm">No categories registered yet. Fill the form to add one.</p>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-stone-200/50">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-natural-sidebar text-slate-500 font-bold uppercase tracking-widest text-[9px] border-b border-natural-border">
                        <th className="px-5 py-3.5 font-bold">Label (Category)</th>
                        <th className="px-5 py-3.5 text-right font-bold w-32">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {categories
                        .filter(c => 
                          (c.name || '').toLowerCase().includes(flatSearch.toLowerCase())
                        )
                        .map(cat => (
                          <React.Fragment key={cat.id}>
                            {deletingId === cat.id ? (
                              <tr className="bg-red-50/70">
                                <td colSpan={2} className="px-5 py-4 border border-red-100">
                                  <div className="flex items-center justify-between text-xs text-red-800 font-sans">
                                    <span className="font-medium">Are you sure you want to delete category "<strong>{cat.name}</strong>"? This removes it permanently.</span>
                                    <div className="flex items-center gap-2">
                                      <button 
                                        type="button"
                                        onClick={() => deleteCategory(cat.id)}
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
                              </tr>
                            ) : (
                              <tr className="hover:bg-natural-sidebar/25 transition-colors">
                                <td className="px-5 py-4 font-semibold text-slate-800 text-sm">{cat.name}</td>
                                <td className="px-5 py-4 text-right">
                                  <div className="flex items-center justify-end gap-3">
                                    <button 
                                      type="button"
                                      onClick={() => toggleCategoryLock(cat)} 
                                      title={cat.locked ? "Locked: Click to Unlock" : "Unlocked: Click to Lock"} 
                                      className={`p-2 border border-stone-200 rounded-lg transition-all flex items-center justify-center cursor-pointer shadow-sm ${
                                        cat.locked 
                                          ? "bg-red-50 text-red-650 hover:bg-red-100" 
                                          : "bg-white text-stone-450 hover:text-stone-750 hover:bg-stone-50"
                                      }`}
                                    >
                                      {cat.locked ? <Lock size={14} className="text-red-400 animate-pulse" /> : <Unlock size={14} className="text-stone-400" />}
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => startEdit(cat)} 
                                      title="Edit Category"
                                      className="bg-white hover:bg-slate-50 text-stone-600 border border-stone-200 hover:border-natural-primary hover:text-natural-primary p-2 rounded-lg transition-all flex items-center justify-center cursor-pointer shadow-sm"
                                    >
                                      <Edit size={14} />
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => setDeletingId(cat.id)} 
                                      title="Delete Category"
                                      className="bg-white hover:bg-red-50 text-stone-600 border border-stone-200 hover:border-red-400 hover:text-red-500 p-2 rounded-lg transition-all flex items-center justify-center cursor-pointer shadow-sm"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
}
