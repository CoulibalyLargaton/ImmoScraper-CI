import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRoute, useLocation, Link } from "wouter";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { 
  MapPin, Maximize, Bed, Bath, Hash, Calendar, 
  ShieldCheck, AlertTriangle, Share2, Heart, 
  ChevronLeft, ChevronRight, MessageSquare, 
  User, Check, Info, Phone
} from "lucide-react";
import PriceDisplay from "@/components/PriceDisplay";
import ReliabilityStars from "@/components/ReliabilityStars";
import ListingCard from "@/components/ListingCard";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { 
  Dialog, DialogContent, DialogHeader, 
  DialogTitle, DialogTrigger, DialogFooter 
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function ListingDetail() {
  const [, params] = useRoute("/annonces/:id");
  const [, setLocation] = useLocation();
  const { token, isLoggedIn } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [reportReason, setReportReason] = useState("");
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const { data: listing, isLoading } = useQuery({
    queryKey: ["listing", params?.id],
    queryFn: () => fetch(`/api/listings/${params?.id}`).then(res => res.json()),
  });

  const { data: similar } = useQuery({
    queryKey: ["listing-similar", params?.id],
    queryFn: () => fetch(`/api/listings/${params?.id}/similar`).then(res => res.json()),
  });

  const { data: favorites } = useQuery({
    queryKey: ["favorites"],
    queryFn: () => fetch("/api/favorites", { headers: { Authorization: `Bearer ${token}` } }).then(res => res.json()),
    enabled: !!token,
  });

  const isFavorite = favorites?.some((f: any) => f.id === params?.id);

  const toggleFavorite = useMutation({
    mutationFn: async () => {
      const method = isFavorite ? "DELETE" : "POST";
      const url = isFavorite ? `/api/favorites/${params?.id}` : "/api/favorites";
      const body = isFavorite ? undefined : JSON.stringify({ listingId: params?.id });
      return fetch(url, {
        method,
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast({ title: isFavorite ? "Retiré des favoris" : "Ajouté aux favoris" });
    }
  });

  const reportMutation = useMutation({
    mutationFn: (reason: string) => fetch(`/api/listings/${params?.id}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    }),
    onSuccess: () => {
      toast({ title: "Signalement envoyé", description: "Merci de nous aider à maintenir la qualité du site." });
      setIsReportModalOpen(false);
    }
  });

  const addToComparator = () => {
    const ids = JSON.parse(localStorage.getItem("immo_compare_ids") || "[]");
    if (ids.includes(params?.id)) {
      toast({ title: "Déjà au comparateur" });
      return;
    }
    if (ids.length >= 4) {
      toast({ variant: "destructive", title: "Comparateur plein", description: "Veuillez retirer un bien pour en ajouter un nouveau." });
      return;
    }
    localStorage.setItem("immo_compare_ids", JSON.stringify([...ids, params?.id]));
    toast({ title: "Ajouté au comparateur" });
  };

  if (isLoading) return <div className="container mx-auto p-12 text-center">Chargement...</div>;
  if (!listing) return <div className="container mx-auto p-12 text-center">Annonce introuvable.</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Navigation */}
      <div className="mb-6">
        <Button variant="ghost" onClick={() => window.history.back()} className="gap-2">
          <ChevronLeft className="h-4 w-4" /> Retour aux résultats
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          {/* Gallery */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded-2xl overflow-hidden aspect-[16/9]">
            <img 
              src={listing.photo || "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1073&auto=format&fit=crop"} 
              alt={listing.title} 
              className="w-full h-full object-cover" 
            />
            <div className="grid grid-rows-2 gap-2">
              <img src="https://images.unsplash.com/photo-1484154218962-a197022b5858?q=80&w=1074&auto=format&fit=crop" className="w-full h-full object-cover" />
              <img src="https://images.unsplash.com/photo-1493809842364-78817add7ffb?q=80&w=1070&auto=format&fit=crop" className="w-full h-full object-cover" />
            </div>
          </div>

          {/* Header Info */}
          <div className="flex flex-col md:flex-row justify-between items-start gap-4">
            <div>
              <div className="flex flex-wrap gap-2 mb-3">
                <Badge variant="secondary" className="text-primary font-bold">{listing.type}</Badge>
                {listing.isSuspicious && (
                  <Badge variant="destructive" className="flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" /> Suspect
                  </Badge>
                )}
                <Badge variant="outline">{listing.commune}</Badge>
              </div>
              <h1 className="text-3xl font-bold text-primary mb-2">{listing.title}</h1>
              <div className="flex items-center gap-1 text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>{listing.commune}, {listing.quartier}</span>
              </div>
            </div>
            <div className="text-left md:text-right">
              <PriceDisplay amount={listing.price} className="text-3xl text-primary" />
              {listing.caution && <p className="text-muted-foreground text-sm mt-1">Caution: {listing.caution.toLocaleString()} FCFA</p>}
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 bg-accent/30 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg"><Maximize className="h-5 w-5 text-primary" /></div>
              <div><p className="text-xs text-muted-foreground font-semibold uppercase">Surface</p><p className="font-bold">{listing.surface} m²</p></div>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg"><Bed className="h-5 w-5 text-primary" /></div>
              <div><p className="text-xs text-muted-foreground font-semibold uppercase">Pièces</p><p className="font-bold">{listing.rooms || '--'}</p></div>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg"><Hash className="h-5 w-5 text-primary" /></div>
              <div><p className="text-xs text-muted-foreground font-semibold uppercase">Étage</p><p className="font-bold">{listing.floor || 'RDC'}</p></div>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg"><Calendar className="h-5 w-5 text-primary" /></div>
              <div><p className="text-xs text-muted-foreground font-semibold uppercase">Dispo</p><p className="font-bold">{listing.availableFrom ? new Date(listing.availableFrom).toLocaleDateString() : 'Immédiat'}</p></div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Description</h2>
            <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{listing.description || "Aucune description fournie pour ce bien."}</p>
          </div>

          {/* Reliability Details */}
          <div className="bg-white border rounded-2xl p-8 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-primary" /> Score de Fiabilité
              </h2>
              <ReliabilityStars score={listing.reliabilityScore} className="scale-125 origin-right" />
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              {Object.entries(listing.reliabilityBreakdown || {}).map(([key, score]: [string, any]) => (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="capitalize font-medium">{key.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="font-bold">{score}/5</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${(score/5)*100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Reviews */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <MessageSquare className="h-6 w-6 text-primary" /> Avis ({listing.reviews?.length || 0})
            </h2>
            <div className="space-y-4">
              {listing.reviews?.length > 0 ? listing.reviews.map((review: any, i: number) => (
                <Card key={i} className="border-none shadow-sm bg-accent/10">
                  <CardContent className="p-4 flex gap-4">
                    <Avatar><AvatarFallback>{review.userName?.[0]}</AvatarFallback></Avatar>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-bold">{review.userName}</h4>
                        <ReliabilityStars score={review.rating ?? review.score} />
                      </div>
                      <p className="text-sm text-muted-foreground">{review.comment}</p>
                    </div>
                  </CardContent>
                </Card>
              )) : <p className="text-muted-foreground italic">Aucun avis pour le moment.</p>}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card className="sticky top-24 border-primary/20 shadow-xl overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="bg-primary/10 p-3 rounded-full">
                  <User className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">{listing.landlordName || "Propriétaire vérifié"}</h3>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Check className="h-3 w-3 text-green-500" /> Compte vérifié
                  </p>
                </div>
              </div>
              
              <div className="space-y-3">
                <Button className="w-full h-12 text-lg font-bold gap-2">
                  <Phone className="h-5 w-5" /> Afficher le numéro
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="gap-2" onClick={() => toggleFavorite.mutate()} disabled={!isLoggedIn}>
                    <Heart className={cn("h-4 w-4", isFavorite && "fill-destructive text-destructive")} />
                    {isFavorite ? "Retirer" : "Favoris"}
                  </Button>
                  <Button variant="outline" className="gap-2" onClick={addToComparator}>
                    <Share2 className="h-4 w-4" /> Comparer
                  </Button>
                </div>
              </div>

              <Separator className="my-6" />

              <div className="space-y-4">
                <h4 className="font-bold text-sm uppercase text-muted-foreground tracking-wider">Guide Quartier</h4>
                <div className="grid grid-cols-1 gap-3">
                  {Object.entries(listing.quartierGuide || {}).map(([key, value]: [string, any]) => (
                    <div key={key} className="flex justify-between items-center text-sm">
                      <span className="capitalize">{key}</span>
                      <Badge variant="outline" className="text-[10px]">{value}</Badge>
                    </div>
                  ))}
                </div>
              </div>

              <Dialog open={isReportModalOpen} onOpenChange={setIsReportModalOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" className="w-full mt-6 text-destructive hover:text-destructive hover:bg-destructive/10 text-xs uppercase font-bold tracking-widest gap-2">
                    <AlertTriangle className="h-4 w-4" /> Signaler l'annonce
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Signaler cette annonce</DialogTitle></DialogHeader>
                  <div className="py-4 space-y-4">
                    <p className="text-sm text-muted-foreground">Veuillez indiquer la raison du signalement (fraude, informations incorrectes, bien déjà loué, etc.)</p>
                    <Textarea 
                      placeholder="Raison du signalement..." 
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                    />
                  </div>
                  <DialogFooter>
                    <Button variant="ghost" onClick={() => setIsReportModalOpen(false)}>Annuler</Button>
                    <Button variant="destructive" onClick={() => reportMutation.mutate(reportReason)}>Signaler</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Similar Listings */}
      {similar?.length > 0 && (
        <section className="mt-20">
          <h2 className="text-2xl font-bold mb-8">Annonces similaires</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {similar.map((s: any) => (
              <ListingCard key={s.id} {...s} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
