import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const auctionId = params.id;
    const { bidAmount } = await request.json();

    if (!bidAmount || typeof bidAmount !== "number" || bidAmount <= 0) {
      return NextResponse.json(
        { error: "Invalid bid amount" },
        { status: 400 }
      );
    }

    // Fetch auction details
    const { data: auction, error: auctionError } = await supabase
      .from("auction_items")
      .select("*")
      .eq("id", auctionId)
      .single();

    if (auctionError || !auction) {
      return NextResponse.json(
        { error: "Auction not found" },
        { status: 404 }
      );
    }

    // Check if auction is active
    if (auction.status !== "active") {
      return NextResponse.json(
        { error: "Auction is not active" },
        { status: 400 }
      );
    }

    // Check if auction has ended
    const endDate = new Date(auction.end_date);
    if (endDate < new Date()) {
      return NextResponse.json(
        { error: "Auction has ended" },
        { status: 400 }
      );
    }

    // Validate minimum bid increment
    const minRequiredBid = auction.current_bid + auction.min_increment;
    if (bidAmount < minRequiredBid) {
      return NextResponse.json(
        { error: `Bid must be at least ${minRequiredBid}` },
        { status: 400 }
      );
    }

    // Check if user is already the highest bidder
    if (auction.highest_bidder_id === session.user.id) {
      return NextResponse.json(
        { error: "You are already the highest bidder" },
        { status: 400 }
      );
    }

    // Insert bid
    const { error: bidError } = await supabase.from("bids").insert({
      auction_item_id: auctionId,
      user_id: session.user.id,
      bid_amount: bidAmount,
    });

    if (bidError) {
      console.error("Error inserting bid:", bidError);
      return NextResponse.json(
        { error: "Failed to place bid" },
        { status: 500 }
      );
    }

    // Update auction item
    const previousHighestBidderId = auction.highest_bidder_id;
    const { error: updateError } = await supabase
      .from("auction_items")
      .update({
        current_bid: bidAmount,
        highest_bidder_id: session.user.id,
      })
      .eq("id", auctionId);

    if (updateError) {
      console.error("Error updating auction:", updateError);
      return NextResponse.json(
        { error: "Failed to update auction" },
        { status: 500 }
      );
    }

    // Create notification for previous highest bidder if they were outbid
    if (previousHighestBidderId && previousHighestBidderId !== session.user.id) {
      await supabase.from("notifications").insert({
        user_id: previousHighestBidderId,
        type: "outbid",
        message: `You've been outbid on "${auction.title}"`,
        auction_item_id: auctionId,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in bid route:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

