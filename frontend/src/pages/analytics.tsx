import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend 
} from "recharts";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { 
  TrendingUp, TrendingDown, Building2, Users, CreditCard, LayoutDashboard 
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const FALLBACK_COMMUNES = ["Cocody", "Plateau", "Marcory", "Yopougon", "Treichville", "Abobo", "Adjamé", "Port-Bouet", "Bingerville", "Koumassi", "Songon", "Grand-Bassam", "Abidjan"];
const FALLBACK_TYPES = ["Appartement", "Studio", "Villa", "Maison", "Terrain", "Bureau", "Commerce", "Immeuble"];
const COLORS = ['#166534', '#ca8a04', '#15803d', '#a16207', '#14532d', '#2563eb', '#7c3aed'];

export default function Analytics() {
  const [period, setPeriod] = useState("30d");
  const [type, setType] = useState("all");
  const [commune, setCommune] = useState("all");

  const apiType = type === "all" ? "" : type;
  const apiCommune = commune === "all" ? "" : commune;

  const { data: availableFilters } = useQuery({
    queryKey: ["available-filters"],
    queryFn: () => fetch("/api/filtres").then(res => res.json()),
  });

  const typesList: string[] = availableFilters?.types?.length ? [...availableFilters.types].sort() : FALLBACK_TYPES;
  const communesList: string[] = availableFilters?.communes?.length ? [...availableFilters.communes].sort() : FALLBACK_COMMUNES;

  const buildParams = () => {
    const params = new URLSearchParams({ period });
    if (apiType) params.set("type", apiType);
    if (apiCommune) params.set("commune", apiCommune);
    return params.toString();
  };

  const { data: marketKpis, isLoading: isLoadingKpis } = useQuery({
    queryKey: ["analytics-market", period, apiType, apiCommune],
    queryFn: () => fetch(`/api/analytics/market?${buildParams()}`).then(res => res.json()),
  });

  const { data: priceTrends } = useQuery({
    queryKey: ["analytics-trends", period, apiType, apiCommune],
    queryFn: () => fetch(`/api/analytics/price-trends?${buildParams()}`).then(res => res.json()),
  });

  const { data: priceByQuartier } = useQuery({
    queryKey: ["analytics-by-quarter", period, apiType, apiCommune],
    queryFn: () => fetch(`/api/analytics/price-by-quarter?${buildParams()}`).then(res => res.json()),
  });

  const { data: typeDistribution } = useQuery({
    queryKey: ["analytics-distribution", period, apiType, apiCommune],
    queryFn: () => fetch(`/api/analytics/type-distribution?${buildParams()}`).then(res => res.json()),
  });

  const { data: topQuartiers } = useQuery({
    queryKey: ["analytics-top-quartiers", period, apiType, apiCommune],
    queryFn: () => fetch(`/api/analytics/top-quartiers?limit=5&${buildParams()}`).then(res => res.json()),
  });

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6" /> Analyses du Marché
          </h1>
          <p className="text-muted-foreground">Données immobilières en temps réel pour Abidjan</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[120px]"><SelectValue placeholder="Période" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7j">7 jours</SelectItem>
              <SelectItem value="30d">30 jours</SelectItem>
              <SelectItem value="90d">90 jours</SelectItem>
              <SelectItem value="12m">12 mois</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-[165px]"><SelectValue placeholder="Type de bien" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous types</SelectItem>
              {typesList.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={commune} onValueChange={setCommune}>
            <SelectTrigger className="w-[180px]"><SelectValue placeholder="Commune" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes communes</SelectItem>
              {communesList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Prix Moyen</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingKpis ? <Skeleton className="h-8 w-3/4" /> : (
              <>
                <div className="text-2xl font-bold">{(marketKpis?.avgPrice || 0).toLocaleString()} <span className="text-sm font-normal">FCFA</span></div>
                {typeof marketKpis?.priceVariation === "number" && (
                  <p className={`text-xs mt-1 flex items-center gap-1 ${marketKpis.priceVariation > 0 ? "text-red-500" : "text-green-500"}`}>
                    {marketKpis.priceVariation > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {Math.abs(marketKpis.priceVariation)}% vs mois dernier
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Annonces Actives</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingKpis ? <Skeleton className="h-8 w-1/2" /> : (
              <div className="text-2xl font-bold">{marketKpis?.activeListings || 0}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Ratio Caution</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingKpis ? <Skeleton className="h-8 w-1/2" /> : (
              <div className="text-2xl font-bold">{marketKpis?.cautionRatio || 0} <span className="text-sm font-normal text-muted-foreground">mois</span></div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-primary text-primary-foreground">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Prix Médian</CardTitle>
            <Building2 className="h-4 w-4 opacity-70" />
          </CardHeader>
          <CardContent>
            {isLoadingKpis ? <Skeleton className="h-8 w-3/4 bg-white/20" /> : (
              <div className="text-2xl font-bold">{(marketKpis?.medianPrice || 0).toLocaleString()} FCFA</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Price Trends */}
        <Card>
          <CardHeader>
            <CardTitle>Tendances des prix</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {priceTrends?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={priceTrends}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" />
                  <YAxis hide />
                  <Tooltip 
                    formatter={(value: any) => [new Intl.NumberFormat('fr-FR').format(value) + " FCFA", "Prix moyen"]}
                  />
                  <Line type="monotone" dataKey="avgPrice" stroke="#166534" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                Aucune donnée de prix disponible pour ces filtres.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Price by Quartier */}
        <Card>
          <CardHeader>
            <CardTitle>Prix par quartier</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {priceByQuartier?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priceByQuartier}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="quartier" />
                  <YAxis hide />
                  <Tooltip 
                    formatter={(value: any) => [new Intl.NumberFormat('fr-FR').format(value) + " FCFA", "Médian"]}
                  />
                  <Bar dataKey="medianPrice" fill="#ca8a04" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                Aucune donnée par zone disponible pour ces filtres.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Type Distribution */}
        <Card className="lg:col-span-1 overflow-hidden">
          <CardHeader>
            <CardTitle>Distribution par type</CardTitle>
          </CardHeader>
          <CardContent className="h-[320px]">
            {typeDistribution?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={typeDistribution.slice(0, 7)}
                    cx="50%"
                    cy="45%"
                    innerRadius={55}
                    outerRadius={78}
                    paddingAngle={4}
                    dataKey="count"
                  >
                    {typeDistribution.slice(0, 7).map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any, name: any) => [`${value} annonces`, name]} />
                  <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                Aucune annonce pour ces filtres.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Quartiers Table */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Quartiers les plus actifs</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Zone / Quartier</TableHead>
                  <TableHead>Commune</TableHead>
                  <TableHead className="text-right">Annonces</TableHead>
                  <TableHead className="text-right">Prix Moyen</TableHead>
                  <TableHead className="text-right">Variation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topQuartiers?.length > 0 ? topQuartiers.map((q: any) => (
                  <TableRow key={q.quartier}>
                    <TableCell className="font-medium">{q.quartier}</TableCell>
                    <TableCell>{q.commune}</TableCell>
                    <TableCell className="text-right">{q.count}</TableCell>
                    <TableCell className="text-right">{q.avgPrice > 0 ? `${q.avgPrice.toLocaleString()} FCFA` : "Prix sur demande"}</TableCell>
                    <TableCell className={`text-right ${typeof q.variation === "number" ? (q.variation > 0 ? "text-red-500" : "text-green-500") : "text-muted-foreground"}`}>
                      {typeof q.variation === "number" ? `${q.variation > 0 ? "+" : ""}${q.variation}%` : "--"}
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                      Aucune donnée pour ces filtres.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
