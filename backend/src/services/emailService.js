const SibApiV3Sdk = require('sib-api-v3-sdk');

const client = SibApiV3Sdk.ApiClient.instance;
const apiKey = client.authentications['api-key'];
apiKey.apiKey = process.env.BREVO_API_KEY;

const apiInstance = new SibApiV3Sdk.TransactionalEmailsApi();

async function sendVerificationEmail(toEmail, toName, token) {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${token}`;

  const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();
  sendSmtpEmail.subject = 'Verify your MakerSpace email';
  sendSmtpEmail.htmlContent = `
    <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Welcome to MakerSpace!</h2>
      <p>Hi ${toName},</p>
      <p>Please verify your email address by clicking the button below:</p>
      <p style="text-align: center; margin: 2rem 0;">
        <a href="${verificationUrl}"
           style="background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600;">
          Verify Email
        </a>
      </p>
      <p style="color: #64748b; font-size: 0.875rem;">This link expires in 24 hours.</p>
    </div>
  `;
  sendSmtpEmail.sender = {
    name: process.env.BREVO_SENDER_NAME,
    email: process.env.BREVO_SENDER_EMAIL,
  };
  sendSmtpEmail.to = [{ email: toEmail, name: toName }];

  return apiInstance.sendTransacEmail(sendSmtpEmail);
}

async function sendCollaboratorInvitation(toEmail, toName, projectTitle, inviterName, token) {
  const invitationUrl = `${process.env.FRONTEND_URL}/invitations/${token}`;

  const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();
  sendSmtpEmail.subject = `Invitation to collaborate on "${projectTitle}"`;
  sendSmtpEmail.htmlContent = `
    <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
      <h2 style="color: #2563eb;">Collaboration Invitation</h2>
      <p>Hi ${toName},</p>
      <p><strong>${inviterName}</strong> has invited you to collaborate on the project
         "<strong>${projectTitle}</strong>" on MakerSpace.</p>
      <p>Click the button below to accept or decline:</p>
      <p style="text-align: center; margin: 2rem 0;">
        <a href="${invitationUrl}"
           style="background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600;">
          View Invitation
        </a>
      </p>
    </div>
  `;
  sendSmtpEmail.sender = {
    name: process.env.BREVO_SENDER_NAME,
    email: process.env.BREVO_SENDER_EMAIL,
  };
  sendSmtpEmail.to = [{ email: toEmail, name: toName }];

  return apiInstance.sendTransacEmail(sendSmtpEmail);
}

module.exports = { sendVerificationEmail, sendCollaboratorInvitation };
