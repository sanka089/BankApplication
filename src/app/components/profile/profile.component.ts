import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Customer, LoginResponse } from '../../models/customer.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="profile-container">
      <div class="profile-card">
        <div class="card-header">
          <h2>👤 My Profile</h2>
          <button class="btn-back" routerLink="/dashboard">← Back to Dashboard</button>
        </div>

        <div class="loading" *ngIf="isLoading">
          <div class="loading-spinner">Loading profile...</div>
        </div>

        <div class="error-message" *ngIf="errorMessage">
          {{ errorMessage }}
        </div>

        <div class="profile-content" *ngIf="!isLoading && profile">
          <div class="profile-section">
            <h3>Personal Information</h3>
            <div class="info-grid">
              <div class="info-item">
                <span class="label">Full Name:</span>
                <span class="value">{{ profile.firstName }} {{ profile.lastName }}</span>
              </div>
              <div class="info-item">
                <span class="label">Username:</span>
                <span class="value">{{ profile.username }}</span>
              </div>
              <div class="info-item">
                <span class="label">Email:</span>
                <span class="value">{{ profile.email }}</span>
              </div>
              <div class="info-item" *ngIf="profile.phoneNumber">
                <span class="label">Phone Number:</span>
                <span class="value">{{ profile.phoneNumber }}</span>
              </div>
              <div class="info-item">
                <span class="label">Customer ID:</span>
                <span class="value">{{ profile.id }}</span>
              </div>
              <div class="info-item">
                <span class="label">Member Since:</span>
                <span class="value">{{ formatDate(profile.createdAt) }}</span>
              </div>
            </div>
          </div>

          <div class="profile-actions">
            <button class="btn-primary" disabled>
              Edit Profile (Coming Soon)
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .profile-container {
      min-height: 100vh;
      background: #f7fafc;
      padding: 20px;
      display: flex;
      justify-content: center;
      align-items: center;
      font-family: 'Poppins', sans-serif;
    }

    .profile-card {
      background: white;
      padding: 40px;
      border-radius: 20px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.08);
      width: 100%;
      max-width: 600px;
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

    .profile-content {
      margin-top: 20px;
    }

    .profile-section h3 {
      color: #2d3748;
      margin-bottom: 20px;
      font-size: 18px;
      font-weight: 600;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 10px;
    }

    .info-grid {
      display: grid;
      gap: 20px;
    }

    .info-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px;
      background: #f7fafc;
      border-radius: 12px;
      border-left: 4px solid #38b2ac;
      border: 1px solid #e2e8f0;
    }

    .label {
      color: #718096;
      font-weight: 500;
    }

    .value {
      color: #2d3748;
      font-weight: 600;
    }

    .profile-actions {
      margin-top: 30px;
      text-align: center;
    }

    .btn-primary {
      padding: 12px 30px;
      background: linear-gradient(135deg, #38b2ac 0%, #319795 100%);
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 16px;
      font-weight: 500;
      cursor: pointer;
      transition: opacity 0.3s;
      font-family: 'Poppins', sans-serif;
    }

    .btn-primary:hover:not(:disabled) {
      opacity: 0.9;
    }

    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
      background: #a0aec0;
    }

    @media (max-width: 768px) {
      .profile-card {
        padding: 20px;
      }

      .card-header {
        flex-direction: column;
        gap: 15px;
        align-items: flex-start;
      }

      .info-item {
        flex-direction: column;
        align-items: flex-start;
        gap: 5px;
      }
    }
  `]
})
export class ProfileComponent implements OnInit {
  profile: Customer | null = null;
  currentUser: LoginResponse | null = null;
  isLoading = false;
  errorMessage = '';

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    if (this.currentUser) {
      this.loadProfile();
    } else {
      this.errorMessage = 'User not logged in';
    }
  }

  loadProfile(): void {
    if (!this.currentUser) return;

    this.isLoading = true;
    this.errorMessage = '';

    this.authService.getCustomerProfile(this.currentUser.customerId).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = 'Unable to load profile information';
        this.isLoading = false;
      }
    });
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
}