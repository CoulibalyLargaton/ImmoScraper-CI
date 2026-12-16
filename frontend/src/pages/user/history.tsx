import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { History as HistoryIcon, Search, Trash2, X, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function History() {
  const { token, isLoggedIn } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    if (!isLoggedIn) setLocation("/connexion");
  }, [isLoggedIn, setLocation]);

  const { data: searches, isLoading } = useQuery({
    queryKey: ["search-history"],
    queryFn: () => fetch("/api/search-history", {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()),
    enabled: !!token,
  });

  const deleteSearch = useMutation({
    mutationFn: (id: string) => fetch(`/api/search-history/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["search-history"] });
      toast({ title: "Recherche supprimée" });
    }
  });

  const clearAll = useMutation({
    mutationFn: () => fetch("/api/search-history", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["search-history"] });
      toast({ title: "Historique vidé" });
    }
  });

  const rerunSearch = (criteria: any) => {
    const params = new URLSearchParams();
    Object.entries(criteria).forEach(([key, value]) => {
      if (value) params.append(key, String(value));
    });
    setLocation(`/annonces?${params.toString()}`);
  };

  if (!isLoggedIn) return null;

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Historique de recherche</h1>
          <p className="text-muted-foreground">Retrouvez vos critères de recherche passés.</p>
        </div>
        {searches?.length > 0 && (
          <Button variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/5" onClick={() => clearAll.mutate()}>
            <Trash2 className="h-4 w-4 mr-2" /> Tout effacer
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {isLoading ? Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-24 w-full" />) :
          searches?.length > 0 ? searches.map((s: any) => (
            <Card key={s.id} className="hover:shadow-md transition-all group">
              <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="bg-primary/10 p-3 rounded-full text-primary">
                    <Search className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {s.type && <Badge variant="secondary">{s.type}</Badge>}
                      {s.commune && <Badge variant="secondary">{s.commune}</Badge>}
                      {s.priceMax && <Badge variant="secondary">Max {s.priceMax.toLocaleString()} FCFA</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">Effectuée le {new Date(s.createdAt).toLocaleDateString()} à {new Date(s.createdAt).toLocaleTimeString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 w-full md:w-auto">
                  <Button variant="default" className="flex-1 md:flex-none gap-2" onClick={() => rerunSearch(s)}>
                    <HistoryIcon className="h-4 w-4" /> Relancer
                  </Button>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => deleteSearch.mutate(s.id)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )) : (
            <div className="py-20 text-center bg-muted/20 rounded-3xl border-2 border-dashed">
              <HistoryIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">Historique vide</h3>
              <p className="text-muted-foreground mb-8">Vos recherches sauvegardées apparaîtront ici.</p>
              <Button onClick={() => setLocation("/annonces")}>Lancer une recherche</Button>
            </div>
          )
        }
      </div>
    </div>
  );
}
