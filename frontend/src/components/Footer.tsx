import { Link } from "wouter";
import { Home } from "lucide-react";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-primary text-primary-foreground mt-auto">
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="bg-white p-1 rounded-lg">
                <Home className="h-5 w-5 text-primary" />
              </div>
              <span className="text-xl font-bold tracking-tight">ImmoScraper CI</span>
            </Link>
            <p className="text-primary-foreground/80 max-w-xs">
              La plateforme de référence immobilière en Côte d'Ivoire. Nous agrégeons et vérifions les annonces pour vous offrir une expérience sécurisée.
            </p>
          </div>
          
          <div>
            <h3 className="font-semibold text-lg mb-4">Liens Utiles</h3>
            <ul className="space-y-2 text-sm text-primary-foreground/70">
              <li><Link href="/annonces" className="hover:text-white transition-colors">Toutes les annonces</Link></li>
              <li><Link href="/annonces/carte" className="hover:text-white transition-colors">Recherche sur carte</Link></li>
              <li><Link href="/comparateur" className="hover:text-white transition-colors">Comparateur</Link></li>
              <li><Link href="/analytics" className="hover:text-white transition-colors">Analyses du marché</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-lg mb-4">Légal</h3>
            <ul className="space-y-2 text-sm text-primary-foreground/70">
              <li><Link href="/legal/mentions" className="hover:text-white transition-colors">Mentions légales</Link></li>
              <li><Link href="/legal/cgu" className="hover:text-white transition-colors">CGU</Link></li>
              <li><Link href="/legal/confidentialite" className="hover:text-white transition-colors">Politique de confidentialité</Link></li>
              <li><Link href="/legal/contact" className="hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-primary-foreground/10 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-primary-foreground/60">
            &copy; {currentYear} ImmoScraper CI. Tous droits réservés.
          </p>
          <div className="flex gap-6 grayscale opacity-60">
            <span className="text-xs">Made for Côte d'Ivoire</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
