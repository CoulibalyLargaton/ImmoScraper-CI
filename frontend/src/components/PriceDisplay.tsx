export default function PriceDisplay({ amount, className = "" }: { amount: number | string | null | undefined, className?: string }) {
  const numeric = typeof amount === "number" ? amount : Number(amount);
  if (!amount || (!Number.isNaN(numeric) && numeric <= 0)) {
    return (
      <span className={`font-semibold text-muted-foreground ${className}`}>
        Prix sur demande
      </span>
    );
  }

  const formatted = typeof amount === 'number' 
    ? amount.toLocaleString('fr-FR').replace(/,/g, ' ') 
    : amount;

  return (
    <span className={`font-bold ${className}`}>
      {formatted} <span className="text-[0.8em] font-medium opacity-80 uppercase">FCFA</span>
    </span>
  );
}
