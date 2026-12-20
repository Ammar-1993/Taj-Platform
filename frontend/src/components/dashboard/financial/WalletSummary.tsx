"use client";

import { useUserRole } from "@/hooks";
import { Button } from "@/components/ui/Button";
import { CurrencyDisplay } from "@/components/ui/CurrencyDisplay";
import { PlusCircle, ArrowUpCircle } from "lucide-react";
import Link from "next/link";

interface WalletSummaryProps {
  balance: string;
}

export function WalletSummary({ balance }: WalletSummaryProps) {
  const { isTeacher, isParent, isStudent } = useUserRole();

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 mt-6 mb-8 flex items-center justify-between border border-slate-100">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm text-slate-600 font-bold">الرصيد المتاح</h2>
        <div className="text-2xl font-bold text-slate-900">
          <CurrencyDisplay amount={balance} />
        </div>
      </div>

      <div className="flex gap-3">
        {(isParent || isStudent) && (
          <Button asChild className="flex items-center gap-2 rounded-lg font-bold h-11 px-6 shadow-sm">
            <Link href="/dashboard/top-up">
              <PlusCircle size={18} aria-hidden="true" />
              <span>شحن المحفظة</span>
            </Link>
          </Button>
        )}

        {isTeacher && (
          <Button asChild variant="outline" className="flex items-center gap-2 rounded-lg font-bold h-11 px-6 border-slate-200 hover:bg-slate-50">
            <Link href="/dashboard/payout">
              <ArrowUpCircle size={18} aria-hidden="true" />
              <span>سحب الأرباح</span>
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
