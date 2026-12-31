import { SendMailProps } from './providers/mail-provider.interface';
import { getEmailProvider, sendWithGmail } from './providers/gmail.provider';
import { sendWithSendGrid } from './providers/sendgrid.provider';
import { sendWithResend } from './providers/resend.provider';
import { studentResultEmailTemplate, StudentResultEmailPayload } from '../helpers/email-templates/student-result.template';
import { subebOfficerWelcomeEmailTemplate, SubebOfficerWelcomeEmailPayload } from '../helpers/email-templates/subeb-officer-welcome.template';
import { schoolItWelcomeEmailTemplate, SchoolItWelcomeEmailPayload } from '../helpers/email-templates/school-it-welcome.template';
import { passwordResetOtpEmailTemplate, PasswordResetOtpEmailPayload } from '../helpers/email-templates/password-reset-otp.template';
import { adminWelcomeEmailTemplate, AdminWelcomeEmailPayload } from '../helpers/email-templates/admin-welcome.template';
import { adminUpgradeEmailTemplate, AdminUpgradeEmailPayload } from '../helpers/email-templates/admin-upgrade.template';

// Facade that chooses the right provider implementation based on EMAIL_PROVIDER
export async function sendMail({ to, subject, html }: SendMailProps): Promise<void> {
  const provider = getEmailProvider();

  try {
    if (provider === 'sendgrid') {
      await sendWithSendGrid({ to, subject, html });
    } else if (provider === 'resend') {
      await sendWithResend({ to, subject, html });
    } else {
      await sendWithGmail({ to, subject, html });
    }
  } catch (error: any) {
    const errorDetails = {
      message: error?.message,
      code: error?.code,
      command: error?.command,
      response: error?.response,
      responseCode: error?.responseCode,
      to,
      subject,
      provider,
    };

    console.error('Email sending failed:', errorDetails);

    throw new Error(
      `Failed to send email to ${to}: ${error?.message || 'Unknown error'}. ` +
      `Error code: ${error?.code || 'N/A'}, Response: ${error?.response || 'N/A'}`,
    );
  }
}

export async function sendStudentResultEmail(to: string, payload: StudentResultEmailPayload): Promise<void> {
  const html = studentResultEmailTemplate(payload);
  await sendMail({ to, subject: `Student Result - ${payload.studentName} (${payload.sessionName} - ${payload.termName})`, html });
}

export async function sendSubebOfficerWelcomeEmail(
  to: string,
  payload: SubebOfficerWelcomeEmailPayload,
): Promise<void> {
  const html = subebOfficerWelcomeEmailTemplate(payload);
  await sendMail({ to, subject: 'Welcome to ASUBEB Platform (SUBEB Officer)', html });
}

export async function sendSchoolItWelcomeEmail(
  to: string,
  payload: SchoolItWelcomeEmailPayload,
): Promise<void> {
  const html = schoolItWelcomeEmailTemplate(payload);
  await sendMail({ to, subject: 'Welcome to ASUBEB Platform (School IT Officer)', html });
}

export async function sendPasswordResetOtpEmail(
  to: string,
  payload: PasswordResetOtpEmailPayload,
): Promise<void> {
  const html = passwordResetOtpEmailTemplate(payload);
  await sendMail({ to, subject: 'Your ASUBEB Password Recovery Code', html });
}

export async function sendAdminWelcomeEmail(
  to: string,
  payload: AdminWelcomeEmailPayload,
): Promise<void> {
  const html = adminWelcomeEmailTemplate(payload);
  await sendMail({ to, subject: `Welcome to ASUBEB Platform (${payload.roleLabel})`, html });
}

export async function sendAdminUpgradeEmail(
  to: string,
  payload: AdminUpgradeEmailPayload,
): Promise<void> {
  const html = adminUpgradeEmailTemplate(payload);
  await sendMail({ to, subject: `Your ASUBEB Account Has Been Upgraded to ${payload.newRoleLabel}`, html });
}
