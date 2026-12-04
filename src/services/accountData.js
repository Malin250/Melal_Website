import { clearAccountOrders } from './orderHistory.js';
import { deletePreferredDeliveryLocation } from './deliveryLocation.js';

export async function eraseAccountData(uid) {
  await clearAccountOrders(uid);
  await deletePreferredDeliveryLocation(uid);
}
