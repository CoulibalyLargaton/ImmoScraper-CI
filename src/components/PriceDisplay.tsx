export default function PriceDisplay({ amount, className = "" }: { amount: number | string, className?: string }) {
  const formatted = typeof amount === 'number' 
    ? amount.toLocaleString('fr-FR').replace(/,/g, ' ') 
    : amount;

  return (
    <span className={`font-bold ${className}`}>
      {formatted} <span className="text-[0.8em] font-medium opacity-80 uppercase">FCFA</span>
    </span>
  );
}
