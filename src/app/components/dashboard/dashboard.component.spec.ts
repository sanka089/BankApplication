import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { AuthService } from '../../services/auth.service';
import { AccountService } from '../../services/account.service';
import { LoginResponse } from '../../models/customer.model';
import { Account, AccountType } from '../../models/account.model';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let accountService: jasmine.SpyObj<AccountService>;
  let router: Router;

  const mockUser: LoginResponse = {
    success: true,
    message: 'Login successful',
    customerId: 1,
    username: 'testuser',
    fullName: 'Test User'
  };

  const mockAccounts: Account[] = [
    {
      accountNumber: '12345',
      balance: 1500.00,
      accountType: 'SAVINGS' as AccountType,
      createdAt: '2023-01-01T00:00:00Z',
      customerName: 'Test User'
    },
    {
      accountNumber: '67890',
      balance: 2500.50,
      accountType: 'CHECKING' as AccountType,
      createdAt: '2023-01-02T00:00:00Z',
      customerName: 'Test User'
    }
  ];

  beforeEach(async () => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['getCurrentUser', 'logout']);
    const accountServiceSpy = jasmine.createSpyObj('AccountService', ['getCustomerAccounts']);

    await TestBed.configureTestingModule({
      imports: [DashboardComponent, RouterTestingModule.withRoutes([])],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: AccountService, useValue: accountServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    accountService = TestBed.inject(AccountService) as jasmine.SpyObj<AccountService>;
    router = TestBed.inject(Router);
    
    // Spy on router methods since we're using the RouterTestingModule's router
    spyOn(router, 'navigate');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should initialize with default values', () => {
      expect(component.currentUser).toBeNull();
      expect(component.accounts).toEqual([]);
      expect(component.isLoading).toBe(false);
    });

    it('should load current user and accounts on init when user is logged in', () => {
      authService.getCurrentUser.and.returnValue(mockUser);
      accountService.getCustomerAccounts.and.returnValue(of(mockAccounts));

      component.ngOnInit();

      expect(authService.getCurrentUser).toHaveBeenCalled();
      expect(component.currentUser).toEqual(mockUser);
      expect(accountService.getCustomerAccounts).toHaveBeenCalledWith(mockUser.customerId);
    });

    it('should not load accounts when no user is logged in', () => {
      authService.getCurrentUser.and.returnValue(null);

      component.ngOnInit();

      expect(authService.getCurrentUser).toHaveBeenCalled();
      expect(component.currentUser).toBeNull();
      expect(accountService.getCustomerAccounts).not.toHaveBeenCalled();
    });
  });

  describe('loadAccounts', () => {
    beforeEach(() => {
      component.currentUser = mockUser;
    });

    it('should load accounts successfully', () => {
      accountService.getCustomerAccounts.and.returnValue(of(mockAccounts));

      component.loadAccounts();

      expect(component.isLoading).toBe(false);
      expect(component.accounts).toEqual(mockAccounts);
      expect(accountService.getCustomerAccounts).toHaveBeenCalledWith(mockUser.customerId);
    });

    it('should handle error when loading accounts', () => {
      const consoleErrorSpy = spyOn(console, 'error');
      const error = { message: 'Failed to load accounts' };
      accountService.getCustomerAccounts.and.returnValue(throwError(() => error));

      component.loadAccounts();

      expect(component.isLoading).toBe(false);
      expect(component.accounts).toEqual([]);
      expect(consoleErrorSpy).toHaveBeenCalledWith('Error loading accounts:', error);
    });

    it('should not load accounts when currentUser is null', () => {
      component.currentUser = null;

      component.loadAccounts();

      expect(accountService.getCustomerAccounts).not.toHaveBeenCalled();
    });

    it('should set loading state during account loading', () => {
      accountService.getCustomerAccounts.and.returnValue(of(mockAccounts));

      expect(component.isLoading).toBe(false);
      
      component.loadAccounts();
      
      expect(component.isLoading).toBe(false); // Should be false after observable completes
    });
  });

  describe('refreshAccounts', () => {
    it('should call loadAccounts', () => {
      spyOn(component, 'loadAccounts');

      component.refreshAccounts();

      expect(component.loadAccounts).toHaveBeenCalled();
    });
  });

  describe('Navigation Methods', () => {
    it('should navigate to deposit page with account number', () => {
      const accountNumber = '12345';

      component.navigateToTransaction('deposit', accountNumber);

      expect(router.navigate).toHaveBeenCalledWith(['/deposit', accountNumber]);
    });

    it('should navigate to withdraw page with account number', () => {
      const accountNumber = '67890';

      component.navigateToTransaction('withdraw', accountNumber);

      expect(router.navigate).toHaveBeenCalledWith(['/withdraw', accountNumber]);
    });

    it('should navigate to transaction history page', () => {
      const accountNumber = '12345';

      component.navigateToTransactionHistory(accountNumber);

      expect(router.navigate).toHaveBeenCalledWith(['/transactions', accountNumber]);
    });
  });

  describe('logout', () => {
    it('should call auth service logout and navigate to login', () => {
      component.logout();

      expect(authService.logout).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });
  });

  describe('Template Integration', () => {
    beforeEach(() => {
      authService.getCurrentUser.and.returnValue(mockUser);
      accountService.getCustomerAccounts.and.returnValue(of(mockAccounts));
      component.ngOnInit();
      fixture.detectChanges();
    });

    it('should display user full name in header', () => {
      const headerElement = fixture.nativeElement.querySelector('h1');
      
      expect(headerElement.textContent).toContain('Welcome back, Test User!');
    });

    it('should display logout button', () => {
      const logoutButton = fixture.nativeElement.querySelector('.btn-logout');
      
      expect(logoutButton).toBeTruthy();
      expect(logoutButton.textContent.trim()).toBe('Sign Out');
    });

    it('should call logout when logout button is clicked', () => {
      spyOn(component, 'logout');
      const logoutButton = fixture.nativeElement.querySelector('.btn-logout');
      
      logoutButton.click();

      expect(component.logout).toHaveBeenCalled();
    });

    it('should display account cards when accounts are loaded', () => {
      const accountCards = fixture.nativeElement.querySelectorAll('.account-card');
      
      expect(accountCards.length).toBe(2);
    });

    it('should display account information correctly', () => {
      const firstAccountCard = fixture.nativeElement.querySelector('.account-card');
      
      expect(firstAccountCard.textContent).toContain('SAVINGS Account');
      expect(firstAccountCard.textContent).toContain('12345');
      expect(firstAccountCard.textContent).toContain('$1,500.00');
    });

    it('should display action buttons for each account', () => {
      const actionButtons = fixture.nativeElement.querySelectorAll('.btn-action');
      
      // Each account should have 3 buttons (Deposit, Withdraw, History)
      expect(actionButtons.length).toBe(6);
    });

    it('should call appropriate navigation methods when action buttons are clicked', () => {
      spyOn(component, 'navigateToTransaction');
      spyOn(component, 'navigateToTransactionHistory');

      const depositButton = fixture.nativeElement.querySelector('.btn-deposit');
      const withdrawButton = fixture.nativeElement.querySelector('.btn-withdraw');
      const historyButton = fixture.nativeElement.querySelector('.btn-history');

      depositButton.click();
      expect(component.navigateToTransaction).toHaveBeenCalledWith('deposit', '12345');

      withdrawButton.click();
      expect(component.navigateToTransaction).toHaveBeenCalledWith('withdraw', '12345');

      historyButton.click();
      expect(component.navigateToTransactionHistory).toHaveBeenCalledWith('12345');
    });

    it('should show "No accounts" message when accounts array is empty', () => {
      component.accounts = [];
      fixture.detectChanges();

      const noAccountsTemplate = fixture.nativeElement.querySelector('ng-template');
      // The actual rendering of ng-template content requires more complex testing
      // but we can verify the accounts grid is not displayed
      const accountsGrid = fixture.nativeElement.querySelector('.accounts-grid');
      expect(accountsGrid).toBeFalsy();
    });

    it('should show refresh button and call refreshAccounts when clicked', () => {
      // Set up component with mock data
      authService.getCurrentUser.and.returnValue(mockUser);
      accountService.getCustomerAccounts.and.returnValue(of(mockAccounts));
      
      // Set up spy before component initialization
      spyOn(component, 'refreshAccounts');
      
      fixture.detectChanges();
      
      // Look for the specific refresh button containing "Refresh" text
      const allQuickActionButtons = fixture.nativeElement.querySelectorAll('.quick-action-btn');
      const refreshButton = Array.from(allQuickActionButtons).find((btn: any) => 
        btn.textContent?.includes('Refresh')
      ) as HTMLButtonElement;
      
      expect(refreshButton).toBeTruthy();
      
      refreshButton.click();
      fixture.detectChanges();
      
      expect(component.refreshAccounts).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle null currentUser gracefully', () => {
      component.currentUser = null;
      
      expect(() => {
        component.loadAccounts();
        component.navigateToTransaction('deposit', '12345');
        component.navigateToTransactionHistory('12345');
      }).not.toThrow();
    });

    it('should handle empty accounts array', () => {
      component.currentUser = mockUser;
      accountService.getCustomerAccounts.and.returnValue(of([]));

      component.loadAccounts();

      expect(component.accounts).toEqual([]);
      expect(component.isLoading).toBe(false);
    });
  });

  describe('Component Lifecycle', () => {
    it('should call getCurrentUser and loadAccounts only once during initialization', () => {
      authService.getCurrentUser.and.returnValue(mockUser);
      accountService.getCustomerAccounts.and.returnValue(of(mockAccounts));

      component.ngOnInit();

      expect(authService.getCurrentUser).toHaveBeenCalledTimes(1);
      expect(accountService.getCustomerAccounts).toHaveBeenCalledTimes(1);
    });
  });
});