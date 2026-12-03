/**
 * JalSetu Brevo Transactional Email Integration Adapter
 * Used for Officer/Operator invitations, password setup tokens, and urgent weather advisories.
 */

export interface InvitationEmailPayload {
  toEmail: string;
  recipientName: string;
  role: 'officer' | 'operator';
  invitationCode: string;
  assignedSchemeName: string;
}

export interface EmailDispatchResult {
  success: boolean;
  messageId?: string;
  isSimulated: boolean;
  notes: string;
}

export async function sendAuthorityInvitationEmail(
  payload: InvitationEmailPayload
): Promise<EmailDispatchResult> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'noreply@jalsetu.odisha.gov.in';
  const senderName = process.env.BREVO_SENDER_NAME || 'JalSetu Lift Irrigation Odisha';

  const activationUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login?code=${payload.invitationCode}`;

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: Arial, sans-serif; background: #F6F8F4; padding: 24px; color: #17251D;">
      <div style="max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E3EAE5; overflow: hidden;">
        <div style="background: #123D2C; padding: 24px; color: white;">
          <h2 style="margin: 0; font-size: 20px;">JalSetu — Official Account Activation</h2>
          <p style="margin: 4px 0 0 0; font-size: 12px; color: #DCEFE3;">Department of Water Resources • Government of Odisha</p>
        </div>
        <div style="padding: 24px;">
          <p>Dear <strong>${payload.recipientName}</strong>,</p>
          <p>You have been assigned supervisory access as an <strong>${payload.role.toUpperCase()}</strong> for <strong>${payload.assignedSchemeName}</strong>.</p>
          
          <div style="background: #EFF6F1; border: 1px solid #23865A; padding: 16px; border-radius: 12px; margin: 20px 0; text-align: center;">
            <p style="margin: 0; font-size: 11px; color: #718078; font-weight: bold;">OFFICIAL ACTIVATION CODE</p>
            <p style="margin: 8px 0; font-size: 24px; font-weight: bold; font-family: monospace; letter-spacing: 2px; color: #123D2C;">${payload.invitationCode}</p>
            <p style="margin: 0; font-size: 11px; color: #718078;">Valid for 7 days. Permanent plaintext passwords are never transmitted via email.</p>
          </div>

          <p style="text-align: center; margin: 24px 0;">
            <a href="${activationUrl}" style="background: #23865A; color: white; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 14px;">
              Activate Official Account & Begin Onboarding
            </a>
          </p>

          <p style="font-size: 11px; color: #718078; border-top: 1px solid #E3EAE5; padding-top: 14px; margin-top: 24px;">
            This is an automated statutory dispatch from JalSetu Odisha. If you did not request this authorization, contact the Super Administrator immediately.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  if (!apiKey || apiKey.startsWith('xkeysib-placeholder')) {
    console.log(`[Brevo Adapter] Simulation Mode: Invitation email queued for ${payload.toEmail} with code ${payload.invitationCode}`);
    return {
      success: true,
      isSimulated: true,
      notes: `Brevo credentials not configured in .env. Invitation email simulated for ${payload.toEmail}.`,
    };
  }

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: payload.toEmail, name: payload.recipientName }],
        subject: `Official JalSetu Invitation: ${payload.role.toUpperCase()} Activation Code`,
        htmlContent: emailHtml,
      }),
    });

    const data = await response.json();
    return {
      success: response.ok,
      messageId: data.messageId,
      isSimulated: false,
      notes: response.ok ? 'Email transmitted via Brevo API.' : data.message || 'API delivery error',
    };
  } catch (err: any) {
    return {
      success: false,
      isSimulated: false,
      notes: err.message || 'Network exception during Brevo API invocation',
    };
  }
}
