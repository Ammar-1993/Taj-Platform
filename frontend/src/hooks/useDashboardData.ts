import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { parentService, walletService, bookingService, notificationService } from "@/services/api";
import { queryKeys } from "@/lib/queryKeys";
import { User, Wallet, Booking, AppNotification } from "@/types";

export interface DashboardQueryData {
  wallet: Wallet;
  bookings: Booking[];
  bookingsMeta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  notifications: AppNotification[];
}

export const useDashboardData = (user: User | null, isParent: boolean, isTeacher: boolean) => {
  const queryClient = useQueryClient();
  const [pendingReview, setPendingReview] = useState<Booking | null>(null);
  const [dismissedReviewBookingIds, setDismissedReviewBookingIds] = useState<number[]>([]);
  const [bookingPage, setBookingPage] = useState(1);

  useEffect(() => {
    setBookingPage(1);
  }, [isParent, isTeacher, user?.id]);

  // Fetch parent data
  const [parentBookingPage, setParentBookingPage] = useState(1);

  useEffect(() => {
    if (isParent) {
      setParentBookingPage(1);
    }
  }, [isParent, user?.id]);

  const { data: parentData, isLoading: parentLoading } = useQuery({
    queryKey: queryKeys.parentDashboard.page(user?.id, parentBookingPage),
    queryFn: () => parentService.getDashboardData(parentBookingPage).then(res => res.data),
    enabled: !!user && isParent,
  });

  // Fetch generic dashboard data
  const { data: dashboardData, isLoading: dashboardLoading, refetch: fetchDashboardData } = useQuery<DashboardQueryData>({
    queryKey: queryKeys.dashboard.page(user?.id, bookingPage),
    queryFn: async () => {
      // For parents, we mainly want the wallet/notifications from this generic call
      const [walletRes, bookingsRes, notifRes] = await Promise.all([
        walletService.getWallet(),
        !isParent ? bookingService.getAll({ page: bookingPage }) : Promise.resolve({ data: { data: [], current_page: 1, last_page: 1, per_page: 10, total: 0 } }),
        notificationService.getAll(),
      ]);
      return {
        wallet: walletRes.data,
        bookings: bookingsRes.data.data,
        bookingsMeta: {
          current_page: bookingsRes.data.current_page,
          last_page: bookingsRes.data.last_page,
          per_page: bookingsRes.data.per_page,
          total: bookingsRes.data.total,
        },
        notifications: notifRes.data || [],
      };
    },
    enabled: !!user,
    // Smart Polling: 30s for teachers (high priority), 60s for others
    refetchInterval: !!user ? (isTeacher ? 30000 : 60000) : false,
    refetchOnWindowFocus: true,
  });

  const refreshAll = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.wallet.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.parentDashboard.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
    ]);
  }, [queryClient]);

  // Handle pending review seeding
  useEffect(() => {
    if (dashboardData?.bookings && !isTeacher && !isParent) {
      const unreviewedBooking = dashboardData.bookings.find(
        (b) => b.status === "completed" && !b.review && !dismissedReviewBookingIds.includes(b.id),
      );
      if (unreviewedBooking && !pendingReview) {
        setPendingReview(unreviewedBooking);
      }
    }
  }, [dashboardData?.bookings, isTeacher, isParent, pendingReview, dismissedReviewBookingIds]);

  const dismissPendingReview = useCallback(() => {
    if (pendingReview) {
      setDismissedReviewBookingIds((prev) =>
        prev.includes(pendingReview.id) ? prev : [...prev, pendingReview.id]
      );
    }
    setPendingReview(null);
  }, [pendingReview]);

  // Mutation for notifications
  const markNotificationAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: (_res, id) => {
      queryClient.setQueriesData<DashboardQueryData>(
        { queryKey: queryKeys.dashboard.byUser(user?.id) },
        (oldData) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            notifications: oldData.notifications.filter((n: AppNotification) => n.id !== id),
          };
        }
      );
    },
    onError: (error) => {
      console.error("خطأ في قراءة الإشعار", error);
    }
  });

  return {
    wallet: dashboardData?.wallet || null,
    bookings: dashboardData?.bookings || [],
    bookingPage,
    setBookingPage,
    bookingLastPage: dashboardData?.bookingsMeta?.last_page || 1,
    parentData: parentData || null,
    parentBookingPage,
    setParentBookingPage,
    parentBookingLastPage: parentData?.bookings?.last_page || 1,
    notifications: dashboardData?.notifications || [],
    pendingReview,
    dataLoading: !!user && (parentLoading || dashboardLoading),
    fetchDashboardData,
    refreshAll,
    setPendingReview,
    dismissPendingReview,
    markNotificationAsRead: (id: string) => markNotificationAsReadMutation.mutate(id),
  };
};
