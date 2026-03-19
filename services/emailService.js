const nodemailer = require('nodemailer');

// Create a transporter object
// Configured to use standard environment variables (e.g., Gmail, Outlook, etc.)
const transporter = nodemailer.createTransport({
  service: 'gmail', // You can change this to your email provider
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// @desc    Send registration confirmation email (Async)
const sendRegistrationEmail = async (toEmail, userName, eventTitle) => {
  try {
    const mailOptions = {
      from: `"Virtual Events" <${process.env.EMAIL_USER}>`,
      to: toEmail,
      subject: `Registration Confirmation: ${eventTitle}`,
      html: `
        <h3>Hi ${userName},</h3>
        <p>You have successfully registered for the event: <strong>${eventTitle}</strong>.</p>
        <p>We look forward to seeing you there!</p>
        <br/>
        <p>Best Regards,</p>
        <p>Virtual Event Management Team</p>
      `,
    };

    // Send the email asynchronously without blocking execution
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('Error sending email:', error.message);
    return false;
  }
};

module.exports = {
  sendRegistrationEmail,
};
