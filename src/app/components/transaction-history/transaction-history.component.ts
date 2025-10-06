import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AccountService } from '../../services/account.service';
import { Transaction } from '../../models/account.model';

@Component({
  selector: 'app-transaction-history',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="history-container">
      <div class="history-card">
        <div class="card-header">
          <h2>📊 Transaction History</h2>
          <button class="btn-back" routerLink="/dashboard">← Back to Dashboard</button>
        </div>

        <div class="account-info">
          <h3>Account: {{ accountNumber }}</h3>
        </div>

        <div class="filters">
          <form [formGroup]="filterForm" (ngSubmit)="applyDateFilter()">
            <div class="filter-row">
              <div class="form-group">
                <label for="startDate">From Date</label>
                <input 
                  type="datetime-local" 
                  id="startDate"
                  formControlName="startDate"
                />
              </div>
              <div class="form-group">
                <label for="endDate">To Date</label>
                <input 
                  type="datetime-local" 
                  id="endDate"
                  formControlName="endDate"
                />
              </div>
              <div class="form-group">
                <label for="limit">Limit</label>
                <select id="limit" formControlName="limit">
                  <option value="10">10</option>
                  <option value="25">25</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
              </div>
            </div>
            <div class="filter-actions">
              <button type="submit" class="btn-filter" [disabled]="isLoading">
                Apply Date Filter
              </button>
              <button type="button" class="btn-clear" (click)="clearFilters()" [disabled]="isLoading">
                Show Recent
              </button>
            </div>
          </form>
        </div>

        <div class="transactions-section">
          <div class="loading" *ngIf="isLoading">
            <div class="loading-spinner">Loading transactions...</div>
          </div>

          <div class="error-message" *ngIf="errorMessage">
            {{ errorMessage }}
          </div>

          <div class="transactions-list" *ngIf="!isLoading && transactions.length > 0">
            <div class="transaction-item" *ngFor="let transaction of transactions" 
                 [class.deposit]="isDeposit(transaction)"
                 [class.withdrawal]="isWithdrawal(transaction)">
              
              <div class="transaction-main">
                <div class="transaction-info">
                  <div class="transaction-type">
                    <span class="type-icon">
                      {{ isDeposit(transaction) ? '💰' : '💸' }}
                    </span>
                    <span class="type-text">{{ getTransactionType(transaction) | titlecase }}</span>
                  </div>
                  <div class="transaction-description" *ngIf="transaction.description">
                    {{ transaction.description }}
                  </div>
                  <div class="transaction-date">
                    {{ formatDate(transaction.transactionDate) }}
                  </div>
                </div>
                
                <div class="transaction-amounts">
                  <div class="transaction-amount" 
                       [class.positive]="isDeposit(transaction)"
                       [class.negative]="isWithdrawal(transaction)">
                    {{ isDeposit(transaction) ? '+' : '-' }}\${{ transaction.amount | number:'1.2-2' }}
                  </div>
                  <div class="balance-after">
                    Balance: \${{ transaction.balanceAfter | number:'1.2-2' }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="no-transactions" *ngIf="!isLoading && transactions.length === 0 && !errorMessage">
            <p>No transactions found for the selected criteria.</p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .history-container {
      min-height: 100vh;
      background: #f7fafc;
      padding: 20px;
      font-family: 'Poppins', sans-serif;
    }

    .history-card {
      max-width: 900px;
      margin: 0 auto;
      background: white;
      padding: 30px;
      border-radius: 20px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.08);
      border: 1px solid #e2e8f0;
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 25px;
      padding-bottom: 20px;
      border-bottom: 2px solid #e2e8f0;
    }

    .card-header h2 {
      margin: 0;
      color: #2d3748;
      font-size: 24px;
      font-weight: 600;
    }

    .btn-back {
      background: #4a5568;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      transition: opacity 0.3s;
      font-family: 'Poppins', sans-serif;
      font-weight: 500;
    }

    .btn-back:hover {
      opacity: 0.8;
    }

    .account-info {
      background: #f7fafc;
      padding: 15px;
      border-radius: 10px;
      margin-bottom: 25px;
      border: 1px solid #e2e8f0;
    }

    .account-info h3 {
      margin: 0;
      color: #2d3748;
      font-size: 16px;
      font-weight: 600;
    }

    .filters {
      background: #f7fafc;
      padding: 20px;
      border-radius: 12px;
      margin-bottom: 25px;
      border: 1px solid #e2e8f0;
    }

    .filter-row {
      display: grid;
      grid-template-columns: 1fr 1fr auto;
      gap: 15px;
      margin-bottom: 15px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
    }

    .form-group label {
      margin-bottom: 5px;
      color: #2d3748;
      font-weight: 500;
      font-size: 14px;
    }

    .form-group input,
    .form-group select {
      padding: 8px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      font-size: 14px;
      font-family: 'Poppins', sans-serif;
    }

    .form-group input:focus,
    .form-group select:focus {
      outline: none;
      border-color: #38b2ac;
    }

    .filter-actions {
      display: flex;
      gap: 10px;
    }

    .btn-filter,
    .btn-clear {
      padding: 10px 20px;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      transition: opacity 0.3s;
      font-family: 'Poppins', sans-serif;
      font-weight: 500;
    }

    .btn-filter {
      background: #38b2ac;
      color: white;
    }

    .btn-clear {
      background: #4a5568;
      color: white;
    }

    .btn-filter:hover:not(:disabled),
    .btn-clear:hover:not(:disabled) {
      opacity: 0.8;
    }

    .btn-filter:disabled,
    .btn-clear:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .loading {
      text-align: center;
      padding: 40px;
    }

    .loading-spinner {
      color: #718096;
      font-size: 16px;
    }

    .error-message {
      color: #f56565;
      background: #fed7d7;
      padding: 15px;
      border-radius: 8px;
      border: 1px solid #feb2b2;
      text-align: center;
    }

    .transactions-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .transaction-item {
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 15px;
      transition: all 0.3s;
    }

    .transaction-item:hover {
      box-shadow: 0 4px 15px rgba(0,0,0,0.08);
    }

    .transaction-item.deposit {
      border-left: 4px solid #48bb78;
      background: linear-gradient(to right, #c6f6d5, #ffffff);
    }

    .transaction-item.withdrawal {
      border-left: 4px solid #f56565;
      background: linear-gradient(to right, #fed7d7, #ffffff);
    }

    .transaction-main {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .transaction-info {
      flex: 1;
    }

    .transaction-type {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 5px;
    }

    .type-icon {
      font-size: 18px;
    }

    .type-text {
      font-weight: 600;
      color: #2d3748;
    }

    .transaction-description {
      color: #718096;
      font-size: 14px;
      margin-bottom: 5px;
    }

    .transaction-date {
      color: #a0aec0;
      font-size: 12px;
    }

    .transaction-amounts {
      text-align: right;
    }

    .transaction-amount {
      font-size: 18px;
      font-weight: bold;
      margin-bottom: 5px;
    }

    .transaction-amount.positive {
      color: #48bb78;
    }

    .transaction-amount.negative {
      color: #f56565;
    }

    .balance-after {
      color: #718096;
      font-size: 12px;
    }

    .no-transactions {
      text-align: center;
      padding: 40px;
      color: #718096;
    }

    @media (max-width: 768px) {
      .history-card {
        padding: 15px;
      }

      .card-header {
        flex-direction: column;
        gap: 15px;
        align-items: flex-start;
      }

      .filter-row {
        grid-template-columns: 1fr;
      }

      .filter-actions {
        flex-direction: column;
      }

      .transaction-main {
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
      }

      .transaction-amounts {
        text-align: left;
        width: 100%;
      }
    }
  `]
})
export class TransactionHistoryComponent implements OnInit {
  accountNumber: string = '';
  transactions: Transaction[] = [];
  isLoading = false;
  errorMessage = '';
  filterForm: FormGroup;

  constructor(
    private route: ActivatedRoute,
    private accountService: AccountService,
    private fb: FormBuilder
  ) {
    this.filterForm = this.fb.group({
      startDate: [''],
      endDate: [''],
      limit: [50]
    });
  }

  ngOnInit(): void {
    this.accountNumber = this.route.snapshot.params['accountNumber'];
    this.loadTransactions();
  }

  loadTransactions(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    const limit = this.filterForm.value.limit || 50;
    
    this.accountService.getTransactionHistory(this.accountNumber, limit).subscribe({
      next: (transactions) => {
        console.log('Raw transaction data:', transactions);
        this.transactions = transactions;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = 'Unable to load transaction history';
        this.isLoading = false;
      }
    });
  }

  applyDateFilter(): void {
    const startDate = this.filterForm.value.startDate;
    const endDate = this.filterForm.value.endDate;

    if (!startDate || !endDate) {
      this.errorMessage = 'Please select both start and end dates';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.accountService.getTransactionsByDateRange(
      this.accountNumber,
      startDate,
      endDate
    ).subscribe({
      next: (transactions) => {
        console.log('Raw transaction data (date filtered):', transactions);
        this.transactions = transactions;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = 'Unable to load transaction history for the selected date range';
        this.isLoading = false;
      }
    });
  }

  clearFilters(): void {
    this.filterForm.reset({ limit: 50 });
    this.loadTransactions();
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getTransactionType(transaction: any): string {
    // Handle both transactionType and type field names
    // Also handle case-insensitive comparison and null/undefined values
    const type = transaction?.transactionType || transaction?.type;
    if (type && typeof type === 'string') {
      return type.toUpperCase();
    }
    return 'UNKNOWN';
  }

  isDeposit(transaction: any): boolean {
    const type = this.getTransactionType(transaction);
    return type === 'DEPOSIT';
  }

  isWithdrawal(transaction: any): boolean {
    const type = this.getTransactionType(transaction);
    return type === 'WITHDRAWAL';
  }
}