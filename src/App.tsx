/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Copy, 
  Check, 
  Image as ImageIcon, 
  BookOpen, 
  FileText, 
  Sparkles,
  ChevronRight,
  Settings,
  Plus,
  Trash2,
  Save,
  X,
  MessageCircle,
  Layout,
  Type,
  Hash
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { booksData, initialCategories, type PromptItem, type Category } from './data';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Icon Mapping Helper
const IconMap: Record<string, any> = {
  Sparkles,
  BookOpen,
  FileText,
  MessageCircle,
  ImageIcon,
  Layout,
  Type,
  Hash
};

export default function App() {
  // --- Persistent State ---
  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('teacherlab_categories');
    const localCats = saved ? JSON.parse(saved) : initialCategories;
    
    // Auto-update if local data is purely based on initial but system updated
    return localCats;
  });

  const [prompts, setPrompts] = useState<PromptItem[]>(() => {
    const saved = localStorage.getItem('teacherlab_prompts');
    if (!saved) return booksData.prompts;

    try {
      const localPrompts: PromptItem[] = JSON.parse(saved);
      
      // Force update logic: If the base prompts have improved, update the local copies
      // except for those that were manually added or edited by the user.
      // For this specific '1% Premium' update, we force-replace current base prompts.
      const upgradedPrompts = booksData.prompts.map(basePrompt => {
        // If a local prompt exists with the same ID, check if it's the 'old' version
        const local = localPrompts.find(p => p.id === basePrompt.id);
        if (!local) return basePrompt;
        
        // Force update logic:
        // 1. If local prompt doesn't have an expertPrompt but base does -> UPDATE
        // 2. If the local one contains the old signature, replace it with the new one
        const hasOldSignature = local.prompt.includes("당신은 15년 차 베테랑")
          || local.prompt.includes("당신은 10년 차")
          || local.prompt.includes("System:")
          || (local.expertPrompt?.includes("## [전문가 역할") ?? false)
          || (local.expertPrompt?.includes("## [System") ?? false);
        const needsExpertSplit = basePrompt.expertPrompt && !local.expertPrompt;

        if (hasOldSignature || needsExpertSplit) {
          return basePrompt;
        }
        return local; // Keep user customized version
      });

      // Also add any purely user-created prompts (those not in booksData)
      const userCreated = localPrompts.filter(lp => !booksData.prompts.some(bp => bp.id === lp.id));
      
      return [...upgradedPrompts, ...userCreated];
    } catch (e) {
      return booksData.prompts;
    }
  });

  // --- UI State ---
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedPrompt, setSelectedPrompt] = useState<PromptItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isCMSMode, setIsCMSMode] = useState(false);
  
  // --- CMS Editing State ---
  const [editingPrompt, setEditingPrompt] = useState<PromptItem | null>(null);
  const [isAddingPrompt, setIsAddingPrompt] = useState(false);

  // --- Persistence Effect ---
  useEffect(() => {
    localStorage.setItem('teacherlab_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('teacherlab_prompts', JSON.stringify(prompts));
  }, [prompts]);

  // --- Filtering ---
  const filteredPrompts = useMemo(() => {
    return prompts.filter(item => {
      const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           item.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory, prompts]);

  // --- Handlers ---
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSavePrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPrompt) return;

    if (isAddingPrompt) {
      setPrompts(prev => [editingPrompt, ...prev]);
    } else {
      setPrompts(prev => prev.map(p => p.id === editingPrompt.id ? editingPrompt : p));
    }
    setEditingPrompt(null);
    setIsAddingPrompt(false);
  };

  const handleDeletePrompt = (id: string) => {
    if (confirm("이 프롬프트를 삭제할까요?")) {
      setPrompts(prev => prev.filter(p => p.id !== id));
      if (selectedPrompt?.id === id) setSelectedPrompt(null);
    }
  };

  const handleAddCategory = () => {
    const newId = prompt("새 카테고리 ID (영문):");
    const newLabel = prompt("카테고리 이름:");
    if (newId && newLabel) {
      setCategories(prev => [...prev, { id: newId, label: newLabel, iconName: "Layout" }]);
    }
  };

  const handleDeleteCategory = (id: string) => {
    if (id === "all") return alert("전체 카테고리는 삭제할 수 없습니다.");
    if (confirm(`${id} 카테고리를 삭제할까요? 해당 카테고리의 프롬프트는 유지됩니다.`)) {
      setCategories(prev => prev.filter(c => c.id !== id));
      if (selectedCategory === id) setSelectedCategory("all");
    }
  };

  const getCategoryColor = (categoryId: string) => {
    switch (categoryId) {
      case "edu":
        return { 
          bg: "bg-blue-50", 
          text: "text-blue-600", 
          border: "border-blue-100",
          lightBg: "bg-blue-50",
          solid: "bg-blue-600 text-white"
        };
      case "topic":
        return { 
          bg: "bg-emerald-50", 
          text: "text-emerald-600", 
          border: "border-emerald-100",
          lightBg: "bg-emerald-50",
          solid: "bg-emerald-600 text-white"
        };
      case "cardnews":
        return { 
          bg: "bg-amber-50", 
          text: "text-amber-600", 
          border: "border-amber-100",
          lightBg: "bg-amber-50",
          solid: "bg-amber-600 text-white"
        };
      case "image":
        return { 
          bg: "bg-violet-50", 
          text: "text-violet-600", 
          border: "border-violet-100",
          lightBg: "bg-violet-50",
          solid: "bg-violet-600 text-white"
        };
      default:
        return { 
          bg: "bg-slate-50", 
          text: "text-slate-500", 
          border: "border-slate-100",
          lightBg: "bg-slate-50",
          solid: "bg-slate-500 text-white"
        };
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fdfdfd]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-primary rounded-lg flex items-center justify-center text-white">
              <Sparkles className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-brand-primary to-blue-600">
              꼬마나라 AI 티처랩
            </h1>
          </div>
          
          <div className="relative max-w-sm w-full hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="필요한 프롬프트를 검색해보세요..."
              className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm focus:ring-2 focus:ring-brand-primary/20 transition-all outline-none"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsCMSMode(!isCMSMode)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap",
                isCMSMode ? "bg-red-50 text-red-600 border border-red-200" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {isCMSMode ? <X className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
              {isCMSMode ? "관리 종료" : "전문가 설정"}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full">
        {isCMSMode && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-6 bg-slate-900 rounded-2xl text-white shadow-xl"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Settings className="w-5 h-5 text-brand-primary" />
                  CMS 전문가 관리 도구
                </h2>
                <p className="text-xs text-slate-400">카테고리와 프롬프트 내용을 자유롭게 관리하세요.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button 
                  onClick={() => {
                  setEditingPrompt({
                    id: `prompt-${Date.now()}`,
                    category: selectedCategory !== "all" ? selectedCategory : "edu",
                    title: "",
                    description: "",
                    prompt: "",
                    tags: [],
                  });
                  setIsAddingPrompt(true);
                }}
                className="flex items-center gap-2 px-5 py-2.5 bg-brand-primary text-white rounded-xl text-sm font-black hover:bg-brand-primary/90 shadow-lg shadow-brand-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" /> 새 전문 자료 등록
              </button>
            </div>
          </div>

          <div className="space-y-4">
              <h3 className="text-xs uppercase tracking-widest font-bold text-slate-500">카테고리 관리</h3>
              <div className="flex flex-wrap gap-2">
                {categories.map(cat => (
                  <div key={cat.id} className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                    <span className="text-sm font-medium">{cat.label}</span>
                    {cat.id !== "all" && (
                      <button onClick={() => handleDeleteCategory(cat.id)} className="text-slate-500 hover:text-red-400">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                <button 
                  onClick={handleAddCategory}
                  className="px-3 py-1.5 border border-dashed border-slate-600 rounded-lg text-xs hover:border-brand-primary text-slate-400 hover:text-brand-primary"
                >
                  + 카테고리 추가
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Category Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-6 scrollbar-hide">
          {categories.map((cat) => {
            const Icon = IconMap[cat.iconName] || Layout;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all",
                  selectedCategory === cat.id 
                    ? "bg-brand-primary text-white shadow-md shadow-brand-primary/20" 
                    : "bg-white text-slate-600 border border-slate-200 hover:border-brand-primary/50"
                )}
              >
                <Icon className="w-4 h-4" />
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Prompt Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredPrompts.map((item, idx) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className="glass-card rounded-2xl overflow-hidden flex flex-col group cursor-pointer relative"
                onClick={() => isCMSMode ? setEditingPrompt(item) : setSelectedPrompt(item)}
              >
                {isCMSMode && (
                  <div className="absolute top-3 right-3 z-10 flex gap-2">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setEditingPrompt(item); }}
                      className="p-1.5 bg-white/90 backdrop-blur rounded-lg text-blue-600 shadow-sm hover:bg-blue-50"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleDeletePrompt(item.id); }}
                      className="p-1.5 bg-white/90 backdrop-blur rounded-lg text-red-600 shadow-sm hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {item.image && (
                  <div className="h-40 overflow-hidden">
                    <img 
                      src={item.image} 
                      alt={item.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                )}
                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <span className={cn(
                      "text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border",
                      getCategoryColor(item.category).bg,
                      getCategoryColor(item.category).text,
                      getCategoryColor(item.category).border
                    )}>
                      {categories.find(c => c.id === item.category)?.label || item.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold mb-2 group-hover:text-brand-primary transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                    {item.description}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    {item.tags.map(tag => (
                      <span key={tag} className="text-[11px] bg-slate-50 text-slate-400 px-2 py-0.5 rounded-md border border-slate-100">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredPrompts.length === 0 && (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-medium text-slate-900">검색 결과가 없습니다</h3>
            <p className="text-slate-500">다른 키워드로 검색해보세요.</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-50 border-t border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4 opacity-50">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm font-semibold tracking-wider uppercase">Ai Teacher Lab</span>
          </div>
          <p className="text-sm text-slate-400">
            © 꼬마나라 AI 티처랩. All rights reserved.
          </p>
        </div>
      </footer>

      {/* 1. Detail Modal */}
      <AnimatePresence>
        {selectedPrompt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 sm:py-12">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setSelectedPrompt(null)}
            />
            {selectedPrompt.category === "image" ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-5xl bg-white rounded-[32px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col lg:flex-row"
              >
                {/* Image Content */}
                <div className="w-full lg:w-1/2 h-64 lg:h-auto relative bg-slate-100">
                  {selectedPrompt.image ? (
                    <img 
                      src={selectedPrompt.image} 
                      alt={selectedPrompt.title} 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 gap-4">
                      <ImageIcon className="w-20 h-20 opacity-20" />
                      <p className="font-bold">이미지 준비 중</p>
                    </div>
                  )}
                  {/* Category Badge overlay */}
                  <div className="absolute top-6 left-6">
                    <span className={cn(
                      "text-[11px] font-bold px-3 py-1 rounded-lg shadow-lg border",
                      getCategoryColor(selectedPrompt.category).bg,
                      getCategoryColor(selectedPrompt.category).text,
                      getCategoryColor(selectedPrompt.category).border
                    )}>
                      {categories.find(c => c.id === selectedPrompt.category)?.label || "이미지"}
                    </span>
                  </div>
                </div>

                {/* Right Side: Detail Content */}
                <div className="flex-1 flex flex-col bg-white overflow-hidden">
                  <div className="p-8 border-b border-slate-100 flex items-start justify-between bg-white relative">
                    <div className="pr-12">
                      <h2 className="text-2xl font-black text-slate-900 leading-tight mb-2">
                        {selectedPrompt.title}
                      </h2>
                      <p className="text-sm text-slate-500 font-medium">
                        {selectedPrompt.description}
                      </p>
                    </div>
                    <button 
                      onClick={() => setSelectedPrompt(null)}
                      className="absolute top-6 right-6 p-2 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors group"
                    >
                      <X className="w-5 h-5 text-slate-400 group-hover:text-slate-900 transition-colors" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-8 space-y-6">
                    {/* Prompt Box */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-brand-primary">
                          <Sparkles className="w-4 h-4" />
                          <h4 className="text-[11px] font-black uppercase tracking-widest">PROMPT</h4>
                        </div>
                        <button 
                          onClick={() => handleCopy(selectedPrompt.prompt, selectedPrompt.id + "-main")}
                          className="flex items-center gap-1.5 text-[11px] font-bold text-brand-primary px-3 py-1.5 rounded-lg bg-brand-primary/10 hover:bg-brand-primary/15 transition-all"
                        >
                          {copiedId === selectedPrompt.id + "-main" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copiedId === selectedPrompt.id + "-main" ? "COPY DONE" : "COPY PROMPT"}
                        </button>
                      </div>
                      <div className="bg-slate-50 border border-slate-100 p-6 rounded-3xl text-[13px] text-slate-600 font-mono whitespace-pre-wrap leading-relaxed shadow-sm">
                        {selectedPrompt.prompt}
                      </div>
                    </div>

                    {/* Tip Box (Custom Styled like screenshot) */}
                    <div className="p-6 bg-brand-secondary/30 rounded-3xl border border-brand-secondary/50 flex gap-4">
                      <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm shrink-0">
                        <span className="text-lg">💡</span>
                      </div>
                      <div>
                        <h5 className="text-sm font-bold text-slate-800 mb-1">활용 꿀팁</h5>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          이 프롬프트는 관련 키워드를 구체적으로 넣을수록 더 풍부한 답변을 얻을 수 있습니다. 설정 모드에서 내용을 수정하여 나만의 프롬프트로 발전시켜보세요.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      {selectedPrompt.tags.map(tag => (
                        <span key={tag} className="text-[11px] font-bold bg-slate-100 text-slate-400 px-3 py-1 rounded-lg border border-slate-200/50">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-8 pt-0">
                    <button 
                      onClick={() => handleCopy(selectedPrompt.prompt, selectedPrompt.id + "-footer")}
                      className="w-full bg-brand-primary text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-3 hover:bg-brand-primary/95 shadow-xl shadow-brand-primary/20 transition-all active:scale-[0.98]"
                    >
                      <Copy className="w-5 h-5" />
                      전체 프롬프트 복사하기
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
              >
                <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-2xl shadow-sm flex items-center justify-center",
                      getCategoryColor(selectedPrompt.category).lightBg,
                      getCategoryColor(selectedPrompt.category).text
                    )}>
                      {IconMap[selectedPrompt.category] ? React.createElement(IconMap[selectedPrompt.category], { className: "w-6 h-6" }) : <Sparkles className="w-6 h-6" />}
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-slate-900">{selectedPrompt.title}</h2>
                      <p className="text-sm text-slate-500 font-medium">{selectedPrompt.description}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedPrompt(null)}
                    className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                  >
                    <X className="w-6 h-6 text-slate-400" />
                  </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 sm:p-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
                    {/* Left: General Prompt */}
                    <div className="flex flex-col h-full bg-slate-50/50 rounded-2xl border border-slate-100 p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 text-slate-600">
                          <Type className="w-4 h-4" />
                          <h4 className="text-xs font-black uppercase tracking-widest">일반형 (Standard)</h4>
                        </div>
                        <button 
                          onClick={() => handleCopy(selectedPrompt.prompt, selectedPrompt.id + "-std")}
                          className="flex items-center gap-1.5 text-xs font-bold text-slate-600 px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm hover:bg-slate-50 transition-all"
                        >
                          {copiedId === selectedPrompt.id + "-std" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copiedId === selectedPrompt.id + "-std" ? "복사완료" : "일반형 복사"}
                        </button>
                      </div>
                      <div className="flex-1 bg-white border border-slate-100 rounded-xl p-5 text-[13px] text-slate-600 font-medium whitespace-pre-wrap leading-relaxed overflow-y-auto max-h-[300px] md:max-h-none shadow-sm">
                        {selectedPrompt.prompt}
                      </div>
                    </div>

                    {/* Right: Expert Prompt */}
                    <div className="flex flex-col h-full bg-brand-primary/[0.03] rounded-2xl border border-brand-primary/10 p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 text-brand-primary">
                          <Sparkles className="w-4 h-4" />
                          <h4 className="text-xs font-black uppercase tracking-widest">심화형</h4>
                        </div>
                        <button 
                          onClick={() => handleCopy(selectedPrompt.expertPrompt || selectedPrompt.prompt, selectedPrompt.id + "-exp")}
                          className="flex items-center gap-1.5 text-xs font-bold text-white px-3 py-1.5 rounded-lg bg-brand-primary shadow-lg shadow-brand-primary/20 hover:bg-brand-primary/90 transition-all"
                        >
                          {copiedId === selectedPrompt.id + "-exp" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copiedId === selectedPrompt.id + "-exp" ? "복사완료" : "심화형 복사"}
                        </button>
                      </div>
                      <div className="flex-1 bg-slate-900 text-slate-100 rounded-xl p-5 text-[13px] font-mono whitespace-pre-wrap leading-relaxed overflow-y-auto max-h-[300px] md:max-h-none shadow-inner border border-slate-800">
                        {selectedPrompt.expertPrompt || selectedPrompt.prompt}
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 flex flex-wrap gap-2">
                    {selectedPrompt.tags.map(tag => (
                      <span key={tag} className="text-[11px] font-bold bg-slate-100 text-slate-400 px-3 py-1 rounded-lg border border-slate-200/50">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-4">
                   <p className="text-xs text-slate-400 font-medium hidden sm:block">
                     * 복사한 후 사용하시는 AI(ChatGPT, Gemini 등)에 붙여넣어 주세요. 
                   </p>
                   <div className="flex gap-3 w-full sm:w-auto">
                    <button 
                      onClick={() => handleCopy(selectedPrompt.prompt, selectedPrompt.id + "-footer-std")}
                      className="flex-1 sm:flex-none justify-center px-6 bg-white border border-slate-200 text-slate-700 py-3 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-slate-50 transition-all"
                    >
                      일반형 복사
                    </button>
                    <button 
                      onClick={() => handleCopy(selectedPrompt.expertPrompt || selectedPrompt.prompt, selectedPrompt.id + "-footer-exp")}
                      className="flex-1 sm:flex-none justify-center px-6 bg-brand-primary text-white py-3 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-brand-primary/95 shadow-xl shadow-brand-primary/20 transition-all"
                    >
                      심화형 복사
                    </button>
                   </div>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </AnimatePresence>

      {/* 2. CMS Editor Modal */}
      <AnimatePresence>
        {editingPrompt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-md"
              onClick={() => { setEditingPrompt(null); setIsAddingPrompt(false); }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-brand-primary/10 rounded-xl flex items-center justify-center text-brand-primary">
                    <Settings className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{isAddingPrompt ? "새 프롬프트 등록" : "프롬프트 정교화 편집"}</h2>
                    <p className="text-sm text-slate-500">모든 필드를 선생님의 직무에 맞춰 수정할 수 있습니다.</p>
                  </div>
                </div>
                <button 
                  onClick={() => { setEditingPrompt(null); setIsAddingPrompt(false); }}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSavePrompt} className="flex-1 overflow-y-auto p-8 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Layout className="w-3 h-3" /> 카테고리
                    </label>
                    <select 
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-medium"
                      value={editingPrompt.category}
                      onChange={e => setEditingPrompt({...editingPrompt, category: e.target.value})}
                    >
                      {categories.filter(c => c.id !== "all").map(c => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <ImageIcon className="w-3 h-3" /> 이미지 URL (선택)
                    </label>
                    <input 
                      type="text"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-medium"
                      value={editingPrompt.image || ""}
                      onChange={e => setEditingPrompt({...editingPrompt, image: e.target.value})}
                      placeholder="https://..."
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <Type className="w-3 h-3" /> 카드 제목
                  </label>
                  <input 
                    type="text"
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold"
                    value={editingPrompt.title}
                    onChange={e => setEditingPrompt({...editingPrompt, title: e.target.value})}
                    placeholder="예: 뇌과학 기반 오감놀이"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <FileText className="w-3 h-3" /> 카드 설명
                  </label>
                  <textarea 
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all text-sm h-20 resize-none"
                    value={editingPrompt.description}
                    onChange={e => setEditingPrompt({...editingPrompt, description: e.target.value})}
                    placeholder="선생님들이 이해하기 쉬운 요약 설명을 입력하세요."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-3 h-3" /> 일반용 프롬프트
                    </label>
                    <textarea 
                      required
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all text-sm h-48 resize-none leading-relaxed"
                      value={editingPrompt.prompt}
                      onChange={e => setEditingPrompt({...editingPrompt, prompt: e.target.value})}
                      placeholder="일반적인 가독성 중심 프롬프트를 입력하세요."
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-brand-primary uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-3 h-3" /> 심화형 프롬프트
                    </label>
                    <textarea 
                      className="w-full px-4 py-3 bg-slate-900 border-none rounded-xl outline-none focus:ring-2 focus:ring-brand-primary/50 text-slate-100 font-mono text-sm h-48 resize-none leading-relaxed shadow-inner"
                      value={editingPrompt.expertPrompt || ""}
                      onChange={e => setEditingPrompt({...editingPrompt, expertPrompt: e.target.value})}
                      placeholder="System Persona 등 고도의 지시사항이 포함된 프롬프트를 입력하세요."
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <Hash className="w-3 h-3" /> 태그 (쉼표로 구분)
                  </label>
                  <input 
                    type="text"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all text-sm font-medium"
                    value={editingPrompt.tags.join(", ")}
                    onChange={e => setEditingPrompt({...editingPrompt, tags: e.target.value.split(",").map(t => t.trim())})}
                    placeholder="누리과정, 신체발달, 뇌과학"
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button 
                    type="submit"
                    className="flex-1 bg-brand-primary text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-brand-primary/90 shadow-lg shadow-brand-primary/20 transition-all"
                  >
                    <Save className="w-5 h-5" /> 내용 저장하기
                  </button>
                  <button 
                    type="button"
                    onClick={() => { setEditingPrompt(null); setIsAddingPrompt(false); }}
                    className="px-8 bg-slate-100 text-slate-600 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                  >
                    취소
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
