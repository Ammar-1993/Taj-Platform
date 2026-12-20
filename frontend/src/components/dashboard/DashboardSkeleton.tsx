import React from "react";
import { Card } from "@/components/ui/Card";

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="min-h-screen p-3 sm:p-4 md:p-5 lg:p-4 xl:p-6 2xl:p-8 animate-pulse">
      <div className="w-full max-w-7xl 2xl:max-w-[1536px] mx-auto space-y-6">
        {/* PageHeader-matched Skeleton */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 sm:p-8 min-h-[116px] sm:min-h-[132px] bg-brand-700/15 rounded-taj-xl border border-brand-200/40 gap-5">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="w-11 h-11 md:w-14 md:h-14 bg-brand-200/60 rounded-taj-md shrink-0" />
            <div className="space-y-2.5">
              <div className="h-6 sm:h-7 bg-brand-200/60 rounded-lg w-44 sm:w-56" />
              <div className="h-4 bg-brand-200/50 rounded-md w-36 sm:w-48" />
            </div>
          </div>
          <div className="hidden md:flex items-center gap-3">
            <div className="w-10 h-10 bg-brand-200/50 rounded-full" />
          </div>
        </div>

        {/* Main Content Flex Grid — matches StudentTeacherDashboard / ParentDashboard */}
        <div className="flex flex-col lg:flex-row gap-4 xl:gap-6 items-stretch">
          {/* Wallet Column Skeleton */}
          <div className="w-full lg:shrink-0 lg:w-[280px] xl:w-[340px] 2xl:w-[380px]">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6 lg:space-y-6 lg:gap-0">
              <div className="bg-white/60 border border-white/80 p-5 sm:p-6 rounded-[2rem] shadow-sm min-h-[236px] sm:min-h-[252px] flex flex-col justify-between">
                <div className="flex items-center justify-between gap-3">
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
                <div className="h-12 bg-slate-200 rounded-2xl w-full" />
              </div>

              <div className="space-y-6">
                <div className="bg-white/50 border border-white/80 p-5 sm:p-6 rounded-[2rem] min-h-[268px] space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="h-5 bg-slate-200 rounded w-32" />
                    <div className="h-4 bg-slate-200 rounded w-16" />
                  </div>
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center bg-slate-100/80 p-3 rounded-2xl h-14"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-slate-200 rounded-xl" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 bg-slate-200 rounded w-28" />
                          <div className="h-2.5 bg-slate-200 rounded w-16" />
                        </div>
                      </div>
                      <div className="h-4 bg-slate-200 rounded w-14" />
                    </div>
                  ))}
                </div>

                <div className="bg-white/50 border border-white/80 p-5 sm:p-6 rounded-[2rem] min-h-[196px] flex flex-col justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-slate-200 rounded-xl" />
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
          </div>

          {/* Bookings Table Skeleton */}
          <Card
            variant="glass"
            className="flex-1 min-w-0 min-h-[540px] p-4 sm:p-5 lg:p-4 xl:p-6 border border-white/80 rounded-[2rem]"
          >
            <div className="flex justify-between items-center min-h-[40px] mb-5 sm:mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-200 rounded-2xl" />
                <div className="h-6 bg-slate-200 rounded w-36" />
              </div>
              <div className="h-6 bg-slate-200 rounded-full w-20" />
            </div>

            <div className="hidden md:block space-y-3">
              <div className="h-11 bg-slate-100 rounded-xl w-full" />
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="flex justify-between items-center py-3 px-3 border-b border-slate-100/80 h-14"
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

            <div className="md:hidden space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-slate-100/80 rounded-taj-lg p-4 min-h-[180px] border border-slate-200/60"
                />
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
