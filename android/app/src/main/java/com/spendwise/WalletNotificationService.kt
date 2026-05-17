package com.spendwise

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.net.URLEncoder
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class WalletNotificationService : NotificationListenerService() {

    companion object {
        private const val WALLET_PACKAGE = "com.google.android.apps.walletnfcrel"
        private const val CHANNEL_ID = "spendwise_expense"
        private const val NOTIF_ID = 42001
        private val AMOUNT_REGEX = Regex("\\$(\\d[\\d,]*\\.?\\d*)")
        private val AT_PATTERN = Regex("you paid .* at (.+)", RegexOption.IGNORE_CASE)
        private val BULLET_PATTERN = Regex("\\$[\\d,.]+ [•·] (.+)", RegexOption.IGNORE_CASE)
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (sbn == null || sbn.packageName != WALLET_PACKAGE) return

        val notif = sbn.notification ?: return
        val body = notif.extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()?.trim() ?: return

        if (body.lowercase(Locale.ROOT).contains("declined")) return

        val amount = extractAmount(body) ?: return
        val merchant = extractMerchant(body) ?: return
        val timestamp = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.ROOT).format(Date())

        fireNotification(amount, merchant, timestamp)
    }

    private fun extractAmount(body: String): String? =
        AMOUNT_REGEX.find(body)?.groupValues?.get(1)?.replace(",", "")

    private fun extractMerchant(body: String): String? =
        AT_PATTERN.find(body)?.groupValues?.get(1)?.trim()
            ?: BULLET_PATTERN.find(body)?.groupValues?.get(1)?.trim()

    private fun fireNotification(amount: String, merchant: String, timestamp: String) {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(CHANNEL_ID, "Expense Capture", NotificationManager.IMPORTANCE_HIGH)
            nm.createNotificationChannel(channel)
        }

        val deepLink = try {
            "spendwise://categorize?amount=${URLEncoder.encode(amount, "UTF-8")}" +
                "&merchant=${URLEncoder.encode(merchant, "UTF-8")}" +
                "&timestamp=${URLEncoder.encode(timestamp, "UTF-8")}"
        } catch (e: Exception) {
            "spendwise://categorize?amount=$amount&merchant=$merchant"
        }

        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(deepLink)).apply {
            setPackage(packageName)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }

        val pi = PendingIntent.getActivity(
            this, 0, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            @Suppress("DEPRECATION") Notification.Builder(this)
        }

        val notification = builder
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle("New expense detected")
            .setContentText("$$amount at $merchant — tap to categorize")
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build()

        nm.notify(NOTIF_ID, notification)
    }
}
