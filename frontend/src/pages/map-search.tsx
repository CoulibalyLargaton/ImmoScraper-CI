import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import PriceDisplay from "@/components/PriceDisplay";
import ReliabilityStars from "@/components/ReliabilityStars";
import { Search, Filter, ArrowRight } from "lucide-react";

// Fix Leaflet icons
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const COMMUNES = ["Cocody", "Plateau", "Marcory", "Yopougon", "Treichville", "Abobo", "Adjamé", "Port-Bouet", "Bingerville", "Koumassi", "Grand-Bassam"];
const TYPES = ["Appartement", "Studio", "Villa", "Bureau", "Terrain"];

function RecenterMap({ coords }: { coords: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(coords);
  }, [coords, map]);
  return null;
}

export default function MapSearch() {
  const [filters, setFilters] = useState({
    type: "",
    commune: "",
    priceMin: "",
    priceMax: "",
    reliabilityMin: 0,
    hideSuspicious: false,
  });

  const { data: mapPoints, isLoading } = useQuery({
    queryKey: ["listings-map", filters],
    queryFn: () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value.toString());
      });
      return fetch(`/api/listings/map?${params.toString()}`).then(res => res.json());
    },
  });

  const abidjanCoords: [number, number] = [5.345, -4.008];

  const getTypeColor = (type: string) => {
    switch(type) {
      case "Villa": return "bg-blue-500";
      case "Appartement": return "bg-green-500";
      case "Studio": return "bg-orange-500";
      case "Bureau": return "bg-purple-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <div className="h-[calc(100-64px)] flex flex-col md:flex-row overflow-hidden" style={{ height: 'calc(100vh - 64px)' }}>
      {/* Sidebar */}
      <aside className="w-full md:w-80 border-r bg-white p-6 space-y-6 overflow-y-auto z-10 shadow-lg">
        <div>
          <h2 className="text-xl font-bold text-primary flex items-center gap-2 mb-4">
            <Search className="h-5 w-5" /> Recherche sur carte
          </h2>
          <p className="text-sm text-muted-foreground mb-6">Explorez les biens disponibles par zone géographique.</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Type</label>
            <Select onValueChange={(v) => setFilters(f => ({ ...f, type: v }))}>
              <SelectTrigger><SelectValue placeholder="Tous types" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous types</SelectItem>
                {TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Commune</label>
            <Select onValueChange={(v) => setFilters(f => ({ ...f, commune: v }))}>
              <SelectTrigger><SelectValue placeholder="Toutes communes" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes communes</SelectItem>
                {COMMUNES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Prix Max</label>
            <Input 
              type="number" 
              placeholder="Ex: 500 000" 
              onChange={(e) => setFilters(f => ({ ...f, priceMax: e.target.value }))} 
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4 block">Fiabilité Min</label>
            <Slider 
              min={0} max={5} step={1}
              onValueChange={([v]) => setFilters(f => ({ ...f, reliabilityMin: v }))} 
            />
          </div>

          <div className="flex items-center gap-2 pt-4">
            <Checkbox id="map-suspicious" onCheckedChange={(v) => setFilters(f => ({ ...f, hideSuspicious: !!v }))} />
            <label htmlFor="map-suspicious" className="text-sm font-medium">Masquer suspectes</label>
          </div>
        </div>

        <div className="pt-6 border-t mt-6">
          <div className="text-sm font-semibold mb-2">{mapPoints?.length || 0} biens trouvés</div>
          {isLoading && <div className="text-xs text-muted-foreground animate-pulse">Chargement des données...</div>}
        </div>
      </aside>

      {/* Map */}
      <main className="flex-1 relative">
        <MapContainer center={abidjanCoords} zoom={12} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {mapPoints?.map((p: any) => (
            <Marker key={p.id} position={[p.lat, p.lng]}>
              <Popup className="listing-popup">
                <div className="w-64 p-1">
                  {p.photo && (
                    <img src={p.photo} alt={p.title} className="w-full h-32 object-cover rounded-md mb-3" />
                  )}
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-bold text-primary px-1.5 py-0.5 bg-primary/10 rounded">{p.type}</span>
                    <PriceDisplay amount={p.price} className="text-sm" />
                  </div>
                  <h4 className="font-bold text-base line-clamp-1 mb-2">{p.title}</h4>
                  <div className="mb-4">
                    <ReliabilityStars score={p.reliabilityScore} />
                  </div>
                  <Link href={`/annonces/${p.id}`}>
                    <Button className="w-full h-8 text-xs gap-1">
                      Voir l'annonce <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </main>
    </div>
  );
}
