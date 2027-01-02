export interface HabitItem {
  id: string;
  name: string;
  subs?: string[];
}

export interface HabitsData {
  year: number;
  month: number; // 1..12
  habits: Record<string, HabitItem[]>;
  checks: Record<string, Record<string, number[]>>;
}

export interface Txn {
  id: string;
  type: 'in' | 'out';
  date: string; // YYYY-MM-DD
  amount: number;
  title: string;
  month: string; // Month name
  cat: string;
}

export interface BudgetCats {
  inc: string[];
  out: string[];
}

export interface Goal {
  id?: string;
  name: string;
  planned: string;
  acquired: string;
  year: string;
  note: string;
  usd: boolean;
}

export interface SavedRecord {
  id: string;
  year: number;
  title: string;
  amount: number;
}

export interface Payout {
  amt: number | null;
  got: boolean;
  date?: string;
}

export interface Investment {
  title: string;
  start: string;
  planned: string;
  pays: Payout[];
}

export type InvestmentKind = 'sanchaypatra' | 'currency' | 'gold' | 'custom';

export interface InvestmentItem {
  id: string;
  kind: InvestmentKind;
  title: string;
  note?: string;
  // Sanchaypatra / payout fields
  start?: string;
  intervalMonths?: number; // default 3 (quarterly)
  planned?: string; // math expr or total
  pays?: Payout[];
  // Foreign currency fields
  currencyCode?: string; // e.g. 'USD', 'EUR', 'GBP', 'SAR'
  amount?: string; // math expr in foreign units
  rate?: number; // BDT per 1 unit
  buyRate?: number; // optional purchase rate for P&L
  // Gold fields
  goldUnit?: 'bhori' | 'gram' | 'ounce';
  weight?: string; // math expr
  goldRate?: number; // BDT per unit
  goldBuyRate?: number; // optional purchase rate per unit
  // Custom fields
  unitLabel?: string;
  quantity?: string;
  unitRate?: number;
  principal?: string; // invested cost in BDT
}

export interface BudgetData {
  txns: Txn[];
  cats: BudgetCats;
  rate: number;
  goals: Goal[];
  saved?: SavedRecord[];
  inv: Investment; // kept synced for backward compatibility with older app versions
  investments?: InvestmentItem[]; // new multi-type customizable portfolio
}

export type RouteId =
  | 'home'
  | 'habits'
  | 'habit-tracker'
  | 'budget'
  | 'budget-transactions'
  | 'budget-savings'
  | 'budget-investments'
  | 'goals'
  | 'brainsync';

export interface LifeGoal {
  id: string;
  area: string;
  name: string;
  unit: string;
  target: number;
  progress: number;
  due?: string;
  note?: string;
}

export interface RevisionItem {
  id: string;
  title: string;
  course: string;
  date: string; // YYYY-MM-DD — the scheduled revision date; moves on reschedule
  status: 'pending' | 'done';
  note?: string;
}

export interface AppStore {
  app: 'hub';
  v: number;
  route: RouteId;
  name: string;
  habits: HabitsData;
  budget: BudgetData;
  lifeGoals: LifeGoal[];
  brainSync: RevisionItem[];
}

export type ThemeMode = 'light' | 'dark' | 'system';
