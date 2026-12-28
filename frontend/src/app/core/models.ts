export interface MenuCategory {
  categoryId: number;
  categoryName: string;
  description: string;
  active: boolean;
}

export interface MenuItem {
  menuItemId: number;
  itemCode: string;
  itemName: string;
  categoryId: number;
  categoryName: string;
  price: number;
  dietaryLabel: string;
  availabilityStatus: string; // AVAILABLE | UNAVAILABLE | SEASONAL
  imageUrl: string;
}

export interface DiningTable {
  tableId: number;
  tableNumber: string;
  seatingCapacity: number;
  sectionName: string;
  tableStatus: string; // ACTIVE | OUT_OF_SERVICE
}

export interface Customer {
  customerId: number;
  customerName: string;
  phone: string;
  email: string;
  notes: string;
}

export type ReservationStatus = 'BOOKED' | 'SEATED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface Reservation {
  reservationId: number;
  reservationCode: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  tableId: number;
  tableNumber: string;
  tableCapacity: number;
  reservationDate: string;
  startTime: string;
  endTime: string;
  guestCount: number;
  status: ReservationStatus;
  specialRequest: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  notificationId: number; type: string; title: string; message: string;
  reservationCode: string; read: boolean; createdAt: string;
}
export interface NotificationsSummary { unread: number; items: NotificationItem[]; }

export interface WaitlistEntry {
  waitlistId: number; customerName: string; phone: string; reservationDate: string;
  startTime: string; guestCount: number; notes: string; status: string; createdAt: string;
}

export interface AppSettings {
  restaurantName: string; openTime: string; closeTime: string; maxDurationMinutes: number;
  themeMode: string; themeAccent: string;
}

export interface TrendPoint {
  date: string; total: number; booked: number; seated: number; completed: number; cancelled: number; noShow: number;
}

export interface AuthUser { username: string; displayName: string; role: 'ADMIN' | 'STAFF'; }
export interface AuthRes extends AuthUser { token: string; }

export interface DashboardSummary {
  date: string;
  totalTables: number;
  activeTables: number;
  outOfServiceTables: number;
  totalReservationsToday: number;
  bookedToday: number;
  seatedToday: number;
  completedToday: number;
  cancelledToday: number;
  noShowToday: number;
  occupiedTables: number;
  freeTablesApprox: number;
  hourly: { hour: string; count: number }[];
  openTime: string;
  closeTime: string;
  restaurantName: string;
}
