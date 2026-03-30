import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  numeric,
  boolean,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const roomStatusEnum = pgEnum("room_status", [
  "available",
  "occupied",
  "maintenance",
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "checked_in",
  "checked_out",
  "cancelled",
]);

export const carStatusEnum = pgEnum("car_status", [
  "available",
  "rented",
  "maintenance",
]);

export const rentalStatusEnum = pgEnum("rental_status", [
  "pending",
  "active",
  "completed",
  "cancelled",
]);

export const spaStatusEnum = pgEnum("spa_status", [
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
  "no_show",
]);

export const tableResStatusEnum = pgEnum("table_res_status", [
  "pending",
  "confirmed",
  "seated",
  "completed",
  "cancelled",
]);

export const staffRoleEnum = pgEnum("staff_role", [
  "admin",
  "manager",
  "staff",
  "finance",
]);

export const taskStatusEnum = pgEnum("task_status", [
  "todo",
  "in_progress",
  "review",
  "done",
]);

export const taskPriorityEnum = pgEnum("task_priority", [
  "low",
  "medium",
  "high",
  "urgent",
]);

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "draft",
  "sent",
  "paid",
  "overdue",
  "void",
]);

export const transactionTypeEnum = pgEnum("transaction_type", [
  "payment",
  "refund",
  "adjustment",
  "deposit",
]);

export const eventBookingStatusEnum = pgEnum("event_booking_status", [
  "pending",
  "confirmed",
  "attended",
  "cancelled",
]);

export const rooms = pgTable(
  "rooms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    number: text("number").notNull(),
    floor: integer("floor").notNull().default(1),
    type: text("type").notNull(),
    pricePerNight: numeric("price_per_night", { precision: 10, scale: 2 })
      .notNull(),
    status: roomStatusEnum("status").notNull().default("available"),
    amenities: jsonb("amenities").$type<string[]>().default([]),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [uniqueIndex("rooms_number_unique").on(t.number)]
);

export const hotelReservations = pgTable(
  "hotel_reservations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .references(() => rooms.id, { onDelete: "cascade" })
      .notNull(),
    guestName: text("guest_name").notNull(),
    guestEmail: text("guest_email").notNull(),
    checkIn: timestamp("check_in", { withTimezone: true }).notNull(),
    checkOut: timestamp("check_out", { withTimezone: true }).notNull(),
    status: bookingStatusEnum("status").notNull().default("pending"),
    totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("hotel_res_room_dates").on(t.roomId, t.checkIn, t.checkOut),
  ]
);

export const restaurantTables = pgTable("restaurant_tables", {
  id: uuid("id").defaultRandom().primaryKey(),
  label: text("label").notNull(),
  capacity: integer("capacity").notNull(),
  zone: text("zone").notNull().default("main"),
  active: boolean("active").notNull().default(true),
});

export const tableReservations = pgTable(
  "table_reservations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tableId: uuid("table_id")
      .references(() => restaurantTables.id, { onDelete: "cascade" })
      .notNull(),
    guestName: text("guest_name").notNull(),
    partySize: integer("party_size").notNull(),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    status: tableResStatusEnum("status").notNull().default("pending"),
    orderNotes: text("order_notes"),
    orderSummary: jsonb("order_summary").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("table_res_table_time").on(t.tableId, t.startAt, t.endAt)]
);

export const cars = pgTable("cars", {
  id: uuid("id").defaultRandom().primaryKey(),
  make: text("make").notNull(),
  model: text("model").notNull(),
  year: integer("year").notNull(),
  dailyRate: numeric("daily_rate", { precision: 10, scale: 2 }).notNull(),
  status: carStatusEnum("status").notNull().default("available"),
  color: text("color"),
  licensePlate: text("license_plate"),
});

export const carRentals = pgTable(
  "car_rentals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    carId: uuid("car_id")
      .references(() => cars.id, { onDelete: "cascade" })
      .notNull(),
    guestName: text("guest_name").notNull(),
    guestEmail: text("guest_email"),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    status: rentalStatusEnum("status").notNull().default("pending"),
    totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("car_rentals_car_dates").on(t.carId, t.startAt, t.endAt)]
);

export const staff = pgTable(
  "staff",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: staffRoleEnum("role").notNull().default("staff"),
    department: text("department").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [uniqueIndex("staff_email_unique").on(t.email)]
);

export const spaAppointments = pgTable(
  "spa_appointments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    guestName: text("guest_name").notNull(),
    service: text("service").notNull(),
    staffId: uuid("staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(60),
    status: spaStatusEnum("status").notNull().default("scheduled"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("spa_start").on(t.startAt)]
);

export const wines = pgTable("wines", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  region: text("region").notNull(),
  vintage: integer("vintage"),
  pricePerBottle: numeric("price_per_bottle", {
    precision: 10,
    scale: 2,
  }).notNull(),
  stock: integer("stock").notNull().default(0),
  category: text("category").notNull(),
});

export const wineEvents = pgTable("wine_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  capacity: integer("capacity").notNull(),
  pricePerGuest: numeric("price_per_guest", { precision: 10, scale: 2 })
    .notNull()
    .default("0"),
});

export const eventBookings = pgTable(
  "event_bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    wineEventId: uuid("wine_event_id")
      .references(() => wineEvents.id, { onDelete: "cascade" })
      .notNull(),
    guestName: text("guest_name").notNull(),
    partySize: integer("party_size").notNull().default(1),
    status: eventBookingStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("event_bookings_event").on(t.wineEventId)]
);

export const staffShifts = pgTable(
  "staff_shifts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    staffId: uuid("staff_id")
      .references(() => staff.id, { onDelete: "cascade" })
      .notNull(),
    weekday: integer("weekday").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
  },
  (t) => [index("staff_shifts_staff").on(t.staffId)]
);

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    assigneeId: uuid("assignee_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    status: taskStatusEnum("status").notNull().default("todo"),
    priority: taskPriorityEnum("priority").notNull().default("medium"),
    dueDate: timestamp("due_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("tasks_status").on(t.status)]
);

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    type: transactionTypeEnum("type").notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    category: text("category").notNull(),
    description: text("description"),
    referenceType: text("reference_type"),
    referenceId: uuid("reference_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("transactions_created").on(t.createdAt)]
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invoiceNumber: text("invoice_number").notNull(),
    guestName: text("guest_name").notNull(),
    guestEmail: text("guest_email"),
    lineItems: jsonb("line_items")
      .$type<{ description: string; amount: string }[]>()
      .notNull(),
    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
    tax: numeric("tax", { precision: 12, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    status: invoiceStatusEnum("status").notNull().default("draft"),
    dueDate: timestamp("due_date", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [uniqueIndex("invoice_number_unique").on(t.invoiceNumber)]
);

export const roomsRelations = relations(rooms, ({ many }) => ({
  reservations: many(hotelReservations),
}));

export const hotelReservationsRelations = relations(
  hotelReservations,
  ({ one }) => ({
    room: one(rooms, {
      fields: [hotelReservations.roomId],
      references: [rooms.id],
    }),
  })
);

export const restaurantTablesRelations = relations(
  restaurantTables,
  ({ many }) => ({
    reservations: many(tableReservations),
  })
);

export const tableReservationsRelations = relations(
  tableReservations,
  ({ one }) => ({
    table: one(restaurantTables, {
      fields: [tableReservations.tableId],
      references: [restaurantTables.id],
    }),
  })
);

export const carsRelations = relations(cars, ({ many }) => ({
  rentals: many(carRentals),
}));

export const carRentalsRelations = relations(carRentals, ({ one }) => ({
  car: one(cars, {
    fields: [carRentals.carId],
    references: [cars.id],
  }),
}));

export const staffRelations = relations(staff, ({ many }) => ({
  spaAppointments: many(spaAppointments),
  tasks: many(tasks),
  shifts: many(staffShifts),
}));

export const spaAppointmentsRelations = relations(spaAppointments, ({ one }) => ({
  staffMember: one(staff, {
    fields: [spaAppointments.staffId],
    references: [staff.id],
  }),
}));

export const wineEventsRelations = relations(wineEvents, ({ many }) => ({
  bookings: many(eventBookings),
}));

export const eventBookingsRelations = relations(eventBookings, ({ one }) => ({
  event: one(wineEvents, {
    fields: [eventBookings.wineEventId],
    references: [wineEvents.id],
  }),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  assignee: one(staff, {
    fields: [tasks.assigneeId],
    references: [staff.id],
  }),
}));
