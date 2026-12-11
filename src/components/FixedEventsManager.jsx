// ===================================
// 📦 FixedEventsManager — مدیریت رویدادهای ثابت
// ===================================
// این کامپوننت مودالی باز می‌کند که فهرست رویدادهای ثابت هفتگی
// (مدرسه، کلاس، ورزش و…) را نشان می‌دهد و امکان سه کار را می‌دهد:
//   - افزودن رویداد جدید (دکمۀ «رویداد جدید» در فوتر)
//   - ویرایش هر رویداد (دکمۀ مداد)
//   - حذف هر رویداد (دکمۀ سطل)
//
// این کامپوننت فقط نمایش می‌دهد؛ ثبت نهایی و حذف با callbackهای والد
// (onAdd / onEdit / onDelete) به AppContext سپرده می‌شود تا منبع اصلی
// داده همیشه AppContext بماند و این کامپوننت stateless بماند.
// ===================================

import React, { useState } from 'react';
import { Clock, Plus, Pencil, Trash2 } from 'lucide-react';
import { Button, Chip, Modal, cx } from './ui';
import { DAY_LABELS, sortDays } from '../engine/time';

export default function FixedEventsManager({
  open,
  onClose,
  events,
  onAdd,
  onEdit,
  onDelete,
}) {
  // این پنجره state مستقل ندارد؛ رویدادها از والد می‌آیند و هر تغییر با callback به همان والد برمی‌گردد.
  if (!open) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="📅 رویدادهای ثابت"
      subtitle="رویدادهایی که هر هفته تکرار می‌شن (مدرسه، کلاس، ورزش)."
      size="lg"
      footer={
        <>
          <Button onClick={onAdd}>
            <Plus size={16} />
            رویداد جدید
          </Button>
          <Button variant="ghost" onClick={onClose}>
            بستن
          </Button>
        </>
      }
    >
      {/* حالت خالی زمانی دیده می‌شود که هنوز رویدادی برای نمایش ثبت نشده باشد. */}
      <div className="space-y-2">
        {events.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <Clock size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              هنوز رویداد ثابتی نداری
            </p>
            <p className="mt-1 text-xs text-slate-400">
              مدرسه، کلاس، ورزش... این‌ها رو اینجا اضافه کن.
            </p>
          </div>
        )}

        {events.map((e) => (
          <div
            key={e.id}
            className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 transition hover:border-brand-200 hover:bg-white dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-brand-500/30"
          >
            
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-slate-500 shadow-sm dark:bg-slate-900 dark:text-slate-400">
              <Clock size={17} />
            </div>

<div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-700 dark:text-slate-200">
                {e.title}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                {e.startTime} – {e.endTime} ·{' '}
                {sortDays(e.daysOfWeek)
                  .map((d) => DAY_LABELS[d])
                  .join('، ')}
              </p>
            </div>

<div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="ویرایش"
                onClick={() => onEdit(e)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Pencil size={15} />
              </button>
              <button
                type="button"
                aria-label="حذف"
                onClick={() => onDelete(e)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
