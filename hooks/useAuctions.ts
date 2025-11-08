"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export interface AuctionItem {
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
  status: "draft" | "active" | "ended" | "paid";
  created_at: string;
  updated_at: string;
}

export function useAuctions() {
  const [auctions, setAuctions] = useState<AuctionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAuctions = async () => {
      try {
        setLoading(true);
        const { data, error: fetchError } = await supabase
          .from("auction_items")
          .select("*")
          .eq("status", "active")
          .order("end_date", { ascending: true });

        if (fetchError) throw fetchError;
        setAuctions(data || []);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch auctions");
        console.error("Error fetching auctions:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAuctions();

    // Subscribe to real-time updates
    const channel = supabase
      .channel("auction_items_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "auction_items",
          filter: "status=eq.active",
        },
        () => {
          fetchAuctions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return { auctions, loading, error };
}

