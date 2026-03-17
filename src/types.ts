export interface EmployeePerformance {
  id: string;
  employee_id: string;
  month_date: string;
  consultations_count: number;
  prev_month_consultations: number;
  weekly_revenue_met: boolean;
  surgery_scheduled: boolean;
  google_reviews_count: number;
  fixed_salary: number;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'employee';
}
