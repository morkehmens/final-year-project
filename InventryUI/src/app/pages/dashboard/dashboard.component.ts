import { HttpErrorResponse } from '@angular/common/http';
import { Component, ViewEncapsulation, OnInit } from '@angular/core';
import { DeviceCategoryReport } from 'src/app/_interface/inventory/device';
import { RepositoryService } from 'src/app/shared/services/repository.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class AppDashboardComponent implements OnInit {
  deviceReports: DeviceCategoryReport[] = [];
  errorMessage: string = '';

  // Chart data for ngx-charts
  pieChartData: any[] = [];
  barChartData: any[] = [];

  // Chart options
  showLegend = true;
  showLabels = true;
  explodeSlices = false;
  doughnut = false;
  legendPosition: any = 'right';
  arcWidth = 0.25;
  view: [number, number] = [800, 400]; // Optimal size for full-width pie chart
  colorScheme: any = {
    domain: [
      '#5AA454',
      '#A10A28',
      '#C7B42C',
      '#AAAAAA',
      '#7aa3e5',
      '#a8385d',
      '#aae3f5',
    ],
  };

  // Bar chart options
  showXAxis = true;
  showYAxis = true;
  gradient = false;
  showXAxisLabel = true;
  showYAxisLabel = true;
  xAxisLabel = 'Categories';
  yAxisLabel = 'Number of Devices';

  // Summary statistics
  totalDevices = 0;
  totalAvailable = 0;
  totalFaulty = 0;
  totalCategories = 0;

  // Table columns
  displayedColumns: string[] = [
    'category',
    'total',
    'available',
    'faulty',
    'status',
  ];

  constructor(private repositoryService: RepositoryService) {}

  ngOnInit(): void {
    this.getDeviceCategoryReport();
    this.setOptimalChartSize();
  }

  private setOptimalChartSize(): void {
    // Responsive chart sizing based on screen width for full-width layout
    const screenWidth = window.innerWidth;
    if (screenWidth <= 768) {
      this.view = [350, 350];
      this.legendPosition = 'below';
    } else if (screenWidth <= 1200) {
      this.view = [600, 380];
      this.legendPosition = 'right';
    } else {
      this.view = [800, 400];
      this.legendPosition = 'right';
    }
  }

  public getDeviceCategoryReport = () => {
    const addressUri: string = `api/devices/count`;
    this.repositoryService.getData(addressUri).subscribe(
      (res) => {
        this.deviceReports = res as DeviceCategoryReport[];
        console.log('Device Reports Data:', this.deviceReports);

        // Validate and fix data consistency
        this.deviceReports = this.deviceReports.map((report) => {
          console.log(
            `${report.categoryName}: Total=${report.totalDevices}, Available=${
              report.available
            }, Faulty=${report.faulty}, Sum=${report.available + report.faulty}`
          );

          // If totalDevices doesn't match available + faulty, use the sum
          if (report.totalDevices !== report.available + report.faulty) {
            console.warn(
              `Data inconsistency for ${report.categoryName}: totalDevices=${
                report.totalDevices
              } but available+faulty=${report.available + report.faulty}`
            );
            report.totalDevices = report.available + report.faulty;
          }

          return report;
        });

        this.prepareChartData();
        this.calculateSummaryStats();
      },
      (error) => {
        this.errorMessage = error.message;
      }
    );
  };

  private prepareChartData() {
    // Prepare pie chart data
    this.pieChartData = this.deviceReports.map((report) => ({
      name: report.categoryName,
      value: report.totalDevices,
    }));

    // Prepare bar chart data
    this.barChartData = [
      {
        name: 'Available',
        series: this.deviceReports.map((report) => ({
          name: report.categoryName,
          value: report.available,
        })),
      },
      {
        name: 'Faulty',
        series: this.deviceReports.map((report) => ({
          name: report.categoryName,
          value: report.faulty,
        })),
      },
    ];
  }

  private calculateSummaryStats() {
    this.totalDevices = this.deviceReports.reduce(
      (sum, report) => sum + report.totalDevices,
      0
    );
    this.totalAvailable = this.deviceReports.reduce(
      (sum, report) => sum + report.available,
      0
    );
    this.totalFaulty = this.deviceReports.reduce(
      (sum, report) => sum + report.faulty,
      0
    );
    this.totalCategories = this.deviceReports.length;
  }

  onSelect(data: any): void {
    console.log('Item clicked', JSON.parse(JSON.stringify(data)));
  }

  onActivate(data: any): void {
    console.log('Activate', JSON.parse(JSON.stringify(data)));
  }

  onDeactivate(data: any): void {
    console.log('Deactivate', JSON.parse(JSON.stringify(data)));
  }

  getHealthPercentage(available: number, total: number): number {
    if (!total || total === 0) return 0;
    return (available / total) * 100;
  }

  getHealthClass(available: number, total: number): string {
    const percentage = this.getHealthPercentage(available, total);
    if (percentage >= 80) return 'health-excellent';
    if (percentage >= 60) return 'health-good';
    if (percentage >= 40) return 'health-warning';
    return 'health-critical';
  }
}
