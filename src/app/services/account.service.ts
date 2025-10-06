import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { 
  Account, 
  TransactionDto, 
  Transaction, 
  TransactionResponse, 
  BalanceResponse 
} from '../models/account.model';

@Injectable({
  providedIn: 'root'
})
export class AccountService {
  private baseUrl = 'http://localhost:8080/api';

  constructor(private http: HttpClient) {}

  // Customer account methods
  getCustomerAccounts(customerId: number): Observable<Account[]> {
    return this.http.get<Account[]>(`${this.baseUrl}/customers/${customerId}/accounts`);
  }

  // Account balance and info methods
  getAccountBalance(accountNumber: string): Observable<BalanceResponse> {
    return this.http.get<BalanceResponse>(`${this.baseUrl}/accounts/${accountNumber}/balance`);
  }

  getAccountInfo(accountNumber: string): Observable<Account> {
    return this.http.get<Account>(`${this.baseUrl}/accounts/${accountNumber}/info`);
  }

  // Transaction methods
  deposit(accountNumber: string, transactionData: TransactionDto): Observable<TransactionResponse> {
    return this.http.post<TransactionResponse>(
      `${this.baseUrl}/accounts/${accountNumber}/deposit`, 
      transactionData
    );
  }

  withdraw(accountNumber: string, transactionData: TransactionDto): Observable<TransactionResponse> {
    return this.http.post<TransactionResponse>(
      `${this.baseUrl}/accounts/${accountNumber}/withdraw`, 
      transactionData
    );
  }

  // Transaction history methods
  getTransactionHistory(accountNumber: string, limit: number = 50): Observable<Transaction[]> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<Transaction[]>(
      `${this.baseUrl}/accounts/${accountNumber}/transactions`,
      { params }
    );
  }

  getTransactionsByDateRange(
    accountNumber: string, 
    startDate: string, 
    endDate: string
  ): Observable<Transaction[]> {
    const params = new HttpParams()
      .set('startDate', startDate)
      .set('endDate', endDate);
    
    return this.http.get<Transaction[]>(
      `${this.baseUrl}/accounts/${accountNumber}/transactions/date-range`,
      { params }
    );
  }
}