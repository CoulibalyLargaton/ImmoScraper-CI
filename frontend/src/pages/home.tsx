import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, MapPin, Building2, ShieldCheck, AlertCircle, Users } from "lucide-react";
import ListingCard from "@/components/ListingCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

const COMMUNES = ["Cocody", "Plateau", "Marcory", "Yopougon", "Treichville", "Abobo", "Adjamé", "Port-Bouet", "Bingerville", "Koumassi", "Grand-Bassam"];
const TYPES = ["Appartement", "Studio", "Villa", "Bureau", "Terrain"];

export default function Home() {
  const [, setLocation] = useLocation();
  const [searchType, setSearchType] = useState("");
  const [searchCommune, setSearchCommune] = useState("");

  const { data: stats } = useQuery({
    queryKey: ["listings-stats"],
    queryFn: () => fetch("/api/listings/stats").then(res => res.json()),
  });

  const { data: recentListings, isLoading: isLoadingRecent } = useQuery({
    queryKey: ["listings-recent"],
    queryFn: () => fetch("/api/listings/recent").then(res => res.json()),
  });

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchType) params.append("type", searchType);
    if (searchCommune) params.append("commune", searchCommune);
    setLocation(`/annonces?${params.toString()}`);
  };

  return (
    <div className="flex flex-col gap-16 pb-20">
      {/* Hero Section */}
      <section className="relative bg-primary py-24 px-4 overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1582407947304-fd86f028f716?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center" />
        <div className="container mx-auto relative z-10 text-center text-primary-foreground">
          <h1 className="text-4xl md:text-6xl font-extrabold mb-6 tracking-tight">
            Trouvez votre logement idéal <br className="hidden md:block" /> en Côte d'Ivoire
          </h1>
          <p className="text-xl opacity-90 mb-10 max-w-2xl mx-auto">
            Accédez à des milliers d'annonces vérifiées et comparez les prix en temps réel sur la plateforme de référence.
          </p>

          <div className="bg-white p-2 rounded-2xl shadow-2xl max-w-4xl mx-auto flex flex-col md:flex-row gap-2">
            <div className="flex-1">
              <Select onValueChange={setSearchType}>
                <SelectTrigger className="border-none h-14 text-foreground shadow-none focus:ring-0">
                  <SelectValue placeholder="Type de bien" />
                </SelectTrigger>
                <SelectContent>
                  {TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="w-px bg-border hidden md:block" />
            <div className="flex-1 text-left">
              <Select onValueChange={setSearchCommune}>
                <SelectTrigger className="border-none h-14 text-foreground shadow-none focus:ring-0">
                  <SelectValue placeholder="Commune" />
                </SelectTrigger>
                <SelectContent>
                  {COMMUNES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleSearch} size="lg" className="h-14 px-8 rounded-xl font-bold gap-2">
              <Search className="h-5 w-5" />
              Rechercher
            </Button>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="container mx-auto px-4 -mt-24 relative z-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Annonces totales", value: stats?.totalListings ?? "...", icon: Building2 },
            { label: "Sources actives", value: stats?.activeSources ?? "...", icon: Search },
            { label: "Nouveautés aujourd'hui", value: stats?.newToday ?? "...", icon: Users },
            { label: "Dernière mise à jour", value: stats?.lastUpdate ? new Date(stats.lastUpdate).toLocaleTimeString() : "...", icon: ShieldCheck },
          ].map((stat, i) => (
            <div key={i} className="bg-white p-6 rounded-xl shadow-md border border-border flex flex-col items-center text-center">
              <div className="bg-primary/10 p-3 rounded-full mb-3 text-primary">
                <stat.icon className="h-6 w-6" />
              </div>
              <div className="text-2xl font-bold text-primary">{stat.value}</div>
              <div className="text-sm text-muted-foreground font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Listings */}
      <section className="container mx-auto px-4">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-3xl font-bold text-primary">Dernières annonces</h2>
            <p className="text-muted-foreground">Les biens les plus récents sur le marché</p>
          </div>
          <Link href="/annonces">
            <Button variant="outline">Voir tout</Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {isLoadingRecent ? (
            Array(8).fill(0).map((_, i) => <Skeleton key={i} className="h-[400px] w-full" />)
          ) : (
            recentListings?.map((listing: any) => (
              <ListingCard key={listing.id} {...listing} />
            ))
          )}
        </div>
      </section>

      {/* Why Us Section */}
      <section className="bg-accent/30 py-20 px-4">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-primary mb-4">Pourquoi ImmoScraper CI ?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Nous changeons la façon dont vous cherchez un logement en Côte d'Ivoire grâce à la technologie.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { title: "Scores fiabilité", desc: "Chaque annonce est analysée par notre algorithme pour évaluer sa véracité.", icon: ShieldCheck },
              { title: "Détection fraudes", desc: "Nous signalons automatiquement les annonces suspectes pour votre sécurité.", icon: AlertCircle },
              { title: "Multi-sources", desc: "Plus besoin de parcourir 10 sites, nous regroupons tout au même endroit.", icon: Search },
            ].map((f, i) => (
              <div key={i} className="bg-white p-8 rounded-2xl shadow-sm border border-border hover:shadow-md transition-shadow">
                <div className="bg-primary text-primary-foreground w-12 h-12 flex items-center justify-center rounded-xl mb-6">
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">{f.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4">
        <div className="bg-secondary rounded-3xl p-12 text-center text-secondary-foreground relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Prêt à trouver votre futur chez-vous ?</h2>
            <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">Créez un compte gratuitement pour sauvegarder vos favoris et recevoir des alertes personnalisées.</p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link href="/inscription">
                <Button size="lg" variant="default" className="bg-white text-secondary hover:bg-white/90">Créer un compte</Button>
              </Link>
              <Link href="/annonces">
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10">Explorer les annonces</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
