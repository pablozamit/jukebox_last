import { doc, getDocFromServer, runTransaction, serverTimestamp } from 'firebase/firestore';
import { CATALOG_BY_ID } from '../../shared/socialCatalog.mjs';

// The inventory document doubles as the receipt. Retrying a purchase is free.
export function wardrobeAction(db, uid, action, itemId) {
  const item = CATALOG_BY_ID[itemId];
  if (!uid || item?.catalogVersion !== 2 || !['buy', 'equip'].includes(action)) throw Error('Invalid item');
  const account = doc(db, 'users', uid);
  const profile = doc(db, 'socialUsers', uid);
  const receipt = doc(profile, 'inventory', itemId);
  const presence = doc(db, 'rooms', 'catrina', 'presence', uid);
  return runTransaction(db, async tx => {
    const owned = (await tx.get(receipt)).exists();
    if (action === 'buy') {
      const points = (await tx.get(account)).data()?.points ?? 0;
      if (owned) return { points };
      if (!Number.isSafeInteger(points) || points < item.price) throw Error('Insufficient points');
      tx.update(account, { points: points - item.price, lastWardrobeItem: itemId });
      tx.set(receipt, { itemId, source: 'shop', price: item.price, grantedAt: serverTimestamp() });
      return { points: points - item.price };
    }
    if (!owned) throw Error('Item not owned');
    const visible = (await tx.get(presence)).exists();
    const update = { ['equipped.' + item.category]: itemId };
    tx.update(profile, update);
    if (visible) tx.update(presence, update);
    return { itemId };
  }).catch(async error => {
    // Two tabs may race. The loser can be rejected by the create-only receipt rule.
    if (action !== 'buy' || error.code !== 'permission-denied' || !(await getDocFromServer(receipt)).exists()) throw error;
    return { points: (await getDocFromServer(account)).data().points };
  });
}
