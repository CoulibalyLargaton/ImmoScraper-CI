import { Link } from "wouter";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { MapPin, Maximize, Bed, AlertTriangle, ImageOff } from "lucide-react";
import PriceDisplay from "./PriceDisplay";
import ReliabilityStars from "./ReliabilityStars";
import { cn } from "@/lib/utils";

interface ListingCardProps {
  id: string;
  title: string;
  type: string;
  price: number;
  caution?: number;
  surface: number;
  rooms?: number;
  commune: string;
  quartier?: string;
  photo?: string | null;
  photos?: string[];
  reliabilityScore: number;
  source: string;
  publishedAt?: string;
  isSuspicious?: boolean;
}

export default function ListingCard(props: ListingCardProps) {
  const {
    id, title, type, price, surface, rooms,
    commune, quartier, photo, photos, reliabilityScore,
    isSuspicious
  } = props;

  const coverPhoto = photo || photos?.[0] || null;

  return (
    <Link href={`/annonces/${id}`}>
      <Card className="overflow-hidden group cursor-pointer transition-all hover:shadow-lg border-card-border bg-card">
        <div className="relative">
          <AspectRatio ratio={4/3}>
            {coverPhoto ? (
              <img
                src={coverPhoto}
                alt={title}
                className="object-cover w-full h-full transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full bg-muted/50 flex flex-col items-center justify-center text-muted-foreground gap-1">
                <ImageOff className="h-8 w-8" />
                <span className="text-xs">Aucune photo</span>
              </div>
            )}
          </AspectRatio>
          
          <div className="absolute top-2 left-2 flex flex-col gap-2">
            <Badge variant="secondary" className="bg-white/90 text-primary shadow-sm backdrop-blur-sm">
              {type}
            </Badge>
            {isSuspicious && (
              <Badge variant="destructive" className="bg-orange-500 text-white flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> Suspect
              </Badge>
            )}
          </div>
          
          <div className="absolute bottom-2 right-2">
            <div className="bg-white/90 backdrop-blur-sm p-1.5 rounded-lg shadow-sm">
              <ReliabilityStars score={reliabilityScore} />
            </div>
          </div>
        </div>

        <CardContent className="p-4">
          <div className="flex justify-between items-start mb-2">
            <PriceDisplay amount={price} className="text-lg text-primary" />
          </div>
          
          <h3 className="font-bold text-base line-clamp-1 mb-2 group-hover:text-primary transition-colors">
            {title}
          </h3>
          
          <div className="flex items-center gap-1 text-muted-foreground text-sm mb-4">
            <MapPin className="h-3.5 w-3.5" />
            <span className="line-clamp-1">{commune}{quartier ? `, ${quartier}` : ''}</span>
          </div>
          
          <div className="flex items-center justify-between pt-4 border-t border-muted/50">
            <div className="flex items-center gap-3 text-sm font-medium">
              <div className="flex items-center gap-1">
                <Maximize className="h-4 w-4 text-muted-foreground" />
                <span>{surface} m²</span>
              </div>
              {rooms && (
                <div className="flex items-center gap-1">
                  <Bed className="h-4 w-4 text-muted-foreground" />
                  <span>{rooms} p.</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
