const item = (id, category, es, en, color, style, price = 0, achievement = null) => ({
  id, category, label: { es, en }, color, style, price, achievement,
  source: achievement ? 'achievement' : price ? 'shop' : 'starter', active: true,
});

const look = (style, es, en, color, price, trim, trousers, footwear) => ({
  ...item('look-' + style, 'top', es, en, color, style, price),
  catalogVersion: 2, trim, trousers, footwear,
});
const gear = (style, es, en, color, price) => ({
  ...item('gear-' + style, 'accessory', es, en, color, style, price), catalogVersion: 2,
});

const dress = (style, es, en, color, price, trim, trousers, footwear, cut) => ({
  ...look(style, es, en, color, price, trim, trousers, footwear), cut, collection: 'divas',
});
const finery = (...args) => ({ ...gear(...args), collection: 'divas' });

export const SOCIAL_CATALOG = Object.freeze([
  item('tee-cream', 'top', 'Camiseta crema', 'Cream tee', '#e9dec5', 'tee'),
  item('tee-teal', 'top', 'Camiseta petróleo', 'Teal tee', '#276d70', 'tee'),
  item('jeans', 'bottom', 'Vaqueros', 'Jeans', '#3c526a', 'jeans'),
  item('sneakers', 'shoes', 'Zapatillas', 'Sneakers', '#ece5d5', 'sneakers'),
  item('hair-short', 'hair', 'Pelo corto', 'Short hair', '#38261e', 'short'),
  item('hair-mid', 'hair', 'Media melena', 'Medium hair', '#67442c', 'mid'),
  item('hair-none', 'hair', 'Sin pelo', 'No hair', '#bf9471', 'none'),
  item('skin-light', 'skin', 'Piel clara', 'Light skin', '#edc29d', 'tone'),
  item('skin-tan', 'skin', 'Piel tostada', 'Tan skin', '#c98f68', 'tone'),
  item('skin-deep', 'skin', 'Piel oscura', 'Deep skin', '#754633', 'tone'),
  item('face-natural', 'face', 'Rostro natural', 'Natural face', '#30221d', 'natural'),
  item('face-freckles', 'face', 'Pecas', 'Freckles', '#30221d', 'freckles'),
  item('hair-bob', 'hair', 'Corte bob', 'Bob cut', '#4a3027', 'bob'),
  item('tee-amber', 'top', 'Camiseta ámbar', 'Amber tee', '#d89839', 'tee', 50),
  item('hair-curly', 'hair', 'Rizos', 'Curls', '#2f201b', 'curly', 50),
  item('hair-ponytail', 'hair', 'Coleta', 'Ponytail', '#483024', 'ponytail', 50),
  item('hair-bun', 'hair', 'Moño', 'Bun', '#51382b', 'bun', 50),
  item('hair-mohawk', 'hair', 'Cresta', 'Mohawk', '#3a2623', 'mohawk', 100),
  item('face-moustache', 'face', 'Bigote', 'Moustache', '#493125', 'moustache', 50),
  item('tee-stripe', 'top', 'Camiseta a rayas', 'Striped tee', '#d45d4f', 'stripe', 50),
  item('hoodie-night', 'top', 'Sudadera noche', 'Night hoodie', '#474259', 'hoodie', 100),
  item('shorts-summer', 'bottom', 'Pantalón corto', 'Summer shorts', '#bd754c', 'shorts', 50),
  item('skirt-olive', 'bottom', 'Falda oliva', 'Olive skirt', '#66774c', 'skirt', 100),
  item('earrings-gold', 'accessory', 'Aros dorados', 'Gold hoops', '#dfb957', 'earrings', 50),
  item('scarf-red', 'accessory', 'Pañuelo rojo', 'Red scarf', '#a63f43', 'scarf', 100),
  item('jacket-denim', 'top', 'Chaqueta vaquera', 'Denim jacket', '#537da1', 'jacket', 100),
  item('boots', 'shoes', 'Botas', 'Boots', '#4e3525', 'boots', 100),
  item('jacket-dj', 'top', 'Chaqueta de DJ', 'DJ jacket', '#9d4b6b', 'jacket', 200),
  item('cap', 'accessory', 'Gorra', 'Cap', '#305e59', 'cap', 200),
  item('bracelet-music', 'accessory', 'Pulsera musical', 'Music bracelet', '#cfa34d', 'bracelet', 0, 'first_vote'),
  item('tee-stage', 'top', 'Camiseta del escenario', 'Stage tee', '#8e4141', 'star', 0, 'protagonist'),
  item('jacket-hits', 'top', 'Chaqueta de éxitos', 'Hitmaker jacket', '#cfac57', 'jacket', 0, 'hitmaker'),
  item('glasses-star', 'accessory', 'Gafas de estrella', 'Star glasses', '#debd63', 'glasses', 0, 'influencer'),
  item('hair-streak', 'hair', 'Mechón de color', 'Colour streak', '#a84f75', 'streak', 0, 'streak'),
  item('tee-catrina', 'top', 'Camiseta La Catrina', 'La Catrina tee', '#335f51', 'star', 0, 'loyal'),
  item('cap-sunrise', 'accessory', 'Gorra amanecer', 'Sunrise cap', '#d4884e', 'cap', 0, 'early_bird'),
  item('moon', 'accessory', 'Luna', 'Moon', '#b7afdc', 'moon', 0, 'night_owl'),
  // Coordinated outfits keep any separately chosen trousers and shoes.
  look('mariner', 'Marinero', 'Sailor', '#173664', 30, '#ff6347', '#eee2bf', '#ae3737'),
  look('bowling', 'Bolos retro', 'Bowling club', '#41bfaa', 60, '#fff0bd', '#243346', '#fff0bd'),
  look('bolt', 'Alto voltaje', 'High voltage', '#872647', 90, '#ffda59', '#272037', '#f7af35'),
  look('eight', 'Bola 8', 'Eight ball', '#187759', 125, '#ffda88', '#181d24', '#fcf2d9'),
  look('sunset', 'Atardecer synth', 'Synth sunset', '#3a2363', 175, '#ff5382', '#291e4c', '#26dfec'),
  look('rider', 'Motorista', 'Road rebel', '#242431', 225, '#e34b38', '#363948', '#a93028'),
  look('bones', 'Esqueleto', 'Skeleton', '#161829', 300, '#dcffce', '#222137', '#dcffce'),
  look('blaze', 'Llamas', 'Wildfire', '#381733', 400, '#ff6b22', '#251927', '#ffa11f'),
  look('charro', 'Mariachi', 'Mariachi', '#12282e', 550, '#ffcf62', '#13272c', '#b43340'),
  look('encore', 'Disco de oro', 'Gold record', '#d09021', 700, '#fff3a8', '#351b3d', '#ffed81'),
  gear('bandana', 'Bandana rock', 'Rock bandana', '#db3946', 20),
  gear('shades', 'Gafas turquesa', 'Turquoise shades', '#40e3dd', 45),
  gear('beanie', 'Gorro de lana', 'Knit beanie', '#f39b31', 75),
  gear('western', 'Sombrero vaquero', 'Cowboy hat', '#bc7240', 110),
  gear('phones', 'Cascos de DJ', 'DJ headphones', '#4ee0bf', 150),
  gear('roses', 'Diadema de rosas', 'Rose garland', '#fa476c', 200),
  gear('visor', 'Visor láser', 'Laser visor', '#fe57c8', 250),
  gear('topper', 'Chistera', 'Top hat', '#63468e', 350),
  gear('horns', 'Cuernos de diablo', 'Devil horns', '#ff4632', 450),
  gear('crown', 'Corona de DJ', 'DJ crown', '#ffc742', 750),
  dress('daisy', 'Vestido de margaritas', 'Daisy dress', '#3379bc', 35, '#ffdc69', '#387fce', '#fff1be', 'flare'),
  dress('swing', 'Vestido rockabilly', 'Rockabilly dress', '#c8173e', 70, '#fff3df', '#c8173e', '#301a2e', 'flare'),
  dress('punk', 'Falda punk', 'Punk plaid', '#211e2c', 115, '#ff567c', '#bf2345', '#221e2a', 'pleats'),
  dress('ballet', 'Bailarina', 'Ballerina', '#9c70d0', 145, '#fcd4fc', '#be91ef', '#e3bdf9', 'tutu'),
  dress('rodeo', 'Vaquera western', 'Rodeo denim', '#40769a', 190, '#ff91be', '#223856', '#b86a42', 'jacket'),
  dress('mirror', 'Mono de lentejuelas', 'Disco jumpsuit', '#525384', 245, '#9ef8ff', '#50588a', '#d2fbff', 'flares'),
  dress('goth', 'Dama gótica', 'Gothic lace', '#201c30', 325, '#bc85ff', '#261c39', '#170f29', 'lace'),
  dress('rumba', 'Vestido de rumba', 'Rumba dress', '#01847e', 420, '#ffb444', '#009990', '#f34a43', 'ruffles'),
  dress('nova', 'Noche estrellada', 'Starry night', '#2c286e', 590, '#ffe2a0', '#323289', '#ffd69a', 'gown'),
  dress('reina', 'Reina Catrina', 'Catrina queen', '#201429', 800, '#ffb931', '#281733', '#cf2351', 'fiesta'),
  finery('ribbon', 'Lazo cereza', 'Cherry bow', '#ff3153', 15),
  finery('hearts', 'Gafas de corazón', 'Heart shades', '#ff497d', 40),
  finery('kitty', 'Orejas de gata', 'Cat ears', '#f97ebc', 65),
  finery('pearls', 'Diadema de perlas', 'Pearl headband', '#fff5db', 95),
  finery('cowgirl', 'Sombrero rosa', 'Pink cowgirl hat', '#ff65ad', 135),
  finery('buns', 'Moñitos de neón', 'Neon space buns', '#53f3ef', 180),
  finery('fascinator', 'Tocado burdeos', 'Burgundy fascinator', '#a42051', 235),
  finery('hibiscus', 'Flor de flamenca', 'Flamenco flower', '#ff463f', 285),
  finery('luna', 'Tiara lunar', 'Moon tiara', '#ffdc75', 390),
  finery('calaca', 'Pamela Catrina', 'Catrina hat', '#ea2263', 650),
]);
export const CATALOG_BY_ID = Object.fromEntries(SOCIAL_CATALOG.map(entry => [entry.id, entry]));
export const STARTER_IDS = SOCIAL_CATALOG.filter(entry => entry.source === 'starter').map(entry => entry.id);
export const DEFAULT_EQUIPPED = Object.freeze({ hair: 'hair-short', skin: 'skin-tan', face: 'face-natural', top: 'tee-cream', bottom: 'jeans', shoes: 'sneakers', accessory: null });
export const CATEGORIES = Object.freeze(['skin', 'face', 'hair', 'top', 'bottom', 'shoes', 'accessory']);
export const ACHIEVEMENT_IDS = Object.freeze(['first_vote', 'protagonist', 'hitmaker', 'influencer', 'streak', 'loyal', 'early_bird', 'night_owl']);
export const SOCIAL_ZONES = Object.freeze([
  { id: 'terrace', label: { es: 'Terraza', en: 'Terrace' }, anchor: [0, 0, -4] },
  { id: 'entrance', label: { es: 'Entrada', en: 'Entrance' }, anchor: [0, 0, 1] },
  { id: 'bar', label: { es: 'Barra', en: 'Bar' }, anchor: [-0.5, 0, 10] },
  { id: 'pool', label: { es: 'Billar', en: 'Pool' }, anchor: [0, 0, 5] },
  { id: 'foosball', label: { es: 'Futbolín', en: 'Foosball' }, anchor: [-0.5, 0, 3] },
  { id: 'tables', label: { es: 'Mesas', en: 'Tables' }, anchor: [0.6, 0, 15] },
]);
export const INVITATION_TYPES = Object.freeze(['drink', 'pool', 'foosball']);
export const INVITATION_TTL_MS = 300000;
export const HEARTBEAT_MS = 60000;
export function visibleCount(buckets = {}, now = Date.now()) {
  return Object.entries(buckets).reduce((sum, [expiry, count]) => sum + (Number(expiry) > now ? Math.max(0, Number(count) || 0) : 0), 0);
}
