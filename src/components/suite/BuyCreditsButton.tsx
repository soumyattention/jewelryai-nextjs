'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '../ui/button';

interface BuyCreditsButtonProps {
  productId: string;
}

export function BuyCreditsButton({ productId }: BuyCreditsButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/suite/dodo/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      const data = await res.json();
      if (data.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error('Checkout error:', error);
      setLoading(false);
    }
  };

  return (
    <Button variant="suite" size="sm" onClick={handleClick} disabled={loading} className="w-full">
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buy'}
    </Button>
  );
}
