export interface AdminWelcomeEmailPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  roleLabel: 'Super Admin' | 'SUBEB Admin';
  createdByName?: string;
  loginUrl?: string;
}

export const adminWelcomeEmailTemplate = (
  payload: AdminWelcomeEmailPayload,
): string => {
  const loginButton = payload.loginUrl
    ? `<div style="margin: 20px 0;">
        <a href="${payload.loginUrl}" style="display: inline-block; background-color: #15803d; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 600; padding: 10px 20px; border-radius: 6px;">
          Sign In to Dashboard
        </a>
      </div>`
    : '';

  const createdByText = payload.createdByName
    ? ` by <strong>${payload.createdByName}</strong>`
    : '';

  return `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif; color: #1f2937;">
    <div style="max-width: 640px; margin: 24px auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
      <div style="background: linear-gradient(135deg, #14532d 0%, #15803d 40%, #22c55e 100%); padding: 24px 24px 20px; color: white;">
        <h2 style="margin:0 0 4px 0; font-size: 22px; font-weight: 600;">ASUBEB Platform</h2>
        <p style="margin: 0; opacity: 0.9; font-size: 14px;">${payload.roleLabel} Account Creation</p>
      </div>
      <div style="padding: 24px 24px 20px;">
        <p style="margin: 0 0 16px 0; font-size: 14px;">Dear <strong>${payload.firstName} ${payload.lastName}</strong>,</p>

        <p style="margin: 0 0 12px 0; font-size: 14px; line-height: 1.6;">
          Your account as a <strong>${payload.roleLabel}</strong> has been created on the ASUBEB platform${createdByText}.
        </p>

        <div style="margin: 16px 0; padding: 12px 14px; border-radius: 6px; background-color: #f9fafb; border: 1px solid #e5e7eb;">
          <p style="margin: 0 0 8px 0; font-size: 13px; color: #4b5563;">Your login details are as follows:</p>
          <p style="margin: 0 0 4px 0; font-size: 13px;">
            <strong>Role:</strong> <span style="color:#15803d; font-weight: 600;">${payload.roleLabel}</span>
          </p>
          <p style="margin: 0 0 4px 0; font-size: 13px;">
            <strong>Email:</strong> <span style="color:#111827;">${payload.email}</span>
          </p>
          <p style="margin: 0; font-size: 13px;">
            <strong>Temporary Password:</strong>
            <span style="color:#b91c1c; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;">
              ${payload.password}
            </span>
          </p>
        </div>

        ${loginButton}

        <p style="margin: 0 0 12px 0; font-size: 13px; line-height: 1.6;">
          For security reasons, please sign in as soon as possible and change this temporary password
          to a strong, personal password using the password reset flow.
        </p>

        <p style="margin: 0 0 12px 0; font-size: 13px; line-height: 1.6;">
          If you did not expect this email, or believe it was sent to you in error,
          please contact your system administrator or the SUBEB ICT support team immediately.
        </p>

        <p style="margin-top: 20px; font-size: 12px; color: #6b7280;">
          Kind regards,<br/>
          <span style="font-weight: 500;">ASUBEB Platform Team</span>
        </p>
      </div>
    </div>
  </div>`;
};
