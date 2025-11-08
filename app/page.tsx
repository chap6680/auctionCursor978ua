"use client";

import { useSession } from "next-auth/react";
import { useAuctions } from "@/hooks/useAuctions";
import { AuctionCard } from "@/components/AuctionCard";
import { TopSummaryBar } from "@/components/TopSummaryBar";
import { InfoSection } from "@/components/InfoSection";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Home() {
  const { data: session } = useSession();
  const { auctions, loading } = useAuctions();
  const [interestedItems, setInterestedItems] = useState<Set<string>>(new Set());
  const [winningBids, setWinningBids] = useState<Map<string, number>>(new Map());

  // Fetch interested items
  useEffect(() => {
    if (!session?.user?.id) return;

    const fetchInterestedItems = async () => {
      const { data } = await supabase
        .from("interested_items")
        .select("auction_item_id")
        .eq("user_id", session.user.id);

      if (data) {
        setInterestedItems(new Set(data.map((item) => item.auction_item_id)));
      }
    };

    fetchInterestedItems();
  }, [session]);

  // Calculate winning bids
  useEffect(() => {
    if (!session?.user?.id) {
      setWinningBids(new Map());
      return;
    }

    const calculateWinningBids = () => {
      const winning = new Map<string, number>();
      auctions.forEach((auction) => {
        if (auction.highest_bidder_id === session.user.id) {
          winning.set(auction.id, auction.current_bid);
        }
      });
      setWinningBids(winning);
    };

    calculateWinningBids();
  }, [auctions, session]);

  const toggleInterest = async (auctionId: string) => {
    if (!session?.user?.id) {
      alert("Please sign in to save items");
      return;
    }

    const isInterested = interestedItems.has(auctionId);

    if (isInterested) {
      const { error } = await supabase
        .from("interested_items")
        .delete()
        .eq("user_id", session.user.id)
        .eq("auction_item_id", auctionId);

      if (!error) {
        setInterestedItems((prev) => {
          const next = new Set(prev);
          next.delete(auctionId);
          return next;
        });
      }
    } else {
      const { error } = await supabase.from("interested_items").insert({
        user_id: session.user.id,
        auction_item_id: auctionId,
      });

      if (!error) {
        setInterestedItems((prev) => new Set(prev).add(auctionId));
      }
    }
  };

  const winningBidCount = winningBids.size;
  const totalValue = Array.from(winningBids.values()).reduce(
    (sum, bid) => sum + bid,
    0
  );

  if (loading) {
    return (
      <main className="min-h-screen p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <div className="text-lg text-gray-600">Loading auctions...</div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold mb-8 text-gray-900">
          Charity Auction Platform
        </h1>

        <InfoSection
          organizationName="Charity Organization"
          organizationDescription="Supporting causes that matter through charitable auctions. Bid on unique items and make a difference!"
          className="mb-8"
        />

        {session && winningBidCount > 0 && (
          <TopSummaryBar
            winningBidCount={winningBidCount}
            totalValue={totalValue}
            className="mb-8"
          />
        )}

        {auctions.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-lg text-gray-600">
              No active auctions at the moment. Check back soon!
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {auctions.map((auction) => (
              <AuctionCard
                key={auction.id}
                id={auction.id}
                title={auction.title}
                description={auction.description || undefined}
                imageUrl={auction.image_urls?.[0] || undefined}
                currentBid={auction.current_bid}
                endDate={auction.end_date}
                isInterested={interestedItems.has(auction.id)}
                isHighestBidder={
                  session?.user?.id === auction.highest_bidder_id
                }
                onToggleInterest={toggleInterest}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
