import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from app.config import get_settings

settings = get_settings()


def send_reset_email(to_email: str, reset_token: str) -> bool:
    reset_url = f"{settings.frontend_url}/reset-password?token={reset_token}"

    if not settings.smtp_user or not settings.smtp_password:
        print(f"[DEV] Password reset link for {to_email}: {reset_url}")
        return True

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = "Reset Your Password - Resume Analyzer"
        msg["From"] = settings.from_email
        msg["To"] = to_email

        html = f"""
        <html>
        <body style="font-family: sans-serif; padding: 20px;">
            <h2>Password Reset Request</h2>
            <p>Click the link below to reset your password:</p>
            <a href="{reset_url}" style="background: #000; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
                Reset Password
            </a>
            <p style="color: #666; margin-top: 20px;">This link expires in 1 hour.</p>
        </body>
        </html>
        """
        msg.attach(MIMEText(html, "html"))

        with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
            server.starttls()
            server.login(settings.smtp_user, settings.smtp_password)
            server.sendmail(settings.from_email, to_email, msg.as_string())
        return True
    except Exception as e:
        print(f"Email send failed: {e}")
        return False
