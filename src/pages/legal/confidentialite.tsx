export default function Confidentialite() {
  return (
    <div className="container mx-auto px-4 py-20 max-w-4xl prose prose-slate">
      <h1 className="text-3xl font-bold text-primary mb-8">Politique de Confidentialité</h1>
      
      <section className="mb-8">
        <h2 className="text-xl font-bold mb-4">1. Collecte des données</h2>
        <p>Nous collectons les informations que vous nous fournissez lors de la création de votre compte (nom, email, téléphone) ainsi que vos préférences de recherche.</p>
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-bold mb-4">2. Utilisation des données</h2>
        <p>Vos données sont utilisées pour vous fournir nos services, notamment l'envoi d'alertes personnalisées et l'amélioration de votre expérience utilisateur.</p>
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-bold mb-4">3. Vos droits</h2>
        <p>Conformément à la loi ivoirienne sur la protection des données personnelles, vous disposez d'un droit d'accès, de rectification et de suppression de vos données depuis votre espace profil.</p>
      </section>
    </div>
  );
}
