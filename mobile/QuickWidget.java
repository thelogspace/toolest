package xyz.logspace.toolest;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

public class QuickWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        RemoteViews views=new RemoteViews(context.getPackageName(),R.layout.toolest_widget);
        int[] buttons={R.id.timer,R.id.calc,R.id.note,R.id.qr};
        String[] targets={"01.02","04.01","08.01","05.04"};
        for(int i=0;i<targets.length;i++) {
            Intent intent=new Intent(context,MainActivity.class).setAction(Intent.ACTION_VIEW)
                .setData(Uri.parse("toolest://open/"+targets[i]));
            views.setOnClickPendingIntent(buttons[i],PendingIntent.getActivity(context,i,intent,
                PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));
        }
        for(int id:ids)manager.updateAppWidget(id,views);
    }
}
