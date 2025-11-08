"use client";

import { useEffect, useState } from "react";
import { formatTimeRemaining, isAuctionEnded } from "@/lib/utils";

interface CountdownTimerProps {
  endDate: Date | string;
  className?: string;
}

export function CountdownTimer({ endDate, className }: CountdownTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [isEnded, setIsEnded] = useState(false);

  useEffect(() => {
    const updateTimer = () => {
      const ended = isAuctionEnded(endDate);
      setIsEnded(ended);
      
      if (ended) {
        setTimeRemaining("Auction ended");
      } else {
        setTimeRemaining(formatTimeRemaining(endDate));
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [endDate]);

  const isUrgent = !isEnded && timeRemaining.includes("hour");

  return (
    <div
      className={`text-sm font-medium ${
        isEnded
          ? "text-gray-500"
          : isUrgent
          ? "text-red-600"
          : "text-gray-700"
      } ${className}`}
    >
      {timeRemaining}
    </div>
  );
}

