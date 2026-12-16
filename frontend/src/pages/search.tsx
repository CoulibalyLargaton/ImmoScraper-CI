import { useQuery } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import ListingCard from "@/components/ListingCard";
import { Search as SearchIcon, Filter, X, Save } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/hooks/use-toast";

const COMMUNES = ["Cocody", "Plateau", "Marcory", "Yopougon", "Treichville", "Abobo", "Adjamé", "Port-Bouet", "Bingerville", "Koumassi", "Grand-Bassam"];
const TYPES = ["Appartement", "Studio", "Villa", "Bureau", "Terrain"];

export default function SearchPage() {
  const [location, setLocation] = useLocation();
  const { token, isLoggedIn } = useAuth();
  const { toast } = useToast();
  
  const searchParams = new URLSearchParams(window.location.search);
  
  const [filters, setFilters] = useState({
    type: searchParams.get("type") || "",
    commune: searchParams.get("commune") || "",
    priceMin: searchParams.get("priceMin") || "",
    priceMax: searchParams.get("priceMax") || "",
    reliabilityMin: parseInt(searchParams.get("reliabilityMin") || "0"),
    hideSuspicious: searchParams.get("hideSuspicious") === "true",
    sortBy: searchParams.get("sortBy") || "recent",
    page: parseInt(searchParams.get("page") || "1"),
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["listings", filters],
    queryFn: () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value.toString());
      });
      return fetch(`/api/listings?${params.toString()}`).then(res => res.json());
    },
  });

  const updateFilters = (newFilters: Partial<typeof filters>) => {
    const updated = { ...filters, ...newFilters };
    // Ne pas réinitialiser la page si on change explicitement de page
    if (!newFilters.page) {
      updated.page = 1;
    }
    setFilters(updated);
    
    const params = new URLSearchParams();
    Object.entries(updated).forEach(([key, value]) => {
      if (value) params.append(key, value.toString());
    });
    setLocation(`/annonces?${params.toString()}`);
  };

  const handleSaveSearch = async () => {
    if (!isLoggedIn) {
      toast({ title: "Connexion requise", description: "Veuillez vous connecter pour sauvegarder une recherche." });
      return;
    }
    try {
      await fetch("/api/search-history", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(filters),
      });
      toast({ title: "Recherche sauvegardée", description: "Vous pourrez la relancer depuis votre espace." });
    } catch (e) {
      toast({ variant: "destructive", title: "Erreur", description: "Impossible de sauvegarder la recherche." });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Filters */}
        <aside className="w-full lg:w-72 space-y-8 bg-white p-6 rounded-xl border border-border h-fit sticky top-20">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <Filter className="h-5 w-5" /> Filtres
            </h2>
            <Button variant="ghost" size="sm" onClick={() => updateFilters({ type: "", commune: "", priceMin: "", priceMax: "", reliabilityMin: 0, hideSuspicious: false })}>
              Réinitialiser
            </Button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold mb-2 block">Type de bien</label>
              <Select value={filters.type} onValueChange={(v) => updateFilters({ type: v })}>
                <SelectTrigger><SelectValue placeholder="Tous types" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous types</SelectItem>
                  {TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-semibold mb-2 block">Commune</label>
              <Select value={filters.commune} onValueChange={(v) => updateFilters({ commune: v })}>
                <SelectTrigger><SelectValue placeholder="Toutes communes" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes communes</SelectItem>
                  {COMMUNES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-semibold mb-2 block">Budget (FCFA)</label>
              <div className="flex gap-2">
                <Input placeholder="Min" type="number" value={filters.priceMin} onChange={(e) => updateFilters({ priceMin: e.target.value })} />
                <Input placeholder="Max" type="number" value={filters.priceMax} onChange={(e) => updateFilters({ priceMax: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold mb-4 block">Fiabilité minimum ({filters.reliabilityMin}+ stars)</label>
              <Slider 
                value={[filters.reliabilityMin]} 
                min={0} max={5} step={1}
                onValueChange={([v]) => updateFilters({ reliabilityMin: v })}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox id="suspicious" checked={filters.hideSuspicious} onCheckedChange={(v) => updateFilters({ hideSuspicious: !!v })} />
              <label htmlFor="suspicious" className="text-sm font-medium">Masquer les annonces suspectes</label>
            </div>
          </div>
        </aside>

        {/* Results */}
        <main className="flex-1">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-bold text-primary">
                {isLoading ? "Recherche en cours..." : `${data?.total || 0} annonces trouvées`}
              </h1>
              <div className="flex flex-wrap gap-2 mt-2">
                {filters.type && filters.type !== "all" && <Button variant="secondary" size="sm" className="h-7 text-xs rounded-full" onClick={() => updateFilters({type: ""})}>{filters.type} <X className="ml-1 h-3 w-3" /></Button>}
                {filters.commune && filters.commune !== "all" && <Button variant="secondary" size="sm" className="h-7 text-xs rounded-full" onClick={() => updateFilters({commune: ""})}>{filters.commune} <X className="ml-1 h-3 w-3" /></Button>}
              </div>
            </div>
            
            <div className="flex gap-2 w-full md:w-auto">
              <Button variant="outline" size="sm" className="gap-2" onClick={handleSaveSearch}>
                <Save className="h-4 w-4" /> Sauvegarder
              </Button>
              <Select value={filters.sortBy} onValueChange={(v) => updateFilters({ sortBy: v })}>
                <SelectTrigger className="w-[180px] h-9">
                  <SelectValue placeholder="Trier par" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Plus récentes</SelectItem>
                  <SelectItem value="price_asc">Prix croissant</SelectItem>
                  <SelectItem value="price_desc">Prix décroissant</SelectItem>
                  <SelectItem value="reliability">Meilleure fiabilité</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {isLoading ? (
              Array(9).fill(0).map((_, i) => <Skeleton key={i} className="h-[380px] w-full" />)
            ) : data?.data?.length > 0 ? (
              data.data.map((listing: any) => (
                <ListingCard key={listing.id} {...listing} />
              ))
            ) : (
              <div className="col-span-full py-20 text-center bg-muted/20 rounded-2xl">
                <SearchIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-2">Aucun résultat</h3>
                <p className="text-muted-foreground">Essayez d'élargir vos critères de recherche.</p>
              </div>
            )}
          </div>

          {/* Pagination */}
          {!isLoading && data?.pages > 1 && (
            <div className="flex justify-center mt-12 gap-2">
              <Button 
                variant="outline" 
                disabled={filters.page === 1}
                onClick={() => updateFilters({ page: filters.page - 1 })}
              >
                Précédent
              </Button>
              <div className="flex items-center px-4 font-medium">
                Page {filters.page} sur {data.pages}
              </div>
              <Button 
                variant="outline"
                disabled={filters.page === data.pages}
                onClick={() => updateFilters({ page: filters.page + 1 })}
              >
                Suivant
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
