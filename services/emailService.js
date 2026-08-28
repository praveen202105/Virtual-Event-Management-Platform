const nodemailer = require('nodemailer');

// JSON transport generates the complete message locally and never contacts SMTP.
const transporter = nodemailer.createTransport({ jsonTransport: true });

const sendRegistrationEmail = async (toEmail, userName, eventTitle) => {
  const info = await transporter.sendMail({
    from: 'Virtual Events <no-reply@virtual-events.local>',
    to: toEmail,
    subject: `Registration Confirmation: ${eventTitle}`,
    text: `Hi ${userName}, you have successfully registered for ${eventTitle}.`,
  });

  return {
    sent: true,
    preview: true,
    messageId: info.messageId,
  };
};

module.exports = { sendRegistrationEmail };
