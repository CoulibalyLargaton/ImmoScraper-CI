import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRoute, useLocation, Link } from "wouter";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { 
  MapPin, Maximize, Bed, Bath, Hash, Calendar, 
  ShieldCheck, AlertTriangle, Share2, Heart, 
  ChevronLeft, ChevronRight, MessageSquare, 
  User, Check, Info, Phone, ExternalLink, ImageOff, X, Images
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
  const [showPhone, setShowPhone] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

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

  const galleryPhotos: string[] = Array.from(
    new Set(
      [listing?.photo, ...(Array.isArray(listing?.photos) ? listing.photos : [])].filter(
        (url): url is string => typeof url === "string" && url.trim().length > 0
      )
    )
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight" && galleryPhotos.length > 1) {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % galleryPhotos.length));
      } else if (e.key === "ArrowLeft" && galleryPhotos.length > 1) {
        setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + galleryPhotos.length) % galleryPhotos.length));
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxIndex, galleryPhotos.length]);

  if (isLoading) return <div className="container mx-auto p-12 text-center">Chargement...</div>;
  if (!listing) return <div className="container mx-auto p-12 text-center">Annonce introuvable.</div>;

  const quartierEntries = listing.quartierGuide ? Object.entries(listing.quartierGuide) : [];

  const formattedAvailableFrom = (() => {
    if (!listing.availableFrom) return "Non renseigné";
    const parsed = new Date(listing.availableFrom);
    return Number.isNaN(parsed.getTime()) ? listing.availableFrom : parsed.toLocaleDateString();
  })();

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
          {galleryPhotos.length === 0 ? (
            <div className="rounded-2xl bg-muted/50 border h-[320px] md:h-[400px] flex flex-col items-center justify-center text-muted-foreground gap-2">
              <ImageOff className="h-10 w-10" />
              <p className="text-sm">Aucune photo disponible pour cette annonce.</p>
            </div>
          ) : (
            <div className="relative">
              {galleryPhotos.length === 1 ? (
                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  className="block w-full h-[320px] md:h-[420px] rounded-2xl overflow-hidden bg-muted/30 cursor-pointer group"
                >
                  <img
                    src={galleryPhotos[0]}
                    alt={listing.title}
                    className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>
              ) : galleryPhotos.length === 2 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-[300px] md:h-[400px]">
                  {galleryPhotos.map((src, idx) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="relative w-full h-full min-h-0 rounded-2xl overflow-hidden bg-muted/30 cursor-pointer group"
                    >
                      <img
                        src={src}
                        alt={`${listing.title} - photo ${idx + 1}`}
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 h-[320px] md:h-[420px]">
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(0)}
                    className="relative md:col-span-2 w-full h-full min-h-0 rounded-2xl overflow-hidden bg-muted/30 cursor-pointer group"
                  >
                    <img
                      src={galleryPhotos[0]}
                      alt={listing.title}
                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </button>
                  <div className="grid grid-rows-2 gap-3 h-full min-h-0">
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(1)}
                      className="relative w-full h-full min-h-0 rounded-2xl overflow-hidden bg-muted/30 cursor-pointer group"
                    >
                      <img
                        src={galleryPhotos[1]}
                        alt={`${listing.title} - photo 2`}
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(2)}
                      className="relative w-full h-full min-h-0 rounded-2xl overflow-hidden bg-muted/30 cursor-pointer group"
                    >
                      <img
                        src={galleryPhotos[2]}
                        alt={`${listing.title} - photo 3`}
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </button>
                  </div>
                </div>
              )}

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setLightboxIndex(0)}
                className="absolute bottom-3 right-3 bg-white/95 hover:bg-white text-foreground shadow-md gap-2 rounded-lg"
              >
                <Images className="h-4 w-4" />
                {galleryPhotos.length > 1 ? `Voir les ${galleryPhotos.length} photos` : "Voir la photo"}
              </Button>
            </div>
          )}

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
                <span>{listing.commune}{listing.quartier ? `, ${listing.quartier}` : ""}</span>
              </div>
            </div>
            <div className="text-left md:text-right">
              <PriceDisplay amount={listing.price} className="text-3xl text-primary" />
              {listing.caution > 0 && <p className="text-muted-foreground text-sm mt-1">Caution: {listing.caution.toLocaleString()} FCFA</p>}
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 bg-accent/30 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg"><Maximize className="h-5 w-5 text-primary" /></div>
              <div><p className="text-xs text-muted-foreground font-semibold uppercase">Surface</p><p className="font-bold">{listing.surface ? `${listing.surface} m²` : '--'}</p></div>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg"><Bed className="h-5 w-5 text-primary" /></div>
              <div><p className="text-xs text-muted-foreground font-semibold uppercase">Pièces</p><p className="font-bold">{listing.rooms || '--'}</p></div>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg"><Hash className="h-5 w-5 text-primary" /></div>
              <div><p className="text-xs text-muted-foreground font-semibold uppercase">Étage</p><p className="font-bold">{listing.floor || '--'}</p></div>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-lg"><Calendar className="h-5 w-5 text-primary" /></div>
              <div><p className="text-xs text-muted-foreground font-semibold uppercase">Dispo</p><p className="font-bold">{formattedAvailableFrom}</p></div>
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
                  <h3 className="font-bold text-lg">{listing.landlordName || listing.source || "Annonceur"}</h3>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Info className="h-3 w-3 text-primary" /> Source : {listing.source || "Non renseignée"}
                  </p>
                </div>
              </div>
              
              <div className="space-y-3">
                <Button
                  className="w-full h-12 text-lg font-bold gap-2"
                  onClick={() => setShowPhone((prev) => !prev)}
                >
                  <Phone className="h-5 w-5" />
                  {showPhone ? (listing.landlordPhone || "Numéro non renseigné") : "Afficher le numéro"}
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
                {quartierEntries.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3">
                    {quartierEntries.map(([key, value]: [string, any]) => (
                      <div key={key} className="flex justify-between items-center text-sm">
                        <span className="capitalize">{key}</span>
                        <Badge variant="outline" className="text-[10px]">{value}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground italic">Informations non disponibles.</p>
                )}

                {listing.sourceUrl ? (
                  <a
                    href={listing.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block pt-2"
                  >
                    <Button variant="outline" className="w-full gap-2">
                      <ExternalLink className="h-4 w-4" />
                      Voir l'annonce officielle
                    </Button>
                  </a>
                ) : (
                  <p className="text-xs text-muted-foreground italic pt-1">
                    Lien vers l'annonce officielle non disponible.
                  </p>
                )}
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

      {/* Fullscreen Photo Lightbox */}
      {lightboxIndex !== null && galleryPhotos[lightboxIndex] && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 select-none"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Top bar */}
          <div className="flex items-center justify-between text-white" onClick={(e) => e.stopPropagation()}>
            <span className="text-sm font-semibold">
              {lightboxIndex + 1} / {galleryPhotos.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Fermer la galerie"
              className="p-2 rounded-full hover:bg-white/15 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Center image + prev/next buttons */}
          <div className="relative flex-1 flex items-center justify-center my-4 min-h-0">
            {galleryPhotos.length > 1 && (
              <button
                type="button"
                aria-label="Photo précédente"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex - 1 + galleryPhotos.length) % galleryPhotos.length);
                }}
                className="absolute left-2 md:left-4 z-10 p-2.5 rounded-full bg-white/15 hover:bg-white/30 text-white transition-colors"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <img
              src={galleryPhotos[lightboxIndex]}
              alt={`${listing.title} - photo ${lightboxIndex + 1}`}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[78vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
            />

            {galleryPhotos.length > 1 && (
              <button
                type="button"
                aria-label="Photo suivante"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % galleryPhotos.length);
                }}
                className="absolute right-2 md:right-4 z-10 p-2.5 rounded-full bg-white/15 hover:bg-white/30 text-white transition-colors"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {/* Bottom thumbnails */}
          {galleryPhotos.length > 1 && (
            <div
              className="flex items-center gap-2 overflow-x-auto pb-1"
              onClick={(e) => e.stopPropagation()}
            >
              {galleryPhotos.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className={cn(
                    "relative h-14 w-16 flex-shrink-0 rounded-md overflow-hidden border-2 transition-all",
                    idx === lightboxIndex
                      ? "border-white opacity-100 scale-105"
                      : "border-transparent opacity-60 hover:opacity-90"
                  )}
                >
                  <img
                    src={src}
                    alt={`Miniature ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
