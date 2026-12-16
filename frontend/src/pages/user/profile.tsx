import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useLocation } from "wouter";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, 
  AlertDialogContent, AlertDialogDescription, 
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { User, ShieldCheck, Bell, Lock, Trash2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Profile() {
  const { user, token, isLoggedIn, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) setLocation("/connexion");
  }, [isLoggedIn, setLocation]);

  const updateProfile = useMutation({
    mutationFn: (data: any) => fetch("/api/users/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      toast({ title: "Profil mis à jour" });
      queryClient.invalidateQueries({ queryKey: ["user"] });
    }
  });

  const deleteAccount = useMutation({
    mutationFn: () => fetch("/api/users/me/delete", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    }),
    onSuccess: () => {
      logout();
      setLocation("/");
      toast({ title: "Compte supprimé", description: "Désolé de vous voir partir." });
    }
  });

  if (!isLoggedIn) return null;

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <h1 className="text-3xl font-bold text-primary mb-10">Paramètres du profil</h1>
      
      <div className="space-y-8">
        {/* Personal Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" /> Informations personnelles
            </CardTitle>
            <CardDescription>Mettez à jour vos coordonnées publiques</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              updateProfile.mutate(Object.fromEntries(fd));
            }} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Prénom</label>
                  <Input name="firstName" defaultValue={user?.firstName} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Nom</label>
                  <Input name="lastName" defaultValue={user?.lastName} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Email</label>
                <Input defaultValue={user?.email} disabled className="bg-muted" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Téléphone</label>
                <Input name="phone" defaultValue={user?.phone || ""} placeholder="+225 00 00 00 00 00" />
              </div>
              <Button type="submit" disabled={updateProfile.isPending}>
                {updateProfile.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sauvegarder les modifications
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" /> Préférences de notifications
            </CardTitle>
            <CardDescription>Choisissez comment et quand vous souhaitez être informé</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">Notifications par email</p>
                <p className="text-sm text-muted-foreground">Recevoir les alertes immo dans votre boîte mail</p>
              </div>
              <Switch defaultChecked={user?.notifEmail || false} onCheckedChange={(v) => updateProfile.mutate({ notifEmail: v })} />
            </div>
            <Separator />
            <div className="space-y-4">
              <p className="font-semibold">Fréquence des rapports</p>
              <Select defaultValue={user?.notifFrequency || "daily"} onValueChange={(v) => updateProfile.mutate({ notifFrequency: v })}>
                <SelectTrigger className="w-full md:w-64">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="instant">Instantané</SelectItem>
                  <SelectItem value="daily">Quotidien</SelectItem>
                  <SelectItem value="weekly">Hebdomadaire</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Security */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" /> Sécurité
            </CardTitle>
            <CardDescription>Changer votre mot de passe pour sécuriser votre compte</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4 max-w-md">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Mot de passe actuel</label>
                <Input type="password" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Nouveau mot de passe</label>
                <Input type="password" />
              </div>
              <Button type="submit" variant="outline">Changer le mot de passe</Button>
            </form>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="border-destructive/20 bg-destructive/5">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Zone de danger
            </CardTitle>
            <CardDescription>Action irréversible. Toutes vos données seront supprimées.</CardDescription>
          </CardHeader>
          <CardContent>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">Supprimer mon compte</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Êtes-vous absolument sûr ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Cette action est irréversible. Cela supprimera définitivement votre compte, 
                    vos favoris, vos alertes et votre historique de recherche.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialogAction onClick={() => deleteAccount.mutate()} className="bg-destructive text-destructive-foreground">
                    Supprimer définitivement
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
