"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { formatCurrency, formatDateTime, isAuctionEnded } from "@/lib/utils";
import { CountdownTimer } from "@/components/CountdownTimer";
import { BidForm } from "@/components/BidForm";
import { useRealtimeBids } from "@/hooks/useRealtimeBids";
import { Loader2 } from "lucide-react";

interface AuctionItem {
  id: string;
  title: string;
  description: string | null;
  image_urls: string[] | null;
  starting_bid: number;
  current_bid: number;
  highest_bidder_id: string | null;
  min_increment: number;
  start_date: string;
  end_date: string;
  status: string;
  created_at: string;
}

export default function AuctionDetailPage() {
  const params = useParams();
  const auctionId = params.id as string;
  const { data: session } = useSession();
  const [auction, setAuction] = useState<AuctionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { bids } = useRealtimeBids(auctionId);

  useEffect(() => {
    const fetchAuction = async () => {
      try {
        setLoading(true);
        const { data, error: fetchError } = await supabase
          .from("auction_items")
          .select("*")
          .eq("id", auctionId)
          .single();

        if (fetchError) throw fetchError;
        setAuction(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch auction");
        console.error("Error fetching auction:", err);
      } finally {
        setLoading(false);
      }
    };

    if (auctionId) {
      fetchAuction();

      // Subscribe to real-time updates
      const channel = supabase
        .channel(`auction_${auctionId}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "auction_items",
            filter: `id=eq.${auctionId}`,
          },
          (payload) => {
            setAuction(payload.new as AuctionItem);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [auctionId]);

  const handleBidSuccess = () => {
    // Refetch auction data to get updated bid
    if (auctionId) {
      supabase
        .from("auction_items")
        .select("*")
        .eq("id", auctionId)
        .single()
        .then(({ data }) => {
          if (data) setAuction(data);
        });
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !auction) {
    return (
      <main className="min-h-screen p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <div className="text-lg text-red-600">
              {error || "Auction not found"}
            </div>
          </div>
        </div>
      </main>
    );
  }

  const ended = isAuctionEnded(auction.end_date);
  const images = auction.image_urls || [];

  return (
    <main className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Image Gallery */}
          <div className="space-y-4">
            {images.length > 0 ? (
              <>
                <div className="relative w-full aspect-square bg-gray-200 rounded-lg overflow-hidden">
                  <Image
                    src={images[0]}
                    alt={auction.title}
                    fill
                    className="object-cover"
                    priority
                  />
                </div>
                {images.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {images.slice(1, 5).map((url, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-square bg-gray-200 rounded-lg overflow-hidden"
                      >
                        <Image
                          src={url}
                          alt={`${auction.title} ${idx + 2}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="w-full aspect-square bg-gray-200 rounded-lg flex items-center justify-center text-gray-400">
                No Image Available
              </div>
            )}
          </div>

          {/* Auction Details */}
          <div className="space-y-6">
            <div>
              <h1 className="text-4xl font-bold mb-4">{auction.title}</h1>
              {auction.description && (
                <p className="text-gray-700 text-lg mb-4">{auction.description}</p>
              )}
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Current Bid</span>
                <span className="text-3xl font-bold text-primary">
                  {formatCurrency(auction.current_bid)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-600">Starting Bid</span>
                <span className="text-lg font-semibold">
                  {formatCurrency(auction.starting_bid)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-600">Minimum Increment</span>
                <span className="text-lg font-semibold">
                  {formatCurrency(auction.min_increment)}
                </span>
              </div>

              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-600">Time Remaining</span>
                  <CountdownTimer endDate={auction.end_date} />
                </div>
                <div className="text-sm text-gray-500">
                  Ends: {formatDateTime(auction.end_date)}
                </div>
              </div>
            </div>

            {!ended && auction.status === "active" && (
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold mb-4">Place a Bid</h2>
                <BidForm
                  auctionId={auction.id}
                  currentBid={auction.current_bid}
                  minIncrement={auction.min_increment}
                  highestBidderId={auction.highest_bidder_id}
                  onBidSuccess={handleBidSuccess}
                />
              </div>
            )}

            {ended && (
              <div className="bg-gray-100 border border-gray-300 rounded-lg p-4">
                <p className="text-gray-700 font-medium">
                  This auction has ended.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bid History */}
        {bids.length > 0 && (
          <div className="mt-12 bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-semibold mb-4">Bid History</h2>
            <div className="space-y-2">
              {bids.map((bid) => (
                <div
                  key={bid.id}
                  className="flex items-center justify-between py-2 border-b last:border-0"
                >
                  <div>
                    <span className="font-semibold">
                      {formatCurrency(bid.bid_amount)}
                    </span>
                    <span className="text-sm text-gray-500 ml-2">
                      {formatDateTime(bid.created_at)}
                    </span>
                  </div>
                  {bid.user_id === session?.user?.id && (
                    <span className="text-sm text-primary font-medium">Your bid</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

