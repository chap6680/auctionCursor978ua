"use client";

import Image from "next/image";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { CountdownTimer } from "./CountdownTimer";
import { Heart, Crown } from "lucide-react";
import { useState } from "react";

interface AuctionCardProps {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  currentBid: number;
  endDate: Date | string;
  isInterested?: boolean;
  isHighestBidder?: boolean;
  onToggleInterest?: (id: string) => void;
}

export function AuctionCard({
  id,
  title,
  description,
  imageUrl,
  currentBid,
  endDate,
  isInterested = false,
  isHighestBidder = false,
  onToggleInterest,
}: AuctionCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const handleInterestClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleInterest?.(id);
  };

  return (
    <Link href={`/auction/${id}`}>
      <div
        className="relative bg-white rounded-lg shadow-md overflow-hidden cursor-pointer hover:scale-105 hover:shadow-lg transition-all duration-300 hover:ring-2 hover:ring-primary"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Image */}
        <div className="relative w-full aspect-square bg-gray-200">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={title}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              No Image
            </div>
          )}
          
          {/* Interested flag icon */}
          {onToggleInterest && (
            <button
              onClick={handleInterestClick}
              className="absolute top-2 right-2 p-2 bg-white/80 rounded-full hover:bg-white transition-colors z-10"
              aria-label={isInterested ? "Remove from interested" : "Add to interested"}
            >
              <Heart
                className={`w-5 h-5 ${
                  isInterested ? "fill-red-500 text-red-500" : "text-gray-600"
                }`}
              />
            </button>
          )}

          {/* Highest bidder crown badge */}
          {isHighestBidder && (
            <div className="absolute top-2 left-2 bg-yellow-400 rounded-full p-1.5 z-10">
              <Crown className="w-4 h-4 text-yellow-800" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-semibold text-lg mb-1 line-clamp-2">{title}</h3>
          
          {description && (
            <p className="text-sm text-gray-600 mb-3 line-clamp-2">{description}</p>
          )}

          {/* Countdown Timer */}
          <div className="mb-3">
            <CountdownTimer endDate={endDate} />
          </div>

          {/* Current Bid */}
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-gray-600">Current Bid</span>
            <span className="text-2xl font-bold text-primary">
              {formatCurrency(currentBid)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

