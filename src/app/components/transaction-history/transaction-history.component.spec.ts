import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { TransactionHistoryComponent } from './transaction-history.component';
import { AccountService } from '../../services/account.service';
import { Transaction, TransactionType } from '../../models/account.model';

describe('TransactionHistoryComponent', () => {
  let component: TransactionHistoryComponent;
  let fixture: ComponentFixture<TransactionHistoryComponent>;
  let accountService: jasmine.SpyObj<AccountService>;
  let activatedRoute: any;

  const mockTransactions: Transaction[] = [
    {
      id: 1,
      amount: 500.00,
      type: 'DEPOSIT' as TransactionType,
      description: 'Salary deposit',
      transactionDate: '2023-01-15T10:00:00Z',
      balanceAfter: 2000.00
    },
    {
      id: 2,
      amount: 200.00,
      type: 'WITHDRAWAL' as TransactionType,
      description: 'ATM withdrawal',
      transactionDate: '2023-01-14T15:30:00Z',
      balanceAfter: 1500.00
    }
  ];

  beforeEach(async () => {
    const accountServiceSpy = jasmine.createSpyObj('AccountService', [
      'getTransactionHistory', 
      'getTransactionsByDateRange'
    ]);
    const activatedRouteMock = {
      snapshot: {
        params: { accountNumber: '12345' }
      }
    };

    await TestBed.configureTestingModule({
      imports: [TransactionHistoryComponent, ReactiveFormsModule],
      providers: [
        { provide: AccountService, useValue: accountServiceSpy },
        { provide: ActivatedRoute, useValue: activatedRouteMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionHistoryComponent);
    component = fixture.componentInstance;
    accountService = TestBed.inject(AccountService) as jasmine.SpyObj<AccountService>;
    activatedRoute = TestBed.inject(ActivatedRoute);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should initialize with default values', () => {
      expect(component.accountNumber).toBe('');
      expect(component.transactions).toEqual([]);
      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('');
    });

    it('should initialize filter form with default values', () => {
      expect(component.filterForm.get('startDate')?.value).toBe('');
      expect(component.filterForm.get('endDate')?.value).toBe('');
      expect(component.filterForm.get('limit')?.value).toBe(50);
    });

    it('should load transactions on init', () => {
      accountService.getTransactionHistory.and.returnValue(of(mockTransactions));

      component.ngOnInit();

      expect(component.accountNumber).toBe('12345');
      expect(accountService.getTransactionHistory).toHaveBeenCalledWith('12345', 50);
      expect(component.transactions).toEqual(mockTransactions);
    });
  });

  describe('loadTransactions', () => {
    beforeEach(() => {
      component.accountNumber = '12345';
    });

    it('should load transactions successfully', () => {
      accountService.getTransactionHistory.and.returnValue(of(mockTransactions));
      const consoleLogSpy = spyOn(console, 'log');

      component.loadTransactions();

      expect(component.isLoading).toBe(false);
      expect(component.transactions).toEqual(mockTransactions);
      expect(component.errorMessage).toBe('');
      expect(consoleLogSpy).toHaveBeenCalledWith('Raw transaction data:', mockTransactions);
    });

    it('should handle error when loading transactions', () => {
      const error = { message: 'Failed to load transactions' };
      accountService.getTransactionHistory.and.returnValue(throwError(() => error));

      component.loadTransactions();

      expect(component.isLoading).toBe(false);
      expect(component.transactions).toEqual([]);
      expect(component.errorMessage).toBe('Unable to load transaction history');
    });

    it('should use custom limit from form', () => {
      component.filterForm.patchValue({ limit: 25 });
      accountService.getTransactionHistory.and.returnValue(of(mockTransactions));

      component.loadTransactions();

      expect(accountService.getTransactionHistory).toHaveBeenCalledWith('12345', 25);
    });

    it('should use default limit when form value is empty', () => {
      component.filterForm.patchValue({ limit: null });
      accountService.getTransactionHistory.and.returnValue(of(mockTransactions));

      component.loadTransactions();

      expect(accountService.getTransactionHistory).toHaveBeenCalledWith('12345', 50);
    });
  });

  describe('applyDateFilter', () => {
    beforeEach(() => {
      component.accountNumber = '12345';
    });

    it('should apply date filter successfully', () => {
      const startDate = '2023-01-01T00:00:00';
      const endDate = '2023-01-31T23:59:59';
      
      component.filterForm.patchValue({
        startDate,
        endDate
      });

      accountService.getTransactionsByDateRange.and.returnValue(of(mockTransactions));
      const consoleLogSpy = spyOn(console, 'log');

      component.applyDateFilter();

      expect(component.isLoading).toBe(false);
      expect(accountService.getTransactionsByDateRange).toHaveBeenCalledWith(
        '12345',
        startDate,
        endDate
      );
      expect(component.transactions).toEqual(mockTransactions);
      expect(consoleLogSpy).toHaveBeenCalledWith('Raw transaction data (date filtered):', mockTransactions);
    });

    it('should show error when start date is missing', () => {
      component.filterForm.patchValue({
        startDate: '',
        endDate: '2023-01-31T23:59:59'
      });

      component.applyDateFilter();

      expect(component.errorMessage).toBe('Please select both start and end dates');
      expect(accountService.getTransactionsByDateRange).not.toHaveBeenCalled();
    });

    it('should show error when end date is missing', () => {
      component.filterForm.patchValue({
        startDate: '2023-01-01T00:00:00',
        endDate: ''
      });

      component.applyDateFilter();

      expect(component.errorMessage).toBe('Please select both start and end dates');
      expect(accountService.getTransactionsByDateRange).not.toHaveBeenCalled();
    });

    it('should handle error when applying date filter', () => {
      const startDate = '2023-01-01T00:00:00';
      const endDate = '2023-01-31T23:59:59';
      
      component.filterForm.patchValue({
        startDate,
        endDate
      });

      const error = { message: 'Date range error' };
      accountService.getTransactionsByDateRange.and.returnValue(throwError(() => error));

      component.applyDateFilter();

      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('Unable to load transaction history for the selected date range');
    });
  });

  describe('clearFilters', () => {
    it('should reset form and reload transactions', () => {
      component.filterForm.patchValue({
        startDate: '2023-01-01T00:00:00',
        endDate: '2023-01-31T23:59:59',
        limit: 25
      });
      
      accountService.getTransactionHistory.and.returnValue(of(mockTransactions));
      spyOn(component, 'loadTransactions');

      component.clearFilters();

      expect(component.filterForm.get('startDate')?.value).toBeNull();
      expect(component.filterForm.get('endDate')?.value).toBeNull();
      expect(component.filterForm.get('limit')?.value).toBe(50);
      expect(component.loadTransactions).toHaveBeenCalled();
    });
  });

  describe('Utility Methods', () => {
    describe('formatDate', () => {
      it('should format date string correctly', () => {
        const dateString = '2023-01-15T10:30:00Z';
        const formatted = component.formatDate(dateString);
        
        expect(formatted).toMatch(/Jan 15, 2023/);
        expect(formatted).toMatch(/\d{1,2}:\d{2}/); // Match time format regardless of timezone
      });

      it('should handle invalid date string', () => {
        const invalidDate = 'invalid-date';
        const formatted = component.formatDate(invalidDate);
        
        expect(formatted).toBe('Invalid Date');
      });
    });

    describe('getTransactionType', () => {
      it('should return transaction type from type field', () => {
        const transaction = { type: 'DEPOSIT' };
        
        expect(component.getTransactionType(transaction)).toBe('DEPOSIT');
      });

      it('should return transaction type from transactionType field', () => {
        const transaction = { transactionType: 'WITHDRAWAL' };
        
        expect(component.getTransactionType(transaction)).toBe('WITHDRAWAL');
      });

      it('should prefer transactionType over type field', () => {
        const transaction = { 
          type: 'DEPOSIT',
          transactionType: 'WITHDRAWAL'
        };
        
        expect(component.getTransactionType(transaction)).toBe('WITHDRAWAL');
      });

      it('should handle case-insensitive types', () => {
        const transaction = { type: 'deposit' };
        
        expect(component.getTransactionType(transaction)).toBe('DEPOSIT');
      });

      it('should return UNKNOWN for null/undefined transaction', () => {
        expect(component.getTransactionType(null)).toBe('UNKNOWN');
        expect(component.getTransactionType(undefined)).toBe('UNKNOWN');
        expect(component.getTransactionType({})).toBe('UNKNOWN');
      });

      it('should return UNKNOWN for non-string type', () => {
        const transaction = { type: 123 };
        
        expect(component.getTransactionType(transaction)).toBe('UNKNOWN');
      });
    });

    describe('isDeposit', () => {
      it('should return true for deposit transactions', () => {
        const transaction = { type: 'DEPOSIT' };
        
        expect(component.isDeposit(transaction)).toBe(true);
      });

      it('should return false for non-deposit transactions', () => {
        const transaction = { type: 'WITHDRAWAL' };
        
        expect(component.isDeposit(transaction)).toBe(false);
      });

      it('should return false for unknown transaction types', () => {
        const transaction = { type: 'UNKNOWN' };
        
        expect(component.isDeposit(transaction)).toBe(false);
      });
    });

    describe('isWithdrawal', () => {
      it('should return true for withdrawal transactions', () => {
        const transaction = { type: 'WITHDRAWAL' };
        
        expect(component.isWithdrawal(transaction)).toBe(true);
      });

      it('should return false for non-withdrawal transactions', () => {
        const transaction = { type: 'DEPOSIT' };
        
        expect(component.isWithdrawal(transaction)).toBe(false);
      });

      it('should return false for unknown transaction types', () => {
        const transaction = { type: 'UNKNOWN' };
        
        expect(component.isWithdrawal(transaction)).toBe(false);
      });
    });
  });

  describe('Template Integration', () => {
    beforeEach(() => {
      accountService.getTransactionHistory.and.returnValue(of(mockTransactions));
      component.ngOnInit();
      fixture.detectChanges();
    });

    it('should display account number in header', () => {
      const accountInfo = fixture.nativeElement.querySelector('.account-info h3');
      
      expect(accountInfo.textContent).toContain('Account: 12345');
    });

    it('should display transactions when loaded', () => {
      const transactionItems = fixture.nativeElement.querySelectorAll('.transaction-item');
      
      expect(transactionItems.length).toBe(2);
    });

    it('should display transaction details correctly', () => {
      const firstTransaction = fixture.nativeElement.querySelector('.transaction-item');
      
      expect(firstTransaction.textContent).toContain('Deposit');
      expect(firstTransaction.textContent).toContain('Salary deposit');
      expect(firstTransaction.textContent).toContain('+$500.00');
      expect(firstTransaction.textContent).toContain('$2,000.00');
    });

    it('should show loading state', () => {
      component.isLoading = true;
      fixture.detectChanges();

      const loadingElement = fixture.nativeElement.querySelector('.loading');
      
      expect(loadingElement).toBeTruthy();
      expect(loadingElement.textContent).toContain('Loading transactions...');
    });

    it('should show error message when present', () => {
      component.errorMessage = 'Failed to load transactions';
      fixture.detectChanges();

      const errorElement = fixture.nativeElement.querySelector('.error-message');
      
      expect(errorElement.textContent.trim()).toBe('Failed to load transactions');
    });

    it('should have filter form controls', () => {
      const startDateInput = fixture.nativeElement.querySelector('#startDate');
      const endDateInput = fixture.nativeElement.querySelector('#endDate');
      const limitSelect = fixture.nativeElement.querySelector('#limit');
      
      expect(startDateInput).toBeTruthy();
      expect(endDateInput).toBeTruthy();
      expect(limitSelect).toBeTruthy();
    });

    it('should call applyDateFilter when filter form is submitted', () => {
      spyOn(component, 'applyDateFilter');
      
      const form = fixture.nativeElement.querySelector('form');
      form.dispatchEvent(new Event('submit'));

      expect(component.applyDateFilter).toHaveBeenCalled();
    });

    it('should call clearFilters when clear button is clicked', () => {
      spyOn(component, 'clearFilters');
      
      const clearButton = fixture.nativeElement.querySelector('.btn-clear');
      clearButton.click();

      expect(component.clearFilters).toHaveBeenCalled();
    });

    it('should disable filter buttons when loading', () => {
      component.isLoading = true;
      fixture.detectChanges();

      const filterButton = fixture.nativeElement.querySelector('.btn-filter');
      const clearButton = fixture.nativeElement.querySelector('.btn-clear');
      
      expect(filterButton.disabled).toBe(true);
      expect(clearButton.disabled).toBe(true);
    });

    it('should have back to dashboard link', () => {
      const backButton = fixture.nativeElement.querySelector('.btn-back');
      
      expect(backButton).toBeTruthy();
      expect(backButton.getAttribute('routerLink')).toBe('/dashboard');
    });

    it('should show appropriate icons for transaction types', () => {
      const typeIcons = fixture.nativeElement.querySelectorAll('.type-icon');
      
      expect(typeIcons[0].textContent.trim()).toBe('💰'); // Deposit
      expect(typeIcons[1].textContent.trim()).toBe('💸'); // Withdrawal
    });

    it('should apply correct CSS classes for transaction types', () => {
      const transactionItems = fixture.nativeElement.querySelectorAll('.transaction-item');
      
      expect(transactionItems[0]).toHaveClass('deposit');
      expect(transactionItems[1]).toHaveClass('withdrawal');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty transaction list', () => {
      accountService.getTransactionHistory.and.returnValue(of([]));

      component.loadTransactions();

      expect(component.transactions).toEqual([]);
      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toBe('');
    });

    it('should handle transactions without description', () => {
      const transactionsWithoutDescription = [
        {
          id: 1,
          amount: 100.00,
          type: 'DEPOSIT' as TransactionType,
          transactionDate: '2023-01-15T10:00:00Z',
          balanceAfter: 1100.00
        }
      ];

      accountService.getTransactionHistory.and.returnValue(of(transactionsWithoutDescription));
      component.loadTransactions();
      fixture.detectChanges();

      const transactionItem = fixture.nativeElement.querySelector('.transaction-item');
      const descriptionElement = transactionItem.querySelector('.transaction-description');
      
      expect(descriptionElement).toBeFalsy();
    });
  });
});