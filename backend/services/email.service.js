class EmailService {
  static async sendVerificationEmail(name, email, link) {
    console.log(`
============================================================
\u{1F4E7} EMAIL VERIFICATION LINK FOR ${name}
------------------------------------------------------------
New Email: ${email}
To verify and activate this email, please open:
\u{1F449} ${link}
============================================================
    `);
  }
}
export {
  EmailService
};
