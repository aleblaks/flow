// ============================================================
// constants/categories.ts
// Lista delle categorie predefinite dell'app.
// Ogni categoria ha:
//   - id: identificatore unico
//   - name: nome visualizzato
//   - icon: SF Symbol name (iOS)
//   - androidIcon: Material Icon name (Android fallback)
//   - color: colore associato
//   - parentId: se è una sotto-categoria, l'id del genitore
// ============================================================

export interface Category {
  id: string;
  name: string;
  icon: string;           // SF Symbols (iOS)
  androidIcon: string;    // Material Icons (Android)
  color: string;
  parentId?: string;      // Se presente = sotto-categoria
  isCustom?: boolean;     // true = aggiunta dall'utente
}

export const DEFAULT_CATEGORIES: Category[] = [
  // ---- Categorie principali ----
  { id: 'casa', name: 'Casa', icon: 'house.fill', androidIcon: 'home', color: '#F5A623' },
  { id: 'cibo', name: 'Alimentari', icon: 'cart.fill', androidIcon: 'shopping-cart', color: '#FF6B6B' },
  { id: 'trasporto', name: 'Trasporto', icon: 'car.fill', androidIcon: 'directions-car', color: '#45B7D1' },
  { id: 'salute', name: 'Salute', icon: 'cross.case.fill', androidIcon: 'local-hospital', color: '#4ECDC4' },
  { id: 'divertimento', name: 'Divertimento', icon: 'gamecontroller.fill', androidIcon: 'sports-esports', color: '#96CEB4' },
  { id: 'abbigliamento', name: 'Abbigliamento', icon: 'tshirt.fill', androidIcon: 'checkroom', color: '#DDA0DD' },
  { id: 'ristorante', name: 'Ristoranti', icon: 'fork.knife', androidIcon: 'restaurant', color: '#FFB347' },
  { id: 'viaggi', name: 'Viaggi', icon: 'airplane', androidIcon: 'flight', color: '#87CEEB' },
  { id: 'tech', name: 'Tecnologia', icon: 'laptopcomputer', androidIcon: 'laptop', color: '#B0C4DE' },
  { id: 'istruzione', name: 'Istruzione', icon: 'book.fill', androidIcon: 'menu-book', color: '#DEB887' },
  { id: 'sport', name: 'Sport', icon: 'figure.run', androidIcon: 'fitness-center', color: '#98FB98' },
  { id: 'abbonamenti', name: 'Abbonamenti', icon: 'repeat.circle.fill', androidIcon: 'autorenew', color: '#FF69B4' },
  { id: 'altro', name: 'Altro', icon: 'ellipsis.circle.fill', androidIcon: 'more-horiz', color: '#8E8E93' },

  // ---- Entrate ----
  { id: 'stipendio', name: 'Stipendio', icon: 'banknote.fill', androidIcon: 'payments', color: '#30D158' },
  { id: 'freelance', name: 'Freelance', icon: 'briefcase.fill', androidIcon: 'work', color: '#34C759' },
  { id: 'investimenti', name: 'Investimenti', icon: 'chart.line.uptrend.xyaxis', androidIcon: 'trending-up', color: '#32D74B' },
  { id: 'regalo', name: 'Regalo', icon: 'gift.fill', androidIcon: 'card-giftcard', color: '#30D158' },
  { id: 'altro_entrata', name: 'Altro reddito', icon: 'plus.circle.fill', androidIcon: 'add-circle', color: '#00C7BE' },

  // ---- Sotto-categorie Casa ----
  { id: 'affitto', name: 'Affitto', icon: 'key.fill', androidIcon: 'key', color: '#F5A623', parentId: 'casa' },
  { id: 'bollette', name: 'Bollette', icon: 'bolt.fill', androidIcon: 'electric-bolt', color: '#FFB347', parentId: 'casa' },
  { id: 'spesa_casa', name: 'Spesa casa', icon: 'house.and.flag.fill', androidIcon: 'home-repair-service', color: '#F0E68C', parentId: 'casa' },

  // ---- Sotto-categorie Trasporto ----
  { id: 'carsharing', name: 'Carsharing', icon: 'car.2.fill', androidIcon: 'car-rental', color: '#45B7D1', parentId: 'trasporto' },
  { id: 'taxi', name: 'Taxi', icon: 'car.fill', androidIcon: 'local-taxi', color: '#4FC3F7', parentId: 'trasporto' },
  { id: 'mezzi_pubblici', name: 'Trasporto pubblico', icon: 'bus.fill', androidIcon: 'directions-bus', color: '#29B6F6', parentId: 'trasporto' },
];
