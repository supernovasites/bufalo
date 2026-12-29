// Render prices from the same saved configuration used by the puzzle rewards.
// Coupon codes remain inside the reward revealed after completing the puzzle.
export function renderChallengeProductOffers(html, discounts) {
  const money = value => value.toLocaleString('pt-BR', {style:'currency',currency:'BRL'});
  return html.replace(/<article\b[^>]*\bdata-offer-challenge="(boasfestas|tote|nag|outdoor|mestre|mochila)"[^>]*>[\s\S]*?<\/article>/g, (card,id) => {
    const discount = discounts[id] ?? (id === 'boasfestas' ? 0 : 20);
    const base = Number(card.match(/\bdata-base-price="([^"]+)"/)?.[1]);
    if (!Number.isInteger(discount) || discount < 1 || discount > 100 || !Number.isFinite(base) || base <= 0) return card;
    const price = Math.round(base * (100-discount)) / 100;
    return card
      .replace(/\bdata-discount="[^"]*"/,`data-discount="${discount}"`)
      .replace(/<p class="price">[^<]*<\/p>/,`<p class="price">${money(price)}</p>`)
      .replace(/<p class="model-coupon-note">[\s\S]*?<\/p>/,`<p class="model-coupon-note">Preço com ${discount}% de desconto ao concluir o desafio.</p>`)
      .replace(/(<a\b[^>]*\bdata-product-challenge="[^"]*"[^>]*>)[\s\S]*?(<\/a>)/,`$1Desbloquear ${discount}% no desafio$2`);
  });
}
