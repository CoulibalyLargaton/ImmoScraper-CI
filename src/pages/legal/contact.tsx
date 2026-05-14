import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Contact() {
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({ title: "Message envoyé", description: "Notre équipe vous répondra dans les plus brefs délais." });
    (e.target as HTMLFormElement).reset();
  };

  return (
    <div className="container mx-auto px-4 py-20 max-w-6xl">
      <div className="text-center mb-16">
        <h1 className="text-4xl font-bold text-primary mb-4">Contactez-nous</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">Une question, un partenariat ou un problème technique ? Notre équipe est à votre écoute.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-1 space-y-8">
          <Card className="border-none shadow-sm bg-accent/30">
            <CardContent className="p-8 space-y-8">
              <div className="flex gap-4">
                <div className="bg-primary p-3 rounded-xl text-white h-fit"><Mail className="h-6 w-6" /></div>
                <div>
                  <h3 className="font-bold text-lg">Email</h3>
                  <p className="text-muted-foreground">contact@immoscraper.ci</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="bg-primary p-3 rounded-xl text-white h-fit"><Phone className="h-6 w-6" /></div>
                <div>
                  <h3 className="font-bold text-lg">Téléphone</h3>
                  <p className="text-muted-foreground">+225 27 22 00 00 00</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="bg-primary p-3 rounded-xl text-white h-fit"><MapPin className="h-6 w-6" /></div>
                <div>
                  <h3 className="font-bold text-lg">Bureau</h3>
                  <p className="text-muted-foreground">Plateau, Avenue Houdaille<br />Abidjan, Côte d'Ivoire</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Nom complet</label>
                <Input placeholder="Votre nom" required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Email</label>
                <Input type="email" placeholder="votre@email.com" required />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold">Sujet</label>
              <Input placeholder="De quoi souhaitez-vous parler ?" required />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold">Message</label>
              <Textarea placeholder="Votre message..." className="min-h-[200px]" required />
            </div>
            <Button type="submit" size="lg" className="w-full md:w-auto px-12 gap-2 h-12 font-bold">
              <Send className="h-4 w-4" /> Envoyer le message
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
