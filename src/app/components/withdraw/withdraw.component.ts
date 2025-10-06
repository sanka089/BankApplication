import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AccountService } from '../../services/account.service';
import { Account, TransactionDto } from '../../models/account.model';

@Component({
  selector: 'app-withdraw',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="transaction-container">
      <div class="transaction-card">
        <div class="card-header">
          <h2>💸 Withdraw Money</h2>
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
            <span class="label">Available Balance:</span>
            <span class="value balance">\${{ accountInfo.balance | number:'1.2-2' }}</span>
          </div>
        </div>

        <form [formGroup]="withdrawForm" (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label for="amount">Withdrawal Amount</label>
            <input 
              type="number" 
              id="amount"
              formControlName="amount"
              step="0.01"
              min="0.01"
              [max]="accountInfo?.balance || 0"
              placeholder="0.00"
              [class.error]="withdrawForm.get('amount')?.invalid && withdrawForm.get('amount')?.touched"
            />
            <div class="error-message" *ngIf="withdrawForm.get('amount')?.invalid && withdrawForm.get('amount')?.touched">
              <span *ngIf="withdrawForm.get('amount')?.errors?.['required']">Amount is required</span>
              <span *ngIf="withdrawForm.get('amount')?.errors?.['min']">Minimum withdrawal amount is $0.01</span>
              <span *ngIf="withdrawForm.get('amount')?.errors?.['max']">Amount cannot exceed available balance</span>
            </div>
            <div class="balance-hint" *ngIf="accountInfo">
              Maximum withdrawal: \${{ accountInfo.balance | number:'1.2-2' }}
            </div>
          </div>

          <div class="form-group">
            <label for="description">Description (Optional)</label>
            <input 
              type="text" 
              id="description"
              formControlName="description"
              placeholder="e.g., ATM withdrawal, Cash for shopping"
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
            class="btn-primary btn-withdraw" 
            [disabled]="withdrawForm.invalid || isLoading || !hasSufficientFunds()"
          >
            {{ isLoading ? 'Processing...' : 'Withdraw Money' }}
          </button>

          <div class="insufficient-funds" *ngIf="!hasSufficientFunds() && withdrawForm.get('amount')?.value > 0">
            ⚠️ Insufficient funds for this withdrawal
          </div>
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
      color: #f56565;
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
      border-color: #f56565;
    }

    input.error {
      border-color: #f56565;
    }

    input[type="number"] {
      font-family: 'Poppins', monospace;
    }

    .balance-hint {
      color: #718096;
      font-size: 12px;
      margin-top: 5px;
      font-style: italic;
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

    .insufficient-funds {
      color: #f56565;
      font-size: 14px;
      text-align: center;
      margin-top: 10px;
      background: #fed7d7;
      padding: 10px;
      border-radius: 8px;
      border: 1px solid #feb2b2;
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

    .btn-withdraw {
      background: linear-gradient(135deg, #f56565 0%, #e53e3e 100%);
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
export class WithdrawComponent implements OnInit {
  withdrawForm: FormGroup;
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
    this.withdrawForm = this.fb.group({
      amount: ['', [Validators.required, Validators.min(0.01)]],
      description: ['']
    });
  }

  ngOnInit(): void {
    this.accountNumber = this.route.snapshot.params['accountNumber'];
    if (this.accountNumber) {
      this.loadAccountInfo();
    }

    // Add max validator when account info is loaded
    this.withdrawForm.get('amount')?.valueChanges.subscribe(() => {
      this.updateValidators();
    });
  }

  loadAccountInfo(): void {
    this.accountService.getAccountInfo(this.accountNumber).subscribe({
      next: (account) => {
        this.accountInfo = account;
        this.updateValidators();
      },
      error: (error) => {
        this.errorMessage = 'Unable to load account information';
      }
    });
  }

  updateValidators(): void {
    if (this.accountInfo) {
      const amountControl = this.withdrawForm.get('amount');
      amountControl?.setValidators([
        Validators.required,
        Validators.min(0.01),
        Validators.max(this.accountInfo.balance)
      ]);
      amountControl?.updateValueAndValidity();
    }
  }

  hasSufficientFunds(): boolean {
    if (!this.accountInfo) return false;
    const amount = this.withdrawForm.get('amount')?.value;
    return !amount || amount <= this.accountInfo.balance;
  }

  onSubmit(): void {
    if (this.withdrawForm.valid && this.hasSufficientFunds()) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const transactionData: TransactionDto = {
        amount: this.withdrawForm.value.amount,
        description: this.withdrawForm.value.description || undefined
      };

      this.accountService.withdraw(this.accountNumber, transactionData).subscribe({
        next: (response) => {
          this.isLoading = false;
          if (response.success) {
            this.successMessage = `Withdrawal successful! New balance: $${response.newBalance.toFixed(2)}`;
            this.withdrawForm.reset();
            // Update account info
            if (this.accountInfo) {
              this.accountInfo.balance = response.newBalance;
            }
            this.updateValidators();
          } else {
            this.errorMessage = response.message;
          }
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = error.error?.message || 'An error occurred during the withdrawal';
        }
      });
    }
  }
}