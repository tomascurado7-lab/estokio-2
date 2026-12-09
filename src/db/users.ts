import { db } from './index.ts';
import { users, contacts, documents, suppliers, calendarEvents } from './schema.ts';
import { eq, desc, sql, count } from 'drizzle-orm';

export const DEFAULT_SQL_SUPPLIERS = [
  {
    name: 'Distribuidora Silva',
    contactPerson: 'Sr. António Silva',
    email: 'encomendas@distribuidorasilva.mz',
    phone: '+258 84 310 4420',
    category: 'Geral & Frescos',
    address: 'Av. Eduardo Mondlane, Maputo',
  },
  {
    name: 'Lacticínios Sul',
    contactPerson: 'Ana Machava',
    email: 'vendas@lacticiniossul.mz',
    phone: '+258 82 550 8890',
    category: 'Laticínios',
    address: 'Av. 24 de Julho, Maputo',
  },
  {
    name: 'Hortas de Maputo',
    contactPerson: 'Carlos Nhantumbo',
    email: 'frescos@hortasdemaputo.mz',
    phone: '+258 84 720 1930',
    category: 'Legumes & Hortaliças',
    address: 'Vale do Infulene, Maputo',
  },
  {
    name: 'Carnes & Mariscos Lda',
    contactPerson: 'Jorge Sitoe',
    email: 'comercial@carnesmariscos.mz',
    phone: '+258 87 405 6611',
    category: 'Carnes & Peixes',
    address: 'Baixa de Maputo',
  },
  {
    name: 'Cervejas de Moçambique',
    contactPerson: 'Equipa Horeca Maputo',
    email: 'horeca@cdm.co.mz',
    phone: '+258 84 900 3000',
    category: 'Bebidas',
    address: 'Av. da OUA, Maputo',
  },
];

export async function getDatabaseHealthAndStats() {
  const startedAt = Date.now();
  const timeRes = await db.execute(sql`SELECT NOW() AS server_time`);
  const [usersCount, suppliersCount, contactsCount, documentsCount, eventsCount] = await Promise.all([
    db.select({ value: count() }).from(users),
    db.select({ value: count() }).from(suppliers),
    db.select({ value: count() }).from(contacts),
    db.select({ value: count() }).from(documents),
    db.select({ value: count() }).from(calendarEvents),
  ]);

  const latencyMs = Date.now() - startedAt;
  const rows = (timeRes as { rows?: Array<{ server_time?: string }> })?.rows;
  const serverTime = rows?.[0]?.server_time ? new Date(rows[0].server_time).toISOString() : new Date().toISOString();

  return {
    connected: true,
    engine: 'PostgreSQL (Cloud SQL)',
    latencyMs,
    serverTime,
    counts: {
      users: Number(usersCount[0]?.value ?? 0),
      suppliers: Number(suppliersCount[0]?.value ?? 0),
      contacts: Number(contactsCount[0]?.value ?? 0),
      documents: Number(documentsCount[0]?.value ?? 0),
      calendarEvents: Number(eventsCount[0]?.value ?? 0),
    },
  };
}

export async function getOrCreateUser(uid: string, email: string, name?: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name: name || null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(name ? { name } : {}),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Failed to get or create user:', error);
    throw new Error('Database user sync failed.', { cause: error });
  }
}

export async function getAllUsers() {
  return await db.select().from(users).orderBy(desc(users.createdAt));
}

export async function deleteUserById(id: number) {
  const result = await db.delete(users).where(eq(users.id, id)).returning();
  return result[0] || null;
}

// Calendar events query helpers
export async function getUserCalendarEvents(userId: string) {
  try {
    return await db
      .select()
      .from(calendarEvents)
      .where(eq(calendarEvents.userId, userId))
      .orderBy(desc(calendarEvents.createdAt));
  } catch (error) {
    console.error('Failed to fetch calendar events:', error);
    throw new Error('Database calendar events query failed.', { cause: error });
  }
}

export async function getAllCalendarEvents() {
  return await db.select().from(calendarEvents).orderBy(desc(calendarEvents.createdAt));
}

export async function saveUserCalendarEvent(eventData: typeof calendarEvents.$inferInsert) {
  try {
    const result = await db.insert(calendarEvents).values(eventData).returning();
    return result[0];
  } catch (error) {
    console.error('Failed to save calendar event:', error);
    throw new Error('Database calendar event insert failed.', { cause: error });
  }
}

export async function deleteCalendarEventById(id: number) {
  const result = await db.delete(calendarEvents).where(eq(calendarEvents.id, id)).returning();
  return result[0] || null;
}

// Contacts query helpers
export async function getUserContacts(userId: string) {
  try {
    return await db
      .select()
      .from(contacts)
      .where(eq(contacts.userId, userId))
      .orderBy(desc(contacts.syncedAt));
  } catch (error) {
    console.error('Failed to fetch user contacts:', error);
    throw new Error('Database contacts query failed.', { cause: error });
  }
}

export async function getAllContacts() {
  return await db.select().from(contacts).orderBy(desc(contacts.syncedAt));
}

export async function saveUserContact(contactData: typeof contacts.$inferInsert) {
  try {
    const result = await db.insert(contacts).values(contactData).returning();
    return result[0];
  } catch (error) {
    console.error('Failed to save contact:', error);
    throw new Error('Database contact insert failed.', { cause: error });
  }
}

export async function deleteContactById(id: number) {
  const result = await db.delete(contacts).where(eq(contacts.id, id)).returning();
  return result[0] || null;
}

// Documents query helpers
export async function getUserDocuments(userId: string) {
  try {
    return await db
      .select()
      .from(documents)
      .where(eq(documents.userId, userId))
      .orderBy(desc(documents.createdAt));
  } catch (error) {
    console.error('Failed to fetch user documents:', error);
    throw new Error('Database documents query failed.', { cause: error });
  }
}

export async function getAllDocuments() {
  return await db.select().from(documents).orderBy(desc(documents.createdAt));
}

export async function saveUserDocument(docData: typeof documents.$inferInsert) {
  try {
    const result = await db.insert(documents).values(docData).returning();
    return result[0];
  } catch (error) {
    console.error('Failed to save document:', error);
    throw new Error('Database document insert failed.', { cause: error });
  }
}

export async function deleteDocumentById(id: number) {
  const result = await db.delete(documents).where(eq(documents.id, id)).returning();
  return result[0] || null;
}

// Suppliers query helpers (Full CRUD)
export async function getRelationalSuppliers() {
  try {
    return await db.select().from(suppliers).orderBy(desc(suppliers.createdAt));
  } catch (error) {
    console.error('Failed to fetch suppliers:', error);
    throw new Error('Database suppliers query failed.', { cause: error });
  }
}

export async function createRelationalSupplier(data: typeof suppliers.$inferInsert) {
  const result = await db.insert(suppliers).values(data).returning();
  return result[0];
}

export async function updateRelationalSupplier(
  id: number,
  data: Partial<typeof suppliers.$inferInsert>
) {
  const result = await db
    .update(suppliers)
    .set(data)
    .where(eq(suppliers.id, id))
    .returning();
  return result[0] || null;
}

export async function deleteRelationalSupplier(id: number) {
  const result = await db.delete(suppliers).where(eq(suppliers.id, id)).returning();
  return result[0] || null;
}

export async function seedDefaultSuppliers() {
  const existing = await db.select().from(suppliers);
  const existingNames = new Set(existing.map((s) => s.name.toLowerCase()));
  const inserted = [];
  for (const sup of DEFAULT_SQL_SUPPLIERS) {
    if (!existingNames.has(sup.name.toLowerCase())) {
      const created = await createRelationalSupplier(sup);
      if (created) inserted.push(created);
    }
  }
  return inserted;
}
