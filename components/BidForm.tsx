"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { formatCurrency } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface BidFormProps {
  auctionId: string;
  currentBid: number;
  minIncrement: number;
  highestBidderId: string | null;
  onBidSuccess?: () => void;
}

export function BidForm({
  auctionId,
  currentBid,
  minIncrement,
  highestBidderId,
  onBidSuccess,
}: BidFormProps) {
  const { data: session } = useSession();
  const [bidAmount, setBidAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const minRequiredBid = currentBid + minIncrement;
  const isHighestBidder = session?.user?.id === highestBidderId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!session) {
      setError("Please sign in to place a bid");
      return;
    }

    const bid = parseFloat(bidAmount);
    
    if (isNaN(bid) || bid < minRequiredBid) {
      setError(`Minimum bid is ${formatCurrency(minRequiredBid)}`);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/auction/${auctionId}/bid`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ bidAmount: bid }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to place bid");
      }

      setBidAmount("");
      onBidSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to place bid");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!session) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <p className="text-yellow-800">
          Please sign in to place a bid
        </p>
      </div>
    );
  }

  if (isHighestBidder) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <p className="text-green-800 font-medium">
          You are currently the highest bidder!
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="bidAmount" className="block text-sm font-medium text-gray-700 mb-2">
          Your Bid
        </label>
        <div className="flex gap-2">
          <input
            type="number"
            id="bidAmount"
            value={bidAmount}
            onChange={(e) => setBidAmount(e.target.value)}
            min={minRequiredBid}
            step={minIncrement}
            placeholder={formatCurrency(minRequiredBid)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            required
          />
          <button
            type="button"
            onClick={() => setBidAmount(minRequiredBid.toFixed(2))}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Min
          </button>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Minimum bid: <span className="font-semibold">{formatCurrency(minRequiredBid)}</span>
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-accent hover:bg-accent-dark text-white font-semibold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Placing bid...
          </>
        ) : (
          "Place Bid"
        )}
      </button>
    </form>
  );
}

