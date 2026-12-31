import { Module } from '@nestjs/common';
import { DashboardModule } from './dashboard/dashboard.module';
import { SchoolModule } from './school/school.module';
import { StudentModule } from './student/student.module';
import { ClassModule } from './class/class.module';
import { LgaModule } from './lga/lga.module';
import { ExcelUploadModule } from './excel-upload/excel-upload.module';
import { BigQueryImportModule } from './bigquery-import/bigquery-import.module';
import { SubebOfficersModule } from './subeb-officers/subeb-officers.module';
import { EnrollmentModule } from './enrollment/enrollment.module';
import { AuditLogModule } from './audit-log/audit-log.module';
import { AdminUsersModule } from './admin-users/admin-users.module';

@Module({
  imports: [
    DashboardModule,
    SchoolModule,
    StudentModule,
    ClassModule,
    LgaModule,
    ExcelUploadModule,
    BigQueryImportModule,
    SubebOfficersModule,
    EnrollmentModule,
    AuditLogModule,
    AdminUsersModule,
  ],
  exports: [
    DashboardModule,
    SchoolModule,
    StudentModule,
    ClassModule,
    LgaModule,
    ExcelUploadModule,
    BigQueryImportModule,
    SubebOfficersModule,
    EnrollmentModule,
    AdminUsersModule,
  ],
})
export class AdminModule {} 