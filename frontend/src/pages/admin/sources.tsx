import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, DialogContent, DialogHeader, 
  DialogTitle, DialogTrigger, DialogFooter 
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Globe, Play, Plus, Power, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminSources() {
  const { isAdmin, token } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isAdmin) setLocation("/");
  }, [isAdmin, setLocation]);

  const { data: sources, isLoading } = useQuery({
    queryKey: ["admin-sources"],
    queryFn: () => fetch("/api/admin/sources", {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()),
    enabled: !!token,
  });

  const toggleSource = useMutation({
    mutationFn: (id: string) => fetch(`/api/admin/sources/${id}/toggle`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-sources"] })
  });

  const triggerSource = useMutation({
    mutationFn: (id: string) => fetch(`/api/admin/sources/${id}/trigger`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: () => toast({ title: "Scraper lancé", description: "La collecte a démarré en arrière-plan." })
  });

  const addSource = useMutation({
    mutationFn: (newSource: any) => fetch("/api/admin/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(newSource)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-sources"] });
      setIsOpen(false);
      toast({ title: "Source ajoutée" });
    }
  });

  if (!isAdmin) return null;

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Sources de données</h1>
          <p className="text-muted-foreground">Gérer les sites web sources et les fréquences de scraping.</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" /> Ajouter une source</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nouvelle source de scraping</DialogTitle></DialogHeader>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              addSource.mutate(Object.fromEntries(fd));
            }} className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Nom du site</label>
                <Input name="name" placeholder="Ex: Maison.ci" required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">URL de base</label>
                <Input name="url" placeholder="https://..." required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Fréquence</label>
                <Select name="frequency" defaultValue="1h">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15m">Toutes les 15 min</SelectItem>
                    <SelectItem value="1h">Toutes les heures</SelectItem>
                    <SelectItem value="6h">Toutes les 6 heures</SelectItem>
                    <SelectItem value="24h">Une fois par jour</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="submit">Enregistrer</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Source</TableHead>
              <TableHead>État</TableHead>
              <TableHead>Dernier Run</TableHead>
              <TableHead>Fréquence</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sources?.map((s: any) => (
              <TableRow key={s.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="bg-muted p-2 rounded text-muted-foreground"><Globe className="h-4 w-4" /></div>
                    <div>
                      <p className="font-bold">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.url}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={s.active ? "default" : "secondary"}>{s.active ? "Actif" : "Inactif"}</Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{new Date(s.lastRun).toLocaleString()}</TableCell>
                <TableCell><Badge variant="outline">{s.frequency}</Badge></TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => triggerSource.mutate(s.id)} title="Lancer maintenant">
                      <Play className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => toggleSource.mutate(s.id)} title={s.active ? "Désactiver" : "Activer"}>
                      <Power className={cn("h-4 w-4", s.active ? "text-green-500" : "text-muted-foreground")} />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

import { cn } from "@/lib/utils";
