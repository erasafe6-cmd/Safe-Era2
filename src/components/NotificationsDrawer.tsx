import { Bell, CheckCheck, X } from 'lucide-react';
import type { AppNotification } from '../types/platform';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  readBroadcastIds: string[];
  onClose: () => void;
  onMarkRead: (notif: AppNotification) => void;
}

export function NotificationsDrawer({
  open,
  notifications,
  readBroadcastIds,
  onClose,
  onMarkRead,
}: NotificationsDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 flex justify-end">
      <div className="bg-white border-r border-slate-200 w-full max-w-md h-full p-6 flex flex-col gap-4 overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#064E3B]" />
            <h3 className="text-base font-bold text-slate-900">التنبيهات الفورية</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق التنبيهات"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {notifications.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            لا توجد تنبيهات جديدة حالياً.
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => {
              const isRead = n.userId === 'all' ? readBroadcastIds.includes(n.id) : n.read;
              return (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!isRead) onMarkRead(n);
                  }}
                  className={`p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                    isRead
                      ? 'border-slate-200 bg-white'
                      : 'border-[#064E3B]/40 bg-[#064E3B]/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{n.title}</span>
                    {isRead ? (
                      <CheckCheck className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <span className="text-[11px] font-semibold text-[#064E3B]">جديد</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{n.body}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
