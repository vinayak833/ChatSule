import speakeasy from "speakeasy";
import QRCode from "qrcode";
class TwoFactorService {
  static generateSecret(email) {
    const secret = speakeasy.generateSecret({
      name: `Real-time Chat (${email})`
    });
    return {
      base32: secret.base32,
      otpauthUrl: secret.otpauth_url || ""
    };
  }
  static async generateQRCode(otpauthUrl) {
    return new Promise((resolve, reject) => {
      QRCode.toDataURL(otpauthUrl, (err, imageUrl) => {
        if (err) reject(err);
        else resolve(imageUrl);
      });
    });
  }
  static verifyToken(secret, token) {
    return speakeasy.totp.verify({
      secret,
      encoding: "base32",
      token,
      window: 1
      // Allows ±1 period drift (30 seconds before/after)
    });
  }
  static generateBackupCodes() {
    const codes = [];
    for (let i = 0; i < 8; i++) {
      const code = Math.floor(1e7 + Math.random() * 9e7).toString();
      codes.push(code);
    }
    return codes;
  }
}
export {
  TwoFactorService
};
