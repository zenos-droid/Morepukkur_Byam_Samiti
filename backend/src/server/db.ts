import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

export interface User {
  id: string;
  phoneNumber: string;
  fullName: string;
  passwordHash: string;
  role: 'ADMIN' | 'MEMBER';
  status: 'ACTIVE' | 'INACTIVE';
  memberId: string; // e.g. MBS-A-101 or MBS-M-1001
  joinDate: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface FeeSetting {
  id: string;
  baseFee: number;
  effectiveFrom: string; // YYYY-MM
  changedByAdminId: string;
  changedByAdminName: string;
  createdAt: string;
}

export interface MonthlyDue {
  id: string; // due_userId_YYYY_MM
  userId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  month: number; // 1-12
  year: number; // e.g. 2026
  monthKey: string; // YYYY-MM
  baseFeeSnapshot: number;
  status: 'UNPAID' | 'PAID';
  paymentId: string | null;
  paidAt: string | null;
  paidAmount: number | null; // base + fine paid
  finePaid: number | null;
  paymentMethod: 'CASH' | 'ONLINE' | null;
  confirmedByAdminId: string | null;
  confirmedByAdminName: string | null;
}

export interface PaymentBreakdownItem {
  monthKey: string;
  monthName: string;
  baseFee: number;
  fine: number;
  total: number;
  lateDays: number;
}

export interface Payment {
  id: string;
  receiptNumber: string; // MBS-REC-2026-XXXX
  userId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  monthKeys: string[];
  breakdown: PaymentBreakdownItem[];
  totalBaseFee: number;
  totalFine: number;
  totalAmount: number;
  paymentMethod: 'CASH' | 'ONLINE';
  paymentDate: string; // ISO
  confirmedByAdminId: string;
  confirmedByAdminName: string;
  status: 'COMPLETED' | 'REVERSED';
  reversedAt?: string;
  reversedByAdminId?: string;
  reversedByAdminName?: string;
  reversalReason?: string;
  qrSessionId?: string;
}

export interface QRPaymentSession {
  id: string;
  token: string;
  userId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  monthKeys: string[];
  breakdown: PaymentBreakdownItem[];
  totalBaseFee: number;
  totalFine: number;
  totalAmount: number;
  status: 'ACTIVE' | 'USED' | 'EXPIRED' | 'CANCELLED';
  createdAt: string;
  expiresAt: string;
  usedAt?: string;
  usedByAdminId?: string;
}

export interface AuditLog {
  id: string;
  action: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  targetId?: string;
  details: string;
  timestamp: string;
}

export interface DatabaseSchema {
  users: User[];
  feeSettings: FeeSetting[];
  monthlyDues: MonthlyDue[];
  payments: Payment[];
  qrSessions: QRPaymentSession[];
  auditLogs: AuditLog[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'club_db.json');

// Memory cache of DB for fast sync reads, written synchronously to disk
let dbCache: DatabaseSchema | null = null;

function ensureDataDirectory() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readDB(): DatabaseSchema {
  if (dbCache) {
    return dbCache;
  }

  ensureDataDirectory();

  if (!fs.existsSync(DB_FILE)) {
    const initialData = generateInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    dbCache = initialData;
    return initialData;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    dbCache = JSON.parse(raw);
    return dbCache!;
  } catch (err) {
    console.error('Error reading database file, regenerating seed:', err);
    const initialData = generateInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    dbCache = initialData;
    return initialData;
  }
}

export function writeDB(data: DatabaseSchema): void {
  ensureDataDirectory();
  dbCache = data;
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

export function addAuditLog(
  action: string,
  actor: { id: string; name: string; role: string },
  details: string,
  targetId?: string
) {
  const db = readDB();
  const log: AuditLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    action,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    targetId,
    details,
    timestamp: new Date().toISOString(),
  };
  db.auditLogs.unshift(log);
  writeDB(db);
  return log;
}

// Generate rich initial seed data for MOREPUKUR BYAM SAMITI
function generateInitialSeed(): DatabaseSchema {
  const salt = bcrypt.genSaltSync(10);
  const adminPasswordHash = bcrypt.hashSync('admin@mbs2026', salt);
  const memberPasswordHash = bcrypt.hashSync('member@mbs2026', salt);

  // 1. Five Initial Admins
  const users: User[] = [
    {
      id: 'usr_admin_1',
      phoneNumber: '9830011221',
      fullName: 'Subrata Ghosh',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      memberId: 'MBS-A-101',
      joinDate: '2024-01-01',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
    {
      id: 'usr_admin_2',
      phoneNumber: '9830011222',
      fullName: 'Anupam Mukherjee',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      memberId: 'MBS-A-102',
      joinDate: '2024-01-01',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
    {
      id: 'usr_admin_3',
      phoneNumber: '9830011223',
      fullName: 'Debashis Roy',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      memberId: 'MBS-A-103',
      joinDate: '2024-02-01',
      createdAt: '2024-02-01T00:00:00.000Z',
      updatedAt: '2024-02-01T00:00:00.000Z',
    },
    {
      id: 'usr_admin_4',
      phoneNumber: '9830011224',
      fullName: 'Sourav Banerjee',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      memberId: 'MBS-A-104',
      joinDate: '2024-03-01',
      createdAt: '2024-03-01T00:00:00.000Z',
      updatedAt: '2024-03-01T00:00:00.000Z',
    },
    {
      id: 'usr_admin_5',
      phoneNumber: '9830011225',
      fullName: 'Tarun Sengupta',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      memberId: 'MBS-A-105',
      joinDate: '2024-03-15',
      createdAt: '2024-03-15T00:00:00.000Z',
      updatedAt: '2024-03-15T00:00:00.000Z',
    },
  ];

  // 2. Initial Members (diverse payment states)
  const initialMembersData = [
    {
      id: 'usr_mem_1',
      phone: '9876543210',
      name: 'Rahul Karmakar',
      memberId: 'MBS-M-1001',
      joinDate: '2026-01-01',
      paidMonths: ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07'],
      // 2026-08 is Unpaid (current month)
    },
    {
      id: 'usr_mem_2',
      phone: '9876543211',
      name: 'Souvik Das',
      memberId: 'MBS-M-1002',
      joinDate: '2026-02-01',
      paidMonths: ['2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08'],
      // Fully paid including current month
    },
    {
      id: 'usr_mem_3',
      phone: '9876543212',
      name: 'Amitava Bhattacharya',
      memberId: 'MBS-M-1003',
      joinDate: '2026-03-01',
      paidMonths: ['2026-03', '2026-04', '2026-05'],
      // 2026-06, 2026-07, 2026-08 are Unpaid (multiple unpaid months)
    },
    {
      id: 'usr_mem_4',
      phone: '9876543213',
      name: 'Pritam Samanta',
      memberId: 'MBS-M-1004',
      joinDate: '2026-04-01',
      paidMonths: ['2026-04', '2026-05', '2026-06', '2026-07', '2026-08'],
      // Fully paid
    },
    {
      id: 'usr_mem_5',
      phone: '9876543214',
      name: 'Biplab Mondal',
      memberId: 'MBS-M-1005',
      joinDate: '2026-05-01',
      paidMonths: ['2026-05', '2026-06'],
      // 2026-07, 2026-08 unpaid
    },
    {
      id: 'usr_mem_6',
      phone: '9876543215',
      name: 'Ayan Chakraborty',
      memberId: 'MBS-M-1006',
      joinDate: '2026-06-01',
      paidMonths: ['2026-06', '2026-07', '2026-08'],
      // Fully paid
    },
    {
      id: 'usr_mem_7',
      phone: '9876543216',
      name: 'Dipankar Paul',
      memberId: 'MBS-M-1007',
      joinDate: '2026-07-01',
      paidMonths: ['2026-07'],
      // 2026-08 unpaid
    },
    {
      id: 'usr_mem_8',
      phone: '9876543217',
      name: 'Rajesh Sen',
      memberId: 'MBS-M-1008',
      joinDate: '2026-01-01',
      paidMonths: ['2026-01', '2026-02', '2026-03'],
      // Inactive test member
      status: 'INACTIVE' as const,
    },
  ];

  initialMembersData.forEach((m) => {
    users.push({
      id: m.id,
      phoneNumber: m.phone,
      fullName: m.name,
      passwordHash: memberPasswordHash,
      role: 'MEMBER',
      status: m.status || 'ACTIVE',
      memberId: m.memberId,
      joinDate: m.joinDate,
      createdAt: `${m.joinDate}T10:00:00.000Z`,
      updatedAt: `${m.joinDate}T10:00:00.000Z`,
    });
  });

  // Fee Setting: Initial ₹200
  const feeSettings: FeeSetting[] = [
    {
      id: 'fee_initial_2026',
      baseFee: 200,
      effectiveFrom: '2024-01',
      changedByAdminId: 'usr_admin_1',
      changedByAdminName: 'Subrata Ghosh',
      createdAt: '2024-01-01T00:00:00.000Z',
    },
  ];

  // Generate monthly dues for each member from join month through 2026-08
  const monthlyDues: MonthlyDue[] = [];
  const payments: Payment[] = [];
  let receiptCounter = 1001;

  const monthNames = [
    '',
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  initialMembersData.forEach((m) => {
    const [joinYear, joinMonth] = m.joinDate.split('-').map(Number);

    // Current app time context is August 2026
    const currentYear = 2026;
    const currentMonth = 8;

    for (let y = joinYear; y <= currentYear; y++) {
      const startM = y === joinYear ? joinMonth : 1;
      const endM = y === currentYear ? currentMonth : 12;

      for (let monthNum = startM; monthNum <= endM; monthNum++) {
        const monthKey = `${y}-${String(monthNum).padStart(2, '0')}`;
        const isPaid = m.paidMonths.includes(monthKey);
        const dueId = `due_${m.id}_${monthKey}`;

        if (isPaid) {
          const payId = `pay_${m.id}_${monthKey}`;
          const receiptNum = `MBS-REC-2026-${receiptCounter++}`;
          const paymentDate = `${monthKey}-10T11:30:00.000Z`;

          monthlyDues.push({
            id: dueId,
            userId: m.id,
            memberId: m.memberId,
            memberName: m.name,
            memberPhone: m.phone,
            month: monthNum,
            year: y,
            monthKey,
            baseFeeSnapshot: 200,
            status: 'PAID',
            paymentId: payId,
            paidAt: paymentDate,
            paidAmount: 200,
            finePaid: 0,
            paymentMethod: 'CASH',
            confirmedByAdminId: 'usr_admin_1',
            confirmedByAdminName: 'Subrata Ghosh',
          });

          payments.push({
            id: payId,
            receiptNumber: receiptNum,
            userId: m.id,
            memberId: m.memberId,
            memberName: m.name,
            memberPhone: m.phone,
            monthKeys: [monthKey],
            breakdown: [
              {
                monthKey,
                monthName: `${monthNames[monthNum]} ${y}`,
                baseFee: 200,
                fine: 0,
                total: 200,
                lateDays: 0,
              },
            ],
            totalBaseFee: 200,
            totalFine: 0,
            totalAmount: 200,
            paymentMethod: 'CASH',
            paymentDate,
            confirmedByAdminId: 'usr_admin_1',
            confirmedByAdminName: 'Subrata Ghosh',
            status: 'COMPLETED',
          });
        } else {
          monthlyDues.push({
            id: dueId,
            userId: m.id,
            memberId: m.memberId,
            memberName: m.name,
            memberPhone: m.phone,
            month: monthNum,
            year: y,
            monthKey,
            baseFeeSnapshot: 200,
            status: 'UNPAID',
            paymentId: null,
            paidAt: null,
            paidAmount: null,
            finePaid: null,
            paymentMethod: null,
            confirmedByAdminId: null,
            confirmedByAdminName: null,
          });
        }
      }
    }
  });

  const auditLogs: AuditLog[] = [
    {
      id: 'log_seed_1',
      action: 'SYSTEM_INITIALIZED',
      actorId: 'usr_admin_1',
      actorName: 'Subrata Ghosh',
      actorRole: 'ADMIN',
      details: 'MOREPUKUR BYAM SAMITI fee management system initialized with base fee ₹200.',
      timestamp: '2024-01-01T00:00:00.000Z',
    },
  ];

  return {
    users,
    feeSettings,
    monthlyDues,
    payments,
    qrSessions: [],
    auditLogs,
  };
}
