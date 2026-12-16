import { Star, StarHalf } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ReliabilityStars({ score, className = "" }: { score?: number | null, className?: string }) {
  const normalizedScore = Number.isFinite(score) ? Math.min(5, Math.max(0, Number(score))) : 0;
  const fullStars = Math.floor(normalizedScore);
  const hasHalfStar = normalizedScore % 1 >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <div className="flex text-yellow-400">
        {[...Array(fullStars)].map((_, i) => (
          <Star key={`full-${i}`} className="h-4 w-4 fill-current" />
        ))}
        {hasHalfStar && <StarHalf className="h-4 w-4 fill-current" />}
        {[...Array(emptyStars)].map((_, i) => (
          <Star key={`empty-${i}`} className="h-4 w-4 text-muted" />
        ))}
      </div>
      <span className="text-xs font-semibold text-muted-foreground ml-1">
        {normalizedScore.toFixed(1)}
      </span>
    </div>
  );
}
