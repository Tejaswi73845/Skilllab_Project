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
}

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
}
