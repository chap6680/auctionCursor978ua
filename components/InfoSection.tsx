"use client";

interface InfoSectionProps {
  organizationName?: string;
  organizationDescription?: string;
  className?: string;
}

export function InfoSection({
  organizationName = "Charity Organization",
  organizationDescription = "Supporting causes that matter through charitable auctions",
  className,
}: InfoSectionProps) {
  return (
    <div className={`bg-gray-50 border-l-4 border-primary p-6 rounded-lg ${className}`}>
      <h2 className="text-xl font-semibold mb-2">{organizationName}</h2>
      <p className="text-gray-700">{organizationDescription}</p>
    </div>
  );
}

