def get_otp_template(otp_code: str):
    return f"""
    <div style="font-family: sans-serif; padding: 20px;">
       <h2> Verify your Email</h2>
       <p> Your verification code for Gradvaly is:</p>
       <h1 style = "color: #f97316;">{otp_code}</h1>
       <p>This code expires in 10 minutes.</p>
    </div>   
    """

def get_interview_report_template(user_name: str, score: float, tip: str):
    return f"""
    <div style="font-family: sans-serif; padding: 20px;">
      <h2> Hi {user_name}, Your Interview Report is Ready!</h2>
      <p>You scored <strong>{score}%</strong> in your recent Technical Assessment.</p>
      <p><strong>AI Suggestion:</strong> {tip} </p>
      <a href="https://gradvaly.com/dashboard" style="background: #f97316; color: white; padding:10px 20px; text-decoration: none; border-radius: 5px;">View Full Analysis</a>
    </div>
    """

def get_password_reset_template(otp_code: str):
    return f"""
    <div style="font-family: sans-serif; padding: 20px;">
       <h2> Reset Your Password</h2>
       <p> Your password reset code for Gradvaly is:</p>
       <h1 style = "color: #f97316;">{otp_code}</h1>
       <p>This code expires in 10 minutes.</p>
    </div>   
    """

def get_welcome_template(user_name: str):
    return f"""
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; background-color: #f8fafc; color: #1e293b; max-width: 600px; margin: auto; border-radius: 12px; border: 1px solid #e2e8f0;">
        <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #f97316; margin-bottom: 10px; font-size: 28px;">Welcome to Gradvaly, {user_name}! 🚀</h1>
            <p style="font-size: 18px; color: #64748b;">Your journey to career excellence starts here.</p>
        </div>
        
        <div style="background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
            <p style="line-height: 1.6; font-size: 16px;">
                Congratulations on completing your profile! We're thrilled to have you join our community of ambitious professionals and students.
            </p>
            
            <p style="line-height: 1.6; font-size: 16px;">
                Gradvaly is more than just a platform; it's your personal AI-powered career coach. Whether you're looking to land your first internship, switch industries, or climb the corporate ladder, we provide the tools to make it happen:
            </p>
            
            <ul style="line-height: 1.8; font-size: 15px; color: #475569;">
                <li><strong>AI Mock Interviews:</strong> Practice with industry-specific questions and get instant, detailed feedback.</li>
                <li><strong>ATS Resume Checker:</strong> Ensure your resume beats the bots and reaches real recruiters.</li>
                <li><strong>Market Insights:</strong> Stay ahead of the curve with real-time trends and skill gap analysis.</li>
                <li><strong>Progress Tracking:</strong> Watch your skills grow and your confidence skyrocket.</li>
            </ul>
            
            <p style="line-height: 1.6; font-size: 16px; margin-top: 20px;">
                By leveraging our platform, you're not just practicing—you're transforming. You'll gain the insights and experience needed to turn every interview into an offer.
            </p>
            
            <div style="text-align: center; margin-top: 35px;">
                <a href="https://gradvaly.com/dashboard" style="background: #f97316; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                    Go to My Dashboard
                </a>
            </div>
        </div>
        
        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
            <p style="font-size: 14px; color: #94a3b8;">
                Cheers to your success,<br>
                <strong>The Gradvaly Team</strong>
            </p>
            <p style="font-size: 12px; color: #cbd5e1; margin-top: 10px;">
                &copy; 2026 Gradvaly. All rights reserved.
            </p>
        </div>
    </div>
    """