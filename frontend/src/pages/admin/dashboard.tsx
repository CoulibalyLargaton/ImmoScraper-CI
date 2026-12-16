import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/AuthContext";
import { useLocation, Link } from "wouter";
import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Building2, Users, AlertCircle, Bell, 
  BarChart3, Globe, ShieldCheck, ArrowRight 
} from "lucide-react";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function AdminDashboard() {
  const { isAdmin, token } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isAdmin) setLocation("/");
  }, [isAdmin, setLocation]);

  const { data: stats } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => fetch("/api/admin/dashboard", {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()),
    enabled: !!token,
  });

  if (!isAdmin) return null;

  const kpis = [
    { label: "Annonces totales", value: stats?.totalListings || 0, icon: Building2, color: "text-blue-600" },
    { label: "Annonces actives", value: stats?.activeListings || 0, icon: Globe, color: "text-green-600" },
    { label: "Modération en attente", value: stats?.pendingModeration || 0, icon: AlertCircle, color: "text-orange-600" },
    { label: "Utilisateurs total", value: stats?.totalUsers || 0, icon: Users, color: "text-purple-600" },
    { label: "Alertes actives", value: stats?.activeAlerts || 0, icon: Bell, color: "text-pink-600" },
  ];

  const adminLinks = [
    { label: "Modération", href: "/admin/moderation", desc: "Gérer le contenu signalé", icon: AlertCircle },
    { label: "Sources", href: "/admin/sources", desc: "Gérer les scrapers", icon: Globe },
    { label: "Utilisateurs", href: "/admin/utilisateurs", desc: "Gérer les comptes", icon: Users },
    { label: "Statistiques", href: "/admin/statistiques", desc: "Analyses avancées", icon: BarChart3 },
  ];

  return (
    <div className="container mx-auto px-4 py-12 space-y-10">
      <div>
        <h1 className="text-3xl font-bold text-primary mb-2">Panel d'administration</h1>
        <p className="text-muted-foreground">Vue d'ensemble et gestion de la plateforme.</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <kpi.icon className={cn("h-5 w-5 mb-4", kpi.color)} />
              <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">{kpi.label}</p>
              <h3 className="text-2xl font-bold mt-1">{kpi.value}</h3>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Navigation Cards */}
        <div className="lg:col-span-1 space-y-4">
          <h2 className="text-xl font-bold">Gestion</h2>
          {adminLinks.map((link, i) => (
            <Link key={i} href={link.href}>
              <Card className="cursor-pointer hover:border-primary transition-all group mb-4">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="bg-primary/5 p-2 rounded-lg text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                      <link.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold">{link.label}</p>
                      <p className="text-xs text-muted-foreground">{link.desc}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Scraping Status */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>État du Scraping</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Source</TableHead>
                  <TableHead>État</TableHead>
                  <TableHead>Dernier run</TableHead>
                  <TableHead className="text-right">Collectés</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats?.scrapingStatus?.map((s: any) => (
                  <TableRow key={s.name}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell>
                      <Badge variant={s.status === "active" ? "default" : "secondary"}>
                        {s.status === "active" ? "En ligne" : "Hors ligne"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(s.lastRun).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-bold">{s.totalCollected}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { cn } from "@/lib/utils";
