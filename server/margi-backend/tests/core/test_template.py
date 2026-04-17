from app.core.templates import get_otp_template, get_interview_report_template

def test_get_otp_template():
    """ Verify that the OTP code is correctly embedded in the HTML."""
    otp_code ="123456"
    html_output = get_otp_template(otp_code)

    assert otp_code in html_output
    assert "expires in 10 minutes" in html_output
    assert "Verify your Email" in html_output


def test_get_interview_report_template():
    """Verify that the interview report correctly embeds user stats."""
    html_output = get_interview_report_template(
        user_name="Jaswanth",
        score = 92.5,
        tip ="Focus on database optimization."
    )

    assert "Hi Jaswanth" in html_output
    assert "92.5%" in html_output
    assert "Focus on database optimization." in html_output
    assert "View Full Analysis" in html_output

    