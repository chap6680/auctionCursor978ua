"use client";

import { formatCurrency } from "@/lib/utils";

interface TopSummaryBarProps {
  winningBidCount: number;
  totalValue: number;
  className?: string;
}

export function TopSummaryBar({
  winningBidCount,
  totalValue,
  className,
}: TopSummaryBarProps) {
  return (
    <div
      className={`bg-gradient-to-r from-primary to-primary-dark text-white p-4 rounded-lg shadow-md ${className}`}
    >
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-8">
          <div>
            <div className="text-sm opacity-90">Winning Bids</div>
            <div className="text-2xl font-bold">{winningBidCount}</div>
          </div>
          <div>
            <div className="text-sm opacity-90">Total Value</div>
            <div className="text-2xl font-bold">{formatCurrency(totalValue)}</div>
          </div>
        </div>
        <div className="text-sm opacity-90">
          Keep bidding to support charity!
        </div>
      </div>
    </div>
  );
}

