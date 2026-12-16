import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useLocation } from "wouter";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Dialog, DialogContent, DialogHeader, 
  DialogTitle, DialogTrigger, DialogFooter 
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Bell, Plus, Trash2, MapPin, Building2, Wallet, ShieldCheck, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const COMMUNES = ["Cocody", "Plateau", "Marcory", "Yopougon", "Treichville", "Abobo", "Adjamé", "Port-Bouet", "Bingerville", "Koumassi", "Grand-Bassam"];
const TYPES = ["Appartement", "Studio", "Villa", "Bureau", "Terrain"];

export default function Alerts() {
  const { token, isLoggedIn } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) setLocation("/connexion");
  }, [isLoggedIn, setLocation]);

  const { data: alerts, isLoading } = useQuery({
    queryKey: ["alerts"],
    queryFn: () => fetch("/api/alerts", {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()),
    enabled: !!token,
  });

  const createAlert = useMutation({
    mutationFn: (newAlert: any) => fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(newAlert)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      setIsOpen(false);
      toast({ title: "Alerte créée", description: "Vous recevrez des notifications pour les nouveaux biens correspondants." });
    }
  });

  const deleteAlert = useMutation({
    mutationFn: (id: string) => fetch(`/api/alerts/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      toast({ title: "Alerte supprimée" });
    }
  });

  const toggleAlert = useMutation({
    mutationFn: (id: string) => fetch(`/api/alerts/${id}/toggle`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    }
  });

  if (!isLoggedIn) return null;

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Mes Alertes</h1>
          <p className="text-muted-foreground">Soyez le premier informé des nouveaux biens sur le marché.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 h-11 px-6">
              <Plus className="h-5 w-5" /> Créer une alerte
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>Paramétrer une alerte</DialogTitle></DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              createAlert.mutate({
                type: fd.get("type"),
                communes: [fd.get("commune")],
                priceMax: parseInt(fd.get("priceMax") as string),
                reliabilityMin: parseInt(fd.get("reliabilityMin") as string),
                frequency: fd.get("frequency") || "daily"
              });
            }} className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Type de bien</label>
                  <Select name="type">
                    <SelectTrigger><SelectValue placeholder="Tous types" /></SelectTrigger>
                    <SelectContent>
                      {TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Commune</label>
                  <Select name="commune">
                    <SelectTrigger><SelectValue placeholder="Toutes communes" /></SelectTrigger>
                    <SelectContent>
                      {COMMUNES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Prix Max (FCFA)</label>
                  <Input name="priceMax" type="number" placeholder="Ex: 300000" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Fiabilité Min (étoiles)</label>
                  <Select name="reliabilityMin">
                    <SelectTrigger><SelectValue placeholder="Toute fiabilité" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Toute fiabilité</SelectItem>
                      <SelectItem value="3">3+ étoiles</SelectItem>
                      <SelectItem value="4">4+ étoiles</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Fréquence d'envoi</label>
                <Select name="frequency" defaultValue="daily">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="instant">Instantané</SelectItem>
                    <SelectItem value="daily">Quotidien</SelectItem>
                    <SelectItem value="weekly">Hebdomadaire</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>Annuler</Button>
                <Button type="submit" disabled={createAlert.isPending}>Enregistrer l'alerte</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {isLoading ? Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-48 w-full" />) :
          alerts?.length > 0 ? alerts.map((alert: any) => (
            <Card key={alert.id} className={cn("overflow-hidden transition-all", !alert.active && "opacity-60")}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-2">
                  <div className="bg-primary/10 p-2 rounded-lg text-primary">
                    <Bell className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg">Alerte {alert.type || "Multicritères"}</CardTitle>
                </div>
                <div className="flex items-center gap-4">
                  <Switch 
                    checked={alert.active} 
                    onCheckedChange={() => toggleAlert.mutate(alert.id)}
                  />
                  <Button variant="ghost" size="icon" className="text-destructive" onClick={() => deleteAlert.mutate(alert.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge variant="secondary" className="gap-1"><Building2 className="h-3 w-3" /> {alert.type || "Tous types"}</Badge>
                  <Badge variant="secondary" className="gap-1"><MapPin className="h-3 w-3" /> {alert.communes?.join(", ") || "Toutes communes"}</Badge>
                  {alert.priceMax && <Badge variant="secondary" className="gap-1"><Wallet className="h-3 w-3" /> Max {alert.priceMax.toLocaleString()} FCFA</Badge>}
                  {alert.reliabilityMin > 0 && <Badge variant="secondary" className="gap-1"><ShieldCheck className="h-3 w-3" /> {alert.reliabilityMin}+ stars</Badge>}
                </div>
                <p className="text-xs text-muted-foreground uppercase font-bold tracking-widest">
                  Fréquence: {alert.frequency} • Créée le {new Date(alert.createdAt).toLocaleDateString()}
                </p>
              </CardContent>
            </Card>
          )) : (
            <div className="col-span-full py-20 text-center bg-muted/20 rounded-3xl border-2 border-dashed">
              <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">Pas encore d'alerte</h3>
              <p className="text-muted-foreground">Créez votre première alerte pour ne rater aucune opportunité.</p>
            </div>
          )
        }
      </div>
    </div>
  );
}
