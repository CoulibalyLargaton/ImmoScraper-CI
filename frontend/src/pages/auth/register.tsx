import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Home, User, Mail, Lock, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Register() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const firstName = formData.get("firstName") as string;
    const lastName = formData.get("lastName") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Erreur lors de l'inscription");
      }

      login(data.token, data.user);
      toast({ title: "Bienvenue !", description: "Votre compte a été créé avec succès." });
      setLocation("/mon-espace");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-accent/20 px-4 py-12">
      <Card className="w-full max-w-lg shadow-2xl border-primary/10">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto bg-primary w-12 h-12 rounded-xl flex items-center justify-center mb-2">
            <Home className="text-white h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-bold text-primary tracking-tight">Rejoignez ImmoScraper CI</CardTitle>
          <CardDescription>Trouvez votre logement plus facilement et en toute sécurité</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-destructive/10 text-destructive p-3 rounded-md text-sm flex items-center gap-2 border border-destructive/20">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Prénom</label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input name="firstName" placeholder="Jean" className="pl-10" required />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Nom</label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input name="lastName" placeholder="Dupont" className="pl-10" required />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input name="email" type="email" placeholder="votre@email.com" className="pl-10" required />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold">Mot de passe</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input name="password" type="password" placeholder="Min. 8 caractères" className="pl-10" required />
              </div>
            </div>

            <div className="flex items-start space-x-2 py-2">
              <Checkbox id="terms" required />
              <label htmlFor="terms" className="text-xs text-muted-foreground leading-tight">
                J'accepte les <Link href="/legal/cgu" className="text-primary hover:underline">Conditions Générales d'Utilisation</Link> et la <Link href="/legal/confidentialite" className="text-primary hover:underline">Politique de Confidentialité</Link>.
              </label>
            </div>

            <Button type="submit" className="w-full h-11 text-lg font-bold" disabled={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : "Créer mon compte"}
            </Button>
          </form>

          <div className="mt-8 text-center text-sm">
            <span className="text-muted-foreground">Vous avez déjà un compte ?</span>{" "}
            <Link href="/connexion" className="text-primary font-bold hover:underline">Connectez-vous</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
