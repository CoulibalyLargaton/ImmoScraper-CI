import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Check, X, Printer, Trash2, ArrowLeft, Trophy, ShieldCheck, CreditCard, ImageOff } from "lucide-react";
import PriceDisplay from "@/components/PriceDisplay";
import ReliabilityStars from "@/components/ReliabilityStars";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function Compare() {
  const [ids, setIds] = useState<string[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("immo_compare_ids") || "[]");
    setIds(stored);
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["comparator", ids],
    queryFn: () => fetch("/api/comparator", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingIds: ids })
    }).then(res => res.json()),
    enabled: ids.length > 0
  });

  const clearComparator = () => {
    localStorage.removeItem("immo_compare_ids");
    setIds([]);
    toast({ title: "Comparateur vidé" });
  };

  const removeItem = (id: string) => {
    const newIds = ids.filter(i => i !== id);
    localStorage.setItem("immo_compare_ids", JSON.stringify(newIds));
    setIds(newIds);
  };

  if (ids.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="bg-primary/5 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 text-primary">
          <Trash2 className="h-10 w-10" />
        </div>
        <h1 className="text-3xl font-bold text-primary mb-4">Votre comparateur est vide</h1>
        <p className="text-muted-foreground mb-8 max-w-md mx-auto">Ajoutez jusqu'à 4 annonces pour comparer leurs prix, superficies et scores de fiabilité.</p>
        <Link href="/annonces">
          <Button size="lg" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Parcourir les annonces
          </Button>
        </Link>
      </div>
    );
  }

  const listings = data?.listings || [];

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Comparateur d'annonces</h1>
          <p className="text-muted-foreground">{listings.length} biens sélectionnés pour comparaison</p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Button variant="outline" className="gap-2" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Exporter PDF
          </Button>
          <Button variant="outline" className="gap-2 text-destructive border-destructive hover:bg-destructive hover:text-white" onClick={clearComparator}>
            <Trash2 className="h-4 w-4" /> Vider
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto bg-white rounded-2xl border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-64 bg-muted/30">Critères</TableHead>
              {isLoading ? (
                Array(ids.length).fill(0).map((_, i) => <TableHead key={i}><Skeleton className="h-40 w-full" /></TableHead>)
              ) : (
                listings.map((l: any) => (
                  <TableHead key={l.id} className="min-w-64 p-4 align-top">
                    <div className="relative group">
                      {l.photo || l.photos?.[0] ? (
                        <img src={l.photo || l.photos?.[0]} alt={l.title} className="h-40 w-full object-cover rounded-xl mb-3 shadow-sm" />
                      ) : (
                        <div className="h-40 w-full rounded-xl mb-3 bg-muted/50 flex flex-col items-center justify-center text-muted-foreground gap-1">
                          <ImageOff className="h-6 w-6" />
                          <span className="text-xs">Aucune photo</span>
                        </div>
                      )}
                      <Button 
                        variant="destructive" size="icon" className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => removeItem(l.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <Link href={`/annonces/${l.id}`} className="font-bold text-primary hover:underline line-clamp-1 block mb-2">{l.title}</Link>
                    <PriceDisplay amount={l.price} className="text-xl" />
                  </TableHead>
                ))
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-semibold bg-muted/30">Fiabilité</TableCell>
              {listings.map((l: any) => (
                <TableCell key={l.id} className={cn(l.id === data?.bestByReliability && "bg-green-50/50")}>
                  <div className="flex flex-col gap-2">
                    <ReliabilityStars score={l.reliabilityScore} />
                    {l.id === data?.bestByReliability && <Badge className="bg-green-500 w-fit gap-1"><Trophy className="h-3 w-3" /> Meilleure</Badge>}
                  </div>
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold bg-muted/30">Caution</TableCell>
              {listings.map((l: any) => (
                <TableCell key={l.id} className={cn(l.id === data?.bestByCautionRatio && "bg-green-50/50")}>
                  <p className="font-medium">{l.caution > 0 ? `${l.caution.toLocaleString()} FCFA` : '--'}</p>
                  {l.id === data?.bestByCautionRatio && <Badge variant="secondary" className="mt-1 text-[10px]">Ratio optimal</Badge>}
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold bg-muted/30">Superficie</TableCell>
              {listings.map((l: any) => (
                <TableCell key={l.id} className="font-medium text-lg">{l.surface} m²</TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold bg-muted/30">Pièces / Étage</TableCell>
              {listings.map((l: any) => (
                <TableCell key={l.id}>{l.rooms || '--'} p. / {l.floor || '--'}</TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold bg-muted/30">Meublé</TableCell>
              {listings.map((l: any) => (
                <TableCell key={l.id}>{l.furnished ? <Check className="text-green-500 h-5 w-5" /> : <X className="text-red-500 h-5 w-5" />}</TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold bg-muted/30">Localisation</TableCell>
              {listings.map((l: any) => (
                <TableCell key={l.id} className="text-sm">
                  <span className="font-bold">{l.commune}</span>
                  <p className="text-muted-foreground">{l.quartier}</p>
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-semibold bg-muted/30">Signalement</TableCell>
              {listings.map((l: any) => (
                <TableCell key={l.id}>
                  {l.isSuspicious ? (
                    <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" /> Suspect</Badge>
                  ) : (
                    <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 gap-1"><ShieldCheck className="h-3 w-3" /> Sain</Badge>
                  )}
                </TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-primary/5 border-none">
          <CardContent className="p-6">
            <Trophy className="h-8 w-8 text-primary mb-4" />
            <h3 className="font-bold text-lg mb-2">Meilleure offre</h3>
            <p className="text-sm text-muted-foreground">Basé sur le prix au m² et le score de fiabilité, le bien à <strong>{listings.find((l:any)=>l.id===data?.bestByPrice)?.title}</strong> est le meilleur choix.</p>
          </CardContent>
        </Card>
        <Card className="bg-primary/5 border-none">
          <CardContent className="p-6">
            <ShieldCheck className="h-8 w-8 text-primary mb-4" />
            <h3 className="font-bold text-lg mb-2">Le plus sûr</h3>
            <p className="text-sm text-muted-foreground">Le bien avec le score de fiabilité le plus élevé est <strong>{listings.find((l:any)=>l.id===data?.bestByReliability)?.title}</strong>.</p>
          </CardContent>
        </Card>
        <Card className="bg-primary/5 border-none">
          <CardContent className="p-6">
            <CreditCard className="h-8 w-8 text-primary mb-4" />
            <h3 className="font-bold text-lg mb-2">Caution réduite</h3>
            <p className="text-sm text-muted-foreground">Pour minimiser votre apport initial, privilégiez <strong>{listings.find((l:any)=>l.id===data?.bestByCautionRatio)?.title}</strong>.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
