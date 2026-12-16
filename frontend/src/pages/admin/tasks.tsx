import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Play, AlertCircle, CheckCircle2, Loader2, MinusCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminTasks() {
  const { isAdmin, token } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    if (!isAdmin) setLocation("/");
  }, [isAdmin, setLocation]);

  const { data: tasks, isLoading } = useQuery({
    queryKey: ["admin-tasks"],
    queryFn: () => fetch("/api/admin/tasks", {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()),
    enabled: !!token,
  });

  const triggerTask = useMutation({
    mutationFn: (id: string) => fetch(`/api/admin/tasks/${id}/trigger`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-tasks"] });
      toast({ title: "Tâche lancée" });
    }
  });

  if (!isAdmin) return null;

  const getStatusBadge = (status: string) => {
    switch(status) {
      case "success": return <Badge className="bg-green-500 gap-1"><CheckCircle2 className="h-3 w-3" /> Succès</Badge>;
      case "running": return <Badge className="bg-yellow-500 gap-1"><Loader2 className="h-3 w-3 animate-spin" /> En cours</Badge>;
      case "failed": return <Badge variant="destructive" className="gap-1"><AlertCircle className="h-3 w-3" /> Échec</Badge>;
      default: return <Badge variant="secondary" className="gap-1"><MinusCircle className="h-3 w-3" /> Jamais</Badge>;
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-primary mb-2">Tâches CRON</h1>
        <p className="text-muted-foreground">Surveillance et exécution manuelle des tâches de fond du système.</p>
      </div>

      <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tâche</TableHead>
              <TableHead>Dernier État</TableHead>
              <TableHead>Dernier Run</TableHead>
              <TableHead>Durée</TableHead>
              <TableHead>Prochain Run</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks?.map((t: any) => (
              <TableRow key={t.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="bg-muted p-2 rounded text-muted-foreground"><Clock className="h-4 w-4" /></div>
                    <p className="font-bold">{t.name}</p>
                  </div>
                </TableCell>
                <TableCell>{getStatusBadge(t.lastStatus)}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{t.lastRun ? new Date(t.lastRun).toLocaleString() : '--'}</TableCell>
                <TableCell className="text-sm">{t.duration ? `${t.duration}s` : '--'}</TableCell>
                <TableCell className="text-sm font-medium">{t.nextRun ? new Date(t.nextRun).toLocaleString() : '--'}</TableCell>
                <TableCell className="text-right">
                  <Button 
                    variant="outline" size="sm" className="gap-2" 
                    onClick={() => triggerTask.mutate(t.id)}
                    disabled={t.lastStatus === "running"}
                  >
                    <Play className="h-3 w-3" /> Déclencher
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
