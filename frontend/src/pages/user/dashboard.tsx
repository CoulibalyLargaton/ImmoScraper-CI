import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Bell, History, Search, ArrowRight, ShieldCheck } from "lucide-react";
import ListingCard from "@/components/ListingCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect } from "react";

export default function UserDashboard() {
  const { user, token, isLoggedIn } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoggedIn) setLocation("/connexion");
  }, [isLoggedIn, setLocation]);

  const { data: dashboard, isLoading } = useQuery({
    queryKey: ["user-dashboard"],
    queryFn: () => fetch("/api/users/me/dashboard", {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()),
    enabled: !!token,
  });

  if (!isLoggedIn) return null;

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="bg-primary rounded-3xl p-8 text-primary-foreground relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-3xl font-bold mb-2">Bonjour, {user?.firstName} !</h1>
          <p className="opacity-80">Bienvenue dans votre espace personnel ImmoScraper CI.</p>
        </div>
        <div className="absolute right-0 bottom-0 opacity-10">
          <ShieldCheck className="w-64 h-64 -mb-12 -mr-12" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="bg-destructive/10 p-4 rounded-2xl text-destructive">
              <Heart className="h-6 w-6 fill-current" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Favoris</p>
              <h3 className="text-2xl font-bold">{dashboard?.favoritesCount || 0}</h3>
              <Link href="/mon-espace/favoris" className="text-xs text-primary hover:underline">Voir tout</Link>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="bg-secondary/10 p-4 rounded-2xl text-secondary">
              <Bell className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Alertes Actives</p>
              <h3 className="text-2xl font-bold">{dashboard?.alertsCount || 0}</h3>
              <Link href="/mon-espace/alertes" className="text-xs text-primary hover:underline">Gérer mes alertes</Link>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="bg-primary/10 p-4 rounded-2xl text-primary">
              <Search className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Recherches</p>
              <h3 className="text-2xl font-bold">{dashboard?.savedSearchesCount || 0}</h3>
              <Link href="/mon-espace/historique" className="text-xs text-primary hover:underline">Historique</Link>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Search History */}
        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Recherches récentes</CardTitle>
            <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isLoading ? Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-16 w-full" />) : 
                dashboard?.recentSearches?.length > 0 ? dashboard.recentSearches.map((s: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors group">
                    <div>
                      <p className="font-bold text-sm">{s.type || "Tout types"} à {s.commune || "Toutes communes"}</p>
                      <p className="text-xs text-muted-foreground">{new Date(s.createdAt).toLocaleDateString()}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100">
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                )) : <p className="text-sm text-muted-foreground italic text-center py-4">Aucune recherche récente.</p>
              }
            </div>
            <Link href="/mon-espace/historique">
              <Button variant="ghost" className="w-full mt-4 text-xs">Voir tout l'historique</Button>
            </Link>
          </CardContent>
        </Card>

        {/* Alert Matches */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex justify-between items-end">
            <h2 className="text-xl font-bold text-primary">Dernières correspondances</h2>
            <Link href="/mon-espace/alertes" className="text-sm text-primary hover:underline">Toutes les alertes</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {isLoading ? Array(2).fill(0).map((_, i) => <Skeleton key={i} className="h-[300px] w-full" />) :
              dashboard?.alertMatches?.length > 0 ? dashboard.alertMatches.map((m: any) => (
                <ListingCard key={m.id} {...m} />
              )) : (
                <div className="col-span-full py-12 text-center bg-muted/20 rounded-2xl border-2 border-dashed">
                  <Bell className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Aucune correspondance pour vos alertes pour le moment.</p>
                </div>
              )
            }
          </div>
        </div>
      </div>
    </div>
  );
}
