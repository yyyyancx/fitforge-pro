import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * 挂载至 document.body 的高层级模态弹窗（z-[999]），彻底杜绝与底部导航栏重合遮挡
 */
export const ModalPortal: React.FC<ModalPortalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[999] flex items-end justify-center bg-black/72 p-3 backdrop-blur-md sm:items-center"
      style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-card flex max-h-[86vh] w-full max-w-[440px] flex-col overflow-hidden text-white">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/14 px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-[17px] font-bold text-white">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-300">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-sm font-bold text-white active:scale-95"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>,
    document.body
  );
};
