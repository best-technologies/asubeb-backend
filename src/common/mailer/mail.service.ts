import { Injectable } from '@nestjs/common';
import { SendMailProps } from './providers/mail-provider.interface';
import {
  sendMail,
  sendStudentResultEmail as sendStudentResultEmailHelper,
  sendSubebOfficerWelcomeEmail as sendSubebOfficerWelcomeEmailHelper,
  sendSchoolItWelcomeEmail as sendSchoolItWelcomeEmailHelper,
  sendPasswordResetOtpEmail as sendPasswordResetOtpEmailHelper,
  sendAdminWelcomeEmail as sendAdminWelcomeEmailHelper,
  sendAdminUpgradeEmail as sendAdminUpgradeEmailHelper,
} from './send-mail';
import { StudentResultEmailPayload } from '../helpers/email-templates/student-result.template';
import { SubebOfficerWelcomeEmailPayload } from '../helpers/email-templates/subeb-officer-welcome.template';
import { SchoolItWelcomeEmailPayload } from '../helpers/email-templates/school-it-welcome.template';
import { PasswordResetOtpEmailPayload } from '../helpers/email-templates/password-reset-otp.template';
import { AdminWelcomeEmailPayload } from '../helpers/email-templates/admin-welcome.template';
import { AdminUpgradeEmailPayload } from '../helpers/email-templates/admin-upgrade.template';

@Injectable()
export class MailService {
  async sendMail(payload: SendMailProps): Promise<void> {
    return sendMail(payload);
  }

  async sendStudentResultEmail(
    to: string,
    payload: StudentResultEmailPayload,
  ): Promise<void> {
    return sendStudentResultEmailHelper(to, payload);
  }

  async sendSubebOfficerWelcomeEmail(
    to: string,
    payload: SubebOfficerWelcomeEmailPayload,
  ): Promise<void> {
    return sendSubebOfficerWelcomeEmailHelper(to, payload);
  }

  async sendSchoolItWelcomeEmail(
    to: string,
    payload: SchoolItWelcomeEmailPayload,
  ): Promise<void> {
    return sendSchoolItWelcomeEmailHelper(to, payload);
  }

  async sendPasswordResetOtpEmail(
    to: string,
    payload: PasswordResetOtpEmailPayload,
  ): Promise<void> {
    return sendPasswordResetOtpEmailHelper(to, payload);
  }

  async sendAdminWelcomeEmail(
    to: string,
    payload: AdminWelcomeEmailPayload,
  ): Promise<void> {
    return sendAdminWelcomeEmailHelper(to, payload);
  }

  async sendAdminUpgradeEmail(
    to: string,
    payload: AdminUpgradeEmailPayload,
  ): Promise<void> {
    return sendAdminUpgradeEmailHelper(to, payload);
  }
}
