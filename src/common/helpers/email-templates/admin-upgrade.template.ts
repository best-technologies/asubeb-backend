export interface AdminUpgradeEmailPayload {
  firstName: string;
  lastName: string;
  email: string;
  newRoleLabel: 'Super Admin' | 'SUBEB Admin';
  upgradedByName?: string;
  loginUrl?: string;
}

export const adminUpgradeEmailTemplate = (
  payload: AdminUpgradeEmailPayload,
): string => {
  const loginButton = payload.loginUrl
    ? `<div style="margin: 20px 0;">
        <a href="${payload.loginUrl}" style="display: inline-block; background-color: #15803d; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 600; padding: 10px 20px; border-radius: 6px;">
          Go to ASUBEB Portal
        </a>
      </div>`
    : '';

  const upgradedByText = payload.upgradedByName
    ? ` by <strong>${payload.upgradedByName}</strong>`
    : '';

  return `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif; color: #1f2937;">
    <div style="max-width: 640px; margin: 24px auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
      <div style="background: linear-gradient(135deg, #14532d 0%, #15803d 40%, #22c55e 100%); padding: 24px 24px 20px; color: white;">
        <h2 style="margin:0 0 4px 0; font-size: 22px; font-weight: 600;">ASUBEB Platform</h2>
        <p style="margin: 0; opacity: 0.9; font-size: 14px;">Account Role Upgrade Notification</p>
      </div>
      <div style="padding: 24px 24px 20px;">
        <p style="margin: 0 0 16px 0; font-size: 14px;">Dear <strong>${payload.firstName} ${payload.lastName}</strong>,</p>

        <p style="margin: 0 0 12px 0; font-size: 14px; line-height: 1.6;">
          Your ASUBEB platform account has been upgraded from <strong>SUBEB Officer</strong> to
          <strong>${payload.newRoleLabel}</strong>${upgradedByText}.
        </p>

        <div style="margin: 16px 0; padding: 12px 14px; border-radius: 6px; background-color: #f9fafb; border: 1px solid #e5e7eb;">
          <p style="margin: 0 0 6px 0; font-size: 13px;">
            <strong>Email:</strong> <span style="color:#111827;">${payload.email}</span>
          </p>
          <p style="margin: 0 0 6px 0; font-size: 13px;">
            <strong>New Role:</strong> <span style="color:#15803d; font-weight: 600;">${payload.newRoleLabel}</span>
          </p>
          <p style="margin: 0; font-size: 13px; color: #4b5563;">
            Your existing email and password remain unchanged.
          </p>
        </div>

        <p style="margin: 0 0 12px 0; font-size: 13px; line-height: 1.6;">
          If you are currently signed in, please <strong>sign out and sign back in</strong> to refresh your
          permissions and access the State Admin dashboard.
        </p>

        ${loginButton}

        <p style="margin: 0 0 12px 0; font-size: 13px; line-height: 1.6;">
          If you believe this change was made in error, please contact your system administrator
          or the SUBEB ICT support team immediately.
        </p>

        <p style="margin-top: 20px; font-size: 12px; color: #6b7280;">
          Kind regards,<br/>
          <span style="font-weight: 500;">ASUBEB Platform Team</span>
        </p>
      </div>
    </div>
  </div>`;
};
