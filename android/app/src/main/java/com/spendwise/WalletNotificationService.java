package com.spendwise;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class WalletNotificationService extends NotificationListenerService {

    private static final String WALLET_PACKAGE = "com.google.android.apps.walletnfcrel";
    private static final String CHANNEL_ID = "spendwise_expense";
    private static final int NOTIF_ID = 42001;

    private static final Pattern AMOUNT_REGEX = Pattern.compile("\\$(\\d[\\d,]*\\.?\\d*)");
    private static final Pattern AT_PATTERN = Pattern.compile("you paid .* at (.+)", Pattern.CASE_INSENSITIVE);
    private static final Pattern BULLET_PATTERN = Pattern.compile("\\$[\\d,.]+ [•·] (.+)", Pattern.CASE_INSENSITIVE);

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || !WALLET_PACKAGE.equals(sbn.getPackageName())) return;

        Notification notif = sbn.getNotification();
        if (notif == null) return;

        CharSequence titleCs = notif.extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence bodyCs = notif.extras.getCharSequence(Notification.EXTRA_TEXT);
        if (bodyCs == null) return;

        String body = bodyCs.toString().trim();

        // Ignore declined transactions
        if (body.toLowerCase(Locale.ROOT).contains("declined")) return;

        String amount = extractAmount(body);
        String merchant = extractMerchant(body);
        if (amount == null || merchant == null) return;

        String timestamp = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.ROOT)
                .format(new Date());

        fireNotification(amount, merchant, timestamp);
    }

    private String extractAmount(String body) {
        Matcher m = AMOUNT_REGEX.matcher(body);
        if (m.find()) return m.group(1).replace(",", "");
        return null;
    }

    private String extractMerchant(String body) {
        Matcher m1 = AT_PATTERN.matcher(body);
        if (m1.find()) return m1.group(1).trim();
        Matcher m2 = BULLET_PATTERN.matcher(body);
        if (m2.find()) return m2.group(1).trim();
        return null;
    }

    private void fireNotification(String amount, String merchant, String timestamp) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID, "Expense Capture", NotificationManager.IMPORTANCE_HIGH);
            nm.createNotificationChannel(channel);
        }

        String deepLink;
        try {
            deepLink = "spendwise://categorize?amount=" + URLEncoder.encode(amount, "UTF-8")
                    + "&merchant=" + URLEncoder.encode(merchant, "UTF-8")
                    + "&timestamp=" + URLEncoder.encode(timestamp, "UTF-8");
        } catch (Exception e) {
            deepLink = "spendwise://categorize?amount=" + amount + "&merchant=" + merchant;
        }

        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(deepLink));
        intent.setPackage(getPackageName());
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);

        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                : PendingIntent.FLAG_UPDATE_CURRENT;

        PendingIntent pi = PendingIntent.getActivity(this, 0, intent, flags);

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);

        Notification notification = builder
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("New expense detected")
                .setContentText("$" + amount + " at " + merchant + " — tap to categorize")
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build();

        nm.notify(NOTIF_ID, notification);
    }
}
