import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  AlertTriangle, Check, EyeOff, Trash2, 
  MapPin, ExternalLink, ShieldAlert 
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import PriceDisplay from "@/components/PriceDisplay";

export default function AdminModeration() {
  const { isAdmin, token } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    if (!isAdmin) setLocation("/");
  }, [isAdmin, setLocation]);

  const { data: queue, isLoading } = useQuery({
    queryKey: ["admin-moderation", activeTab],
    queryFn: () => fetch(`/api/admin/moderation?type=${activeTab}`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()),
    enabled: !!token,
  });

  const moderate = useMutation({
    mutationFn: ({ id, action }: { id: string, action: string }) => fetch(`/api/admin/moderation/${id}/${action}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-moderation"] });
      toast({ title: `Action ${variables.action} effectuée` });
    }
  });

  if (!isAdmin) return null;

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-primary mb-2">File de modération</h1>
        <p className="text-muted-foreground">Approuvez, masquez ou supprimez les annonces suspectes et signalées.</p>
      </div>

      <Tabs defaultValue="all" onValueChange={setActiveTab}>
        <TabsList className="mb-8">
          <TabsTrigger value="all">Toutes</TabsTrigger>
          <TabsTrigger value="suspicious">Suspectes</TabsTrigger>
          <TabsTrigger value="reported">Signalées</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {isLoading ? Array(6).fill(0).map((_, i) => <Card key={i} className="h-96 animate-pulse bg-muted" />) :
              queue?.length > 0 ? queue.map((item: any) => (
                <Card key={item.id} className="overflow-hidden group hover:border-primary/50 transition-all">
                  <div className="relative h-48">
                    <img src={item.listing.photo} className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 flex flex-col gap-2">
                      {item.isSuspicious && <Badge variant="destructive" className="bg-orange-500"><ShieldAlert className="h-3 w-3 mr-1" /> Suspect</Badge>}
                      {item.reportCount > 0 && <Badge variant="destructive"><AlertTriangle className="h-3 w-3 mr-1" /> {item.reportCount} Signalements</Badge>}
                    </div>
                  </div>
                  <CardContent className="p-4 space-y-4">
                    <div>
                      <h3 className="font-bold line-clamp-1">{item.listing.title}</h3>
                      <div className="flex items-center text-xs text-muted-foreground gap-1 mt-1">
                        <MapPin className="h-3 w-3" /> {item.listing.commune}
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <PriceDisplay amount={item.listing.price} className="text-lg" />
                      <Link href={`/annonces/${item.listing.id}`}>
                        <Button variant="ghost" size="sm" className="gap-1 h-7 text-xs">
                          Détails <ExternalLink className="h-3 w-3" />
                        </Button>
                      </Link>
                    </div>

                    {item.reasons?.length > 0 && (
                      <div className="bg-destructive/5 p-3 rounded-lg border border-destructive/10">
                        <p className="text-xs font-bold text-destructive uppercase tracking-wider mb-2">Motifs :</p>
                        <ul className="text-xs space-y-1 text-muted-foreground list-disc pl-4">
                          {item.reasons.map((r: string, i: number) => <li key={i}>{r}</li>)}
                        </ul>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2 pt-2">
                      <Button variant="outline" size="sm" className="bg-green-50 hover:bg-green-100 text-green-700 border-green-200" onClick={() => moderate.mutate({ id: item.id, action: "approve" })}>
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" className="bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-200" onClick={() => moderate.mutate({ id: item.id, action: "hide" })}>
                        <EyeOff className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" className="bg-red-50 hover:bg-red-100 text-red-700 border-red-200" onClick={() => moderate.mutate({ id: item.id, action: "delete" })}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )) : (
                <div className="col-span-full py-20 text-center bg-muted/20 rounded-3xl border-2 border-dashed">
                  <Check className="h-12 w-12 text-green-500 mx-auto mb-4" />
                  <h3 className="text-xl font-bold mb-2">Tout est en ordre</h3>
                  <p className="text-muted-foreground">La file de modération est vide.</p>
                </div>
              )
            }
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
