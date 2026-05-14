import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, BarChart, Bar 
} from "recharts";
import { 
  Users, MousePointer2, Search, Target, 
  MapPin, Building2, TrendingUp 
} from "lucide-react";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";

export default function AdminStatistics() {
  const { isAdmin, token } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isAdmin) setLocation("/");
  }, [isAdmin, setLocation]);

  const { data: stats } = useQuery({
    queryKey: ["admin-statistics"],
    queryFn: () => fetch("/api/admin/statistics", {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()),
    enabled: !!token,
  });

  if (!isAdmin) return null;

  const kpis = [
    { label: "Visiteurs uniques", value: stats?.uniqueVisitors || 0, icon: Users, trend: "+12%" },
    { label: "Vues de pages", value: stats?.pageViews || 0, icon: MousePointer2, trend: "+5%" },
    { label: "Recherches effectuées", value: stats?.searchesCount || 0, icon: Search, trend: "+18%" },
    { label: "Taux de conversion", value: `${stats?.conversionRate || 0}%`, icon: Target, trend: "-2%" },
  ];

  return (
    <div className="container mx-auto px-4 py-12 space-y-10">
      <div>
        <h1 className="text-3xl font-bold text-primary mb-2">Statistiques Globales</h1>
        <p className="text-muted-foreground">Performance et engagement de la plateforme sur 30 jours.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((kpi, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-primary/5 p-2 rounded-lg text-primary"><kpi.icon className="h-5 w-5" /></div>
                <Badge className={cn("text-[10px]", kpi.trend.startsWith("+") ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>
                  {kpi.trend}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">{kpi.label}</p>
              <h3 className="text-3xl font-bold mt-1">{kpi.value}</h3>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" /> Trafic des 30 derniers jours
          </CardTitle>
        </CardHeader>
        <CardContent className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={stats?.trafficData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" />
              <YAxis hide />
              <Tooltip />
              <Line type="monotone" dataKey="visits" stroke="#166534" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="views" stroke="#ca8a04" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-primary" /> Top Quartiers</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quartier</TableHead>
                  <TableHead className="text-right">Annonces</TableHead>
                  <TableHead className="text-right">Vues</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats?.topQuartiers?.map((q: any) => (
                  <TableRow key={q.name}>
                    <TableCell className="font-medium">{q.name}</TableCell>
                    <TableCell className="text-right">{q.listings}</TableCell>
                    <TableCell className="text-right font-bold">{q.views}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5 text-primary" /> Engagement par Type</CardTitle></CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.engagementByType}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="type" />
                <YAxis hide />
                <Tooltip />
                <Bar dataKey="searches" fill="#166534" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
