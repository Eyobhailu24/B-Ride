export async function sendOtp(phone: string, code: string): Promise<void> {
  if (process.env.OTP_BYPASS === 'true') {
    console.log(`[OTP BYPASS] code for ${phone}: ${code}`)
    return
  }

  if (process.env.AFROMESSAGE_API_KEY) {
    const res = await fetch('https://api.afromessage.com/api/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.AFROMESSAGE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: phone,
        message: `Your Bishoftu Ride code is: ${code}`,
        sender: process.env.AFROMESSAGE_SENDER_ID ?? 'BishoftuRide',
      }),
    })

    if (!res.ok) {
      throw new Error(`[sms:sendOtp] AfroMessage error: ${res.status}`)
    }

    return
  }

  console.warn(`[OTP FALLBACK] No AFROMESSAGE_API_KEY set. OTP for ${phone}: ${code}`)
}
