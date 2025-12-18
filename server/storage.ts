import { db } from "./db";
import { eq } from "drizzle-orm";
import {
  users,
  contracts,
  signatureLogs,
  auditTrail,
  type User,
  type Contract,
  type SignatureLog,
  type AuditTrail,
  type InsertUser,
  type InsertContract,
  type InsertSignatureLog,
  type InsertAuditTrail,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByCpf(cpf: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  upsertUser(user: InsertUser): Promise<User>;
  
  getAllContracts(): Promise<Contract[]>;
  getContract(id: string): Promise<Contract | undefined>;
  getContractByToken(token: string): Promise<Contract | undefined>;
  createContract(contract: InsertContract): Promise<Contract>;
  updateContract(id: string, data: Partial<InsertContract>): Promise<Contract | undefined>;
  
  createSignatureLog(log: InsertSignatureLog): Promise<SignatureLog>;
  createAuditTrail(audit: InsertAuditTrail): Promise<AuditTrail>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByCpf(cpf: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.cpf, cpf));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [created] = await db.insert(users).values(user).returning();
    return created;
  }

  async upsertUser(user: InsertUser): Promise<User> {
    const [result] = await db
      .insert(users)
      .values(user)
      .onConflictDoUpdate({
        target: users.cpf,
        set: {
          nome_completo: user.nome_completo,
          email: user.email,
          govbr_verified: user.govbr_verified,
          govbr_nivel_conta: user.govbr_nivel_conta,
        },
      })
      .returning();
    return result;
  }

  async getAllContracts(): Promise<Contract[]> {
    return db.select().from(contracts).orderBy(contracts.created_at);
  }

  async getContract(id: string): Promise<Contract | undefined> {
    const [contract] = await db.select().from(contracts).where(eq(contracts.id, id));
    return contract;
  }

  async getContractByToken(token: string): Promise<Contract | undefined> {
    const [contract] = await db.select().from(contracts).where(eq(contracts.access_token, token));
    return contract;
  }

  async createContract(contract: InsertContract): Promise<Contract> {
    const [created] = await db.insert(contracts).values(contract).returning();
    return created;
  }

  async updateContract(id: string, data: Partial<InsertContract>): Promise<Contract | undefined> {
    const [updated] = await db.update(contracts).set(data).where(eq(contracts.id, id)).returning();
    return updated;
  }

  async createSignatureLog(log: InsertSignatureLog): Promise<SignatureLog> {
    const [created] = await db.insert(signatureLogs).values(log).returning();
    return created;
  }

  async createAuditTrail(audit: InsertAuditTrail): Promise<AuditTrail> {
    const [created] = await db.insert(auditTrail).values(audit).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();
