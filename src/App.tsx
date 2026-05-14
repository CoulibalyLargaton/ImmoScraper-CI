import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// Pages
import Home from "@/pages/home";
import Search from "@/pages/search";
import MapSearch from "@/pages/map-search";
import ListingDetail from "@/pages/listing-detail";
import Compare from "@/pages/compare";
import Analytics from "@/pages/analytics";
import Login from "@/pages/auth/login";
import Register from "@/pages/auth/register";
import ForgotPassword from "@/pages/auth/forgot-password";
import Dashboard from "@/pages/user/dashboard";
import Favorites from "@/pages/user/favorites";
import Alerts from "@/pages/user/alerts";
import History from "@/pages/user/history";
import Profile from "@/pages/user/profile";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminSources from "@/pages/admin/sources";
import AdminTasks from "@/pages/admin/tasks";
import AdminModeration from "@/pages/admin/moderation";
import AdminUsers from "@/pages/admin/users";
import AdminStats from "@/pages/admin/statistics";
import MentionsLegales from "@/pages/legal/mentions";
import CGU from "@/pages/legal/cgu";
import Confidentialite from "@/pages/legal/confidentialite";
import Contact from "@/pages/legal/contact";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/annonces" component={Search} />
      <Route path="/annonces/carte" component={MapSearch} />
      <Route path="/annonces/:id" component={ListingDetail} />
      <Route path="/comparateur" component={Compare} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/connexion" component={Login} />
      <Route path="/inscription" component={Register} />
      <Route path="/mot-de-passe-oublie" component={ForgotPassword} />
      
      {/* User space */}
      <Route path="/mon-espace" component={Dashboard} />
      <Route path="/mon-espace/favoris" component={Favorites} />
      <Route path="/mon-espace/alertes" component={Alerts} />
      <Route path="/mon-espace/historique" component={History} />
      <Route path="/mon-espace/profil" component={Profile} />

      {/* Admin space */}
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/sources" component={AdminSources} />
      <Route path="/admin/taches" component={AdminTasks} />
      <Route path="/admin/moderation" component={AdminModeration} />
      <Route path="/admin/utilisateurs" component={AdminUsers} />
      <Route path="/admin/statistiques" component={AdminStats} />

      {/* Legal space */}
      <Route path="/legal/mentions" component={MentionsLegales} />
      <Route path="/legal/cgu" component={CGU} />
      <Route path="/legal/confidentialite" component={Confidentialite} />
      <Route path="/legal/contact" component={Contact} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <div className="min-h-screen flex flex-col">
              <Navbar />
              <main className="flex-1">
                <Router />
              </main>
              <Footer />
            </div>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
