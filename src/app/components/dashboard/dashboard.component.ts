import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { AccountService } from '../../services/account.service';
import { Account } from '../../models/account.model';
import { LoginResponse } from '../../models/customer.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard-container">
      <header class="dashboard-header">
        <div class="header-content">
          <h1>Welcome back, {{ currentUser?.fullName }}!</h1>
          <button class="btn-logout" (click)="logout()">Sign Out</button>
        </div>
      </header>

      <div class="dashboard-content">
        <div class="accounts-section">
          <h2>Your Accounts</h2>
          
          <div class="accounts-grid" *ngIf="accounts.length > 0; else noAccounts">
            <div class="account-card" *ngFor="let account of accounts">
              <div class="account-header">
                <h3>{{ account.accountType }} Account</h3>
                <span class="account-number">{{ account.accountNumber }}</span>
              </div>
              <div class="account-balance">
                <span class="balance-label">Available Balance</span>
                <span class="balance-amount">\${{ account.balance | number:'1.2-2' }}</span>
              </div>
              <div class="account-actions">
                <button 
                  class="btn-action btn-deposit" 
                  (click)="navigateToTransaction('deposit', account.accountNumber)"
                >
                  Deposit
                </button>
                <button 
                  class="btn-action btn-withdraw" 
                  (click)="navigateToTransaction('withdraw', account.accountNumber)"
                >
                  Withdraw
                </button>
                <button 
                  class="btn-action btn-history" 
                  (click)="navigateToTransactionHistory(account.accountNumber)"
                >
                  History
                </button>
              </div>
            </div>
          </div>

          <ng-template #noAccounts>
            <div class="no-accounts">
              <p>No accounts found. Please contact customer service to set up your accounts.</p>
            </div>
          </ng-template>
        </div>

        <div class="quick-actions">
          <h3>Quick Actions</h3>
          <div class="actions-grid">
            <button class="quick-action-btn" routerLink="/profile">
              <span class="icon">👤</span>
              <span>Profile</span>
            </button>
            <button class="quick-action-btn" (click)="refreshAccounts()">
              <span class="icon">🔄</span>
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      <div class="loading-overlay" *ngIf="isLoading">
        <div class="loading-spinner">Loading...</div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      min-height: 100vh;
      background: #f7fafc;
      font-family: 'Poppins', sans-serif;
    }

    .dashboard-header {
      background: linear-gradient(135deg, #38b2ac 0%, #319795 100%);
      color: white;
      padding: 20px 0;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }

    .header-content {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .header-content h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 600;
    }

    .btn-logout {
      background: rgba(255,255,255,0.2);
      color: white;
      border: 1px solid rgba(255,255,255,0.3);
      padding: 10px 20px;
      border-radius: 8px;
      cursor: pointer;
      transition: background 0.3s;
      font-family: 'Poppins', sans-serif;
      font-weight: 500;
    }

    .btn-logout:hover {
      background: rgba(255,255,255,0.3);
    }

    .dashboard-content {
      max-width: 1200px;
      margin: 0 auto;
      padding: 40px 20px;
    }

    .accounts-section h2 {
      color: #2d3748;
      margin-bottom: 30px;
      font-size: 24px;
      font-weight: 600;
    }

    .accounts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
      gap: 20px;
      margin-bottom: 40px;
    }

    .account-card {
      background: white;
      padding: 25px;
      border-radius: 15px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.08);
      transition: transform 0.3s;
      border: 1px solid #e2e8f0;
    }

    .account-card:hover {
      transform: translateY(-5px);
    }

    .account-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }

    .account-header h3 {
      margin: 0;
      color: #2d3748;
      font-size: 18px;
      font-weight: 600;
    }

    .account-number {
      color: #718096;
      font-size: 14px;
      font-family: 'Poppins', monospace;
    }

    .account-balance {
      text-align: center;
      margin-bottom: 25px;
    }

    .balance-label {
      display: block;
      color: #718096;
      font-size: 14px;
      margin-bottom: 5px;
    }

    .balance-amount {
      display: block;
      font-size: 32px;
      font-weight: bold;
      color: #48bb78;
    }

    .account-actions {
      display: flex;
      gap: 10px;
    }

    .btn-action {
      flex: 1;
      padding: 10px;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-weight: 500;
      transition: opacity 0.3s;
      font-family: 'Poppins', sans-serif;
    }

    .btn-action:hover {
      opacity: 0.8;
    }

    .btn-deposit {
      background: #48bb78;
      color: white;
    }

    .btn-withdraw {
      background: #f56565;
      color: white;
    }

    .btn-history {
      background: #4299e1;
      color: white;
    }

    .no-accounts {
      text-align: center;
      padding: 40px;
      color: #718096;
    }

    .quick-actions {
      background: white;
      padding: 25px;
      border-radius: 15px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.08);
      border: 1px solid #e2e8f0;
    }

    .quick-actions h3 {
      margin: 0 0 20px 0;
      color: #2d3748;
      font-weight: 600;
    }

    .actions-grid {
      display: flex;
      gap: 15px;
    }

    .quick-action-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      padding: 20px;
      background: #f7fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.3s;
      min-width: 100px;
      font-family: 'Poppins', sans-serif;
    }

    .quick-action-btn:hover {
      background: #edf2f7;
      transform: translateY(-2px);
    }

    .quick-action-btn .icon {
      font-size: 24px;
    }

    .loading-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0,0,0,0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
    }

    .loading-spinner {
      background: white;
      padding: 20px 40px;
      border-radius: 15px;
      font-size: 18px;
      font-family: 'Poppins', sans-serif;
    }

    @media (max-width: 768px) {
      .header-content {
        flex-direction: column;
        gap: 15px;
      }

      .header-content h1 {
        font-size: 22px;
      }

      .accounts-grid {
        grid-template-columns: 1fr;
      }

      .account-actions {
        flex-direction: column;
      }

      .actions-grid {
        flex-direction: column;
      }
    }
  `]
})
export class DashboardComponent implements OnInit {
  currentUser: LoginResponse | null = null;
  accounts: Account[] = [];
  isLoading = false;

  constructor(
    private authService: AuthService,
    private accountService: AccountService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    if (this.currentUser) {
      this.loadAccounts();
    }
  }

  loadAccounts(): void {
    if (!this.currentUser) return;

    this.isLoading = true;
    this.accountService.getCustomerAccounts(this.currentUser.customerId).subscribe({
      next: (accounts) => {
        this.accounts = accounts;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading accounts:', error);
        this.isLoading = false;
      }
    });
  }

  refreshAccounts(): void {
    this.loadAccounts();
  }

  navigateToTransaction(type: 'deposit' | 'withdraw', accountNumber: string): void {
    this.router.navigate([`/${type}`, accountNumber]);
  }

  navigateToTransactionHistory(accountNumber: string): void {
    this.router.navigate(['/transactions', accountNumber]);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}