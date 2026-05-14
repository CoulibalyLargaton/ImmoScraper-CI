import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Ban, CheckCircle2, User } from "lucide-react";
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function AdminUsers() {
  const { isAdmin, token } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!isAdmin) setLocation("/");
  }, [isAdmin, setLocation]);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users", q, status, page],
    queryFn: () => fetch(`/api/admin/users?q=${q}&status=${status}&page=${page}`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()),
    enabled: !!token,
  });

  const toggleUserStatus = useMutation({
    mutationFn: ({ id, action }: { id: string, action: string }) => fetch(`/api/admin/users/${id}/${action}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-users"] })
  });

  if (!isAdmin) return null;

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Utilisateurs</h1>
          <p className="text-muted-foreground">Gérer les comptes utilisateurs et les permissions.</p>
        </div>
      </div>

      <div className="bg-white border rounded-2xl p-6 shadow-sm mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Rechercher par nom ou email..." 
              className="pl-10"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-full md:w-48"><SelectValue placeholder="Tous les statuts" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="active">Actif</SelectItem>
              <SelectItem value="banned">Banni</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Utilisateur</TableHead>
              <TableHead>Rôle</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Créé le</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.users?.map((u: any) => (
              <TableRow key={u.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-[10px]">{u.firstName[0]}{u.lastName[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold text-sm">{u.firstName} {u.lastName}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={u.role === "admin" ? "default" : "secondary"} className="uppercase text-[10px]">
                    {u.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={u.status === "active" ? "outline" : "destructive"} className={cn(u.status === "active" && "text-green-600 border-green-200 bg-green-50")}>
                    {u.status === "active" ? "Actif" : "Banni"}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                <TableCell className="text-right">
                  <Button 
                    variant="ghost" size="sm" 
                    className={cn(u.status === "active" ? "text-destructive" : "text-green-600")}
                    onClick={() => toggleUserStatus.mutate({ id: u.id, action: u.status === "active" ? "ban" : "activate" })}
                  >
                    {u.status === "active" ? <><Ban className="h-3 w-3 mr-2" /> Bannir</> : <><CheckCircle2 className="h-3 w-3 mr-2" /> Activer</>}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {data?.pages > 1 && (
        <div className="flex justify-center mt-8 gap-2">
          <Button variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Précédent</Button>
          <Button variant="outline" disabled={page === data.pages} onClick={() => setPage(p => p + 1)}>Suivant</Button>
        </div>
      )}
    </div>
  );
}

import { cn } from "@/lib/utils";
