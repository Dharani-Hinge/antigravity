/**
 * Centralized monitoring and error logging
 * 
 * Stub module — Sentry integration removed.
 * All functions log to console only.
 */

export function logError(error, context = {}) {
    console.error("[Error]", error, context);
}

export function logWarning(message, context = {}) {
    console.warn("[Warning]", message, context);
}

export function logInfo(message, context = {}) {
    console.info("[Info]", message, context);
}

export function logUnhandledWebhookEvent(eventType, payload) {
    logWarning(`Unhandled webhook event: ${eventType}`, {
        event: eventType,
        payload: JSON.stringify(payload),
        source: "razorpay_webhook"
    });
}

export async function sendAlert(message, context = {}) {
    logError(new Error(`ALERT: ${message}`), context);

    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (!webhookUrl) return;

    try {
        const level = context.level || 'error';
        let title = "🚨 **ERROR ALERT** 🚨";
        let color = 0xFF0000;

        if (level === 'critical') {
            title = "🔥 **CRITICAL ALERT** 🔥 @everyone";
            color = 0x8B0000;
        } else if (level === 'info') {
            title = "ℹ️ **INFO ALERT**";
            color = 0x00FF00;
        } else if (level === 'warning') {
            title = "⚠️ **WARNING ALERT**";
            color = 0xFFA500;
        }

        const payload = {
            embeds: [{
                title: title,
                description: `**Message:** ${message}\n**Environment:** ${process.env.NODE_ENV}`,
                color: color,
                fields: [
                    {
                        name: "Context",
                        value: `\`\`\`json\n${JSON.stringify(context, null, 2).substring(0, 1000)}\n\`\`\``
                    }
                ]
            }]
        };

        await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    } catch (err) {
        console.error("Failed to send alert to Discord", err);
    }
}
