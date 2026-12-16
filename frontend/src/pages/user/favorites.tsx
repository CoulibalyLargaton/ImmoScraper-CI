import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useLocation } from "wouter";
import { useEffect } from "react";
import ListingCard from "@/components/ListingCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Favorites() {
  const { token, isLoggedIn } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    if (!isLoggedIn) setLocation("/connexion");
  }, [isLoggedIn, setLocation]);

  const { data: favorites, isLoading } = useQuery({
    queryKey: ["favorites"],
    queryFn: () => fetch("/api/favorites", {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()),
    enabled: !!token,
  });

  const removeFavorite = useMutation({
    mutationFn: (id: string) => fetch(`/api/favorites/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast({ title: "Retiré des favoris" });
    }
  });

  if (!isLoggedIn) return null;

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Mes Favoris</h1>
          <p className="text-muted-foreground">Retrouvez ici tous les biens que vous avez sauvegardés.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-[380px] w-full" />)}
        </div>
      ) : favorites?.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {favorites.map((listing: any) => (
            <div key={listing.id} className="relative group">
              <ListingCard {...listing} />
              <Button 
                variant="destructive" size="icon" 
                className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => removeFavorite.mutate(listing.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center bg-muted/20 rounded-3xl border-2 border-dashed">
          <div className="bg-destructive/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 text-destructive">
            <Heart className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold mb-2">Aucun favori</h3>
          <p className="text-muted-foreground mb-8">Commencez à explorer les annonces pour ajouter des biens à vos favoris.</p>
          <Button onClick={() => setLocation("/annonces")}>Parcourir les annonces</Button>
        </div>
      )}
    </div>
  );
}
