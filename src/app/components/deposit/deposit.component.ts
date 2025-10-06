import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AccountService } from '../../services/account.service';
import { Account, TransactionDto } from '../../models/account.model';

@Component({
  selector: 'app-deposit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="transaction-container">
      <div class="transaction-card">
        <div class="card-header">
          <h2>💰 Deposit Money</h2>
          <button class="btn-back" routerLink="/dashboard">← Back to Dashboard</button>
        </div>

        <div class="account-info" *ngIf="accountInfo">
          <h3>Account Details</h3>
          <div class="info-row">
            <span class="label">Account Number:</span>
            <span class="value">{{ accountInfo.accountNumber }}</span>
          </div>
          <div class="info-row">
            <span class="label">Account Type:</span>
            <span class="value">{{ accountInfo.accountType }}</span>
          </div>
          <div class="info-row">
            <span class="label">Current Balance:</span>
            <span class="value balance">\${{ accountInfo.balance | number:'1.2-2' }}</span>
          </div>
        </div>

        <form [formGroup]="depositForm" (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label for="amount">Deposit Amount</label>
            <input 
              type="number" 
              id="amount"
              formControlName="amount"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              [class.error]="depositForm.get('amount')?.invalid && depositForm.get('amount')?.touched"
            />
            <div class="error-message" *ngIf="depositForm.get('amount')?.invalid && depositForm.get('amount')?.touched">
              <span *ngIf="depositForm.get('amount')?.errors?.['required']">Amount is required</span>
              <span *ngIf="depositForm.get('amount')?.errors?.['min']">Minimum deposit amount is $0.01</span>
            </div>
          </div>

          <div class="form-group">
            <label for="description">Description (Optional)</label>
            <input 
              type="text" 
              id="description"
              formControlName="description"
              placeholder="e.g., Salary deposit, Gift money"
            />
          </div>

          <div class="error-message" *ngIf="errorMessage">
            {{ errorMessage }}
          </div>

          <div class="success-message" *ngIf="successMessage">
            {{ successMessage }}
          </div>

          <button 
            type="submit" 
            class="btn-primary btn-deposit" 
            [disabled]="depositForm.invalid || isLoading"
          >
            {{ isLoading ? 'Processing...' : 'Deposit Money' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .transaction-container {
      min-height: 100vh;
      background: #f7fafc;
      padding: 20px;
      display: flex;
      justify-content: center;
      align-items: center;
      font-family: 'Poppins', sans-serif;
    }

    .transaction-card {
      background: white;
      padding: 40px;
      border-radius: 20px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.08);
      width: 100%;
      max-width: 500px;
      border: 1px solid #e2e8f0;
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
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
      padding: 20px;
      border-radius: 12px;
      margin-bottom: 25px;
      border: 1px solid #e2e8f0;
    }

    .account-info h3 {
      margin: 0 0 15px 0;
      color: #2d3748;
      font-size: 18px;
      font-weight: 600;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
    }

    .info-row:last-child {
      margin-bottom: 0;
    }

    .label {
      color: #718096;
      font-weight: 500;
    }

    .value {
      color: #2d3748;
      font-weight: 600;
    }

    .value.balance {
      color: #48bb78;
      font-size: 18px;
    }

    .form-group {
      margin-bottom: 20px;
    }

    label {
      display: block;
      margin-bottom: 8px;
      color: #2d3748;
      font-weight: 500;
    }

    input {
      width: 100%;
      padding: 12px;
      border: 2px solid #e2e8f0;
      border-radius: 10px;
      font-size: 16px;
      transition: border-color 0.3s;
      box-sizing: border-box;
      font-family: 'Poppins', sans-serif;
    }

    input:focus {
      outline: none;
      border-color: #48bb78;
    }

    input.error {
      border-color: #f56565;
    }

    input[type="number"] {
      font-family: 'Poppins', monospace;
    }

    .error-message {
      color: #f56565;
      font-size: 14px;
      margin-top: 10px;
    }

    .success-message {
      color: #48bb78;
      font-size: 14px;
      margin-top: 10px;
      text-align: center;
      background: #c6f6d5;
      padding: 12px;
      border-radius: 8px;
      border: 1px solid #9ae6b4;
    }

    .btn-primary {
      width: 100%;
      padding: 15px;
      border: none;
      border-radius: 10px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: opacity 0.3s;
      margin-top: 10px;
      font-family: 'Poppins', sans-serif;
    }

    .btn-deposit {
      background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
      color: white;
    }

    .btn-primary:hover:not(:disabled) {
      opacity: 0.9;
    }

    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    @media (max-width: 768px) {
      .card-header {
        flex-direction: column;
        gap: 15px;
        align-items: flex-start;
      }

      .transaction-card {
        padding: 20px;
      }
    }
  `]
})
export class DepositComponent implements OnInit {
  depositForm: FormGroup;
  accountNumber: string = '';
  accountInfo: Account | null = null;
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private accountService: AccountService
  ) {
    this.depositForm = this.fb.group({
      amount: ['', [Validators.required, Validators.min(0.01)]],
      description: ['']
    });
  }

  ngOnInit(): void {
    this.accountNumber = this.route.snapshot.params['accountNumber'];
    if (this.accountNumber) {
      this.loadAccountInfo();
    }
  }

  loadAccountInfo(): void {
    this.accountService.getAccountInfo(this.accountNumber).subscribe({
      next: (account) => {
        this.accountInfo = account;
      },
      error: (error) => {
        this.errorMessage = 'Unable to load account information';
      }
    });
  }

  onSubmit(): void {
    if (this.depositForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const transactionData: TransactionDto = {
        amount: this.depositForm.value.amount,
        description: this.depositForm.value.description || undefined
      };

      this.accountService.deposit(this.accountNumber, transactionData).subscribe({
        next: (response) => {
          this.isLoading = false;
          if (response.success) {
            this.successMessage = `Deposit successful! New balance: $${response.newBalance.toFixed(2)}`;
            this.depositForm.reset();
            // Update account info
            if (this.accountInfo) {
              this.accountInfo.balance = response.newBalance;
            }
          } else {
            this.errorMessage = response.message;
          }
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = error.error?.message || 'An error occurred during the deposit';
        }
      });
    }
  }
}