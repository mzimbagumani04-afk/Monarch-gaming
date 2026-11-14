export type DepositCurrency = 'ZAR' | 'USD';
export type DepositMethod = 'bank' | 'volet' | 'minipay' | 'crypto';
export type DepositRequestStatus = 'pending' | 'approved' | 'rejected';

export type DepositAccount = {
  id: string;
  currency: DepositCurrency;
  method: DepositMethod;
  bank_name: string | null;
  account_holder: string;
  account_number: string;
  branch_code: string | null;
  is_active: boolean;
};

export type DepositRequest = {
  id: string;
  user_id: string;
  currency: DepositCurrency;
  method: DepositMethod;
  amount: number;
  status: DepositRequestStatus;
  requested_at: string;
  decided_at: string | null;
};

export const DEPOSIT_METHOD_LABELS: Record<DepositMethod, string> = {
  bank: 'Bank EFT',
  volet: 'Volet.com',
  minipay: 'Mini Pay',
  crypto: 'Crypto',
};

export const DEPOSIT_METHODS_BY_CURRENCY: Record<DepositCurrency, DepositMethod[]> = {
  ZAR: ['bank', 'crypto'],
  USD: ['volet', 'minipay', 'crypto'],
};
