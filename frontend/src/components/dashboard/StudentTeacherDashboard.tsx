import React, { useState } from "react";
import dynamic from "next/dynamic";
const ConfirmDialog = dynamic(() => import("@/components/ui/ConfirmDialog"), { ssr: false });
import { bookingService } from "@/services/api";
import { Wallet, Booking, AppNotification } from "@/types";
import toast from "react-hot-toast";
import { showApiError } from "@/hooks/useApiError";
import { Card } from "@/components/ui/Card";
import { ClipboardList } from "lucide-react";
import { WalletWidget } from "./wallet";
import { TeacherNotifications, ResponsiveBookingTable } from "./bookings";
import { PaginationControls } from "@/components/ui/PaginationControls";
import { useSidebar } from "@/context/SidebarContext";
import { cn } from "@/lib/utils";

interface StudentTeacherDashboardProps {
  isTeacher: boolean;
  wallet: Wallet | null;
  bookings: Booking[];
  bookingPage: number;
  bookingLastPage: number;
  setBookingPage: (page: number) => void;
  notifications: AppNotification[];
  markNotificationAsRead: (id: string) => void;
  onRefresh: () => void;
  loading?: boolean;
}

export const StudentTeacherDashboard: React.FC<
  StudentTeacherDashboardProps
> = ({
  isTeacher,
  wallet,
  bookings,
  bookingPage,
  bookingLastPage,
  setBookingPage,
  notifications,
  markNotificationAsRead,
  onRefresh,
  loading = false,
}) => {
  const { isCollapsed } = useSidebar();

  // حالات مربعات التأكيد
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    type: "cancel" | "complete";
    bookingId: number;
  }>({ isOpen: false, type: "cancel", bookingId: 0 });
  const [actionLoading, setActionLoading] = useState(false);

  const handleCancelClass = async () => {
    setActionLoading(true);
    try {
      const res = await bookingService.cancel(confirmState.bookingId);
      toast.success(res.message || "تم إلغاء الحصة بنجاح.");
      onRefresh();
    } catch (err: unknown) {
      showApiError(err, "حدث خطأ أثناء الإلغاء");
    } finally {
      setActionLoading(false);
      setConfirmState({ isOpen: false, type: "cancel", bookingId: 0 });
    }
  };

  const handleCompleteClass = async () => {
    setActionLoading(true);
    try {
      const res = await bookingService.complete(confirmState.bookingId);
      toast.success(res.message || "تم إنهاء الحصة وإيداع الأرباح.");
      onRefresh();
    } catch (err: unknown) {
      showApiError(err, "حدث خطأ أثناء إنهاء الحصة");
    } finally {
      setActionLoading(false);
      setConfirmState({ isOpen: false, type: "complete", bookingId: 0 });
    }
  };

  return (
    <>
      <div className="flex flex-col lg:flex-row gap-4 xl:gap-6 items-stretch">
        {/* ============ SIDEBAR / WALLET COLUMN ============ */}
        <div className={cn(
          "w-full lg:shrink-0 space-y-6 transition-all duration-300 ease-in-out",
          isCollapsed 
            ? "lg:w-[280px] xl:w-[340px] 2xl:w-[380px]" 
            : "lg:w-[240px] xl:w-[285px] 2xl:w-[320px]"
        )}>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6 lg:space-y-6 lg:gap-0 lg:sticky lg:top-24">
              <div
                className={cn(
                  "animate-pulse bg-white/60 backdrop-blur-xl border border-white/80 rounded-[2rem] shadow-sm min-h-[236px] sm:min-h-[252px] flex flex-col justify-between",
                  isCollapsed ? "p-5 sm:p-6 xl:p-8" : "p-4 sm:p-5 xl:p-6"
                )}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 bg-slate-200 rounded-2xl" />
                    <div className="space-y-1.5">
                      <div className="h-4 bg-slate-200 rounded w-24" />
                      <div className="h-2.5 bg-slate-200 rounded w-28" />
                    </div>
                  </div>
                  <div className="h-5 bg-slate-200 rounded-full w-12" />
                </div>
                <div className="space-y-2 my-4">
                  <div className="h-9 sm:h-10 bg-slate-200 rounded-xl w-36" />
                  <div className="h-3 bg-slate-200 rounded w-44" />
                </div>
                <div className="h-12 sm:h-13 bg-slate-200 rounded-2xl w-full" />
              </div>

              <div className="space-y-6 flex flex-col justify-between">
                <div
                  className={cn(
                    "animate-pulse bg-white/50 backdrop-blur-xl border border-white/80 rounded-[2rem] min-h-[268px] space-y-3",
                    isCollapsed ? "p-5 sm:p-6" : "p-4 sm:p-5"
                  )}
                >
                  <div className="flex justify-between items-center mb-2">
                    <div className="h-5 bg-slate-200 rounded w-32" />
                    <div className="h-4 bg-slate-200 rounded w-14" />
                  </div>
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-2.5 sm:p-3 rounded-2xl bg-slate-100/70 h-14"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-slate-200 rounded-xl" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 bg-slate-200 rounded w-28" />
                          <div className="h-2.5 bg-slate-200 rounded w-16" />
                        </div>
                      </div>
                      <div className="h-4 bg-slate-200 rounded w-14" />
                    </div>
                  ))}
                </div>

                <div
                  className={cn(
                    "animate-pulse bg-white/50 backdrop-blur-xl border border-white/80 rounded-[2rem] min-h-[196px] flex flex-col justify-between",
                    isCollapsed ? "p-5 sm:p-6" : "p-4 sm:p-5"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-slate-200 rounded-xl" />
                    <div className="space-y-1.5">
                      <div className="h-4 bg-slate-200 rounded w-24" />
                      <div className="h-2.5 bg-slate-200 rounded w-16" />
                    </div>
                  </div>
                  <div className="space-y-2 my-3">
                    <div className="h-3 bg-slate-200 rounded w-full" />
                    <div className="h-3 bg-slate-200 rounded w-4/5" />
                  </div>
                  <div className="h-12 bg-slate-200 rounded-2xl w-full" />
                </div>
              </div>
            </div>
          ) : (
            <WalletWidget wallet={wallet} isTeacher={isTeacher} />
          )}
        </div>

        {/* ============ MAIN CONTENT ============ */}
        <Card variant="glass" className="flex-1 min-w-0 min-h-[540px] h-full flex flex-col p-4 sm:p-5 lg:p-4 xl:p-6 border border-white/80 dark:border-white/10 shadow-[0_10px_35px_rgba(0,0,0,0.03)] rounded-[2rem]">
          <div className="flex flex-wrap justify-between items-center gap-3 min-h-[40px] mb-5 sm:mb-6">
            <h2 className="font-black text-lg sm:text-xl text-text-primary flex items-center gap-3">
              <span className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shadow-2xs">
                <ClipboardList className="w-5 h-5" />
              </span>
              سجل الحجوزات
            </h2>
            {bookings.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50/90 border border-indigo-100/80 px-3 py-1 rounded-full">
                <span>{bookings.length}</span>
                <span>حصة مسجلة</span>
              </span>
            )}
          </div>

          {loading ? (
            <div className="flex-1 min-w-0 animate-pulse">
              {/* Desktop table skeleton — matches ResponsiveBookingTable without fake notification shift */}
              <div className="hidden md:block space-y-2.5">
                <div className="h-11 bg-slate-100/90 rounded-xl w-full" />
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="bg-slate-50/70 px-3 py-3 rounded-xl border border-slate-100/80 flex justify-between items-center h-14"
                  >
                    <div className="h-4 bg-slate-200 rounded w-12" />
                    <div className="h-4 bg-slate-200 rounded w-32" />
                    <div className="h-4 bg-slate-200 rounded w-28" />
                    <div className="h-4 bg-slate-200 rounded w-20" />
                    <div className="h-6 bg-slate-200 rounded-full w-16" />
                    <div className="h-8 bg-slate-200 rounded-xl w-24" />
                  </div>
                ))}
              </div>
              {/* Mobile cards skeleton */}
              <div className="md:hidden space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-slate-50/80 p-4 rounded-taj-lg border border-slate-100 min-h-[180px] flex flex-col justify-between"
                  >
                    <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                      <div className="h-4 bg-slate-200 rounded w-14" />
                      <div className="h-6 bg-slate-200 rounded-full w-16" />
                    </div>
                    <div className="h-12 bg-slate-100 rounded-taj-md w-full" />
                    <div className="h-12 bg-slate-100 rounded-taj-md w-full" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <TeacherNotifications 
                isTeacher={isTeacher} 
                notifications={notifications} 
                markNotificationAsRead={markNotificationAsRead} 
              />

              <div className="flex-1 min-w-0">
                <ResponsiveBookingTable 
                  bookings={bookings} 
                  isTeacher={isTeacher}
                  onCancelClick={(id: number) => setConfirmState({ isOpen: true, type: "cancel", bookingId: id })}
                  onCompleteClick={(id: number) => setConfirmState({ isOpen: true, type: "complete", bookingId: id })}
                />
              </div>

              {bookings.length > 0 && (
                <div className="mt-8 border-t border-slate-100/80 pt-6">
                  <PaginationControls
                    page={bookingPage}
                    totalPages={bookingLastPage}
                    onPageChange={setBookingPage}
                    isLoading={loading}
                  />
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* مربعات التأكيد — تُحمّل عند الحاجة فقط */}
      {confirmState.isOpen && confirmState.type === "cancel" && (
        <ConfirmDialog
          isOpen
          title="إلغاء الحصة"
          message="هل أنت متأكد من إلغاء الحصة؟ سيتم إرجاع المبلغ للطالب."
          confirmText="تأكيد الإلغاء"
          variant="danger"
          isLoading={actionLoading}
          onConfirm={handleCancelClass}
          onCancel={() =>
            setConfirmState({ isOpen: false, type: "cancel", bookingId: 0 })
          }
        />
      )}
      {confirmState.isOpen && confirmState.type === "complete" && (
        <ConfirmDialog
          isOpen
          title="إنهاء الحصة وتحصيل الأرباح"
          message="هل أنت متأكد من إنهاء الحصة؟ سيتم إيداع الأرباح في محفظتك الآن."
          confirmText="إنهاء وتحصيل"
          variant="info"
          isLoading={actionLoading}
          onConfirm={handleCompleteClass}
          onCancel={() =>
            setConfirmState({ isOpen: false, type: "complete", bookingId: 0 })
          }
        />
      )}
    </>
  );
};
