export type AccountType = 'SAVINGS' | 'CHECKING' | 'BUSINESS';
export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL';

export interface Account {
  accountNumber: string;
  balance: number;
  accountType: AccountType;
  createdAt?: string;
  updatedAt?: string;
  customerName?: string;
}

export interface TransactionDto {
  amount: number;
  description?: string;
}

export interface Transaction {
  id: number;
  amount: number;
  type?: TransactionType; // Alternative field name from database
  description?: string;
  transactionDate: string;
  balanceAfter: number;
}

export interface TransactionResponse {
  success: boolean;
  message: string;
  accountNumber: string;
  newBalance: number;
  depositAmount?: number;
  withdrawalAmount?: number;
}

export interface BalanceResponse {
  accountNumber: string;
  balance: number;
  accountType: AccountType;
}