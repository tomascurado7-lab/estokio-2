import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table keyed by Firebase Auth UID
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  name: text('name'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Google Contacts / Supplier Directory synced contacts
export const contacts = pgTable('contacts', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(), // Firebase Auth UID
  name: text('name').notNull(),
  email: text('email'),
  phone: text('phone'),
  organization: text('organization'),
  jobTitle: text('job_title'),
  photoUrl: text('photo_url'),
  googleContactId: text('google_contact_id'),
  notes: text('notes'),
  syncedAt: timestamp('synced_at').defaultNow(),
});

// Google Docs / Operational Exported Documents
export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(), // Firebase Auth UID
  googleDocId: text('google_doc_id').notNull(),
  title: text('title').notNull(),
  type: text('type').default('report'), // 'report', 'recipe', 'inventory_audit', 'supplier_contract'
  url: text('url'),
  contentSnippet: text('content_snippet'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Suppliers table for relational purchase orders and contacts
export const suppliers = pgTable('suppliers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  contactPerson: text('contact_person'),
  email: text('email'),
  phone: text('phone'),
  category: text('category'),
  address: text('address'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Calendar events table for Google Calendar delivery schedules and audits
export const calendarEvents = pgTable('calendar_events', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(), // Firebase Auth UID
  googleEventId: text('google_event_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  location: text('location'),
  eventType: text('event_type').default('delivery'), // 'delivery', 'inventory_audit', 'report', 'supplier_meeting'
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  htmlLink: text('html_link'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  contacts: many(contacts),
  documents: many(documents),
  calendarEvents: many(calendarEvents),
}));

export const contactsRelations = relations(contacts, ({ one }) => ({
  user: one(users, {
    fields: [contacts.userId],
    references: [users.uid],
  }),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  user: one(users, {
    fields: [documents.userId],
    references: [users.uid],
  }),
}));

export const calendarEventsRelations = relations(calendarEvents, ({ one }) => ({
  user: one(users, {
    fields: [calendarEvents.userId],
    references: [users.uid],
  }),
}));
