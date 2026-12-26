import React from 'react';
import { BarChart3, BookOpen, Dumbbell, Search, Soup } from 'lucide-react';

export type NavTab = 'workout' | 'exercises' | 'progress' | 'nutrition' | 'search';

interface BottomNavProps {
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
  hasActiveRest?: boolean;
}

const CAPSULE_TABS: { id: Exclude<NavTab, 'search'>; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'workout', label: '训练', Icon: Dumbbell },
  { id: 'exercises', label: '动作', Icon: BookOpen },
  { id: 'progress', label: '数据', Icon: BarChart3 },
  { id: 'nutrition', label: '暖食', Icon: Soup },
];

/**
 * 严格内缩悬浮的 Liquid Glass 胶囊底部导航栏（训练 / 动作 / 数据 / 暖食）
 * 右侧配独立分离的圆形搜索与诊断按钮（detached circular search button）
 */
export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelect }) => {
  return (
    <nav
      aria-label="主导航"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[460px] px-4"
      style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto flex items-center justify-between gap-3">
        {/* Strict Inset Floating Liquid Glass Capsule Bar (60px height, 4px padding, overflow hidden) */}
        <div className="glass-nav-capsule flex flex-1 items-center justify-between gap-1">
          {CAPSULE_TABS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                className={`flex h-full min-w-[48px] flex-1 flex-col items-center justify-center gap-0.5 px-2 transition-colors duration-200 ${
                  isActive
                    ? 'glass-nav-active text-white'
                    : 'rounded-full text-slate-300/80 hover:text-white'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className={`h-[18px] w-[18px] ${isActive ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                <span className="text-[11px] font-medium leading-none">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Detached Circular Search & Readiness Diagnosis Orb (60x60) */}
        <button
          type="button"
          onClick={() => onSelect('search')}
          aria-label="搜索与练前状态诊断"
          aria-current={activeTab === 'search' ? 'page' : undefined}
          className={`glass-search-orb flex shrink-0 items-center justify-center transition-all duration-200 active:scale-95 ${
            activeTab === 'search' ? 'glass-search-orb-active text-white' : 'text-slate-200 hover:text-white'
          }`}
        >
          <Search className="h-[22px] w-[22px] stroke-[2.2]" />
        </button>
      </div>
    </nav>
  );
};
