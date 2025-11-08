"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export interface Bid {
  id: string;
  auction_item_id: string;
  user_id: string;
  bid_amount: number;
  created_at: string;
}

export function useRealtimeBids(auctionId: string) {
  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auctionId) return;

    const fetchBids = async () => {
      try {
        setLoading(true);
        const { data, error: fetchError } = await supabase
          .from("bids")
          .select("*")
          .eq("auction_item_id", auctionId)
          .order("created_at", { ascending: false });

        if (fetchError) throw fetchError;
        setBids(data || []);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch bids");
        console.error("Error fetching bids:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchBids();

    // Subscribe to real-time bid updates
    const channel = supabase
      .channel(`bids_${auctionId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bids",
          filter: `auction_item_id=eq.${auctionId}`,
        },
        () => {
          fetchBids();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [auctionId]);

  return { bids, loading, error };
}

